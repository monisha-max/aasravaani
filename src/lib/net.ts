/**
 * Requests from the phone to this app's own API, made for a weak signal.
 *
 *  - A hard timeout, so the screen never sits on "thinking" forever when the connection stalls.
 *  - One quiet retry when the connection drops or the speech provider answers with an error (502),
 *    so a family does not have to say the same painful sentence twice because one upload was lost.
 *
 * Nothing else is retried. A 4xx means the request itself was wrong, 429 means slow down, and 503
 * means this server has no key for the service: sending the same thing again would get the same answer.
 * Timeouts are not retried either, ours or the server's (504): the person has already waited it out once.
 */

export class NetError extends Error {
  constructor(readonly timedOut: boolean) {
    super(timedOut ? "no answer in time" : "network error");
    this.name = "NetError";
  }
}

export interface RequestOptions {
  timeoutMs: number;
  /** Extra attempts after a dropped connection or a 502. */
  retries?: number;
  /** Pause before a retry, so a flapping connection gets a moment to come back. */
  backoffMs?: number;
  /** Cancels the whole request, retries included (a new answer, "Erase everything"). */
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}

const RETRY_STATUS = new Set([502]);

/**
 * Resolves with the response, whatever its status, once it is final; the caller reads the status.
 * Rejects with NetError when no response came back, or with the abort reason if `signal` fired.
 */
export async function request(url: string, init: RequestInit, opts: RequestOptions): Promise<Response> {
  const { timeoutMs, retries = 1, backoffMs = 800, signal, fetchFn = fetch } = opts;
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw signal.reason ?? new DOMException("aborted", "AbortError");
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeoutMs);
    const onAbort = () => ctrl.abort();
    signal?.addEventListener("abort", onAbort);
    let res: Response | null = null;
    let failed = false;
    try {
      res = await fetchFn(url, { ...init, signal: ctrl.signal });
    } catch (e) {
      if (signal?.aborted) throw signal.reason ?? e;
      if (timedOut) throw new NetError(true);
      failed = true;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
    const retryable = failed || (res !== null && RETRY_STATUS.has(res.status));
    if (!retryable || attempt >= retries) {
      if (res) return res;
      throw new NetError(false);
    }
    await new Promise((r) => setTimeout(r, backoffMs * (attempt + 1)));
  }
}

/** The browser says it has no connection. Only `false` is trusted: `true` can still mean no internet. */
export function offline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}
