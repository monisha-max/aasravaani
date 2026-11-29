import { ClientError } from "@/lib/providers/errors";
import { json, route } from "@/lib/providers/http";
import { sarvamSpeak } from "@/lib/providers/sarvam";
import { LANGS, type Lang } from "@/lib/types";

export const maxDuration = 30;

/** Text -> Aasra's voice (mp3). Text comes from the app's own copy, but is still length-checked. */
export const POST = route("speak", async (req) => {
  const body = await json<{ text?: unknown; lang?: unknown }>(req);
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const lang = body.lang as Lang;
  if (!text) throw new ClientError("no text to speak");
  if (text.length > 2500) throw new ClientError("text too long", 413);
  if (!LANGS.includes(lang)) throw new ClientError("unsupported language");
  const { audio, mime } = await sarvamSpeak(text, lang);
  return new Response(audio as BodyInit, { headers: { "Content-Type": mime, "Cache-Control": "private, max-age=3600" } });
});
