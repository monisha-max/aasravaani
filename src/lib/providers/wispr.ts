/**
 * Wispr Flow API adapter (server only).
 *
 * platform.wisprflow.ai has a "Flow API" dashboard with API keys and a playground, but its public
 * reference pages were still placeholders on 2026-11-28. So this adapter is opt-in and needs BOTH:
 *   WISPR_API_KEY  - a key issued from the dashboard (or by the hackathon organisers)
 *   WISPR_API_URL  - the transcription endpoint shown in your dashboard / playground
 * The payload follows the shape the Flow playground shows: base64 audio, a language, and context
 * (app, dictionary words, and the surrounding text box) - which maps neatly onto what Aasra knows:
 * the question being asked is the "before_text", and the expected words are the dictionary.
 * The response carries `text`, or `body.llm_text` / `body.asr_text`; we prefer the cleaned-up LLM text.
 * Unconfirmed until Wispr publishes the reference: the auth header. We send `Authorization: Bearer <key>`;
 * set WISPR_AUTH_HEADER (e.g. "x-api-key") if your dashboard shows a different one.
 *
 * Without both variables, `wisprConfigured()` is false and the app uses Sarvam (or demo mode).
 */
import "server-only";
import type { Lang } from "../types";
import { fetchWithTimeout, NotConfigured, upstreamFailure } from "./errors";
import type { Transcript } from "./sarvam";

export function wisprConfigured(): boolean {
  return !!(process.env.WISPR_API_KEY?.trim() && process.env.WISPR_API_URL?.trim());
}

export async function wisprTranscribe(audio: Blob, lang: Lang, question: string, keyterms: string[], timeoutMs = 20_000): Promise<Transcript> {
  const apiKey = process.env.WISPR_API_KEY?.trim();
  const url = process.env.WISPR_API_URL?.trim();
  if (!apiKey || !url) throw new NotConfigured("Wispr Flow");
  if (!/^https:\/\//.test(url)) throw new NotConfigured("Wispr Flow (WISPR_API_URL must be https)");

  const b64 = Buffer.from(await audio.arrayBuffer()).toString("base64");
  const res = await fetchWithTimeout("wispr", url, {
    method: "POST",
    headers: { ...authHeader(apiKey), "Content-Type": "application/json" },
    body: JSON.stringify({
      audio: b64,
      language: lang,
      context: {
        app: { name: "AasraVaani", type: "other" },
        dictionary_context: keyterms.slice(0, 50),
        textbox_contents: { before_text: question.slice(-500), selected_text: "", after_text: "" },
      },
    }),
  }, timeoutMs);
  if (!res.ok) throw await upstreamFailure("wispr", res);
  // The playground reads either `{ text }` or `{ body: { llm_text, asr_text }, final: boolean }`.
  const top = (await res.json()) as Record<string, unknown>;
  const inner = top.body && typeof top.body === "object" ? (top.body as Record<string, unknown>) : {};
  const text = [top.text, inner.llm_text, inner.asr_text, top.llm_text, top.asr_text].find((v): v is string => typeof v === "string" && v.trim() !== "") ?? "";
  return { text, language: null, provider: "wispr" };
}

function authHeader(apiKey: string): Record<string, string> {
  const name = process.env.WISPR_AUTH_HEADER?.trim();
  if (name && /^[A-Za-z0-9-]{1,40}$/.test(name) && name.toLowerCase() !== "authorization") return { [name]: apiKey };
  return { Authorization: `Bearer ${apiKey}` };
}
