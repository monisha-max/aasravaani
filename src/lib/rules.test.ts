import { describe, expect, it } from "vitest";
import {
  assess,
  buildChecklist,
  carryList,
  checkCover,
  checklistComplete,
  coverYearOf,
  coverYearPaidBy,
  decidePMJJBY,
  decidePMSBY,
  detectPremiumDebits,
  formsToFile,
  pmjjbyProRataPremium,
} from "./rules";
import { emptyClaim, type ClaimData, type Passbook } from "./types";
import { ageNearerBirthday, isISODate } from "./dates";

const claim = (over: Partial<ClaimData>): ClaimData => ({ ...emptyClaim(), ...over });

const activePassbook: Passbook = {
  txns: [
    { date: "2025-05-27", narration: "PMSBY PREMIUM", debit: 20 },
    { date: "2025-05-27", narration: "PMJJBY RENEWAL", debit: 436 },
    { date: "2026-05-26", narration: "PMSBY PREM ATD", debit: 20 },
    { date: "2026-05-26", narration: "PMJJBY PREM ATD", debit: 436 },
    { date: "2026-08-14", narration: "CASH WDL", debit: 2000 },
  ],
};

const lapsedPassbook: Passbook = {
  txns: [
    { date: "2024-05-25", narration: "PMSBY PREMIUM", debit: 20 },
    { date: "2024-05-25", narration: "PMJJBY PREMIUM", debit: 436 },
    // May 2025 and May 2026 renewals missing: low balance.
    { date: "2026-05-26", narration: "ATD RETURN INSUFF BAL", debit: 0 },
  ],
};

describe("cover year", () => {
  it("runs 1 June to 31 May", () => {
    expect(coverYearOf("2026-09-10")).toMatchObject({ start: "2026-06-01", end: "2027-05-31", label: "2026-27" });
    expect(coverYearOf("2027-05-31")).toMatchObject({ start: "2026-06-01" });
    expect(coverYearOf("2026-05-31")).toMatchObject({ start: "2025-06-01" });
  });

  it("treats a May debit as the renewal for the coming year", () => {
    expect(coverYearPaidBy("2026-05-26", "PMSBY", 20).start).toBe("2026-06-01");
    expect(coverYearPaidBy("2026-06-15", "PMSBY", 20).start).toBe("2026-06-01");
  });

  it("treats the Rs 114 PMJJBY premium in May as late enrolment to 31 May", () => {
    expect(coverYearPaidBy("2026-05-10", "PMJJBY", 114).start).toBe("2025-06-01");
  });

  it("uses the published pro-rata table", () => {
    expect([6, 7, 8].map(pmjjbyProRataPremium)).toEqual([436, 436, 436]);
    expect([9, 10, 11].map(pmjjbyProRataPremium)).toEqual([342, 342, 342]);
    expect([12, 1, 2].map(pmjjbyProRataPremium)).toEqual([228, 228, 228]);
    expect([3, 4, 5].map(pmjjbyProRataPremium)).toEqual([114, 114, 114]);
  });
});

describe("premium detection", () => {
  it("confirms only when amount and narration both match", () => {
    const d = detectPremiumDebits({
      txns: [
        { date: "2026-05-20", narration: "PMSBY", debit: 20 },
        { date: "2026-05-20", narration: "UPI/CHAI", debit: 20 },
        { date: "2026-05-20", narration: "INS PREM AUTO DEBIT", debit: 436 },
      ],
    });
    expect(d.filter((x) => x.strength === "confirmed").map((x) => x.scheme)).toEqual(["PMSBY"]);
    expect(d.find((x) => x.txn.narration === "UPI/CHAI")).toBeUndefined();
    expect(d.find((x) => x.amount === 436)?.strength).toBe("possible");
  });
});

describe("checkCover", () => {
  it("is active when the May renewal precedes the death", () => {
    const c = checkCover(activePassbook, "PMSBY", "2026-09-14");
    expect(c.status).toBe("active");
    expect(c.coverFrom).toBe("2026-06-01");
    expect(c.coverTo).toBe("2027-05-31");
  });

  it("starts cover on the debit date when the debit is after 1 June", () => {
    const pb: Passbook = { txns: [{ date: "2026-07-10", narration: "PMSBY", debit: 20 }] };
    expect(checkCover(pb, "PMSBY", "2026-07-05").status).toBe("not_yet_started");
    const ok = checkCover(pb, "PMSBY", "2026-07-11");
    expect(ok.status).toBe("active");
    expect(ok.coverFrom).toBe("2026-07-10");
  });

  it("is lapsed when renewals stopped", () => {
    const c = checkCover(lapsedPassbook, "PMJJBY", "2026-09-14");
    expect(c.status).toBe("lapsed");
  });

  it("reports no evidence (not lapsed) when the pages miss the renewal window", () => {
    expect(checkCover({ txns: [] }, "PMSBY", "2026-09-14").status).toBe("no_evidence");
    const lateOnly: Passbook = { txns: [{ date: "2026-08-01", narration: "CASH WDL", debit: 500 }] };
    expect(checkCover(lateOnly, "PMSBY", "2026-09-14").status).toBe("no_evidence");
  });

  it("reports not_found when the pages span the renewal window with no premium", () => {
    const pb: Passbook = {
      txns: [
        { date: "2026-04-10", narration: "CASH DEP", credit: 1000 },
        { date: "2026-08-01", narration: "CASH WDL", debit: 500 },
      ],
    };
    const c = checkCover(pb, "PMSBY", "2026-09-14");
    expect(c.status).toBe("not_found");
    const d = decidePMSBY({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14" }), passbook: pb });
    expect(d.verdict).toBe("unlikely");
  });

  it("surfaces failed auto-debits as evidence of lapse", () => {
    const c = checkCover(lapsedPassbook, "PMSBY", "2026-09-14");
    expect(c.failedDebits.length).toBe(1);
    expect(c.explanation).toMatch(/failed auto-debit/);
  });
});

describe("PMSBY decision", () => {
  it("pays for a road accident with active cover", () => {
    const d = decidePMSBY({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14" }), passbook: activePassbook });
    expect(d.verdict).toBe("eligible");
    expect(d.amount).toBe(200000);
  });

  it("never pays for illness", () => {
    const d = decidePMSBY({ claim: claim({ cause: "illness", deathDate: "2026-09-14" }), passbook: activePassbook });
    expect(d.verdict).toBe("not_payable");
    expect(d.reasons[0].code).toBe("not_accident");
  });

  it("uses the accident date, not the death date, for cover", () => {
    // Accident on 30 May 2026 (cover year 2025-26, paid by May 2025), death on 3 June.
    const pb: Passbook = { txns: [{ date: "2025-05-27", narration: "PMSBY", debit: 20 }] };
    const d = decidePMSBY({ claim: claim({ cause: "road_accident", accidentDate: "2026-05-30", deathDate: "2026-06-03" }), passbook: pb });
    expect(d.verdict).toBe("eligible");
  });

  it("stops at age 70 (nearer birthday)", () => {
    const d = decidePMSBY({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14", deceasedAge: 70 }), passbook: activePassbook });
    expect(d.verdict).toBe("not_payable");
    expect(d.reasons.at(-1)?.code).toBe("age_cap");
  });

  it("asks for the cause before deciding", () => {
    expect(decidePMSBY({ claim: claim({ deathDate: "2026-09-14" }), passbook: activePassbook }).verdict).toBe("need_info");
  });
});

describe("PMJJBY decision and lien", () => {
  const freshJoin: Passbook = { txns: [{ date: "2026-08-20", narration: "PMJJBY ENROL", debit: 436 }] };

  it("pays on death from illness after the lien", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-09-25" }), passbook: freshJoin });
    expect(d.verdict).toBe("eligible");
    expect(d.lien?.applies).toBe(false);
  });

  it("refuses illness death inside the 30-day lien", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-09-10" }), passbook: freshJoin });
    expect(d.verdict).toBe("not_payable");
    expect(d.reasons.at(-1)?.code).toBe("lien");
  });

  it("pays an accident inside the lien", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "snakebite", deathDate: "2026-09-10" }), passbook: freshJoin });
    expect(d.verdict).toBe("eligible");
    expect(d.lien?.applies).toBe(true);
    expect(d.reasons.some((r) => r.code === "lien_accident_ok")).toBe(true);
  });

  it("does not apply the lien to continuous renewals", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-06-10" }), passbook: activePassbook });
    expect(d.verdict).toBe("eligible");
    expect(d.lien?.applies).toBe(false);
  });

  it("re-applies the lien after a gap year (cover treated as fresh)", () => {
    const pb: Passbook = {
      txns: [
        { date: "2024-05-25", narration: "PMJJBY", debit: 436 },
        { date: "2026-06-05", narration: "PMJJBY", debit: 436 },
      ],
    };
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-06-20" }), passbook: pb });
    expect(d.verdict).toBe("not_payable");
    expect(d.lien?.enrolledOn).toBe("2026-06-05");
  });

  it("stops at age 55", () => {
    const d = decidePMJJBY({ claim: claim({ cause: "illness", deathDate: "2026-09-14", deceasedAge: 55 }), passbook: activePassbook });
    expect(d.verdict).toBe("not_payable");
  });
});

describe("document checklist", () => {
  it("snakebite needs only a hospital record (PMSBY fn 6(3))", () => {
    const { route, items } = buildChecklist("PMSBY", claim({ cause: "snakebite" }));
    expect(route.id).toBe("hospital_record");
    expect(items.map((i) => i.key)).not.toContain("fir");
    expect(items.map((i) => i.key)).not.toContain("postmortem");
    expect(items.map((i) => i.key)).toContain("hospital_record");
  });

  it("road accident needs proof + FIR + post-mortem, with magistrate as an alternative", () => {
    const { route, items } = buildChecklist("PMSBY", claim({ cause: "road_accident" }));
    expect(route.id).toBe("proof_fir_pm");
    const keys = items.map((i) => i.key);
    expect(keys).toEqual(expect.arrayContaining(["death_certificate", "fir", "postmortem", "magistrate_certificate"]));
    expect(items.find((i) => i.key === "magistrate_certificate")?.optional).toBe(true);
  });

  it("drowning is not auto-routed to hospital record (only snakebite / tree fall are named)", () => {
    expect(buildChecklist("PMSBY", claim({ cause: "drowning" })).route.id).toBe("proof_fir_pm");
  });

  it("PMJJBY illness needs any one proof of death", () => {
    const { route, items } = buildChecklist("PMJJBY", claim({ cause: "illness" }));
    expect(route.id).toBe("proof_only");
    expect(items.map((i) => i.key)).not.toContain("fir");
  });

  it("PMJJBY accident outside the lien needs only proof of death", () => {
    expect(buildChecklist("PMJJBY", claim({ cause: "road_accident" }), { lienApplies: false }).route.id).toBe("proof_only");
    expect(buildChecklist("PMJJBY", claim({ cause: "road_accident" }), { lienApplies: true }).route.id).toBe("proof_fir_pm");
  });

  it("legal heir path adds the heir certificate", () => {
    const { items } = buildChecklist("PMJJBY", claim({ cause: "illness", claimantRole: "legal_heir", nomineePredeceased: true }));
    const keys = items.map((i) => i.key);
    expect(keys).toContain("legal_heir_certificate");
    expect(keys).toContain("nominee_death_proof");
  });

  it("carry list: a paper not yet in hand is in 'missing' only, never in the bag as well", () => {
    const c = claim({ cause: "road_accident", kycDoc: "aadhaar", docsHave: ["death_certificate", "fir"] });
    const { bring, missing } = carryList(buildChecklist("PMSBY", c).items);
    const bag = bring.map((i) => i.key);
    expect(bag).toEqual(expect.arrayContaining(["death_certificate", "fir", "kyc", "claimant_passbook"]));
    expect(bag).not.toContain("postmortem");
    expect(missing.map((i) => i.key)).toEqual(["postmortem"]);
    // One paper per "any one of" group, and the optional magistrate certificate is not asked for.
    expect(bag.filter((k) => ["death_certificate", "hospital_discharge", "doctor_certificate"].includes(k))).toHaveLength(1);
    expect(bag).not.toContain("magistrate_certificate");
    // Their own ID and passbook are things to bring, not to obtain, even before they say they have them.
    const fresh = carryList(buildChecklist("PMSBY", claim({ cause: "road_accident" })).items);
    expect(fresh.missing.map((i) => i.key)).not.toContain("kyc");
    expect(fresh.missing.map((i) => i.key)).not.toContain("claimant_passbook");
  });

  it("completeness respects any-one-of groups", () => {
    const base = claim({ cause: "illness", kycDoc: "aadhaar", docsHave: ["hospital_discharge", "claimant_passbook"] });
    expect(checklistComplete(buildChecklist("PMJJBY", base).items)).toBe(true);
    expect(checklistComplete(buildChecklist("PMJJBY", { ...base, docsHave: ["claimant_passbook"] }).items)).toBe(false);
  });
});

describe("assessment", () => {
  it("road accident with active cover: both schemes, Rs 4 lakh", () => {
    const a = assess({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14" }), passbook: activePassbook }, "2026-10-01");
    expect(a.headline).toBe("go_to_bank");
    expect(a.totalLikely).toBe(400000);
    expect(formsToFile(a)).toEqual(["PMSBY", "PMJJBY"]);
  });

  it("illness with active cover: PMJJBY only", () => {
    const a = assess({ claim: claim({ cause: "illness", deathDate: "2026-09-14" }), passbook: activePassbook }, "2026-10-01");
    expect(a.totalLikely).toBe(200000);
    expect(formsToFile(a)).toEqual(["PMJJBY"]);
  });

  it("lapsed cover: honest 'do not travel'", () => {
    const a = assess({ claim: claim({ cause: "road_accident", deathDate: "2026-09-14" }), passbook: lapsedPassbook }, "2026-10-01");
    expect(a.headline).toBe("do_not_travel");
    expect(formsToFile(a)).toEqual([]);
  });

  it("late filing is a note, never a rejection", () => {
    const a = assess({ claim: claim({ cause: "road_accident", deathDate: "2026-07-01" }), passbook: activePassbook }, "2026-10-01");
    expect(a.lateNote).toMatch(/preferably within 30 days/);
    expect(a.lateNote).not.toMatch(/reject/i);
    expect(a.headline).toBe("go_to_bank");
  });
});

describe("dates", () => {
  it("validates real calendar dates", () => {
    expect(isISODate("2026-02-29")).toBe(false);
    expect(isISODate("2028-02-29")).toBe(true);
    expect(isISODate("2026-13-01")).toBe(false);
  });
  it("computes age nearer birthday", () => {
    expect(ageNearerBirthday("1956-03-01", "2026-02-01")).toBe(70); // 69y11m rounds up
    expect(ageNearerBirthday("1956-10-01", "2026-02-01")).toBe(69); // 69y4m
  });
});
