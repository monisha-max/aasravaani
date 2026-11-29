/**
 * Errors the API routes know how to map to HTTP status codes.
 *
 *  - ClientError: the request itself is wrong (no audio, file too big, bad JSON). 4xx, the caller can fix it.
 *  - NotConfigured: no API key for this capability. 503, the UI falls back to demo/browser features.
 *  - UpstreamError: the speech/LLM provider answered with an error or timed out. 502/504.
 * Anything else that escapes a route is an unexpected server fault and becomes a 500.
 */
export class ClientError extends Error {
  constructor(message: string, readonly status: 400 | 404 | 413 | 415 | 422 = 400) {
    super(message);
    this.name = "ClientError";
  }
}

export class NotConfigured extends Error {
  readonly status = 503;
  constructor(readonly capability: string) {
    super(`${capability} is not configured on this server`);
    this.name = "NotConfigured";
  }
}

export class UpstreamError extends Error {
  constructor(
    readonly provider: string,
    message: string,
    readonly upstreamStatus: number | null,
    readonly timedOut = false,
  ) {
    super(`${provider}: ${message}`);
    this.name = "UpstreamError";
  }
  get status(): 502 | 504 {
    return this.timedOut ? 504 : 502;
  }
}

/** fetch with a hard timeout; turns network failures and timeouts into UpstreamError. */
export async function fetchWithTimeout(provider: string, url: string, init: RequestInit, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (e) {
    const aborted = (e as Error)?.name === "AbortError";
    throw new UpstreamError(provider, aborted ? `no response within ${ms} ms` : "network error", null, aborted);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads Sarvam's documented error body `{ error: { message, code, request_id } }` without trusting its shape. */
export async function upstreamFailure(provider: string, res: Response): Promise<UpstreamError> {
  let detail = `HTTP ${res.status}`;
  try {
    const body = (await res.json()) as { error?: { message?: unknown; code?: unknown } };
    const code = typeof body?.error?.code === "string" ? body.error.code : null;
    const msg = typeof body?.error?.message === "string" ? body.error.message.slice(0, 200) : null;
    if (code || msg) detail += ` ${[code, msg].filter(Boolean).join(": ")}`;
  } catch {
    // non-JSON error body; the status is enough
  }
  return new UpstreamError(provider, detail, res.status);
}
