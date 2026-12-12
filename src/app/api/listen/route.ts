import { ClientError, NotConfigured, UpstreamError } from "@/lib/providers/errors";
import { formData, route } from "@/lib/providers/http";
import { cleanKeyterms, sarvamConfigured, sarvamSlotHints, sarvamTranscribe, type Transcript } from "@/lib/providers/sarvam";
import { wisprConfigured, wisprTranscribe } from "@/lib/providers/wispr";
import { LANGS, type Lang } from "@/lib/types";
import { isISODate } from "@/lib/dates";

export const maxDuration = 30;

/**
 * Everything below has to finish inside maxDuration, or the host cuts the request off and the
 * family's answer is lost. Each step gets what is left of this budget, not a fixed timeout:
 * Wispr, then (if Wispr fails) Sarvam once, then the optional slot hints.
 */
const BUDGET_MS = 27_000;
/** Below this, a fallback or the hints would most likely be cut off; better to answer now. */
const MIN_STEP_MS = 5_000;

const MAX_AUDIO_BYTES = 3 * 1024 * 1024; // ~30 s of opus/webm is well under this
const AUDIO_TYPES = /^(audio\/(webm|ogg|wav|x-wav|wave|mpeg|mp4|aac|flac)|video\/webm)/;

/**
 * One spoken answer -> transcript (+ optional slot hints from the language model).
 * Wispr Flow is used when configured; otherwise Sarvam. If Wispr fails, Sarvam is tried once.
 */
export const POST = route("listen", async (req) => {
  const form = await formData(req);
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) throw new ClientError("no audio received");
  if (audio.size > MAX_AUDIO_BYTES) throw new ClientError("recording too long; keep answers under 30 seconds", 413);
  if (audio.type && !AUDIO_TYPES.test(audio.type)) throw new ClientError(`unsupported audio type ${audio.type}`, 415);

  const lang = String(form.get("lang") ?? "hi") as Lang;
  if (!LANGS.includes(lang)) throw new ClientError("unsupported language");
  const question = String(form.get("question") ?? "").slice(0, 600);
  let keyterms: string[] = [];
  try {
    const raw = JSON.parse(String(form.get("keyterms") ?? "[]"));
    if (Array.isArray(raw)) keyterms = cleanKeyterms(raw.map(String));
  } catch {
    throw new ClientError("keyterms must be a JSON array of strings");
  }
  const today = String(form.get("today") ?? "");
  const wantHints = form.get("hints") === "1";

  const name = /mp4|m4a|aac/.test(audio.type) ? "answer.m4a" : /ogg/.test(audio.type) ? "answer.ogg" : /wav/.test(audio.type) ? "answer.wav" : "answer.webm";
  const t0 = Date.now();
  const left = () => BUDGET_MS - (Date.now() - t0);
  let t: Transcript;
  if (wisprConfigured()) {
    // With Sarvam behind it, Wispr gets most of the budget but leaves room for one fallback.
    const wisprMs = sarvamConfigured() ? BUDGET_MS - 12_000 : 20_000;
    try {
      t = await wisprTranscribe(audio, lang, question, keyterms, wisprMs);
    } catch (e) {
      if (!(e instanceof UpstreamError) || !sarvamConfigured() || left() < MIN_STEP_MS) throw e;
      t = await sarvamTranscribe(audio, name, lang, keyterms, Math.min(20_000, left()));
    }
  } else if (sarvamConfigured()) {
    t = await sarvamTranscribe(audio, name, lang, keyterms, 20_000);
  } else {
    throw new NotConfigured("Speech recognition");
  }

  let hints = {};
  if (wantHints && t.text && sarvamConfigured() && isISODate(today) && left() >= MIN_STEP_MS) {
    // Hints are a nice-to-have. If the model is slow or down, the local parsers carry on alone.
    hints = await sarvamSlotHints(t.text, question, today, Math.min(12_000, left())).catch(() => ({}));
  }
  return Response.json({ text: t.text, provider: t.provider, hints }, { headers: { "Cache-Control": "no-store" } });
});
