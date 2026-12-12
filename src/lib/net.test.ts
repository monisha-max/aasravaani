import { describe, expect, it } from "vitest";
import { NetError, request } from "./net";

/** A fake fetch that plays back a script: a status to answer with, "drop" for a lost connection, or "hang". */
function scripted(steps: Array<number | "drop" | "hang">) {
  const calls: number[] = [];
  const fn = (async (_url: string, init?: RequestInit) => {
    const step = steps[calls.length] ?? 200;
    calls.push(calls.length);
    if (step === "drop") throw new TypeError("Failed to fetch");
    if (step === "hang") {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    }
    return new Response(null, { status: step });
  }) as typeof fetch;
  return { fn, calls };
}

const quick = { timeoutMs: 200, backoffMs: 1 };

describe("requests on a weak signal", () => {
  it("a dropped connection is tried once more, quietly", async () => {
    const f = scripted(["drop", 200]);
    const res = await request("/api/listen", {}, { ...quick, fetchFn: f.fn });
    expect(res.status).toBe(200);
    expect(f.calls.length).toBe(2);
  });

  it("a provider error (502) is tried once more", async () => {
    const f = scripted([502, 200]);
    expect((await request("/x", {}, { ...quick, fetchFn: f.fn })).status).toBe(200);
    expect(f.calls.length).toBe(2);
  });

  it("gives up after one retry and reports the last answer", async () => {
    const f = scripted([502, 502, 200]);
    expect((await request("/x", {}, { ...quick, fetchFn: f.fn })).status).toBe(502);
    expect(f.calls.length).toBe(2);
  });

  it("two dropped connections end in a NetError, not a hang", async () => {
    const f = scripted(["drop", "drop"]);
    await expect(request("/x", {}, { ...quick, fetchFn: f.fn })).rejects.toMatchObject({ name: "NetError", timedOut: false });
  });

  it.each([400, 413, 415, 422, 429, 503, 504])("never retries %i: the same request would get the same answer", async (status) => {
    const f = scripted([status, 200]);
    expect((await request("/x", {}, { ...quick, fetchFn: f.fn })).status).toBe(status);
    expect(f.calls.length).toBe(1);
  });

  it("a stalled connection times out instead of leaving the screen on 'thinking'", async () => {
    const f = scripted(["hang", 200]);
    const err = await request("/x", {}, { timeoutMs: 30, backoffMs: 1, fetchFn: f.fn }).catch((e) => e);
    expect(err).toBeInstanceOf(NetError);
    expect((err as NetError).timedOut).toBe(true);
    expect(f.calls.length).toBe(1); // the person already waited it out once
  });

  it("cancelling (a new answer, Erase everything) stops it, retries included", async () => {
    const f = scripted(["hang"]);
    const ac = new AbortController();
    const p = request("/x", {}, { timeoutMs: 5_000, fetchFn: f.fn, signal: ac.signal });
    ac.abort();
    await expect(p).rejects.toBeDefined();
    await expect(p).rejects.not.toBeInstanceOf(NetError);
    expect(f.calls.length).toBe(1);
  });

  it("retries: 0 means one attempt only", async () => {
    const f = scripted(["drop", 200]);
    await expect(request("/x", {}, { ...quick, retries: 0, fetchFn: f.fn })).rejects.toBeInstanceOf(NetError);
    expect(f.calls.length).toBe(1);
  });
});
