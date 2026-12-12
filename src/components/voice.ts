/**
 * Browser-side voice I/O. Three ways to hear the family and two ways to speak back, picked at runtime:
 *  - hear: record -> /api/listen (Wispr Flow or Sarvam), or the browser's own SpeechRecognition, or typing
 *  - speak: /api/speak (Sarvam bulbul), or the browser's speechSynthesis, or captions only
 * Nothing is stored: recordings live in memory until they are sent, and are dropped after.
 */
import { withBase } from "@/lib/base";
import { request } from "@/lib/net";
import { LANG_TAG, type Lang } from "@/lib/types";

export class MicError extends Error {
  /** "offline": the browser's recogniser needs the internet (Chrome sends audio to a server) and has none. */
  constructor(public kind: "denied" | "unsupported" | "silent" | "cancelled" | "offline") {
    super(kind);
  }
}

// ------------------------------------------------------------------------------------- recording

export interface Recording {
  done: Promise<Blob>;
  /** Stop and keep what was said. */
  stop(): void;
  /** Stop and throw it away. */
  cancel(): void;
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
}

export function canRecord(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
}

/**
 * Records one answer. Ends by itself after a pause in speech (so the family never has to find a
 * stop button), after 25 s, or if nothing is said for 9 s.
 */
export function startRecording(onLevel: (v: number) => void, limits = { maxMs: 25_000, silenceMs: 1_500, noSpeechMs: 9_000 }): Recording {
  let pending: "stop" | "cancel" | null = null;
  let finish: (why: "stop" | "cancel") => void = (why) => {
    pending = why;
  };

  const done = (async () => {
    if (!canRecord()) throw new MicError("unsupported");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    } catch (e) {
      throw new MicError((e as DOMException)?.name === "NotAllowedError" ? "denied" : "unsupported");
    }
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise<void>((res) => (rec.onstop = () => res()));

    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);

    let cancelled = false;
    let heard = false;
    let raf = 0;
    const t0 = performance.now();
    let lastLoud = t0;
    let floor = 0.008;

    finish = (why) => {
      if (why === "cancel") cancelled = true;
      if (rec.state !== "inactive") rec.stop();
    };

    const tick = () => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += x * x;
      const rms = Math.sqrt(sum / buf.length);
      const now = performance.now();
      if (now - t0 < 300) floor = Math.min(0.03, Math.max(floor, rms)); // room noise, capped in case they start talking at once
      if (rms > Math.max(0.02, floor * 2)) {
        heard = true;
        lastLoud = now;
      }
      onLevel(Math.min(1, rms * 9));
      const quietAfterSpeech = heard && now - lastLoud > limits.silenceMs;
      if (quietAfterSpeech || now - t0 > limits.maxMs || (!heard && now - t0 > limits.noSpeechMs)) finish("stop");
      else raf = requestAnimationFrame(tick);
    };

    rec.start(250);
    raf = requestAnimationFrame(tick);
    if (pending) finish(pending);
    await stopped;
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
    onLevel(0);
    if (cancelled) throw new MicError("cancelled");
    if (!heard) throw new MicError("silent");
    return new Blob(chunks, { type: (rec.mimeType || mime || "audio/webm").split(";")[0] });
  })();

  return { done, stop: () => finish("stop"), cancel: () => finish("cancel") };
}

// ---------------------------------------------------------------------- browser speech recognition

interface SRAlternative {
  transcript: string;
}
interface SRResult {
  isFinal: boolean;
  0: SRAlternative;
}
interface SREvent {
  resultIndex: number;
  results: { length: number; [i: number]: SRResult };
}
interface SRInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SRInstance;

function srCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canRecogniseInBrowser(): boolean {
  return !!srCtor();
}

export interface BrowserRecognition {
  done: Promise<string>;
  stop(): void;
  cancel(): void;
}

export function recogniseInBrowser(lang: Lang, onInterim: (t: string) => void): BrowserRecognition {
  const Ctor = srCtor();
  if (!Ctor) return { done: Promise.reject(new MicError("unsupported")), stop() {}, cancel() {} };
  const sr = new Ctor();
  sr.lang = LANG_TAG[lang];
  sr.interimResults = true;
  sr.continuous = false;
  sr.maxAlternatives = 1;
  let finalText = "";
  let cancelled = false;
  const done = new Promise<string>((resolve, reject) => {
    sr.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      onInterim((finalText + " " + interim).trim());
    };
    sr.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") reject(new MicError("denied"));
      else if (e.error === "no-speech") reject(new MicError("silent"));
      else if (e.error === "aborted") reject(new MicError("cancelled"));
      else if (e.error === "network") reject(new MicError("offline"));
      else reject(new MicError("unsupported"));
    };
    sr.onend = () => {
      if (cancelled) reject(new MicError("cancelled"));
      else if (finalText.trim()) resolve(finalText.trim());
      else reject(new MicError("silent"));
    };
  });
  sr.start();
  return {
    done,
    stop: () => sr.stop(),
    cancel: () => {
      cancelled = true;
      sr.abort();
    },
  };
}

// --------------------------------------------------------------------------------------- speaking

let audioEl: HTMLAudioElement | null = null;
let lastCancel = 0;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

/** Call from a click: lets later replies play without another tap (mobile autoplay rules). */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  audioEl ??= new Audio();
  audioEl.src = SILENT_WAV;
  audioEl.play().catch(() => {});
  if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  tones();
}

// ------------------------------------------------------------------------------------ pace and tones

/** How fast Aasra speaks, as a multiple of her usual pace. "Speak slowly" steps down, "faster" up. */
const PACES = [0.7, 0.85, 1, 1.15, 1.3];
const PACE_KEY = "aasra:pace";
let pace = 1;
try {
  const saved = typeof window !== "undefined" ? Number(window.localStorage.getItem(PACE_KEY)) : NaN;
  if (PACES.includes(saved)) pace = saved;
} catch {
  // Storage blocked: the usual pace.
}

export function speechPace(): number {
  return pace;
}

/** One step slower or faster, kept for next time on this phone. False if already at the end of the range. */
export function changePace(dir: "slower" | "faster"): boolean {
  const i = PACES.indexOf(pace) + (dir === "slower" ? -1 : 1);
  if (i < 0 || i >= PACES.length) return false;
  pace = PACES[i];
  try {
    window.localStorage.setItem(PACE_KEY, String(pace));
  } catch {
    // Not kept, but this conversation still uses it.
  }
  return true;
}

let toneCtx: AudioContext | null = null;

/** Created on the first tap (browsers keep audio locked until then), and woken if the phone suspended it. */
function tones(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    toneCtx ??= new AC();
  } catch {
    return null;
  }
  if (toneCtx.state === "suspended") toneCtx.resume().catch(() => {});
  return toneCtx;
}

/**
 * A short tone, so someone who cannot see the screen knows when to speak: rising as the microphone
 * opens, falling as it closes. Phones that can vibrate do that too. Resolves once the tone has finished,
 * so it is not recorded as part of the answer.
 */
export function earcon(kind: "listen" | "done"): Promise<void> {
  if (typeof navigator !== "undefined") navigator.vibrate?.(kind === "listen" ? 40 : 20);
  const ac = tones();
  if (!ac) return Promise.resolve();
  const [from, to] = kind === "listen" ? [660, 990] : [880, 520];
  const t0 = ac.currentTime + 0.01;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(to, t0 + 0.14);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.2);
  return new Promise((resolve) => setTimeout(resolve, 240));
}

const ttsCache = new Map<string, Promise<string>>(); // lang|text -> object URL, this session only

export function clearVoiceCache() {
  for (const p of ttsCache.values()) p.then((url) => URL.revokeObjectURL(url), () => {});
  ttsCache.clear();
}

export function stopSpeaking() {
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute("src");
    audioEl.load();
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    lastCancel = performance.now();
  }
}

function playUrl(url: string, signal: AbortSignal): Promise<void> {
  audioEl ??= new Audio();
  const el = audioEl;
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      el.onended = null;
      el.onerror = null;
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      cleanup();
      el.pause();
      resolve();
    };
    el.onended = () => {
      cleanup();
      resolve();
    };
    el.onerror = () => {
      cleanup();
      reject(new Error("playback failed"));
    };
    signal.addEventListener("abort", onAbort);
    el.src = url;
    // Set after src: a new source resets the rate to the default one.
    el.defaultPlaybackRate = pace;
    el.playbackRate = pace;
    el.play().catch((e) => {
      cleanup();
      reject(e);
    });
  });
}

function voiceUrl(text: string, lang: Lang): Promise<string> {
  const key = `${lang}|${text}`;
  let p = ttsCache.get(key);
  if (!p) {
    // A stalled voice must not stall the conversation: after the timeout the caller falls back to the
    // browser's own voice, or to captions.
    p = request(withBase("/api/speak"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang }) }, { timeoutMs: 15_000, retries: 0 }).then(async (res) => {
      if (!res.ok) throw new Error(`speak ${res.status}`);
      return URL.createObjectURL(await res.blob());
    });
    p.catch(() => ttsCache.delete(key));
    ttsCache.set(key, p);
  }
  return p;
}

/**
 * Aasra's voice from the server, one sentence group at a time. All parts are requested at once and
 * played in order, so the second sentence is ready when the first ends. Throws if the service is
 * unavailable, so the caller can fall back to the browser voice.
 */
export async function speakFromServer(parts: string[], lang: Lang, signal: AbortSignal, onPart?: (i: number) => void): Promise<void> {
  const urls = parts.map((p) => (p.trim() ? voiceUrl(p, lang) : null));
  for (let i = 0; i < urls.length; i++) {
    const u = urls[i];
    if (!u) continue;
    const url = await u;
    if (signal.aborted) return;
    onPart?.(i);
    await playUrl(url, signal);
  }
}

/** Chrome fills the voice list asynchronously, so the first call can see none. Wait for it, briefly. */
let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  voicesReady ??= new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      clearTimeout(t);
      voicesReady = null;
      resolve(synth.getVoices());
    };
    const t = setTimeout(done, 1500);
    synth.addEventListener("voiceschanged", done);
  });
  return voicesReady;
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const tag = LANG_TAG[lang].toLowerCase();
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  const matches = voices.filter((v) => norm(v) === tag || norm(v).startsWith(`${lang}-`) || norm(v) === lang);
  // Prefer a voice that runs on the device (no network hiccups), then any match.
  return matches.find((v) => v.localService) ?? matches[0] ?? null;
}

/** "spoke": a voice was heard. "no-voice": this device has no voice for the language. "failed": the synth refused. */
export type BrowserSpeech = "spoke" | "no-voice" | "failed";

// Chrome can garbage-collect an utterance mid-sentence and then never fire onend. Holding it prevents that.
const live = new Set<SpeechSynthesisUtterance>();
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

function speakOne(part: string, lang: Lang, voice: SpeechSynthesisVoice | null, signal: AbortSignal): Promise<"ok" | "error" | "silent"> {
  const synth = window.speechSynthesis;
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(part);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? LANG_TAG[lang];
    u.rate = 0.92 * pace;
    live.add(u);
    let started = false;
    let settled = false;
    let startGuard: ReturnType<typeof setTimeout> | undefined;
    let endGuard: ReturnType<typeof setTimeout> | undefined;
    const finish = (how: "ok" | "error" | "silent") => {
      if (settled) return;
      settled = true;
      clearTimeout(startGuard);
      clearTimeout(endGuard);
      signal.removeEventListener("abort", onAbort);
      live.delete(u);
      resolve(how);
    };
    const onAbort = () => {
      synth.cancel();
      lastCancel = performance.now();
      finish("ok");
    };
    u.onstart = () => {
      started = true;
    };
    u.onend = () => finish(started ? "ok" : "silent");
    u.onerror = (e) => finish(e.error === "interrupted" || e.error === "canceled" ? "ok" : "error");
    // If speech never starts (no engine for this language, or the tab lost autoplay rights), say so instead of hanging.
    startGuard = setTimeout(() => {
      if (!started && !synth.speaking) {
        synth.cancel();
        lastCancel = performance.now();
        finish("silent");
      }
    }, 2500);
    // Some browsers never fire onend (backgrounded tab). Never let that hang the conversation,
    // but do not cut off a voice that is still talking.
    const check = () => {
      if (synth.speaking && !signal.aborted) endGuard = setTimeout(check, 1000);
      else finish(started ? "ok" : "silent");
    };
    endGuard = setTimeout(check, 6000 + part.length * 160);
    signal.addEventListener("abort", onAbort);
    if (synth.paused) synth.resume();
    synth.speak(u);
  });
}

/**
 * The browser's own voice, one sentence at a time (long utterances get cut off in some browsers).
 * Tries a matching voice first; with none, still asks the browser to speak in the language, since
 * some engines (Android, Edge online voices) speak a language they do not list.
 */
export async function speakInBrowser(text: string, lang: Lang, signal: AbortSignal): Promise<BrowserSpeech> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return "no-voice";
  const synth = window.speechSynthesis;
  const voice = pickVoice(await loadVoices(), lang);
  if (signal.aborted) return "spoke";
  // Chrome silently drops an utterance queued right after cancel(), and every new answer cancels
  // the previous reply. Let the cancel settle first.
  if (synth.speaking || synth.pending) {
    synth.cancel();
    lastCancel = performance.now();
  }
  const since = performance.now() - lastCancel;
  if (since < 150) await pause(150 - since);
  if (signal.aborted) return "spoke";
  const parts = text.split(/(?<=[।.?!])\s+/).filter((p) => p.trim());
  let heard = false;
  for (const part of parts) {
    if (signal.aborted) return "spoke";
    const how = await speakOne(part, lang, voice, signal);
    if (how === "ok") heard = true;
    else if (!heard) return voice ? "failed" : "no-voice"; // first sentence never sounded: stop trying, show captions
  }
  return heard ? "spoke" : voice ? "failed" : "no-voice";
}

/** Whether this device lists a voice for the language (after the list has loaded). */
export async function hasBrowserVoice(lang: Lang): Promise<boolean> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return !!pickVoice(await loadVoices(), lang);
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  // Ask early so the first reply has a voice.
  void loadVoices();
}
