/**
 * The hard cases: suicide, murder, natural calamity, the age and lien lines, a premium the bank
 * returned and then took, and the state-by-state toll-free numbers. Each expectation cites the
 * official text it follows (jansuraksha.gov.in FAQs, Rules and claim forms).
 */
import { describe, expect, it } from "vitest";
import { start, turn, withPassbook } from "./dialogue";
import { numberSpoken, TOLLFREE, tollFreeFor, tollFreePrinted, tollFreeSentence } from "./helpline";
import { parseAccidentNature, parseCause, parseState } from "./nlu";
import { assess, buildChecklist, decidePMJJBY, decidePMSBY } from "./rules";
import { emptyClaim, type ClaimData, type Passbook } from "./types";

const claim = (over: Partial<ClaimData>): ClaimData => ({ ...emptyClaim(), ...over });
const codes = (d: { reasons: { code: string }[] }) => d.reasons.map((r) => r.code);

const activePassbook: Passbook = {
  txns: [
    { date: "2025-05-27", narration: "PMSBY PREMIUM", debit: 20 },
    { date: "2025-05-27", narration: "PMJJBY RENEWAL", debit: 436 },
    { date: "2026-05-26", narration: "PMSBY PREM ATD", debit: 20 },
    { date: "2026-05-26", narration: "PMJJBY PREM ATD", debit: 436 },
    { date: "2026-08-14", narration: "CASH WDL", debit: 2000 },
  ],
};

describe("cause words", () => {
  it.each([
    ["उन्होंने आत्महत्या कर ली", "suicide"],
    ["फांसी लगा ली थी", "suicide"],
    ["he took his own life", "suicide"],
    ["அவர் தற்கொலை செய்துகொண்டார்", "suicide"],
    ["उनकी हत्या हुई थी", "murder"],
    ["he was stabbed outside the market", "murder"],
    ["கொலை செய்யப்பட்டார்", "murder"],
    ["बाढ़ में बह गए", "natural_calamity"],
    ["the house fell in the earthquake", "natural_calamity"],
    ["புயலில் மரம் விழுந்தது", "natural_calamity"],
  ])("%s → %s", (text, cause) => {
    expect(parseCause(text)).toBe(cause);
  });

  it("does not read 'poison' or a bare 'मार दिया' as suicide or murder: both are too often something else", () => {
    expect(parseCause("ज़हर खा लिया")).not.toBe("suicide");
    expect(parseCause("साँप ने मार दिया")).not.toBe("murder");
  });

  it("names the calamity for the form", () => {
    expect(parseAccidentNature("बाढ़ में बह गए", "natural_calamity", null)).toMatch(/Natural calamity \(flood\)/);
    expect(parseAccidentNature("उनकी हत्या हुई थी", "murder", null)).toBe("Murder");
  });
});

describe("suicide, murder, calamity (PMSBY FAQ Q14, Q21, Q22; PMJJBY FAQ Q17)", () => {
  const on = { deathDate: "2026-09-14" as const };

  it("PMSBY does not pay for suicide; PMJJBY does", () => {
    const s = decidePMSBY({ claim: claim({ ...on, cause: "suicide" }), passbook: activePassbook });
    expect(s.verdict).toBe("not_payable");
    expect(codes(s)).toContain("suicide_excluded");
    const j = decidePMJJBY({ claim: claim({ ...on, cause: "suicide" }), passbook: activePassbook });
    expect(j.verdict).toBe("eligible");
    expect(codes(j)).toContain("any_cause_named");
  });

  it("PMSBY pays for murder, with an FIR on the checklist", () => {
    const s = decidePMSBY({ claim: claim({ ...on, cause: "murder" }), passbook: activePassbook });
    expect(s.verdict).toBe("eligible");
    expect(codes(s)).toContain("murder_covered");
    const { items } = buildChecklist("PMSBY", claim({ ...on, cause: "murder" }));
    expect(items.map((i) => i.key)).toContain("fir");
  });

  it("PMSBY pays for a natural calamity", () => {
    const s = decidePMSBY({ claim: claim({ ...on, cause: "natural_calamity" }), passbook: activePassbook });
    expect(s.verdict).toBe("eligible");
    expect(codes(s)).toContain("calamity_covered");
  });

  it("the lien does not stop a murder or calamity death: both are accidents for PMJJBY too", () => {
    const fresh: Passbook = { txns: [{ date: "2026-09-01", narration: "PMJJBY ENROL", debit: 436 }] };
    for (const cause of ["murder", "natural_calamity"] as const) {
      const j = decidePMJJBY({ claim: claim({ ...on, cause }), passbook: fresh });
      expect(j.verdict).toBe("eligible");
      expect(codes(j)).toContain("lien_accident_ok");
    }
  });

  it("a suicide inside the 30-day lien is not paid by PMJJBY either", () => {
    const fresh: Passbook = { txns: [{ date: "2026-09-01", narration: "PMJJBY ENROL", debit: 436 }] };
    expect(decidePMJJBY({ claim: claim({ ...on, cause: "suicide" }), passbook: fresh }).verdict).toBe("not_payable");
  });
});

describe("the age line (PMSBY Rules: 70, PMJJBY Rules 9(1): 55, both age nearer birthday)", () => {
  const on = { deathDate: "2026-09-14" as const, cause: "road_accident" as const };

  it("a told age one under the cap goes to the bank's record, not 'eligible'", () => {
    const d = decidePMSBY({ claim: claim({ ...on, deceasedAge: 69 }), passbook: activePassbook });
    expect(d.verdict).toBe("check_with_bank");
    expect(codes(d)).toContain("age_boundary");
    const j = decidePMJJBY({ claim: claim({ ...on, deceasedAge: 54 }), passbook: activePassbook });
    expect(j.verdict).toBe("check_with_bank");
    expect(codes(j)).toContain("age_boundary");
  });

  it("a told age at the cap is past it: completed years can only round up", () => {
    expect(decidePMSBY({ claim: claim({ ...on, deceasedAge: 70 }), passbook: activePassbook }).verdict).toBe("not_payable");
    expect(decidePMJJBY({ claim: claim({ ...on, deceasedAge: 55 }), passbook: activePassbook }).verdict).toBe("not_payable");
  });

  it("with a date of birth there is no guessing: 69 nearer birthday is inside", () => {
    // 1 Sept 1957 → 69 years and 13 days on 14 Sept 2026: nearer birthday 69.
    const d = decidePMSBY({ claim: claim({ ...on, deceasedAge: 69 }), passbook: activePassbook, dob: "1957-09-01" });
    expect(d.verdict).toBe("eligible");
  });

  it("under 18 could not have been enrolled", () => {
    const d = decidePMSBY({ claim: claim({ ...on, deceasedAge: 16 }), passbook: activePassbook });
    expect(d.verdict).toBe("not_payable");
    expect(codes(d)).toContain("age_below_entry");
  });

  it("the speech names the age line when it sends the family to the bank", () => {
    let r = start("en");
    const heard: string[] = [];
    r = turn(r.state, "My father Ram died on 14 September in a road accident. He was 69.", { today: "2026-11-28" });
    r = turn(r.state, "same day, around 4 in the evening", { today: "2026-11-28" });
    heard.push(...r.say.map((u) => u.text));
    r = withPassbook(r.state, activePassbook, { today: "2026-11-28" });
    heard.push(...r.say.map((u) => u.text));
    expect(heard.join(" ")).toMatch(/70-year line/);
  });
});

describe("the 30-day lien line (PMJJBY Rules; claim form 'within 30 days')", () => {
  const fresh: Passbook = { txns: [{ date: "2026-08-20", narration: "PMJJBY ENROL", debit: 436 }] };
  const at = (deathDate: string) => decidePMJJBY({ claim: claim({ cause: "illness", deathDate }), passbook: fresh });

  it("29 to 31 days: the bank's enrolment date decides", () => {
    for (const d of ["2026-09-18", "2026-09-19", "2026-09-20"]) {
      expect(at(d).verdict).toBe("check_with_bank");
      expect(codes(at(d))).toContain("lien_boundary");
    }
  });

  it("clearly inside or outside: decided", () => {
    expect(at("2026-09-17").verdict).toBe("not_payable");
    expect(at("2026-09-21").verdict).toBe("eligible");
  });
});

describe("a premium returned, then taken later", () => {
  const pb = (scheme: "PMSBY" | "PMJJBY", amount: number): Passbook => ({
    txns: [
      { date: "2025-05-27", narration: `${scheme} PREMIUM`, debit: amount },
      { date: "2026-05-26", narration: "ATD RETURN INSUFF BAL", debit: 0 },
      { date: "2026-07-10", narration: `${scheme} PREMIUM`, debit: amount },
      { date: "2026-08-14", narration: "CASH WDL", debit: 200 },
    ],
  });

  it("PMSBY: reinstatement is at the insurer's 'sole discretion', so the bank must confirm", () => {
    const d = decidePMSBY({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14" }), passbook: pb("PMSBY", 20) });
    expect(d.verdict).toBe("check_with_bank");
    expect(codes(d)).toContain("reinstated_discretion");
  });

  it("PMJJBY: reinstated cover is fresh, so the 30-day lien counts from the late premium (Rules 9(4))", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-07-25" }), passbook: pb("PMJJBY", 436) });
    expect(d.lien?.enrolledOn).toBe("2026-07-10");
    expect(d.verdict).toBe("not_payable");
  });
});

describe("the late note counts from the right day", () => {
  it("from the accident for PMSBY (its form: 'of the occurrence of the accident')", () => {
    const a = assess({ claim: claim({ cause: "road_accident", accidentDate: "2026-08-01", deathDate: "2026-08-20" }), passbook: activePassbook }, "2026-09-10");
    expect(a.lateNote).toMatch(/40 days since the accident/);
    expect(a.lateNote).toMatch(/no cut-off date/);
  });

  it("from the death when only PMJJBY is in play", () => {
    const a = assess({ claim: claim({ cause: "suicide", deathDate: "2026-08-01" }), passbook: activePassbook }, "2026-09-10");
    expect(a.lateNote).toMatch(/40 days since the death/);
  });

  it("never says the claim is time-barred", () => {
    const a = assess({ claim: claim({ cause: "illness", deathDate: "2025-08-01" }), passbook: activePassbook }, "2026-09-10");
    expect(a.lateNote).not.toMatch(/barred|too late|expired/i);
  });
});

describe("toll-free numbers (jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf)", () => {
  it("gives the family's state, not one number for everyone", () => {
    expect(tollFreeFor("Tamil Nadu")?.numbers).toEqual(["1800-425-4415"]);
    expect(tollFreeFor("Bihar")?.numbers).toEqual(["1800-345-6195"]);
    expect(tollFreeFor("Uttar Pradesh")?.numbers).toHaveLength(2);
    // 1800-180-1111 is the PNB line for Punjab, Haryana and Chandigarh only.
    expect(TOLLFREE.filter((t) => t.numbers.includes("1800-180-1111")).map((t) => t.state).sort()).toEqual(["Chandigarh", "Haryana", "Punjab"]);
  });

  it("speaks the number in groups and in the family's language", () => {
    expect(numberSpoken("1800-425-4415")).toBe("1800 425 4415");
    expect(tollFreeSentence("hi", "Bihar")).toBe("बिहार का नंबर है 1800 345 6195।");
    expect(tollFreeSentence("ta", "Tamil Nadu")).toMatch(/தமிழ்நாடு எண்: 1800 425 4415/);
  });

  it("with no state, points at the picker instead of guessing", () => {
    expect(tollFreeSentence("en", null)).toMatch(/Pick your state on the screen/);
    expect(tollFreeSentence("en", null)).not.toMatch(/\d/);
  });

  it("a state the list leaves out sends the family to the branch", () => {
    expect(tollFreeFor("Ladakh")).toBeNull();
    expect(tollFreeSentence("en", "Ladakh")).toMatch(/no number for Ladakh/);
  });

  it("the printed line names the state's number and where the full list is", () => {
    expect(tollFreePrinted("Tamil Nadu")).toEqual([
      "Jan Suraksha toll-free for Tamil Nadu: 1800-425-4415",
      "Every state's number: jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf",
    ]);
    expect(tollFreePrinted(null)).toEqual(["Jan Suraksha toll-free numbers, state by state: jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf"]);
  });

  it("every state in the list can be heard", () => {
    for (const t of TOLLFREE) expect(parseState(t.state)).toBe(t.state);
  });

  it.each([
    ["हम गोवा में रहते हैं", "Goa"],
    ["from Manipur", "Manipur"],
    ["त्रिपुरा", "Tripura"],
    ["Jammu and Kashmir", "Jammu and Kashmir"],
  ])("hears %s", (text, state) => {
    expect(parseState(text)).toBe(state);
  });
});

describe("the dialogue keeps suicide a family's word, never a model's guess", () => {
  const today = "2026-11-28";

  it("ignores a 'suicide' hint when the family did not say it", () => {
    let r = start("hi");
    r = turn(r.state, "मेरे पति रमेश का 10 नवंबर को देहांत हो गया।", { today, hints: { cause: "suicide" } });
    expect(r.state.claim.cause).not.toBe("suicide");
  });

  it("says plainly that Jeevan Jyoti still pays when the family says it", () => {
    let r = start("hi");
    r = turn(r.state, "मेरे पति रमेश का 10 नवंबर को देहांत हो गया। उन्होंने फांसी लगा ली थी। चालीस साल के थे।", { today });
    expect(r.state.claim.cause).toBe("suicide");
    r = withPassbook(r.state, activePassbook, { today });
    const v = r.say.map((u) => u.text).join(" ");
    expect(v).toMatch(/सुरक्षा बीमा आत्महत्या पर नहीं मिलता/);
    expect(v).toMatch(/जीवन ज्योति बीमा किसी भी कारण से मृत्यु पर 2 लाख/);
    expect(r.state.forms).toEqual(["PMJJBY"]);
  });
});
