import { describe, expect, it } from "vitest";
import { fold, reminderFileName, renewalIcs, type Reminder } from "./reminder";

const hi: Reminder = {
  from: "2027-05-25",
  to: "2027-06-01",
  title: "बीमा: खाते में ₹456 रखिए",
  body: "PMSBY/PMJJBY का प्रीमियम 25 मई से 1 जून के बीच अपने-आप कटता है। पैसे कम हों तो बीमा बंद हो जाता है।",
};
const bytes = (s: string) => new TextEncoder().encode(s).length;
const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("renewal reminder (.ics)", () => {
  const ics = renewalIcs(hi, new Date("2026-12-09T09:14:53.120Z"));

  it("starts the day before the debit window and ends after its last day", () => {
    const lines = unfold(ics).split("\r\n");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270524");
    expect(lines).toContain("DTEND;VALUE=DATE:20270602");
    expect(lines).toContain("DTSTAMP:20261209T091453Z");
    expect(lines).toContain("UID:renewal-20270525@aasravaani");
    expect(reminderFileName(hi)).toBe("insurance-renewal-2027.ics");
  });

  it("folds every line to 75 octets, and unfolds back to the same text", () => {
    for (const l of ics.split("\r\n")) expect(bytes(l)).toBeLessThanOrEqual(75);
    expect(ics.split("\r\n").some((l) => l.startsWith(" "))).toBe(true);
    expect(unfold(ics)).toContain(`DESCRIPTION:${hi.body}`);
    expect(unfold(ics)).toContain(`SUMMARY:${hi.title}`);
  });

  it("escapes commas and semicolons in text", () => {
    const t = renewalIcs({ ...hi, title: "Keep ₹456, please; thanks", body: "x" }, new Date(0));
    expect(unfold(t)).toContain("SUMMARY:Keep ₹456\\, please\\; thanks");
  });

  it("never splits a character", () => {
    const long = "DESCRIPTION:" + "க".repeat(60);
    const parts = fold(long).split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const [i, p] of parts.entries()) {
      expect(bytes(p)).toBeLessThanOrEqual(75);
      if (i) expect(p.startsWith(" ")).toBe(true);
    }
    // Each piece is whole characters: dropping the fold spaces gives back the line exactly.
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(long);
    expect(fold("SHORT")).toBe("SHORT");
  });
});
