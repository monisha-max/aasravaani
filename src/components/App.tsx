"use client";
/**
 * The whole conversation screen. The dialogue engine (src/lib/dialogue.ts) is pure; this component
 * only moves text in and out of it: voice or typing in, captions + voice + the live form out.
 *
 * Every async step (speaking, listening, reading a photo, the demo loop) checks `epoch` before it
 * touches state, so "Erase everything" or starting over cancels whatever was in flight.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Behind } from "./Behind";
import { FieldTest } from "./FieldTest";
import { BriefCard, HelplineCard, PapersCard, PassbookCard, VerdictCard } from "./Cards";
import { FormSheet, pagesFor, type Stamp } from "./FormSheet";
import { downloadPacket, localToday, shrinkImage, sleep } from "./media";
import {
  canRecogniseInBrowser,
  canRecord,
  clearVoiceCache,
  MicError,
  recogniseInBrowser,
  speakFromServer,
  speakInBrowser,
  startRecording,
  stopSpeaking,
  unlockAudio,
} from "./voice";
import { withBase } from "@/lib/base";
import { NetError, offline, request } from "@/lib/net";
import { clearSession, loadSession, looksLikeConversation, saveSession } from "@/lib/resume";
import { PASSBOOK_KAMALA, PASSBOOK_MURUGAN, PASSBOOK_RAMESH, PERSONAS, type Persona } from "@/lib/demo";
import { briefSpeech, buildBrief, footnoteToShow, type BriefSectionId } from "@/lib/brief";
import { currentAssessment, start, switchLanguage, turn, withPassbook, type Step, type TurnResult } from "@/lib/dialogue";
import { formValues } from "@/lib/fill";
import { FORM_MAP, type FieldId } from "@/lib/formmap";
import { detectPremiumDebits, rupees, type Assessment } from "@/lib/rules";
import { formatIndian, type ISODate } from "@/lib/dates";
import { LANGS, SCHEMES, type ClaimData, type Lang, type Passbook, type Scheme } from "@/lib/types";
import { LANG_NAME, SCHEME_UI, STAMP_LINE, UI, tallyLine, ui } from "@/lib/ui-copy";

interface Config {
  stt: "wispr" | "sarvam" | null;
  tts: "sarvam" | null;
  hints: boolean;
  vision: boolean;
}
const NO_CONFIG: Config = { stt: null, tts: null, hints: false, vision: false };

/** Demo conversations were written against this date ("20 November" = six days ago). */
const DEMO_TODAY: ISODate = "2026-11-28";

const EXAMPLE_PASSBOOK: Record<Lang, Passbook> = { hi: PASSBOOK_RAMESH, ta: PASSBOOK_MURUGAN, en: PASSBOOK_KAMALA };

type Msg =
  | { id: number; who: "aasra" | "family"; kind: "text"; text: string; lang: Lang }
  | { id: number; who: "family"; kind: "passbook"; pb: Passbook; lang: Lang }
  | { id: number; who: "aasra"; kind: "verdict"; a: Assessment; forms: Scheme[]; lang: Lang; state: string | null }
  | { id: number; who: "aasra"; kind: "papers"; lang: Lang }
  | { id: number; who: "aasra"; kind: "brief"; lang: Lang }
  | { id: number; who: "aasra"; kind: "tally"; spoken: number; typed: number; tapped: number; ms: number; lang: Lang }
  | { id: number; who: "aasra"; kind: "helpline"; line: "tollfree" | "telemanas"; state: string | null; lang: Lang };
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id"> : never) : never;

type Phase = "landing" | "ready" | "speaking" | "listening" | "thinking" | "reading" | "family" | "over";
type Mode = null | { kind: "live" } | { kind: "demo"; persona: Persona };
type Notice = { text: string; tone: "info" | "warn" } | null;

/** Which of the five claim stages a dialogue step belongs to (the stepper shows a real sequence). */
const STAGE: Record<Step, number> = {
  who: 0, name: 0, deathDate: 0, cause: 0, accidentWhen: 0, accidentTime: 0, age: 0,
  passbook: 1,
  continueAnyway: 2, ended: 2,
  accidentPlace: 3, address: 3, pin: 3, deceasedAccount: 3, claimantRole: 3, minorNominee: 3, claimantName: 3,
  claimantAge: 3, mobile: 3, payeeAccount: 3, payeeBank: 3, payeeIfsc: 3, kyc: 3,
  docs: 4, done: 5,
};

const DONT_KNOW: Record<Lang, string> = { hi: "पता नहीं", en: "I don't know", ta: "தெரியாது" };

/** A live conversation, kept in this tab so a reload (or the phone dropping the page) does not lose it. See resume.ts. */
const RESUME_KEY = "aasra:claim";
interface Snapshot {
  lang: Lang;
  res: TurnResult;
  msgs: Msg[];
  nextId: number;
  tally: { spoken: number; typed: number; tapped: number; startedAt: number };
  footnoteOn: boolean;
  pinned: Scheme | null;
}
function isSnapshot(d: unknown): d is Snapshot {
  if (!looksLikeConversation(d, LANGS)) return false;
  const x = d as unknown as Partial<Snapshot>;
  const t = x.tally;
  return (
    !!t && typeof t.spoken === "number" && typeof t.typed === "number" && typeof t.tapped === "number" && typeof t.startedAt === "number" &&
    typeof x.footnoteOn === "boolean" && (x.pinned === null || (SCHEMES as readonly unknown[]).includes(x.pinned))
  );
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`http ${status}`);
  }
}

function readMs(parts: string[]) {
  const chars = parts.join(" ").length;
  return Math.max(1400, Math.min(9000, chars * 48));
}

export default function App() {
  const [lang, setLangState] = useState<Lang>("hi");
  const [config, setConfig] = useState<Config>(NO_CONFIG);
  const [mode, setModeState] = useState<Mode>(null);
  const [res, setRes] = useState<TurnResult | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [phase, setPhase] = useState<Phase>("landing");
  const [interim, setInterim] = useState("");
  const [level, setLevel] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [voiceOn, setVoiceOnState] = useState(true);
  const [handsFree, setHandsFreeState] = useState(true);
  const [big, setBig] = useState(false);
  const [listView, setListView] = useState(false);
  const [pinned, setPinned] = useState<Scheme | null>(null);
  const [page, setPage] = useState<Record<Scheme, number>>({ PMSBY: 0, PMJJBY: 0 });
  const [paused, setPausedState] = useState(false);
  const [fast, setFastState] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [typed, setTyped] = useState("");
  const [today, setTodayState] = useState<ISODate>(() => localToday());
  const [engineNote, setEngineNote] = useState<string>("");
  const [briefPlaying, setBriefPlaying] = useState<BriefSectionId | "starting" | null>(null);
  /** The form's footnote line is marked once the claim reaches the papers on the hospital-record route. */
  const [footnoteOn, setFootnoteOn] = useState(false);

  const R = useRef({
    epoch: 0,
    nextId: 1,
    res: null as TurnResult | null,
    config: NO_CONFIG,
    voiceOn: true,
    handsFree: true,
    paused: false,
    fast: false,
    today: localToday(),
    mode: null as Mode,
    lang: "hi" as Lang,
    sttBroken: false,
    listening: false,
    toldNoVoice: false,
    speakAbort: null as AbortController | null,
    stopListen: null as null | (() => void),
    cancelListen: null as null | (() => void),
    /** A live conversation: answers spoken and typed, and when it began. Not kept after the page closes. */
    tally: { spoken: 0, typed: 0, tapped: 0, startedAt: 0 },
  });

  const logRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const micRef = useRef<HTMLButtonElement>(null);
  const typedRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // --------------------------------------------------------------------------- state + ref setters

  const setLang = (l: Lang) => {
    R.current.lang = l;
    setLangState(l);
  };
  const setMode = (m: Mode) => {
    R.current.mode = m;
    setModeState(m);
  };
  const setToday = (d: ISODate) => {
    R.current.today = d;
    setTodayState(d);
  };
  const setVoiceOn = (v: boolean) => {
    R.current.voiceOn = v;
    setVoiceOnState(v);
    if (!v) cancelSpeech();
  };
  const setHandsFree = (v: boolean) => {
    R.current.handsFree = v;
    setHandsFreeState(v);
  };
  const setPaused = (v: boolean) => {
    R.current.paused = v;
    setPausedState(v);
  };
  const setFast = (v: boolean) => {
    R.current.fast = v;
    setFastState(v);
    if (v) cancelSpeech();
  };

  // ----------------------------------------------------------------------------------- effects

  useEffect(() => {
    let live = true;
    fetch(withBase("/api/config"))
      .then((r) => (r.ok ? r.json() : NO_CONFIG))
      .catch(() => NO_CONFIG)
      .then((c: Config) => {
        if (!live) return;
        R.current.config = c;
        setConfig(c);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Back from the camera, or a reload: pick the conversation up where it was. Voice waits for a tap,
  // since a browser only plays sound after the person has touched the page.
  useEffect(() => {
    const saved = loadSession(RESUME_KEY, isSnapshot);
    if (!saved) return;
    const C = R.current;
    C.nextId = saved.nextId;
    C.tally = saved.tally;
    C.res = saved.res;
    setLang(saved.lang);
    setMode({ kind: "live" });
    setToday(localToday());
    setRes(saved.res);
    setMsgs(saved.msgs);
    setFootnoteOn(saved.footnoteOn);
    setPinned(saved.pinned);
    setPhase("ready");
    setNotice({ text: ui(saved.lang, "resumed"), tone: "info" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  // Only a live conversation the family has started answering is kept; examples never are.
  useEffect(() => {
    if (mode?.kind !== "live" || !res || !msgs.some((m) => m.who === "family")) return;
    saveSession<Snapshot>(RESUME_KEY, { lang, res, msgs, nextId: R.current.nextId, tally: R.current.tally, footnoteOn, pinned });
  }, [mode, res, msgs, lang, footnoteOn, pinned]);

  useEffect(() => {
    document.documentElement.classList.toggle("big", big);
  }, [big]);

  // Keep the newest line in view. The dock below the log changes height (notices, yes/no buttons,
  // the passbook buttons), which shrinks the log without changing `msgs`, so watch sizes as well.
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const toEnd = (smooth: boolean) => {
      if (el.scrollHeight > el.clientHeight + 2) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
      else (el.lastElementChild as HTMLElement | null)?.scrollIntoView({ block: "nearest", behavior: smooth && !reduce ? "smooth" : "auto" });
    };
    toEnd(true);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => toEnd(false));
    ro.observe(el);
    const dock = dockRef.current;
    if (dock) ro.observe(dock);
    return () => ro.disconnect();
  }, [msgs, interim, notice, phase, res]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (consentOpen && !d.open) d.showModal();
    if (!consentOpen && d.open) d.close();
  }, [consentOpen]);

  useEffect(() => {
    const C = R.current;
    return () => {
      C.epoch++;
      C.speakAbort?.abort();
      C.cancelListen?.();
      stopSpeaking();
    };
  }, []);

  // ------------------------------------------------------------------------------------ engine

  const engineOf = (): "server" | "browser" | "typed" => {
    const C = R.current;
    if (C.config.stt && !C.sttBroken && canRecord()) return "server";
    if (canRecogniseInBrowser()) return "browser";
    return "typed";
  };

  const push = (items: NewMsg[]) => {
    if (!items.length) return;
    const withIds = items.map((m) => ({ ...m, id: R.current.nextId++ }) as Msg);
    setMsgs((prev) => [...prev, ...withIds]);
  };

  const apply = (r: TurnResult) => {
    R.current.res = r;
    setRes(r);
    const L = r.state.lang;
    // "हिंदी में बोलिए", said rather than tapped: the screen, captions and listening follow the voice.
    if (L !== R.current.lang) setLang(L);
    if (r.events.some((e) => e.type === "restart")) {
      setPinned(null);
      setFootnoteOn(false);
      setPage({ PMSBY: 0, PMJJBY: 0 });
    }
    // The verdict card shows the toll-free line already; a separate one is for answers given before it.
    const carded = r.events.some((e) => e.type === "verdict" || e.type === "done");
    const out: NewMsg[] = [];
    r.say.forEach((u, i) => {
      out.push({ who: "aasra", kind: "text", text: u.text, lang: L });
      for (const e of r.events) {
        if (e.type === "helpline" && e.after === i + 1 && !(e.line === "tollfree" && carded)) {
          out.push({ who: "aasra", kind: "helpline", line: e.line, state: r.state.claim.state, lang: L });
        }
      }
    });
    for (const e of r.events) {
      if (e.type === "verdict") {
        // The card belongs after the verdict sentences and before the next question.
        const at = r.expect !== "none" && out.length > 1 ? out.length - 1 : out.length;
        out.splice(at, 0, { who: "aasra", kind: "verdict", a: e.assessment, forms: e.forms, lang: L, state: r.state.claim.state });
      }
    }
    if (r.events.some((e) => e.type === "done")) {
      out.push({ who: "aasra", kind: "papers", lang: L });
      if (r.state.forms.length) out.push({ who: "aasra", kind: "brief", lang: L });
      const t = R.current.tally;
      if (t.startedAt) out.push({ who: "aasra", kind: "tally", spoken: t.spoken, typed: t.typed, tapped: t.tapped, ms: Date.now() - t.startedAt, lang: L });
    }
    // Snakebite / fall from a tree: turn the form to the footnote that lets a hospital record stand in
    // for the FIR and post-mortem, so the family sees the line they will show at the bank.
    const fn = r.events.some((e) => e.type === "route" || e.type === "done") ? footnoteToShow(r.state, currentAssessment(r.state, R.current.today)) : null;
    if (fn) {
      setFootnoteOn(true);
      setPinned(fn.scheme);
    }
    push(out);
  };

  const cancelSpeech = () => {
    R.current.speakAbort?.abort();
    R.current.speakAbort = null;
    stopSpeaking();
    setBriefPlaying(null);
  };

  const speak = async (r: TurnResult, my: number) => {
    const C = R.current;
    const parts = r.say.map((u) => u.speech).filter((p) => p.trim());
    if (!parts.length) return;
    const demo = C.mode?.kind === "demo";
    if (!C.voiceOn || C.fast) {
      if (demo) await sleep(C.fast ? 450 : readMs(parts));
      return;
    }
    const ac = new AbortController();
    C.speakAbort = ac;
    setPhase("speaking");
    try {
      if (!C.config.tts) throw new Error("no server voice");
      await speakFromServer(parts, r.state.lang, ac.signal);
    } catch {
      if (ac.signal.aborted || my !== C.epoch) return;
      const how = await speakInBrowser(parts.join(" "), r.state.lang, ac.signal);
      if (how !== "spoke" && my === C.epoch) {
        // No voice came out. Say so once, so nobody waits for a sound that will not come; the captions
        // carry the turn. In an example, hold the caption on screen for as long as it would have taken.
        if (!C.toldNoVoice) {
          C.toldNoVoice = true;
          setNotice({ text: ui(r.state.lang, how === "no-voice" ? "noVoiceLang" : "noVoice"), tone: "info" });
        }
        if (demo) await sleep(readMs(parts), ac.signal);
      }
    } finally {
      if (C.speakAbort === ac) C.speakAbort = null;
    }
  };

  /**
   * Read the bank brief aloud, one section at a time, lighting up the section being read. Uses the
   * server voice when there is one, else the browser's; Stop (or any new answer) cancels it.
   */
  const listenBrief = async () => {
    const C = R.current;
    const r = C.res;
    if (!r) return;
    const b = buildBrief(r.state, currentAssessment(r.state, C.today));
    if (!b) return;
    unlockAudio();
    cancelSpeech();
    C.cancelListen?.();
    const my = C.epoch;
    const ac = new AbortController();
    C.speakAbort = ac;
    setBriefPlaying("starting");
    const parts = briefSpeech(b);
    try {
      let served = false;
      if (C.config.tts) {
        try {
          await speakFromServer(parts, b.lang, ac.signal, (i) => {
            if (my === C.epoch && !ac.signal.aborted) setBriefPlaying(b.sections[i].id);
          });
          served = true;
        } catch {
          served = false;
        }
      }
      if (!served && !ac.signal.aborted && my === C.epoch) {
        for (let i = 0; i < parts.length; i++) {
          if (ac.signal.aborted || my !== C.epoch) break;
          setBriefPlaying(b.sections[i].id);
          const how = await speakInBrowser(parts[i], b.lang, ac.signal);
          if (how !== "spoke") {
            if (!C.toldNoVoice) {
              C.toldNoVoice = true;
              setNotice({ text: ui(b.lang, how === "no-voice" ? "noVoiceLang" : "noVoice"), tone: "info" });
            }
            break;
          }
        }
      }
    } finally {
      if (C.speakAbort === ac) C.speakAbort = null;
      if (my === C.epoch && !ac.signal.aborted) setBriefPlaying(null);
    }
  };

  /** Show the footnote line on the form (desktop: the form pane; phone: the full-screen form). */
  const showFootnote = () => {
    const st = R.current.res?.state;
    if (!st) return;
    const fn = footnoteToShow(st, currentAssessment(st, R.current.today));
    if (!fn) return;
    setFootnoteOn(true);
    setListView(false);
    setPinned(fn.scheme);
    setPage((p) => ({ ...p, [fn.scheme]: fn.box.page }));
    setShowForm(true);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".form-pane")?.focus());
  };

  /** After Aasra's turn: speak it, then (hands-free) listen for the answer. */
  const after = async (r: TurnResult, my: number) => {
    await speak(r, my);
    const C = R.current;
    if (my !== C.epoch || C.listening || C.mode?.kind !== "live") return;
    setPhase("ready");
    const wantsAnswer = r.expect === "speech" || r.expect === "yesno" || r.expect === "digits";
    if (!C.handsFree || !wantsAnswer || engineOf() === "typed") return;
    // A breath between her voice and the mic, so the tail of the speaker is not recorded as an answer.
    await sleep(350);
    if (my === C.epoch && !C.listening && C.res === r) void listen();
  };

  /** `how` is required so a button tap can never be counted as a spoken answer in the tally. */
  const answer = (text: string, hints: Partial<ClaimData> | null, how: "spoken" | "typed" | "tapped") => {
    const C = R.current;
    const r = C.res;
    if (!r || !text.trim()) return;
    if (C.tally.startedAt) C.tally[how]++;
    cancelSpeech();
    setNotice(null);
    push([{ who: "family", kind: "text", text: text.trim(), lang: r.state.lang }]);
    const next = turn(r.state, text.trim(), { today: C.today, hints: hints ?? null });
    apply(next);
    void after(next, C.epoch);
  };

  const listen = async () => {
    const C = R.current;
    const my = C.epoch;
    const r = C.res;
    if (!r || C.listening) return;
    cancelSpeech();
    const engine = engineOf();
    if (engine === "typed") {
      setNotice({ text: ui(C.lang, "noMic"), tone: "warn" });
      typedRef.current?.focus();
      return;
    }
    if (engine === "server" && offline()) {
      setNotice({ text: ui(C.lang, "offline"), tone: "warn" });
      typedRef.current?.focus();
      return;
    }
    C.listening = true;
    setNotice(null);
    setInterim("");
    setPhase("listening");
    try {
      let text = "";
      let hints: Partial<ClaimData> | null = null;
      if (engine === "server") {
        const rec = startRecording((v) => setLevel(v));
        C.stopListen = rec.stop;
        C.cancelListen = rec.cancel;
        const audio = await rec.done;
        if (my !== C.epoch) return;
        setPhase("thinking");
        const fd = new FormData();
        fd.append("audio", audio, "answer");
        fd.append("lang", r.state.lang);
        fd.append("question", r.say[r.say.length - 1]?.text ?? "");
        fd.append("keyterms", JSON.stringify(r.keyterms));
        fd.append("today", C.today);
        if (C.config.hints) fd.append("hints", "1");
        const resp = await request(withBase("/api/listen"), { method: "POST", body: fd }, { timeoutMs: 32_000 });
        if (my !== C.epoch) return;
        if (resp.status === 503) {
          // The server lost its key mid-session: carry on with the browser's recogniser or typing.
          C.sttBroken = true;
          setEngineNote(canRecogniseInBrowser() ? ui(C.lang, "engineBrowser") : ui(C.lang, "engineTyped"));
          throw new HttpError(503);
        }
        if (!resp.ok) throw new HttpError(resp.status);
        const body = (await resp.json()) as { text?: unknown; hints?: unknown };
        text = typeof body.text === "string" ? body.text : "";
        hints = body.hints && typeof body.hints === "object" ? (body.hints as Partial<ClaimData>) : null;
      } else {
        const h = recogniseInBrowser(r.state.lang, setInterim);
        C.stopListen = h.stop;
        C.cancelListen = h.cancel;
        text = await h.done;
      }
      if (my !== C.epoch) return;
      C.listening = false;
      if (!text.trim()) {
        setNotice({ text: ui(C.lang, "notHeard"), tone: "warn" });
        setPhase("ready");
        return;
      }
      answer(text, hints, "spoken");
    } catch (e) {
      if (my !== C.epoch) return;
      const L = C.lang;
      if (e instanceof MicError) {
        if (e.kind === "denied") setNotice({ text: ui(L, "micDenied"), tone: "warn" });
        else if (e.kind === "unsupported") setNotice({ text: ui(L, "noMic"), tone: "warn" });
        else if (e.kind === "silent") setNotice({ text: ui(L, "notHeard"), tone: "warn" });
        else if (e.kind === "offline") setNotice({ text: ui(L, "offline"), tone: "warn" });
      } else if (e instanceof HttpError) {
        setNotice({ text: ui(L, e.status === 413 ? "tooLong" : e.status === 429 ? "slowDown" : "serviceDown"), tone: "warn" });
      } else {
        setNotice({ text: ui(L, e instanceof NetError && offline() ? "offline" : "serviceDown"), tone: "warn" });
      }
      if (e instanceof NetError || (e instanceof MicError && e.kind === "offline")) typedRef.current?.focus();
      setPhase("ready");
    } finally {
      if (my === C.epoch) {
        C.listening = false;
        C.stopListen = null;
        C.cancelListen = null;
        setInterim("");
        setLevel(0);
      }
    }
  };

  // --------------------------------------------------------------------------------- passbook

  const givePassbook = (pb: Passbook) => {
    const C = R.current;
    const r = C.res;
    if (!r) return;
    cancelSpeech();
    C.cancelListen?.();
    setNotice(null);
    push([{ who: "family", kind: "passbook", pb, lang: r.state.lang }]);
    const next = withPassbook(r.state, pb, { today: C.today });
    apply(next);
    void after(next, C.epoch);
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const C = R.current;
    const my = C.epoch;
    const L = C.lang;
    if (!C.config.vision) {
      setNotice({ text: ui(L, "visionOff"), tone: "warn" });
      return;
    }
    if (offline()) {
      setNotice({ text: ui(L, "photoOffline"), tone: "warn" });
      return;
    }
    cancelSpeech();
    C.cancelListen?.();
    setPhase("reading");
    try {
      const img = await shrinkImage(file);
      const fd = new FormData();
      fd.append("image", img, "passbook.jpg");
      const resp = await request(withBase("/api/passbook"), { method: "POST", body: fd }, { timeoutMs: 65_000 });
      if (my !== C.epoch) return;
      if (!resp.ok) {
        const key = resp.status === 413 ? "photoTooBig" : resp.status === 415 || resp.status === 422 ? "photoUnreadable" : resp.status === 503 ? "visionOff" : resp.status === 429 ? "slowDown" : "serviceDown";
        setNotice({ text: ui(L, key), tone: "warn" });
        setPhase("ready");
        return;
      }
      const { passbook } = (await resp.json()) as { passbook: Passbook };
      givePassbook(passbook);
    } catch (e) {
      if (my !== C.epoch) return;
      setNotice({ text: ui(L, e instanceof NetError && offline() ? "photoOffline" : "serviceDown"), tone: "warn" });
      setPhase("ready");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  // ------------------------------------------------------------------------------ start / stop

  const resetConversation = () => {
    const C = R.current;
    clearSession(RESUME_KEY);
    C.epoch++;
    cancelSpeech();
    C.cancelListen?.();
    C.listening = false;
    C.toldNoVoice = false;
    C.tally = { spoken: 0, typed: 0, tapped: 0, startedAt: 0 };
    C.res = null;
    setRes(null);
    setMsgs([]);
    setInterim("");
    setLevel(0);
    setNotice(null);
    setPinned(null);
    setFootnoteOn(false);
    setPage({ PMSBY: 0, PMJJBY: 0 });
    setPaused(false);
    setFast(false);
    setShowForm(false);
    setTyped("");
    return C.epoch;
  };

  const startLive = () => {
    setConsentOpen(false);
    unlockAudio();
    const my = resetConversation();
    R.current.tally.startedAt = Date.now();
    setToday(localToday());
    setMode({ kind: "live" });
    setEngineNote("");
    const r = start(R.current.lang);
    apply(r);
    micRef.current?.focus();
    void after(r, my);
  };

  const startDemo = async (p: Persona) => {
    unlockAudio();
    const my = resetConversation();
    const C = R.current;
    const alive = () => my === C.epoch;
    setToday(DEMO_TODAY);
    setLang(p.lang);
    setMode({ kind: "demo", persona: p });
    let r = start(p.lang);
    apply(r);
    await speak(r, my);
    for (const line of p.lines) {
      while (C.paused && alive()) await sleep(150);
      if (!alive()) return;
      if (line === "<passbook>") {
        setPhase("reading");
        await sleep(C.fast ? 300 : 1700);
        if (!alive()) return;
        push([{ who: "family", kind: "passbook", pb: p.passbook!, lang: p.lang }]);
        r = withPassbook(r.state, p.passbook!, { today: C.today });
      } else {
        setPhase("family");
        const words = line.split(/\s+/);
        for (let i = 1; i <= words.length; i++) {
          if (!alive()) return;
          setInterim(words.slice(0, i).join(" "));
          await sleep(C.fast ? 25 : 150);
        }
        await sleep(C.fast ? 60 : 380);
        if (!alive()) return;
        setInterim("");
        push([{ who: "family", kind: "text", text: line, lang: p.lang }]);
        r = turn(r.state, line, { today: C.today });
      }
      apply(r);
      await speak(r, my);
    }
    if (!alive()) return;
    setPhase("over");
    setNotice({ text: ui(C.lang, "demoOver"), tone: "info" });
  };

  const stopDemo = () => {
    resetConversation();
    setMode(null);
    setPhase("landing");
    setToday(localToday());
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const erase = () => {
    resetConversation();
    clearVoiceCache();
    setMode(null);
    setPhase("landing");
    setToday(localToday());
    setNotice({ text: ui(R.current.lang, "forgetDone"), tone: "info" });
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const changeLang = (L: Lang) => {
    const C = R.current;
    if (C.mode?.kind === "demo" && phase !== "over") return;
    if (L === C.lang) return;
    setLang(L);
    const r = C.res;
    if (C.mode?.kind === "live" && r && r.state.step !== "done" && r.state.step !== "ended") {
      cancelSpeech();
      C.cancelListen?.();
      const next = switchLanguage(r.state, L, { today: C.today });
      apply(next);
      void after(next, C.epoch);
    }
  };

  const micPress = () => {
    unlockAudio();
    if (phase === "listening") {
      R.current.stopListen?.();
      return;
    }
    if (phase === "thinking" || phase === "reading") return;
    void listen();
  };

  const hearAgain = () => {
    const r = R.current.res;
    if (!r) return;
    cancelSpeech();
    R.current.cancelListen?.();
    void after(r, R.current.epoch);
  };

  // -------------------------------------------------------------------------------- derived view

  const st = res?.state ?? null;
  const assessment = useMemo(() => (st ? currentAssessment(st, today) : null), [st, today]);
  const autoScheme: Scheme = st?.verdictGiven && st.forms.length ? st.forms[0] : st?.claim.cause === "illness" || st?.claim.cause === "suicide" ? "PMJJBY" : "PMSBY";
  const scheme = pinned ?? autoScheme;
  const values = useMemo(() => (st && assessment ? formValues(scheme, st.claim, st.passbook, assessment, today) : {}), [st, assessment, scheme, today]);
  const focus: FieldId | null = res?.focus && FORM_MAP[scheme][res.focus] ? res.focus : null;
  const filledCount = (Object.keys(FORM_MAP[scheme]) as FieldId[]).filter((id) => values[id]).length;

  // The snakebite / fall-from-tree footnote, once the claim reaches the papers.
  const footnote = footnoteOn && st && assessment ? footnoteToShow(st, assessment) : null;
  const highlight =
    footnote && footnote.scheme === scheme
      ? { ...footnote.box, label: ui(lang, "footnoteLabel"), note: ui(lang, "footnoteNote").replace("{ref}", footnote.box.ref) }
      : null;

  // Turn to the page of the field being asked about (or the marked footnote), once per turn; the family
  // can still flip pages.
  const focusPage = highlight ? highlight.page : focus ? FORM_MAP[scheme][focus]!.page : null;
  useEffect(() => {
    if (focusPage == null) return;
    setPage((p) => (p[scheme] === focusPage ? p : { ...p, [scheme]: focusPage }));
  }, [focusPage, scheme, res]);

  const brief = useMemo(() => (st && assessment && st.step === "done" ? buildBrief(st, assessment) : null), [st, assessment]);

  const possible = assessment ? assessment.decisions.filter((d) => d.verdict === "eligible" || d.verdict === "check_with_bank" || d.verdict === "need_info").reduce((s, d) => s + d.amount, 0) : 0;
  const stamp: Stamp | null =
    st?.verdictGiven && assessment
      ? {
          title: STAMP_LINE[assessment.headline][lang],
          amount: assessment.totalLikely ? rupees(assessment.totalLikely) : possible && assessment.headline !== "do_not_travel" ? rupees(possible) : null,
          sub: `${ui(lang, "stampTag")} · ${formatIndian(today)}`,
          tone: assessment.headline === "go_to_bank" ? "go" : assessment.headline === "do_not_travel" ? "stop" : "ask",
        }
      : null;
  const filing = st?.verdictGiven ? st.forms.includes(scheme) : null;

  const stage = st ? (st.step === "done" ? 5 : STAGE[st.step]) : -1;
  const expect = res?.expect ?? "none";
  const isLive = mode?.kind === "live";
  const isDemo = mode?.kind === "demo";
  const lastAasra = [...msgs].reverse().find((m) => m.who === "aasra" && m.kind === "text")?.id;
  const engine = config.stt && !R.current.sttBroken ? (config.stt === "wispr" ? "Wispr Flow" : "Sarvam saaras:v4") : engineNote || (typeof window !== "undefined" && canRecogniseInBrowser() ? ui(lang, "engineBrowser") : ui(lang, "engineTyped"));

  const micLabel =
    phase === "listening" ? ui(lang, "micListening") : phase === "thinking" ? ui(lang, "micThinking") : phase === "speaking" ? ui(lang, "micSpeaking") : phase === "reading" ? ui(lang, "readingPassbook") : ui(lang, "micIdle");

  // ------------------------------------------------------------------------------------- render

  const renderMsg = (m: Msg) => {
    switch (m.kind) {
      case "text":
        return (
          <div key={m.id} className={`msg ${m.who}${m.id === lastAasra ? " latest" : ""}`} lang={m.lang}>
            <span className="who">{m.who === "aasra" ? UI.aasra[m.lang] : UI.you[m.lang]}</span>
            <p>{m.text}</p>
          </div>
        );
      case "passbook":
        return (
          <div key={m.id} className="msg family card-wrap" lang={m.lang}>
            <span className="who">{UI.you[m.lang]}</span>
            <PassbookCard pb={m.pb} lang={m.lang} />
          </div>
        );
      case "verdict":
        return (
          <div key={m.id} className="msg aasra card-wrap" lang={m.lang}>
            <VerdictCard a={m.a} lang={m.lang} forms={m.forms} state={m.state} />
          </div>
        );
      case "papers":
        return st && assessment ? (
          <div key={m.id} className="msg aasra card-wrap" lang={m.lang}>
            <PapersCard state={st} a={assessment} lang={m.lang} today={today} onDownload={(s) => downloadPacket(s, st, today)} />
          </div>
        ) : null;
      case "helpline":
        return (
          <div key={m.id} className="msg aasra card-wrap" lang={m.lang}>
            <HelplineCard line={m.line} state={m.state} lang={m.lang} />
          </div>
        );
      case "tally":
        return (
          <p key={m.id} className="msg tally" lang={m.lang}>
            {tallyLine(m.lang, m.spoken, m.typed, m.tapped, m.ms)}
          </p>
        );
      case "brief":
        return brief ? (
          <div key={m.id} className="msg aasra card-wrap" lang={m.lang}>
            <BriefCard
              brief={brief}
              lang={m.lang}
              playing={briefPlaying}
              onListen={() => void listenBrief()}
              onStop={cancelSpeech}
              onShowFootnote={brief.footnote ? showFootnote : undefined}
            />
          </div>
        ) : null;
    }
  };

  const pages = highlight && !pagesFor(scheme).includes(highlight.page) ? [...pagesFor(scheme), highlight.page] : pagesFor(scheme);

  return (
    <div className={`app${mode ? " in-talk" : " at-landing"}${showForm ? " show-form" : ""}`}>
      <header className="top">
        <div className="brand">
          <span className="wordmark" lang="hi" aria-label="AasraVaani">
            आसरा<span>वाणी</span>
          </span>
          <span className="brand-sub">{UI.brandSub[lang]}</span>
        </div>
        <div className="top-tools">
          <div className="langs" role="group" aria-label={ui(lang, "language")}>
            {LANGS.map((L) => (
              <button
                key={L}
                type="button"
                lang={L}
                aria-pressed={lang === L}
                disabled={isDemo && phase !== "over" && L !== lang}
                title={isDemo && phase !== "over" ? ui(lang, "langLocked") : undefined}
                onClick={() => changeLang(L)}
              >
                {LANG_NAME[L]}
              </button>
            ))}
          </div>
          <button type="button" className="tool" aria-pressed={big} onClick={() => setBig(!big)}>
            <span aria-hidden="true" className="aa">
              अ<span>A</span>
            </span>
            <span className="tool-label">{ui(lang, "largeText")}</span>
          </button>
          {mode && (
            <button type="button" className="tool erase" onClick={erase}>
              {ui(lang, "forget")}
            </button>
          )}
        </div>
      </header>

      {mode && (
        <ol className="stages" aria-label={ui(lang, "stagesLabel")}>
          {UI.stages[lang].map((s, i) => (
            <li key={i} className={i < stage ? "done" : i === stage ? "now" : undefined} aria-current={i === stage ? "step" : undefined}>
              <span className="n" aria-hidden="true">
                {i < stage ? "✓" : i + 1}
              </span>
              <span className="s">{s}</span>
            </li>
          ))}
        </ol>
      )}

      <main id="main" className="work">
        <section className="talk" aria-label={mode ? UI.aasra[lang] : undefined}>
          {!mode ? (
            <div className="hero">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative crop of the government form, mobile only */}
              <img className="hero-paper" src={withBase("/forms/pmsby-1.png")} alt="" aria-hidden="true" />
              <h1 ref={headingRef} tabIndex={-1}>
                {UI.heroTitle[lang]}
              </h1>
              <p className="lede">{UI.heroBody[lang]}</p>
              {notice && (
                <p className="notice info" role="status">
                  {notice.text}
                </p>
              )}
              <div className="start-row">
                <button type="button" className="start" onClick={() => setConsentOpen(true)}>
                  <MicIcon />
                  <span>{UI.startTalking[lang]}</span>
                </button>
                <figure className="phone-try">
                  <img src={withBase("/try-on-phone.svg")} width={96} height={96} alt={UI.phoneQrAlt[lang]} />
                  <figcaption>
                    <strong>{UI.phoneTitle[lang]}</strong>
                    <span>{UI.phoneHint[lang]}</span>
                    <span className="phone-url">monisha-max.github.io/aasravaani</span>
                  </figcaption>
                </figure>
              </div>
              <HeroPassbook lang={lang} />
              <p className="schemes">{UI.schemesLine[lang]}</p>

              <h2 className="watch-h">{UI.watchTitle[lang]}</h2>
              <ul className="personas">
                {PERSONAS.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => void startDemo(p)}>
                      <span className="p-lang" lang={p.lang}>
                        {LANG_NAME[p.lang]}
                      </span>
                      <span className="p-title">{p.title[lang]}</span>
                      <span className="p-blurb">{p.blurb[lang]}</span>
                      <span className="p-go" aria-hidden="true">
                        {UI.watch[lang]} →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="fine">{UI.demoNote[lang]}</p>
              <a className="chat-link" href={withBase("/chat")}>
                <span className="chat-link-title">{UI.chatLinkTitle[lang]}</span>
                <span className="chat-link-body">{UI.chatLinkBody[lang]}</span>
                <span className="p-go" aria-hidden="true">
                  {UI.chatLinkGo[lang]} →
                </span>
              </a>
            </div>
          ) : (
            <>
              <div className="log" ref={logRef} role="log" aria-live="polite" aria-relevant="additions" aria-label={UI.aasra[lang]}>
                {msgs.map(renderMsg)}
                {phase === "family" && interim && (
                  <div className="msg family is-speaking" lang={lang} aria-hidden="true">
                    <span className="who">{UI.you[lang]}</span>
                    <p>
                      {interim}
                      <span className="caret" />
                    </p>
                  </div>
                )}
                {phase === "reading" && (
                  <div className="msg family is-reading" aria-live="polite">
                    <span className="who">{UI.you[lang]}</span>
                    <p>{UI.readingPassbook[lang]}</p>
                  </div>
                )}
              </div>

              <div className="dock" ref={dockRef}>
                {notice && (
                  <p className={`notice ${notice.tone}`} role={notice.tone === "warn" ? "alert" : "status"}>
                    {notice.text}
                  </p>
                )}

                {isDemo ? (
                  <div className="demo-bar">
                    <span className="demo-tag">
                      <span className={`dot${phase === "over" || paused ? "" : " on"}`} aria-hidden="true" />
                      {UI.demoPlaying[lang]}: {mode.persona.title[lang]}
                    </span>
                    <div className="demo-ctl">
                      {phase !== "over" && (
                        <>
                          <button type="button" className="btn" onClick={() => setPaused(!paused)} aria-pressed={paused}>
                            {paused ? UI.demoResume[lang] : UI.demoPause[lang]}
                          </button>
                          <button type="button" className="btn" onClick={() => setFast(!fast)} aria-pressed={fast}>
                            {UI.demoFast[lang]}
                          </button>
                        </>
                      )}
                      <button type="button" className="btn" onClick={stopDemo}>
                        {UI.demoStop[lang]}
                      </button>
                      {phase === "over" && (
                        <button type="button" className="btn btn-ink" onClick={() => setConsentOpen(true)}>
                          <MicIcon small />
                          {UI.startTalking[lang]}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    {isLive && expect === "passbook" && phase !== "reading" && (
                      <div className="pb-actions">
                        <label className="btn btn-ink file">
                          <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={(e) => void onPhoto(e.target.files?.[0])} />
                          <CameraIcon />
                          {UI.takePhoto[lang]}
                        </label>
                        <button type="button" className="btn" onClick={() => givePassbook(EXAMPLE_PASSBOOK[lang])}>
                          {UI.demoPassbook[lang]}
                        </button>
                        <button type="button" className="btn" onClick={() => answer(UI.noPassbook[lang], null, "tapped")}>
                          {UI.noPassbook[lang]}
                        </button>
                      </div>
                    )}

                    <div className="dock-row">
                      <button
                        ref={micRef}
                        type="button"
                        className={`mic is-${phase}`}
                        onClick={micPress}
                        aria-label={micLabel}
                        aria-busy={phase === "thinking" || phase === "reading"}
                        style={{ ["--lvl" as string]: level.toFixed(3) }}
                      >
                        <span className="mic-ring" aria-hidden="true" />
                        {phase === "speaking" ? <Bars /> : <MicIcon />}
                      </button>
                      <div className="dock-side">
                        <p className="status" aria-hidden="true">
                          {interim || micLabel}
                        </p>
                        <div className="chips">
                          {expect === "yesno" && (
                            <>
                              <button type="button" className="chip" onClick={() => answer(UI.yes[lang], null, "tapped")}>
                                {UI.yes[lang]}
                              </button>
                              <button type="button" className="chip" onClick={() => answer(UI.no[lang], null, "tapped")}>
                                {UI.no[lang]}
                              </button>
                            </>
                          )}
                          {(expect === "speech" || expect === "digits") && (
                            <button type="button" className="chip" onClick={() => answer(DONT_KNOW[lang], null, "tapped")}>
                              {UI.dontKnow[lang]}
                            </button>
                          )}
                          <button type="button" className="chip ghost" onClick={hearAgain}>
                            {UI.hearAgain[lang]}
                          </button>
                        </div>
                      </div>
                    </div>

                    <form
                      className="typed"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!typed.trim()) return;
                        R.current.cancelListen?.();
                        answer(typed, null, "typed");
                        setTyped("");
                      }}
                    >
                      <label htmlFor="typed" className="sr-only">
                        {UI.typeHere[lang]}
                      </label>
                      <input
                        id="typed"
                        ref={typedRef}
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        placeholder={UI.typeHere[lang]}
                        autoComplete="off"
                        inputMode={expect === "digits" ? "numeric" : "text"}
                        lang={lang}
                      />
                      <button type="submit" className="btn">
                        {UI.send[lang]}
                      </button>
                    </form>
                  </>
                )}

                <div className="dock-opts">
                  <label className="switch">
                    <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} />
                    <span>{voiceOn ? UI.voiceOn[lang] : UI.voiceOff[lang]}</span>
                  </label>
                  {isLive && (
                    <label className="switch">
                      <input type="checkbox" checked={handsFree} onChange={(e) => setHandsFree(e.target.checked)} />
                      <span>{UI.handsFree[lang]}</span>
                    </label>
                  )}
                  <span className="engine">
                    {UI.engine[lang]}: <span lang="en">{isDemo ? UI.engineDemo[lang] : engine}</span>
                  </span>
                  <button type="button" className="show-form-btn" onClick={() => setShowForm(true)}>
                    {UI.formView[lang]} · {filledCount} {UI.filledCount[lang]}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="form-pane" aria-label={UI.formLabel[lang]} tabIndex={-1}>
          <div className="pane-bar">
            <div className="scheme-tabs" role="group" aria-label={UI.formLabel[lang]}>
              {SCHEMES.map((s) => (
                <button key={s} type="button" aria-pressed={scheme === s} onClick={() => setPinned(s)} className={st?.verdictGiven && !st.forms.includes(s) ? "muted-tab" : undefined}>
                  <span className="tab-name">{SCHEME_UI[s][lang]}</span>
                  <span className="tab-code">{s}</span>
                </button>
              ))}
            </div>
            <div className="pages" role="group" aria-label={UI.page[lang]}>
              {pages.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={page[scheme] === p}
                  aria-label={`${UI.page[lang]} ${p + 1}${highlight?.page === p ? `, ${highlight.label}` : ""}`}
                  className={highlight?.page === p ? "has-fn" : undefined}
                  onClick={() => setPage({ ...page, [scheme]: p })}
                >
                  {p + 1}
                </button>
              ))}
            </div>
            <button type="button" className="tool" aria-pressed={listView} onClick={() => setListView(!listView)}>
              {listView ? UI.formView[lang] : UI.listView[lang]}
            </button>
            <button type="button" className="tool close-form" onClick={() => setShowForm(false)}>
              ✕<span className="sr-only">{UI.formView[lang]}</span>
            </button>
          </div>
          <FormSheet scheme={scheme} values={values} focus={focus} page={page[scheme]} stamp={stamp} filing={filing} lang={lang} listView={listView} highlight={highlight} />
          <p className="ink-note">
            <span className="ink-dot" aria-hidden="true" />
            {UI.inkNote[lang]}
            {mode && (
              <span className="count">
                {" "}
                {filledCount}/{Object.keys(FORM_MAP[scheme]).length} {UI.filledCount[lang]}
              </span>
            )}
          </p>
        </section>
      </main>

      {/* Outside .work on purpose: the sticky form pane stays pinned until the end of .work, so anything
          inside it would scroll under the pane. */}
      {!mode && <FieldTest />}
      {!mode && <Behind stt={config.stt} />}

      <dialog ref={dialogRef} className="consent" aria-labelledby="consent-h" onClose={() => setConsentOpen(false)} onCancel={() => setConsentOpen(false)}>
        <h2 id="consent-h">{UI.consentTitle[lang]}</h2>
        <ul>
          <li>{UI.consentKeep[lang]}</li>
          <li>{UI.consentNoAadhaar[lang]}</li>
          <li>{UI.notBankDecision[lang]}</li>
        </ul>
        <div className="consent-actions">
          <button type="button" className="btn btn-ink" onClick={startLive} autoFocus>
            <MicIcon small />
            {UI.consentOk[lang]}
          </button>
          <button type="button" className="btn" onClick={() => setConsentOpen(false)}>
            {UI.consentCancel[lang]}
          </button>
        </div>
      </dialog>
    </div>
  );
}

/** The landing's thesis: two small May debits in an ordinary passbook are the family's cover. */
function HeroPassbook({ lang }: { lang: Lang }) {
  const pb = PASSBOOK_RAMESH;
  const rows = pb.txns.filter((t) => t.date >= "2026-05-04" && t.date <= "2026-06-30");
  const premium = new Set(detectPremiumDebits(pb).map((d) => d.txn));
  const money = (n: number | null | undefined) => (n ? n.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : "");
  return (
    <figure className="hero-pb">
      <figcaption className="hero-pb-title">{UI.heroPassbookTitle[lang]}</figcaption>
      <div className="hero-pb-page">
        <table lang="en">
          <caption className="sr-only">{UI.heroPassbookFine[lang]}</caption>
          <tbody>
            {rows.map((t, i) => {
              const p = premium.has(t);
              return (
                <tr key={i} className={p ? "is-premium" : undefined} style={{ ["--i" as string]: i }}>
                  <td>{formatIndian(t.date).replace(/\//g, "-")}</td>
                  <td>
                    <span className={p ? "circled" : undefined}>{t.narration}</span>
                  </td>
                  <td className="num">{t.debit ? <span className={p ? "circled" : undefined}>{money(t.debit)}</span> : ""}</td>
                  <td className="num">{money(t.credit)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="hero-pb-note">
          <span aria-hidden="true" className="brace" />
          {UI.heroPassbookNote[lang]}
        </p>
      </div>
      <span className="hero-pb-fine">{UI.heroPassbookFine[lang]}</span>
    </figure>
  );
}

function MicIcon({ small }: { small?: boolean }) {
  const s = small ? 20 : 30;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={s} height={s} className="mic-icon">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function Bars() {
  return (
    <span className="bars" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
