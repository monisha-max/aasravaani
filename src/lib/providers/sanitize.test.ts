import { describe, expect, it } from "vitest";
import { cleanKeyterms, sanitizeHints, sanitizePassbook } from "./sarvam";

describe("model output is untrusted", () => {
  it("keeps only schema keys with the right types from slot hints", () => {
    const h = sanitizeHints(JSON.stringify({ deceasedName: "Ramesh Kumar", deathDate: "20 Nov", cause: "alien", payeeAccount: "12345678901", extra: "x" }));
    expect(h).toEqual({ deceasedName: "Ramesh Kumar" });
  });

  it("never lets a long digit run in through a free-text hint", () => {
    expect(sanitizeHints(JSON.stringify({ accidentPlace: "Account 38471029563" }))).toEqual({});
  });

  it("accepts valid ISO dates and known causes", () => {
    expect(sanitizeHints(JSON.stringify({ deathDate: "2026-11-20", cause: "snakebite" }))).toEqual({ deathDate: "2026-11-20", cause: "snakebite" });
  });

  it("drops malformed JSON instead of repairing it", () => {
    expect(sanitizeHints("not json")).toEqual({});
  });

  it("extracts a passbook from a chatty reply and validates IFSC, account and rows", () => {
    const reply = `Sure! Here is the data:\n{"holderName":"RAMESH KUMAR","accountNumber":"3847 1029 563","ifsc":"ubgb0000417","bankName":"Uttar Bihar Gramin Bank",
      "txns":[{"date":"2026-05-26","narration":"PMSBY PREM ATD","debit":"20","credit":null,"balance":"6,190"},{"date":"26/05/2026","narration":"bad date"}]}\nHope this helps.`;
    const pb = sanitizePassbook(reply);
    expect(pb.holderName).toBe("RAMESH KUMAR");
    expect(pb.accountNumber).toBe("38471029563");
    expect(pb.ifsc).toBe("UBGB0000417");
    expect(pb.txns).toEqual([{ date: "2026-05-26", narration: "PMSBY PREM ATD", debit: 20, credit: null, balance: 6190 }]);
  });

  it("rejects an IFSC that does not fit the RBI pattern", () => {
    expect(sanitizePassbook(`{"ifsc":"UBGB1000417","txns":[]}`).ifsc).toBeNull();
  });

  it("returns an empty passbook when nothing parses", () => {
    expect(sanitizePassbook("I cannot read this image")).toEqual({ holderName: null, accountNumber: null, bankName: null, branch: null, ifsc: null, address: null, txns: [] });
  });

  it("caps recogniser keyterms at Sarvam's documented limits", () => {
    const terms = cleanKeyterms([...Array.from({ length: 80 }, (_, i) => `t${i}`), "x".repeat(100), " t1 "]);
    expect(terms.length).toBe(50);
    expect(terms.every((t) => t.length <= 64)).toBe(true);
  });
});
