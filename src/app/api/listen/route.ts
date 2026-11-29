import { ClientError, NotConfigured, UpstreamError } from "@/lib/providers/errors";
import { formData, route } from "@/lib/providers/http";
import { cleanKeyterms, sarvamConfigured, sarvamSlotHints, sarvamTranscribe, type Transcript } from "@/lib/providers/sarvam";
import { wisprConfigured, wisprTranscribe } from "@/lib/providers/wispr";
import { LANGS, type Lang } from "@/lib/types";
import { isISODate } from "@/lib/dates";

export const maxDuration = 30;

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
  let t: Transcript;
  if (wisprConfigured()) {
    try {
      t = await wisprTranscribe(audio, lang, question, keyterms);
    } catch (e) {
      if (!(e instanceof UpstreamError) || !sarvamConfigured()) throw e;
      t = await sarvamTranscribe(audio, name, lang, keyterms);
    }
  } else if (sarvamConfigured()) {
    t = await sarvamTranscribe(audio, name, lang, keyterms);
  } else {
    throw new NotConfigured("Speech recognition");
  }

  let hints = {};
  if (wantHints && t.text && sarvamConfigured() && isISODate(today)) {
    // Hints are a nice-to-have. If the model is slow or down, the local parsers carry on alone.
    hints = await sarvamSlotHints(t.text, question, today).catch(() => ({}));
  }
  return Response.json({ text: t.text, provider: t.provider, hints }, { headers: { "Cache-Control": "no-store" } });
});
