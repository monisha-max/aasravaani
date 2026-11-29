/**
 * One wrapper for every API route, so each gets the same guards and the same error mapping:
 *   ClientError -> its 4xx, NotConfigured -> 503, UpstreamError -> 502/504, anything else -> 500.
 * Also: same-origin check (these routes spend a paid API key) and a small per-IP rate limit.
 * Bodies are never logged: they carry a grieving family's voice and personal details.
 */
import "server-only";
import { ClientError, NotConfigured, UpstreamError } from "./errors";

type Handler = (req: Request) => Promise<Response>;

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
const hits = new Map<string, { n: number; since: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.since > WINDOW_MS) {
    hits.set(ip, { n: 1, since: now });
    if (hits.size > 5000) hits.clear(); // best effort; a real deployment would use a shared store
    return false;
  }
  h.n += 1;
  return h.n > MAX_PER_WINDOW;
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

export function route(name: string, fn: Handler): Handler {
  return async (req) => {
    if (!sameOrigin(req)) return Response.json({ error: "cross-origin requests are not allowed" }, { status: 403 });
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (rateLimited(ip)) return Response.json({ error: "too many requests, slow down" }, { status: 429, headers: { "Retry-After": "30" } });
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof ClientError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof NotConfigured) return Response.json({ error: e.message, notConfigured: e.capability }, { status: 503 });
      if (e instanceof UpstreamError) {
        console.error(`[${name}] upstream`, e.message);
        return Response.json({ error: "the speech service did not answer, please try again" }, { status: e.status });
      }
      console.error(`[${name}] unexpected`, (e as Error)?.name, (e as Error)?.message);
      return Response.json({ error: "something went wrong on our side" }, { status: 500 });
    }
  };
}

/** Parses multipart form data; a malformed body is the caller's mistake (400), not ours. */
export async function formData(req: Request): Promise<FormData> {
  try {
    return await req.formData();
  } catch {
    throw new ClientError("expected multipart/form-data");
  }
}

export async function json<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ClientError("expected a JSON body");
  }
}
