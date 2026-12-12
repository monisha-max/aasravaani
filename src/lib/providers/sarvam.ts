/**
 * Sarvam AI adapters (server only). Endpoints and fields follow docs.sarvam.ai as read on 2026-11-28:
 *  - STT  POST /speech-to-text           multipart: file, model=saaras:v4, mode, language_code, keyterms (JSON array, <=50 x <=64 chars)
 *  - TTS  POST /text-to-speech           JSON: text (<=2500 chars), language_code, model, speaker, pace, speech_sample_rate, output_audio_codec
 *  - Chat POST /v1/chat/completions      sarvam-105b with response_format json_schema; reasoning_effort null = off
 *  - Vision POST /v2/chat/completions    gemma4 (text + inline base64 image)
 * All use the `api-subscription-key` header.
 */
import "server-only";
import { LANG_TAG, type ClaimData, type Lang, type Passbook, type Txn } from "../types";
import { isISODate } from "../dates";
import { fetchWithTimeout, NotConfigured, upstreamFailure, UpstreamError } from "./errors";

const BASE = "https://api.sarvam.ai";

function key(capability: string): string {
  const k = process.env.SARVAM_API_KEY?.trim();
  if (!k) throw new NotConfigured(capability);
  return k;
}

export function sarvamConfigured(): boolean {
  return !!process.env.SARVAM_API_KEY?.trim();
}

// ------------------------------------------------------------------------------------------ STT

export interface Transcript {
  text: string;
  language: string | null;
  provider: "sarvam" | "wispr";
}

export async function sarvamTranscribe(audio: Blob, filename: string, lang: Lang, keyterms: string[], timeoutMs = 20_000): Promise<Transcript> {
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  // codemix keeps English words (bank names, "FIR", "IFSC") in Latin and Indic words in native script,
  // which is how families actually talk about paperwork.
  form.append("mode", "codemix");
  form.append("language_code", LANG_TAG[lang]);
  const terms = cleanKeyterms(keyterms);
  if (terms.length) form.append("keyterms", JSON.stringify(terms));

  const res = await fetchWithTimeout("sarvam-stt", `${BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": key("Speech recognition") },
    body: form,
  }, timeoutMs);
  if (!res.ok) throw await upstreamFailure("sarvam-stt", res);
  const body = (await res.json()) as { transcript?: unknown; language_code?: unknown };
  return {
    text: typeof body.transcript === "string" ? body.transcript : "",
    language: typeof body.language_code === "string" ? body.language_code : null,
    provider: "sarvam",
  };
}

export function cleanKeyterms(terms: string[]): string[] {
  return [...new Set(terms.map((t) => String(t).trim()).filter(Boolean))].slice(0, 50).map((t) => t.slice(0, 64));
}

// ------------------------------------------------------------------------------------------ TTS

/** Female voices on bulbul:v3. Speakers are not shared between models, so override the model and speaker together. */
const DEFAULT_SPEAKER: Record<Lang, string> = { hi: "priya", en: "priya", ta: "kavitha" };

export async function sarvamSpeak(text: string, lang: Lang): Promise<{ audio: Uint8Array; mime: string }> {
  const model = process.env.SARVAM_TTS_MODEL || "bulbul:v3";
  const speaker = process.env.SARVAM_TTS_SPEAKER || DEFAULT_SPEAKER[lang];
  const res = await fetchWithTimeout("sarvam-tts", `${BASE}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": key("Voice"), "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.slice(0, 2500),
      language_code: LANG_TAG[lang],
      model,
      speaker,
      // A little slower than default: this is someone in grief, often on a phone speaker.
      pace: 0.92,
      speech_sample_rate: 24000,
      output_audio_codec: "mp3",
    }),
  }, 20_000);
  if (!res.ok) throw await upstreamFailure("sarvam-tts", res);
  const body = (await res.json()) as { audios?: unknown };
  const parts = Array.isArray(body.audios) ? body.audios.filter((a): a is string => typeof a === "string") : [];
  if (!parts.length) throw new UpstreamError("sarvam-tts", "response had no audio", res.status);
  return { audio: concatBytes(parts.map((p) => Buffer.from(p, "base64"))), mime: "audio/mpeg" };
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

// ------------------------------------------------------------------------------- slot hints (LLM)

/**
 * The language model only suggests values for free-text slots (names, places, causes). It never
 * decides eligibility: the rules engine does that, and the dialogue validates every hint the same way
 * it validates the local parsers' output. Digits (accounts, mobile, PIN) are never taken from the model.
 */
const HINT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    deceasedName: { type: ["string", "null"], description: "Full name of the person who died, in Latin script (English spelling), or null" },
    claimantName: { type: ["string", "null"], description: "Speaker's own name in Latin script, or null" },
    minorNomineeName: { type: ["string", "null"], description: "Minor nominee's name in Latin script, or null" },
    deathDate: { type: ["string", "null"], description: "Date of death as YYYY-MM-DD, or null" },
    cause: {
      type: ["string", "null"],
      enum: ["road_accident", "snakebite", "fall_from_tree", "drowning", "electrocution", "fire_burns", "fall", "animal_attack", "lightning", "natural_calamity", "murder", "other_accident", "suicide", "illness", "unknown", null],
    },
    causeText: { type: ["string", "null"], description: "Short English description of the cause, e.g. 'Illness (heart attack)'" },
    accidentNature: { type: ["string", "null"], description: "Short English description of how the accident happened" },
    accidentPlace: { type: ["string", "null"], description: "Where the accident happened, in English/Latin script" },
    village: { type: ["string", "null"] },
    district: { type: ["string", "null"] },
    state: { type: ["string", "null"], description: "Indian state name in English" },
    payeeBank: { type: ["string", "null"], description: "Bank name in English" },
  },
  required: ["deceasedName", "claimantName", "minorNomineeName", "deathDate", "cause", "causeText", "accidentNature", "accidentPlace", "village", "district", "state", "payeeBank"],
} as const;

type HintKey = keyof typeof HINT_SCHEMA.properties;
const STRING_HINTS: HintKey[] = ["deceasedName", "claimantName", "minorNomineeName", "causeText", "accidentNature", "accidentPlace", "village", "district", "state", "payeeBank"];
const CAUSES = new Set(HINT_SCHEMA.properties.cause.enum.filter((x): x is Exclude<typeof x, null> => x !== null));

export async function sarvamSlotHints(utterance: string, question: string, today: string, timeoutMs = 12_000): Promise<Partial<ClaimData>> {
  const res = await fetchWithTimeout("sarvam-chat", `${BASE}/v1/chat/completions`, {
    method: "POST",
    headers: { "api-subscription-key": key("Language model"), "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.SARVAM_CHAT_MODEL || "sarvam-105b",
      reasoning_effort: null,
      temperature: 0.1,
      max_tokens: 400,
      response_format: { type: "json_schema", json_schema: { name: "claim_slots", strict: true, schema: HINT_SCHEMA } },
      messages: [
        {
          role: "system",
          content:
            "You extract facts from one answer a bereaved family member gave while filling an Indian government insurance claim form. " +
            "Return only what the answer states; use null for anything not said. Never guess. Write names and places in their usual English spelling. " +
            `Today is ${today}; resolve relative dates against it. Do not output account numbers, phone numbers or ID numbers.`,
        },
        { role: "user", content: `Question asked: ${question}\nAnswer: ${utterance}` },
      ],
    }),
  }, timeoutMs);
  if (!res.ok) throw await upstreamFailure("sarvam-chat", res);
  const body = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
  const content = body.choices?.[0]?.message?.content;
  return typeof content === "string" ? sanitizeHints(content) : {};
}

/** Accepts only the schema's keys with the right types. Anything malformed is dropped, not repaired. */
export function sanitizeHints(json: string): Partial<ClaimData> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return {};
  }
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: Partial<ClaimData> = {};
  for (const k of STRING_HINTS) {
    const v = r[k];
    if (typeof v === "string" && v.trim() && v.length <= 120 && !/\d{6,}/.test(v)) (out as Record<string, string>)[k] = v.trim();
  }
  if (typeof r.deathDate === "string" && isISODate(r.deathDate)) out.deathDate = r.deathDate;
  if (typeof r.cause === "string" && CAUSES.has(r.cause as never)) out.cause = r.cause as ClaimData["cause"];
  return out;
}

// ------------------------------------------------------------------------------- passbook vision

const PASSBOOK_PROMPT = `This is a photo of an Indian bank passbook page (or its first page). Read it and return JSON only:
{"holderName": string|null, "accountNumber": string|null (digits only), "bankName": string|null, "branch": string|null,
 "ifsc": string|null, "address": string|null,
 "txns": [{"date": "YYYY-MM-DD", "narration": string, "debit": number|null, "credit": number|null, "balance": number|null}]}
Copy narrations exactly as printed (e.g. "PMSBY PREM ATD", "PMJJBY RENEWAL", "ATD RETURN INSUFF BAL"). Include every row you can read.
Dates in passbooks are usually DD-MM-YYYY or DD/MM/YY; convert to YYYY-MM-DD. If a value is unreadable, use null. Do not invent rows.`;

export async function sarvamReadPassbook(image: Uint8Array, mime: string): Promise<Passbook> {
  const dataUri = `data:${mime};base64,${Buffer.from(image).toString("base64")}`;
  const res = await fetchWithTimeout("sarvam-vision", `${BASE}/v2/chat/completions`, {
    method: "POST",
    headers: { "api-subscription-key": key("Passbook reading"), "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.SARVAM_VISION_MODEL || "gemma4",
      temperature: 0,
      max_tokens: 3000,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PASSBOOK_PROMPT },
            { type: "image_url", image_url: { url: dataUri } },
          ],
        },
      ],
    }),
  }, 45_000);
  if (!res.ok) throw await upstreamFailure("sarvam-vision", res);
  const body = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
  const content = body.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new UpstreamError("sarvam-vision", "no text in response", res.status);
  return sanitizePassbook(content);
}

/** Pulls the first JSON object out of the model's reply and keeps only well-typed fields. */
export function sanitizePassbook(reply: string): Passbook {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  let raw: Record<string, unknown> = {};
  if (start >= 0 && end > start) {
    try {
      raw = JSON.parse(reply.slice(start, end + 1));
    } catch {
      raw = {};
    }
  }
  const str = (v: unknown, max = 160) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && !Number.isNaN(Number(v.replace(/,/g, ""))) ? Number(v.replace(/,/g, "")) : null);
  const txns: Txn[] = Array.isArray(raw.txns)
    ? raw.txns
        .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
        .filter((t) => typeof t.date === "string" && isISODate(t.date) && typeof t.narration === "string")
        .slice(0, 200)
        .map((t) => ({ date: t.date as string, narration: String(t.narration).slice(0, 80), debit: num(t.debit), credit: num(t.credit), balance: num(t.balance) }))
    : [];
  const acct = str(raw.accountNumber)?.replace(/\D/g, "") || null;
  const ifsc = str(raw.ifsc)?.toUpperCase().replace(/\s/g, "") || null;
  return {
    holderName: str(raw.holderName, 80),
    accountNumber: acct && acct.length >= 8 && acct.length <= 18 ? acct : null,
    bankName: str(raw.bankName, 80),
    branch: str(raw.branch, 80),
    ifsc: ifsc && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) ? ifsc : null,
    address: str(raw.address, 200),
    txns,
  };
}
