import { describe, expect, it } from "vitest";
import { clearSession, loadSession, looksLikeConversation, RESUME_MAX_AGE_MS, RESUME_VERSION, saveSession } from "./resume";
import { start, turn } from "./dialogue";
import { LANGS } from "./types";

function memory() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

const valid = (d: unknown): d is ReturnType<typeof convo> => looksLikeConversation(d, LANGS);

function convo() {
  const r0 = start("hi");
  const r1 = turn(r0.state, "मेरे पति", { today: "2026-11-28" });
  return {
    lang: "hi",
    res: r1,
    msgs: [
      { id: 1, kind: "text", who: "aasra", text: r0.say[0].text },
      { id: 2, kind: "text", who: "family", text: "मेरे पति" },
    ],
    nextId: 3,
  };
}

describe("picking a conversation up after a reload", () => {
  it("a claim half told comes back exactly as it was", () => {
    const s = memory();
    const c = convo();
    expect(saveSession("k", c, 1_000, s)).toBe(true);
    const back = loadSession("k", valid, 2_000, s);
    expect(back).toEqual(JSON.parse(JSON.stringify(c)));
    expect(back?.res.state.step).toBe(c.res.state.step);
  });

  it("a tab left open too long starts fresh, and the old snapshot is removed", () => {
    const s = memory();
    saveSession("k", convo(), 0, s);
    expect(loadSession("k", valid, RESUME_MAX_AGE_MS + 1, s)).toBeNull();
    expect(s.m.has("k")).toBe(false);
  });

  it("a snapshot from another version of the app is ignored rather than misread", () => {
    const s = memory();
    s.setItem("k", JSON.stringify({ v: RESUME_VERSION + 1, savedAt: 0, data: convo() }));
    expect(loadSession("k", valid, 1, s)).toBeNull();
    expect(s.m.has("k")).toBe(false);
  });

  it.each([
    ["not JSON", "{oops"],
    ["no state", JSON.stringify({ v: RESUME_VERSION, savedAt: 0, data: { lang: "hi", res: {}, msgs: [], nextId: 1 } })],
    ["an unknown language", JSON.stringify({ v: RESUME_VERSION, savedAt: 0, data: { ...convo(), lang: "fr" } })],
    ["bubbles without ids", JSON.stringify({ v: RESUME_VERSION, savedAt: 0, data: { ...convo(), msgs: [{ kind: "text" }] } })],
    ["a clock that went backwards", JSON.stringify({ v: RESUME_VERSION, savedAt: 10_000, data: convo() })],
  ])("a corrupted snapshot (%s) is cleared, never crashes the page", (_why, raw) => {
    const s = memory();
    s.setItem("k", raw);
    expect(loadSession("k", valid, 5, s)).toBeNull();
    expect(s.m.has("k")).toBe(false);
  });

  it("a full or blocked storage never breaks the conversation", () => {
    const broken = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(saveSession("k", convo(), 0, broken)).toBe(false);
    expect(loadSession("k", valid, 0, broken)).toBeNull();
    expect(() => clearSession("k", broken)).not.toThrow();
    expect(saveSession("k", convo(), 0, null)).toBe(false);
    expect(loadSession("k", valid, 0, null)).toBeNull();
  });

  it("Erase everything leaves nothing behind", () => {
    const s = memory();
    saveSession("k", convo(), 0, s);
    clearSession("k", s);
    expect(s.m.size).toBe(0);
  });
});
