"use client";
/**
 * Aasra as a chat: the conversation a family would have with a WhatsApp number, run in the browser.
 * It is labelled as a preview on screen. Nothing here talks to WhatsApp; the only link to it is the
 * family's own "forward" button (wa.me), which opens WhatsApp with a message they choose to send.
 *
 * The engine (src/lib/chat.ts) is pure. This component moves words in and out of it: voice notes,
 * typing, chips and passbook photos in; bubbles, cards and Aasra's voice out. Every async step checks
 * `epoch` before it touches state, so a new chat or an example cancels whatever was in flight.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./Chat.module.css";
import { HelplineCard, PapersCard, VerdictCard } from "./Cards";
import { downloadJoinForm, downloadPacket, downloadRenewalReminder, localToday, shrinkImage, sleep } from "./media";
import { canRecogniseInBrowser, canRecord, MicError, recogniseInBrowser, speakFromServer, speakInBrowser, startRecording, stopSpeaking, unlockAudio } from "./voice";
import { withBase } from "@/lib/base";
import { NetError, offline, request } from "@/lib/net";
import { clearSession, loadSession, looksLikeConversation, saveSession } from "@/lib/resume";
import { chatPassbook, chatStart, chatSwitchLanguage, chatTurn, type ChatCard, type ChatResult, type ChatState, type CoverSummary, type LedgerRow, type QuickReply, type SchemeCover } from "@/lib/chat";
import { CHAT_DEMOS, examplePassbook, type ChatDemo } from "@/lib/chat-demo";
import { chatUi, KIND, KYC_SPOKEN, ROLE_SPOKEN, shareText, type ChatUiKey } from "@/lib/chat-copy";
import { currentAssessment, type DialogueState } from "@/lib/dialogue";
import { formatSpoken, type ISODate } from "@/lib/dates";
import { addressText } from "@/lib/joinvalues";
import { isCoverOn, rupees, type Assessment } from "@/lib/rules";
import { LANGS, type ClaimData, type JoinData, type Lang, type Passbook, type Scheme } from "@/lib/types";
import { LANG_NAME, ui, UI } from "@/lib/ui-copy";

interface Config {
  stt: "wispr" | "sarvam" | null;
  tts: "sarvam" | null;
  hints: boolean;
  vision: boolean;
}
const NO_CONFIG: Config = { stt: null, tts: null, hints: false, vision: false };

/** The example chats were written against this date: PMJJBY joined in December costs ₹228. */
const DEMO_TODAY: ISODate = "2026-12-09";

type Topic = "check" | "join" | "claim";

type Msg =
  | { id: number; at: string; who: "aasra"; kind: "text"; text: string; speech: string; lang: Lang }
  | { id: number; at: string; who: "family"; kind: "text"; text: string; lang: Lang; voiceMs: number | null }
  | { id: number; at: string; who: "family"; kind: "photo"; pb: Passbook; src: string | null; lang: Lang }
  | { id: number; at: string; who: "aasra"; kind: "card"; card: ChatCard; today: ISODate; lang: Lang }
  | { id: number; at: string; who: "aasra"; kind: "verdict"; a: Assessment; forms: Scheme[]; lang: Lang; state: string | null }
  | { id: number; at: string; who: "aasra"; kind: "papers"; claim: DialogueState; today: ISODate; lang: Lang }
  | { id: number; at: string; who: "aasra"; kind: "helpline"; line: "tollfree" | "telemanas"; state: string | null; lang: Lang };
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id" | "at"> : never) : never;
type Line = { id: number; speech: string };

type Phase = "idle" | "typing" | "reading" | "speaking" | "listening" | "thinking" | "family" | "over";
type Mode = { kind: "live" } | { kind: "demo"; demo: ChatDemo };
type Notice = { text: string; tone: "info" | "warn" } | null;

/** A live chat, kept in this tab so a reload (or the phone dropping the page) does not lose it. See resume.ts. */
const RESUME_KEY = "aasra:chat";
interface Snapshot {
  lang: Lang;
  today: ISODate;
  res: ChatResult;
  msgs: Msg[];
  nextId: number;
}
function isSnapshot(d: unknown): d is Snapshot {
  return looksLikeConversation(d, LANGS) && typeof (d as unknown as Partial<Snapshot>).today === "string";
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`http ${status}`);
  }
}

function readMs(parts: string[]) {
  return Math.max(1400, Math.min(9000, parts.join(" ").length * 48));
}

/** How long a voice note of these words would run: about 2.5 words a second, plus a breath. */
function voiceMsOf(text: string) {
  return 700 + text.split(/\s+/).length * 400;
}

const clock = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const cap = (lang: Lang, s: string) => (lang === "en" ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const group = (digits: string, n = 4) => digits.replace(new RegExp(`(\\d{${n}})(?=\\d)`, "g"), "$1 ");
const mobileText = (m: string) => (m.length === 10 ? `${m.slice(0, 5)} ${m.slice(5)}` : m);
const topicOf = (s: ChatState): Topic => (s.step === "claim" ? "claim" : s.step === "joinDone" ? "join" : "check");

export default function Chat() {
  const [lang, setLangState] = useState<Lang>("hi");
  const [config, setConfig] = useState<Config>(NO_CONFIG);
  const [mode, setModeState] = useState<Mode>({ kind: "live" });
  const [res, setRes] = useState<ChatResult | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [interim, setInterim] = useState("");
  const [level, setLevel] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [voiceOn, setVoiceOnState] = useState(true);
  const [fast, setFastState] = useState(false);
  const [typed, setTyped] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const R = useRef({
    epoch: 0,
    nextId: 1,
    res: null as ChatResult | null,
    config: NO_CONFIG,
    voiceOn: true,
    fast: false,
    today: localToday(),
    mode: { kind: "live" } as Mode,
    lang: "hi" as Lang,
    sttBroken: false,
    listening: false,
    toldNoVoice: false,
    urls: [] as string[],
    speakAbort: null as AbortController | null,
    stopListen: null as null | (() => void),
    cancelListen: null as null | (() => void),
  });

  const logRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  // ------------------------------------------------------------------------- state + ref setters

  const setLang = (l: Lang) => {
    R.current.lang = l;
    setLangState(l);
  };
  const setMode = (m: Mode) => {
    R.current.mode = m;
    setModeState(m);
  };
  const setVoiceOn = (v: boolean) => {
    R.current.voiceOn = v;
    setVoiceOnState(v);
    if (!v) cancelSpeech();
  };
  const setFast = (v: boolean) => {
    R.current.fast = v;
    setFastState(v);
    if (v) cancelSpeech();
  };

  // ------------------------------------------------------------------------------------ effects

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
    // Back from the camera, or a reload: pick the chat up where it was. Otherwise the greeting is
    // added after mount (it carries the time of day). Neither is spoken: a browser only plays sound
    // after the person has touched the page.
    const saved = loadSession(RESUME_KEY, isSnapshot);
    if (saved) resume(saved);
    else newChat(R.current.lang, false);
    const C = R.current;
    return () => {
      live = false;
      C.epoch++;
      C.speakAbort?.abort();
      C.cancelListen?.();
      stopSpeaking();
      for (const u of C.urls) URL.revokeObjectURL(u);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Only a live chat the person has started answering is kept; examples never are. A photo's
  // preview is a local object URL that does not outlive the page, so it is not kept either.
  useEffect(() => {
    if (mode.kind !== "live" || !res || !msgs.some((m) => m.who === "family")) return;
    const kept = msgs.map((m) => (m.kind === "photo" ? { ...m, src: null } : m));
    saveSession<Snapshot>(RESUME_KEY, { lang, today: R.current.today, res, msgs: kept, nextId: R.current.nextId });
  }, [mode, res, msgs, lang]);

  // Keep the newest bubble in view; the dock changes height (chips, notices) without changing `msgs`.
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const toEnd = (smooth: boolean) => el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
    toEnd(true);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => toEnd(false));
    ro.observe(el);
    if (dockRef.current) ro.observe(dockRef.current);
    return () => ro.disconnect();
  }, [msgs, interim, phase, notice]);

  useEffect(() => {
    const d = sheetRef.current;
    if (!d) return;
    if (sheetOpen && !d.open) d.showModal();
    if (!sheetOpen && d.open) d.close();
  }, [sheetOpen]);

  // ------------------------------------------------------------------------------------- engine

  const engineOf = (): "server" | "browser" | "typed" => {
    const C = R.current;
    if (C.config.stt && !C.sttBroken && canRecord()) return "server";
    if (canRecogniseInBrowser()) return "browser";
    return "typed";
  };

  const push = (items: NewMsg[]): Msg[] => {
    if (!items.length) return [];
    const at = clock();
    const withIds = items.map((m) => ({ ...m, id: R.current.nextId++, at }) as Msg);
    setMsgs((prev) => [...prev, ...withIds]);
    return withIds;
  };

  /**
   * Turns one engine result into bubbles. The passbook ledger follows the first line ("here is what
   * your passbook says"); other cards sit before the closing question, so the question stays last;
   * the forward card goes at the very end.
   */
  const apply = (r: ChatResult): Line[] => {
    const C = R.current;
    C.res = r;
    setRes(r);
    const L = r.state.lang;
    // A language asked for by voice ("switch to English") changes the screen and the listening too.
    if (L !== C.lang) setLang(L);
    const today = C.today;
    const out: NewMsg[] = [];
    r.say.forEach((u, i) => {
      out.push({ who: "aasra", kind: "text", text: u.text, speech: u.speech, lang: L });
      // A helpline goes right under the line that said it.
      for (const card of r.cards) if (card.kind === "helpline" && card.after === i + 1) out.push({ who: "aasra", kind: "helpline", line: card.line, state: card.state, lang: L });
    });
    let tail = r.expect !== "none" && out.length > 1 ? out.length - 1 : out.length;
    const put = (m: NewMsg, at: number) => {
      out.splice(at, 0, m);
      if (at <= tail) tail++;
    };
    for (const card of r.cards) {
      if (card.kind === "helpline") continue;
      const m: NewMsg = { who: "aasra", kind: "card", card, today, lang: L };
      if (card.kind === "ledger") put(m, Math.min(1, out.length));
      else if (card.kind === "share") out.push(m);
      else put(m, tail);
    }
    if (r.claim) {
      for (const e of r.claim.events) if (e.type === "verdict") put({ who: "aasra", kind: "verdict", a: e.assessment, forms: e.forms, lang: L, state: r.claim.state.claim.state }, tail);
      // A fact corrected after the papers were shown: show them again, as they now are.
      if (r.claim.events.some((e) => e.type === "done" || e.type === "updated")) out.push({ who: "aasra", kind: "papers", claim: r.claim.state, today, lang: L });
    }
    return push(out).flatMap((m) => (m.who === "aasra" && m.kind === "text" ? [{ id: m.id, speech: m.speech }] : []));
  };

  const cancelSpeech = () => {
    R.current.speakAbort?.abort();
    R.current.speakAbort = null;
    stopSpeaking();
    setSpeaking(null);
  };

  /** Speaks bubbles in order, marking the one being read. Server voice first, else the browser's. */
  const speak = async (lines: Line[], lang: Lang, my: number) => {
    const C = R.current;
    const parts = lines.filter((l) => l.speech.trim());
    if (!parts.length) return;
    const demo = C.mode.kind === "demo";
    if (!C.voiceOn || C.fast) {
      if (demo) await sleep(C.fast ? 450 : readMs(parts.map((p) => p.speech)));
      return;
    }
    const ac = new AbortController();
    C.speakAbort = ac;
    setPhase("speaking");
    const mark = (i: number) => {
      if (my === C.epoch && !ac.signal.aborted) setSpeaking(parts[i]?.id ?? null);
    };
    try {
      let served = false;
      if (C.config.tts) {
        try {
          await speakFromServer(
            parts.map((p) => p.speech),
            lang,
            ac.signal,
            mark,
          );
          served = true;
        } catch {
          served = false;
        }
      }
      if (!served && !ac.signal.aborted && my === C.epoch) {
        for (let i = 0; i < parts.length; i++) {
          if (ac.signal.aborted || my !== C.epoch) break;
          mark(i);
          const how = await speakInBrowser(parts[i].speech, lang, ac.signal);
          if (how !== "spoke") {
            // No voice came out. Say so once, so nobody waits for a sound that will not come; the
            // bubbles carry the turn. In an example, hold for as long as the lines would have taken.
            if (!C.toldNoVoice && my === C.epoch) {
              C.toldNoVoice = true;
              setNotice({ text: ui(lang, how === "no-voice" ? "noVoiceLang" : "noVoice"), tone: "info" });
            }
            if (demo) await sleep(readMs(parts.slice(i).map((p) => p.speech)), ac.signal);
            break;
          }
        }
      }
    } finally {
      if (C.speakAbort === ac) C.speakAbort = null;
      if (my === C.epoch) setSpeaking(null);
    }
  };

  /** Aasra's side of a turn: a moment of "typing", the bubbles, then her voice. */
  const reply = async (next: ChatResult, my: number, busy: "typing" | "reading" = "typing") => {
    const C = R.current;
    C.res = next;
    setPhase(busy);
    await sleep(C.fast ? 120 : busy === "reading" ? 1100 : 520);
    if (my !== C.epoch) return;
    const lines = apply(next);
    await speak(lines, next.state.lang, my);
    if (my === C.epoch && C.mode.kind === "live") setPhase("idle");
  };

  /** The family's side: `shown` is what their bubble says, `text` what the engine hears. */
  const send = (text: string, shown: string, voiceMs: number | null, hints: Partial<ClaimData> | null = null) => {
    const C = R.current;
    const r = C.res;
    if (!r || !text.trim()) return;
    unlockAudio();
    cancelSpeech();
    setNotice(null);
    push([{ who: "family", kind: "text", text: shown.trim(), lang: r.state.lang, voiceMs }]);
    // Language-model slot hints only mean something to the claim dialogue.
    const next = chatTurn(r.state, text.trim(), { today: C.today, hints: r.state.step === "claim" ? hints : null });
    void reply(next, C.epoch);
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
      inputRef.current?.focus();
      return;
    }
    if (engine === "server" && offline()) {
      setNotice({ text: ui(C.lang, "offline"), tone: "warn" });
      inputRef.current?.focus();
      return;
    }
    C.listening = true;
    setNotice(null);
    setInterim("");
    setPhase("listening");
    const t0 = performance.now();
    try {
      let text = "";
      let hints: Partial<ClaimData> | null = null;
      let ms = 0;
      if (engine === "server") {
        const rec = startRecording((v) => setLevel(v));
        C.stopListen = rec.stop;
        C.cancelListen = rec.cancel;
        const audio = await rec.done;
        ms = performance.now() - t0;
        if (my !== C.epoch) return;
        setPhase("thinking");
        const fd = new FormData();
        fd.append("audio", audio, "answer");
        fd.append("lang", r.state.lang);
        fd.append("question", r.say[r.say.length - 1]?.text ?? "");
        fd.append("keyterms", JSON.stringify(r.keyterms));
        fd.append("today", C.today);
        if (C.config.hints && r.state.step === "claim") fd.append("hints", "1");
        const resp = await request(withBase("/api/listen"), { method: "POST", body: fd }, { timeoutMs: 32_000 });
        if (my !== C.epoch) return;
        if (resp.status === 503) {
          // The server lost its key mid-session: carry on with the browser's recogniser or typing.
          C.sttBroken = true;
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
        ms = performance.now() - t0;
      }
      if (my !== C.epoch) return;
      C.listening = false;
      if (!text.trim()) {
        setNotice({ text: ui(C.lang, "notHeard"), tone: "warn" });
        setPhase("idle");
        return;
      }
      send(text, text, ms, hints);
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
      if (e instanceof NetError || (e instanceof MicError && e.kind === "offline")) inputRef.current?.focus();
      setPhase("idle");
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

  // ----------------------------------------------------------------------------------- passbook

  const givePassbook = (pb: Passbook, src: string | null) => {
    const C = R.current;
    const r = C.res;
    if (!r) return;
    unlockAudio();
    cancelSpeech();
    C.cancelListen?.();
    setNotice(null);
    push([{ who: "family", kind: "photo", pb, src, lang: r.state.lang }]);
    void reply(chatPassbook(r.state, pb, { today: C.today }), C.epoch, "reading");
  };

  const pickPhoto = () => {
    if (!R.current.config.vision) {
      setNotice({ text: ui(R.current.lang, "visionOff"), tone: "warn" });
      return;
    }
    if (offline()) {
      setNotice({ text: ui(R.current.lang, "photoOffline"), tone: "warn" });
      return;
    }
    fileRef.current?.click();
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const C = R.current;
    const my = C.epoch;
    const L = C.lang;
    cancelSpeech();
    C.cancelListen?.();
    setNotice(null);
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
        setPhase("idle");
        return;
      }
      const { passbook } = (await resp.json()) as { passbook: Passbook };
      // The bubble shows the shrunk photo from a local object URL (not fetched back from the server);
      // the URL is revoked on a new chat.
      const src = URL.createObjectURL(img);
      C.urls.push(src);
      givePassbook(passbook, src);
    } catch (e) {
      if (my !== C.epoch) return;
      setNotice({ text: ui(L, e instanceof NetError && offline() ? "photoOffline" : "serviceDown"), tone: "warn" });
      setPhase("idle");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  // --------------------------------------------------------------------------------- the chips

  const shareUrl = () => `${window.location.origin}${withBase("/chat")}`;
  const waLink = (topic: Topic) => `https://wa.me/?text=${encodeURIComponent(shareText(R.current.lang, topic, shareUrl()))}`;

  const tapChip = (q: QuickReply) => {
    const r = R.current.res;
    if (!r) return;
    if (q.send === "@photo") return pickPhoto();
    if (q.send === "@example") return givePassbook(examplePassbook(r.state), null);
    if (q.send === "@share") {
      window.open(waLink(topicOf(r.state)), "_blank", "noopener,noreferrer");
      return;
    }
    send(q.send, q.label, null);
  };

  // ------------------------------------------------------------------------------ start / stop

  const reset = () => {
    const C = R.current;
    clearSession(RESUME_KEY);
    C.epoch++;
    cancelSpeech();
    C.cancelListen?.();
    C.listening = false;
    C.toldNoVoice = false;
    C.res = null;
    for (const u of C.urls) URL.revokeObjectURL(u);
    C.urls = [];
    setRes(null);
    setMsgs([]);
    setInterim("");
    setLevel(0);
    setNotice(null);
    setFast(false);
    setTyped("");
    setPhase("idle");
    return C.epoch;
  };

  function newChat(L: Lang, speakIt: boolean) {
    const my = reset();
    const C = R.current;
    C.today = localToday();
    setMode({ kind: "live" });
    setLang(L);
    const lines = apply(chatStart(L));
    if (speakIt) {
      unlockAudio();
      void speak(lines, L, my).then(() => {
        if (my === C.epoch) setPhase("idle");
      });
    }
  }

  function resume(saved: Snapshot) {
    const C = R.current;
    C.nextId = saved.nextId;
    // The day the chat began, not today: premiums and dates already said were worked out against it.
    C.today = saved.today;
    C.res = saved.res;
    setMode({ kind: "live" });
    setLang(saved.lang);
    setRes(saved.res);
    setMsgs(saved.msgs);
    setPhase("idle");
    setNotice({ text: ui(saved.lang, "resumed"), tone: "info" });
  }

  const runDemo = async (d: ChatDemo) => {
    unlockAudio();
    setSheetOpen(false);
    const my = reset();
    const C = R.current;
    const alive = () => my === C.epoch;
    C.today = DEMO_TODAY;
    setLang(d.lang);
    setMode({ kind: "demo", demo: d });
    let r = chatStart(d.lang);
    await speak(apply(r), d.lang, my);
    for (const line of d.lines) {
      if (!alive()) return;
      await sleep(C.fast ? 80 : 420);
      if (!alive()) return;
      if (line === "<passbook>") {
        push([{ who: "family", kind: "photo", pb: d.passbook!, src: null, lang: d.lang }]);
        r = chatPassbook(r.state, d.passbook!, { today: C.today });
        await reply(r, my, "reading");
        continue;
      }
      // The family "records" a voice note: the words appear as they are said.
      setPhase("family");
      const words = line.split(/\s+/);
      for (let i = 1; i <= words.length; i++) {
        if (!alive()) return;
        setInterim(words.slice(0, i).join(" "));
        await sleep(C.fast ? 25 : 170);
      }
      await sleep(C.fast ? 60 : 320);
      if (!alive()) return;
      setInterim("");
      push([{ who: "family", kind: "text", text: line, lang: d.lang, voiceMs: voiceMsOf(line) }]);
      r = chatTurn(r.state, line, { today: C.today });
      await reply(r, my);
    }
    if (!alive()) return;
    setPhase("over");
    setNotice({ text: chatUi(C.lang, "demoOver"), tone: "info" });
  };

  const changeLang = (L: Lang) => {
    const C = R.current;
    if (L === C.lang) return;
    const r = C.res;
    // Before anyone has said anything (or once an example is over), start afresh in the new language.
    if (!r || C.mode.kind === "demo" || !msgs.some((m) => m.who === "family")) return newChat(L, true);
    setLang(L);
    cancelSpeech();
    C.cancelListen?.();
    setNotice(null);
    void reply(chatSwitchLanguage(r.state, L, { today: C.today }), C.epoch);
  };

  const micPress = () => {
    unlockAudio();
    if (phase === "listening") {
      R.current.stopListen?.();
      return;
    }
    if (phase === "thinking" || phase === "reading" || phase === "typing") return;
    void listen();
  };

  const replay = (m: Extract<Msg, { kind: "text"; who: "aasra" }>) => {
    unlockAudio();
    const was = speaking === m.id;
    cancelSpeech();
    R.current.cancelListen?.();
    if (was) {
      setPhase("idle");
      return;
    }
    const my = R.current.epoch;
    void speak([{ id: m.id, speech: m.speech }], m.lang, my).then(() => {
      if (my === R.current.epoch && R.current.mode.kind === "live") setPhase("idle");
    });
  };

  // ----------------------------------------------------------------------------------- render

  const isDemo = mode.kind === "demo";
  const demoRunning = isDemo && phase !== "over";
  const busy = phase === "typing" || phase === "reading" || phase === "thinking";
  const t = (k: ChatUiKey, v?: Record<string, string | number>) => chatUi(lang, k, v);
  const status =
    phase === "typing" ? t("typing") : phase === "reading" ? t("reading") : phase === "speaking" ? t("speaking") : phase === "listening" ? t("listening") : phase === "thinking" ? t("thinking") : t("online");

  const renderMsg = (m: Msg, i: number) => {
    const first = i === 0 || msgs[i - 1].who !== m.who;
    const cls = [styles.b, m.who === "aasra" ? styles.aasra : styles.family, first ? styles.first : ""];
    const who = <span className="sr-only">{m.who === "aasra" ? UI.aasra[m.lang] : UI.you[m.lang]}: </span>;
    switch (m.kind) {
      case "text":
        if (m.who === "aasra") {
          const on = speaking === m.id;
          return (
            <div key={m.id} className={[...cls, on ? styles.speakingNow : ""].join(" ")} lang={m.lang}>
              {who}
              <p>{m.text}</p>
              <span className={styles.meta}>
                {m.speech.trim() && (
                  <button type="button" className={styles.play} onClick={() => replay(m)} disabled={demoRunning}>
                    {on ? <StopIcon /> : <PlayIcon />}
                    {on ? t("stop") : t("play")}
                  </button>
                )}
                <time>{m.at}</time>
              </span>
            </div>
          );
        }
        return (
          <div key={m.id} className={cls.join(" ")} lang={m.lang}>
            {who}
            {m.voiceMs != null && <VoiceNote text={m.text} ms={m.voiceMs} lang={m.lang} />}
            {m.voiceMs != null && <span className={styles.heardLabel}>{chatUi(m.lang, "transcript")}</span>}
            <p className={m.voiceMs != null ? styles.heard : undefined}>{m.text}</p>
            <span className={styles.meta}>
              <time>{m.at}</time>
            </span>
          </div>
        );
      case "photo":
        return (
          <div key={m.id} className={[...cls, styles.photoB].join(" ")} lang={m.lang}>
            {who}
            <figure className={styles.photo}>
              {m.src ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local object URL of the family's own photo
                <img src={m.src} alt={chatUi(m.lang, "pbPhoto")} />
              ) : (
                <FauxPassbook pb={m.pb} />
              )}
              <figcaption>
                {chatUi(m.lang, "pbPhoto")}
                {m.pb.holderName ? <span lang="en"> · {m.pb.holderName}</span> : null}
              </figcaption>
            </figure>
            <span className={styles.meta}>
              <time>{m.at}</time>
            </span>
          </div>
        );
      case "card":
        return (
          <div key={m.id} className={[...cls, styles.cardB].join(" ")} lang={m.lang}>
            {who}
            <CardView card={m.card} lang={m.lang} today={m.today} waLink={waLink} />
          </div>
        );
      case "verdict":
        return (
          <div key={m.id} className={[...cls, styles.legacy].join(" ")} lang={m.lang}>
            {who}
            <VerdictCard a={m.a} lang={m.lang} forms={m.forms} state={m.state} />
          </div>
        );
      case "helpline":
        return (
          <div key={m.id} className={[...cls, styles.legacy].join(" ")} lang={m.lang}>
            {who}
            <HelplineCard line={m.line} state={m.state} lang={m.lang} />
          </div>
        );
      case "papers":
        return (
          <div key={m.id} className={[...cls, styles.legacy].join(" ")} lang={m.lang}>
            {who}
            <PapersCard state={m.claim} a={currentAssessment(m.claim, m.today)} lang={m.lang} today={m.today} onDownload={(s) => downloadPacket(s, m.claim, m.today)} />
          </div>
        );
    }
  };

  const demoList = (
    <ul className={styles.demos}>
      {CHAT_DEMOS.map((d) => (
        <li key={d.id}>
          <button type="button" className={styles.demo} onClick={() => void runDemo(d)} aria-current={isDemo && mode.demo.id === d.id ? "true" : undefined}>
            <span className={styles.demoLang} lang={d.lang}>
              {LANG_NAME[d.lang]}
            </span>
            <span className={styles.demoTitle}>{d.title[lang]}</span>
            <span className={styles.demoBlurb}>{d.blurb[lang]}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  const quick = res && !isDemo && !busy && phase !== "listening" ? res.quick : [];
  const expectDigits = res?.expect === "digits";

  return (
    <div className={styles.page}>
      <aside className={styles.side} aria-labelledby="side-h">
        <a className={styles.wordmark} href={withBase("/")} lang="hi" aria-label="AasraVaani">
          आसरा<span>वाणी</span>
        </a>
        <h2 id="side-h" className={styles.sideTitle}>
          {t("sideTitle")}
        </h2>
        <p className={styles.sideBody}>{t("sideBody")}</p>
        <ul className={styles.jobs}>
          {(["job_check", "job_join", "job_claim"] as const).map((k) => {
            const [head, ...rest] = t(k).split(":");
            return (
              <li key={k}>
                <strong>{head}</strong>
                {rest.length ? `:${rest.join(":")}` : null}
              </li>
            );
          })}
        </ul>
        <h3 className={styles.demosH}>{t("examplesTitle")}</h3>
        {demoList}
        <p className={styles.fine}>{t("examplesNote")}</p>
        <p className={styles.sideLinks}>
          <button type="button" className={styles.linkBtn} onClick={() => newChat(lang, true)}>
            {t("restart")}
          </button>
          <a href={withBase("/")}>{t("backToApp")}</a>
        </p>
      </aside>

      <main id="main" className={styles.phone}>
        <header className={styles.head}>
          <span className={styles.avatar} aria-hidden="true" lang={lang}>
            {lang === "ta" ? "ஆ" : lang === "en" ? "A" : "आ"}
          </span>
          <div className={styles.who}>
            <h1 className={styles.name}>{t("name")}</h1>
            <p className={styles.status} aria-live="polite">
              {status}
            </p>
          </div>
          <label className="sr-only" htmlFor="chat-lang">
            {ui(lang, "language")}
          </label>
          <select id="chat-lang" className={styles.lang} value={lang} disabled={demoRunning} onChange={(e) => changeLang(e.target.value as Lang)}>
            {LANGS.map((L) => (
              <option key={L} value={L} lang={L}>
                {LANG_NAME[L]}
              </option>
            ))}
          </select>
          <button type="button" className={styles.iconBtn} aria-pressed={voiceOn} onClick={() => setVoiceOn(!voiceOn)} title={voiceOn ? t("voiceOn") : t("voiceOff")}>
            <SpeakerIcon off={!voiceOn} />
            <span className="sr-only">{t("voiceOn")}</span>
          </button>
          <button type="button" className={`${styles.iconBtn} ${styles.onlyNarrow}`} aria-haspopup="dialog" onClick={() => setSheetOpen(true)} title={t("examples")}>
            <MenuIcon />
            <span className="sr-only">{t("examples")}</span>
          </button>
        </header>
        <p className={styles.preview}>{t("preview")}</p>

        <div className={styles.log} ref={logRef} role="log" aria-live="polite" aria-relevant="additions" aria-label={t("name")}>
          {msgs.map(renderMsg)}
          {(phase === "family" || phase === "listening") && (
            <div className={`${styles.b} ${styles.family} ${styles.rec}`} lang={lang} aria-hidden="true">
              <span className={styles.recDot} />
              <span className={styles.recText}>{interim || t("listening")}</span>
              {phase === "listening" && <span className={styles.recLevel} style={{ "--lvl": level.toFixed(3) } as CSSProperties} />}
            </div>
          )}
          {(phase === "typing" || phase === "reading" || phase === "thinking") && (
            <div className={`${styles.b} ${styles.aasra} ${styles.typingB}`} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          )}
        </div>

        <div className={styles.dock} ref={dockRef}>
          {notice && (
            <p className={`${styles.notice} ${notice.tone === "warn" ? styles.warn : ""}`} role={notice.tone === "warn" ? "alert" : "status"}>
              {notice.text}
            </p>
          )}

          {isDemo ? (
            <div className={styles.demoBar}>
              <span className={styles.demoNow}>
                <span className={`${styles.demoDot} ${demoRunning ? styles.on : ""}`} aria-hidden="true" />
                {mode.demo.title[lang]}
              </span>
              {demoRunning ? (
                <>
                  <button type="button" className={styles.pill} aria-pressed={fast} onClick={() => setFast(!fast)}>
                    {t("demoFast")}
                  </button>
                  <button type="button" className={styles.pill} onClick={() => newChat(lang, false)}>
                    {t("demoStop")}
                  </button>
                </>
              ) : (
                <button type="button" className={`${styles.pill} ${styles.pillInk}`} onClick={() => newChat(lang, true)}>
                  {t("restart")}
                </button>
              )}
            </div>
          ) : (
            <>
              {quick.length > 0 && (
                <div className={styles.quick} role="group" aria-label={t("name")}>
                  {quick.map((q) => (
                    <button key={q.send + q.label} type="button" className={styles.chip} onClick={() => tapChip(q)}>
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
              <form
                className={styles.composer}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!typed.trim() || busy) return;
                  R.current.cancelListen?.();
                  send(typed, typed, null);
                  setTyped("");
                }}
              >
                <button type="button" className={`${styles.round} ${styles.cam}`} onClick={pickPhoto} disabled={busy} title={t("photo")}>
                  <CameraIcon />
                  <span className="sr-only">{t("photo")}</span>
                </button>
                <label htmlFor="chat-typed" className="sr-only">
                  {t("typeHere")}
                </label>
                <input
                  id="chat-typed"
                  ref={inputRef}
                  className={styles.input}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={t("typeHere")}
                  autoComplete="off"
                  inputMode={expectDigits ? "numeric" : "text"}
                  lang={lang}
                />
                {typed.trim() ? (
                  <button type="submit" className={`${styles.round} ${styles.send}`} disabled={busy}>
                    <SendIcon />
                    <span className="sr-only">{t("send")}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`${styles.round} ${styles.mic}`}
                    data-phase={phase}
                    onClick={micPress}
                    aria-busy={phase === "thinking"}
                    style={{ "--lvl": level.toFixed(3) } as CSSProperties}
                  >
                    {phase === "listening" ? <StopIcon big /> : <MicIcon />}
                    <span className="sr-only">{phase === "listening" ? t("micStop") : t("mic")}</span>
                  </button>
                )}
              </form>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onPhoto(e.target.files?.[0])} />
            </>
          )}
        </div>
      </main>

      <dialog ref={sheetRef} className={styles.sheet} aria-labelledby="sheet-h" onClose={() => setSheetOpen(false)} onCancel={() => setSheetOpen(false)}>
        <div className={styles.sheetHead}>
          <h2 id="sheet-h">{t("examplesTitle")}</h2>
          <button type="button" className={styles.pill} onClick={() => setSheetOpen(false)}>
            {t("close")}
          </button>
        </div>
        {demoList}
        <p className={styles.fine}>{t("examplesNote")}</p>
        <p className={styles.sideLinks}>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => {
              setSheetOpen(false);
              newChat(lang, true);
            }}
          >
            {t("restart")}
          </button>
          <a href={withBase("/")}>{t("backToApp")}</a>
        </p>
      </dialog>
    </div>
  );
}

// ------------------------------------------------------------------------------------------- cards

function CardView({ card, lang, today, waLink }: { card: ChatCard; lang: Lang; today: ISODate; waLink: (t: Topic) => string }) {
  switch (card.kind) {
    case "ledger":
      return <LedgerCard rows={card.rows} holder={card.holder} bank={card.bank} lang={lang} />;
    case "cover":
      return <CoverCard summary={card.summary} lang={lang} />;
    case "joinReview":
      return <JoinReviewCard join={card.join} schemes={card.schemes} premiums={card.premiums} total={card.total} lang={lang} />;
    case "joinForms":
      return <JoinFormsCard card={card} lang={lang} today={today} />;
    case "share":
      return <ShareCard topic={card.topic} lang={lang} waLink={waLink} />;
    case "helpline":
      return <HelplineCard line={card.line} state={card.state} lang={lang} />;
  }
}

const money = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const shortDate = (d: ISODate) => `${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(2, 4)}`;

/** The passbook, re-printed line by line, with Aasra's note against each line in the margin. */
function LedgerCard({ rows, holder, bank, lang }: { rows: LedgerRow[]; holder: string | null; bank: string | null; lang: Lang }) {
  return (
    <figure className={styles.ledger}>
      <figcaption className={styles.cardHead}>
        <span className={styles.eyebrow}>{chatUi(lang, "ledgerTitle")}</span>
        {(holder || bank) && (
          <span className={styles.ledgerWho} lang="en">
            {[holder, bank].filter(Boolean).join(" · ")}
          </span>
        )}
      </figcaption>
      <ol className={styles.rows}>
        {rows.map((r, i) => (
          <li key={i} className={`${styles.row} ${styles[`t_${r.tone}`] ?? ""}`} style={{ "--i": i } as CSSProperties}>
            <span className={styles.print} lang="en">
              <span>{shortDate(r.txn.date)}</span>
              <span className={styles.narr}>{r.txn.narration}</span>
              <span className={styles.amt}>{r.txn.debit ? `-${money(r.txn.debit)}` : r.txn.credit ? `+${money(r.txn.credit)}` : "0.00"}</span>
            </span>
            {r.tone === "bounce" && (
              <span className={styles.returned} lang="en" aria-hidden="true">
                RETURNED
              </span>
            )}
            {r.gloss && <span className={styles.note}>{r.gloss}</span>}
          </li>
        ))}
      </ol>
    </figure>
  );
}

const STATUS_KEY: Record<SchemeCover["status"], ChatUiKey> = {
  active: "st_active",
  likely_active: "st_likely_active",
  lapsed: "st_lapsed",
  not_found: "st_not_found",
  no_evidence: "st_unknown",
  not_yet_started: "st_unknown",
};
const STATUS_TONE: Record<SchemeCover["status"], string> = {
  active: "s_go",
  likely_active: "s_maybe",
  lapsed: "s_stop",
  not_found: "s_ask",
  no_evidence: "s_ink",
  not_yet_started: "s_ink",
};

/** Each cover as a rubber stamp, and when to keep the premium in the account. */
function CoverCard({ summary, lang }: { summary: CoverSummary; lang: Lang }) {
  const d = (x: ISODate) => formatSpoken(x, lang);
  return (
    <section className={styles.cover} aria-label={chatUi(lang, "coverTitle")}>
      <div className={styles.cardHead}>
        <span className={styles.eyebrow}>{chatUi(lang, "coverTitle")}</span>
        <span className={styles.asOf}>{d(summary.today)}</span>
      </div>
      <ul>
        {summary.schemes.map((s, i) => {
          const lines: string[] = [];
          if (isCoverOn(s.status) && s.until) lines.push(chatUi(lang, "until", { d: d(s.until) }));
          if (s.status === "lapsed" && s.until) lines.push(chatUi(lang, "ended", { d: d(s.until) }));
          if (s.bounced) lines.push(chatUi(lang, "bounced", { d: d(s.bounced) }));
          if (s.missed?.enough && s.missed.returned && s.missed.balance != null) lines.push(chatUi(lang, "heldEnough", { amt: `₹${s.missed.balance}` }));
          return (
            <li key={s.scheme} className={styles.slip}>
              <div>
                <span className={styles.slipKind}>{cap(lang, KIND[s.scheme][lang])}</span>
                <span className={styles.slipCode}>
                  <span lang="en">{s.scheme}</span> · {chatUi(lang, "cover2l")}
                </span>
                {lines.map((l) => (
                  <span key={l} className={styles.slipLine}>
                    {l}
                  </span>
                ))}
              </div>
              <span className={`${styles.stamp} ${styles[STATUS_TONE[s.status]]}`} style={{ "--i": i } as CSSProperties}>
                {chatUi(lang, STATUS_KEY[s.status])}
              </span>
            </li>
          );
        })}
      </ul>
      {summary.keep > 0 && <RenewReminder from={summary.renewFrom} to={summary.renewTo} keep={summary.keep} lang={lang} />}
    </section>
  );
}

/** When the next premium is auto-debited and how much to keep for it, with a calendar reminder. */
function RenewReminder({ from, to, keep, lang }: { from: ISODate; to: ISODate; keep: number; lang: Lang }) {
  const amt = rupees(keep);
  return (
    <div className={styles.renew}>
      <p>{chatUi(lang, "renewLine", { from: formatSpoken(from, lang), to: formatSpoken(to, lang), amt })}</p>
      <button type="button" className={styles.smallBtn} onClick={() => downloadRenewalReminder({ from, to, title: chatUi(lang, "remindTitle", { amt }), body: chatUi(lang, "remindBody") })}>
        <CalendarIcon />
        {chatUi(lang, "remind")}
      </button>
    </div>
  );
}

/** What will be written on the joining form, before it is made: typed labels, the family's words in ink. */
function JoinReviewCard({ join: j, schemes, premiums, total, lang }: { join: JoinData; schemes: Scheme[]; premiums: Record<Scheme, number>; total: number; lang: Lang }) {
  const u = (k: ChatUiKey, v?: Record<string, string | number>) => chatUi(lang, k, v);
  const addr = addressText(j);
  const rows: [ChatUiKey, string | null][] = [
    ["rv_name", j.name],
    ["rv_relative", j.relativeName],
    ["rv_dob", j.dob ? formatSpoken(j.dob, lang) : null],
    ["rv_address", addr ? (j.pin && !addr.includes(j.pin) ? `${addr} ${j.pin}` : addr) : j.pin],
    ["rv_mobile", j.mobile ? mobileText(j.mobile) : null],
    ["rv_account", j.account ? group(j.account) : null],
    ["rv_kyc", j.kycDoc ? KYC_SPOKEN[j.kycDoc][lang] : null],
  ];
  if (schemes.includes("PMSBY")) rows.push(["rv_disability", j.disability == null ? null : j.disability ? u("rv_yes") + (j.disabilityDetail ? `, ${j.disabilityDetail}` : "") : u("rv_no")]);
  rows.push([
    "rv_nominee",
    j.nomineeName ? [j.nomineeName, j.nomineeRole ? ROLE_SPOKEN[j.nomineeRole][lang] : null, j.nomineeAge != null ? u("rv_age", { n: j.nomineeAge }) : null].filter(Boolean).join(", ") : null,
  ]);
  if (j.appointeeName) rows.push(["rv_guardian", [j.appointeeName, j.appointeeRole ? ROLE_SPOKEN[j.appointeeRole][lang] : null].filter(Boolean).join(", ")]);
  return (
    <section className={styles.review} aria-label={u("reviewTitle")}>
      <div className={styles.formHead}>
        <span className={styles.eyebrow}>{u("reviewTitle")}</span>
        <span lang="en" className={styles.formCode}>
          {schemes.join(" + ")}
        </span>
      </div>
      <dl className={styles.fields}>
        {rows.map(([k, v]) => (
          <div key={k} className={styles.field}>
            <dt>{u(k)}</dt>
            <dd className={v ? undefined : styles.blank}>{v ?? u("rv_blank")}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.premiums}>
        {schemes.map((s) => (
          <p key={s}>
            <span>
              {u("rv_premium")}: {cap(lang, KIND[s][lang])}
            </span>
            <span>{rupees(premiums[s])}</span>
          </p>
        ))}
        {schemes.length > 1 && (
          <p className={styles.total}>
            <span>{u("rv_total")}</span>
            <span>{rupees(total)}</span>
          </p>
        )}
      </div>
      <p className={styles.fine}>{u("rv_left")}</p>
    </section>
  );
}

/** The filled official forms, as documents in the chat. */
function JoinFormsCard({ card, lang, today }: { card: Extract<ChatCard, { kind: "joinForms" }>; lang: Lang; today: ISODate }) {
  const [busy, setBusy] = useState<Scheme | null>(null);
  const [failed, setFailed] = useState(false);
  const get = async (s: Scheme) => {
    setBusy(s);
    setFailed(false);
    try {
      await downloadJoinForm(s, card.join, { premiums: card.premiums, today, coverTo: card.coverTo, lien: card.lien });
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className={styles.docs}>
      {card.schemes.map((s) => (
        <div key={s} className={styles.doc}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a static thumbnail of the official form */}
          <img className={styles.docThumb} src={withBase(`/forms/${s.toLowerCase()}-join-2.png`)} alt="" />
          <div className={styles.docText}>
            <span className={styles.docTitle}>{chatUi(lang, "formDoc", { scheme: `${cap(lang, KIND[s][lang])} (${s})` })}</span>
            <span className={styles.docMeta}>
              {chatUi(lang, "formMeta")} · {rupees(card.premiums[s])}
            </span>
            <button type="button" className={styles.smallBtn} onClick={() => void get(s)} disabled={busy !== null} aria-busy={busy === s}>
              <DownloadIcon />
              {busy === s ? chatUi(lang, "downloading") : chatUi(lang, "download")}
            </button>
          </div>
        </div>
      ))}
      {failed && (
        <p role="alert" className={`${styles.notice} ${styles.warn}`}>
          {ui(lang, "pdfFailed")}
        </p>
      )}
      <p className={styles.docNote}>{chatUi(lang, "coverStarts", { d: formatSpoken(card.coverTo, lang) })}</p>
      <RenewReminder from={card.renewFrom} to={card.renewTo} keep={card.keep} lang={lang} />
    </section>
  );
}

/** Forward to family: WhatsApp's own public link, so they choose who gets it; or the phone's share sheet. */
function ShareCard({ topic, lang, waLink }: { topic: Topic; lang: Lang; waLink: (t: Topic) => string }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const text = () => shareText(lang, topic, `${window.location.origin}${withBase("/chat")}`);
  const other = async () => {
    try {
      if (canShare) await navigator.share({ text: text() });
      else {
        await navigator.clipboard.writeText(text());
        setCopied(true);
      }
    } catch {
      // Dismissing the share sheet is not an error.
    }
  };
  return (
    <section className={styles.share}>
      <a className={styles.forward} href={waLink(topic)} target="_blank" rel="noopener noreferrer">
        <ForwardIcon />
        {chatUi(lang, "forward")}
      </a>
      <p className={styles.fine}>{chatUi(lang, "forwardNote")}</p>
      <button type="button" className={styles.linkBtn} onClick={() => void other()}>
        {copied ? chatUi(lang, "copied") : chatUi(lang, "shareOther")}
      </button>
    </section>
  );
}

// ------------------------------------------------------------------------------------- family side

/** A voice note: the waveform is drawn from the words (no audio is kept), the transcript below it. */
function VoiceNote({ text, ms, lang }: { text: string; ms: number; lang: Lang }) {
  const bars = Array.from({ length: 26 }, (_, i) => {
    const c = text.charCodeAt((i * 7) % Math.max(1, text.length)) || 0;
    return 0.22 + (((c * (i + 3)) % 97) / 97) * 0.78;
  });
  const s = Math.max(1, Math.round(ms / 1000));
  return (
    <span className={styles.voice}>
      <span className={styles.voiceIcon} aria-hidden="true">
        <MicIcon small />
      </span>
      <span className={styles.wave} aria-hidden="true">
        {bars.map((h, i) => (
          <i key={i} style={{ "--h": h.toFixed(2) } as CSSProperties} />
        ))}
      </span>
      <span className={styles.dur}>
        <span className="sr-only">{chatUi(lang, "voiceNote")} </span>
        {`0:${String(s).padStart(2, "0")}`}
      </span>
    </span>
  );
}

/** Stands in for a photo when an example passbook is sent: a page of print, slightly askew. */
function FauxPassbook({ pb }: { pb: Passbook }) {
  return (
    <span className={styles.faux} aria-hidden="true" lang="en">
      <span className={styles.fauxHead}>{pb.bankName ?? "SAVINGS ACCOUNT"}</span>
      {pb.txns.slice(-6).map((x, i) => (
        <span key={i} className={styles.fauxRow}>
          <span>{shortDate(x.date)}</span>
          <span>{x.narration}</span>
          <span>{x.debit ? money(x.debit) : x.credit ? money(x.credit) : ""}</span>
        </span>
      ))}
    </span>
  );
}

// ------------------------------------------------------------------------------------------- icons

function MicIcon({ small }: { small?: boolean }) {
  const s = small ? 16 : 24;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={s} height={s}>
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function CameraIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
function SendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M4 12 20 4l-5 16-3-7z" fill="currentColor" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14">
      <path d="M7 4.5v15L19.5 12z" fill="currentColor" />
    </svg>
  );
}
function StopIcon({ big }: { big?: boolean }) {
  const s = big ? 20 : 14;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={s} height={s}>
      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
    </svg>
  );
}
function SpeakerIcon({ off }: { off: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {off ? (
        <path d="m15.5 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M5 7h14M5 12h14M5 17h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function ForwardIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
      <path d="M13 5l7 7-7 7v-4.2C8 14.8 5.5 16.3 3.5 19.5 4.3 14 7 10.3 13 9.3z" fill="currentColor" />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <rect x="4" y="5.5" width="16" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4 10h16M9 3.5v4M15 3.5v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
