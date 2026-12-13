import { describe, expect, it } from "vitest";
import { ESCALATION, EDLI, otherMoney, otherMoneyLine, paysApy, RUPAY_COVER, type OtherMoney } from "./next-steps";
import { LANGS, type CauseKind, type Passbook } from "./types";

const pb = (...narrations: string[]): Passbook => ({ txns: narrations.map((narration, i) => ({ date: `2026-0${i + 1}-10`, narration, debit: 10 })) });
const keys = (cause: CauseKind | null, passbook: Passbook | null = null) => otherMoney({ cause }, passbook).map((m) => m.key);

describe("other money to ask about", () => {
  it("the account's own balance is always named first, and EDLI last, for any cause", () => {
    for (const cause of ["illness", "suicide", "road_accident", null] as const) {
      const k = keys(cause);
      expect(k[0]).toBe("own_account");
      expect(k[k.length - 1]).toBe("edli");
    }
  });

  // pmjdy.gov.in/scheme: the RuPay card's cover is "Accident Insurance Cover".
  it("names the RuPay card's cover only for an accident, never for illness or suicide", () => {
    expect(keys("road_accident")).toContain("rupay");
    expect(keys("snakebite")).toContain("rupay");
    expect(keys("illness")).not.toContain("rupay");
    expect(keys("suicide")).not.toContain("rupay");
    expect(keys(null)).not.toContain("rupay");
  });

  it("names APY only when the passbook shows it, and not for a word that merely contains the letters", () => {
    expect(paysApy(pb("APY CONTRIBUTION 210"))).toBe(true);
    expect(paysApy(pb("ATAL PENSION YOJANA"))).toBe(true);
    expect(paysApy(pb("AtalPension"))).toBe(true);
    expect(paysApy(pb("UPI/KAPYA TRADERS", "PMSBY RENEWAL"))).toBe(false);
    expect(paysApy(null)).toBe(false);
    expect(keys("illness", pb("APY CONTRIBUTION 210"))).toEqual(["own_account", "apy", "edli"]);
  });

  it("quotes the sources' figures: RuPay 1 or 2 lakh by the 28 August 2018 date; EDLI only its minimum", () => {
    const line = (key: OtherMoney["key"]) => otherMoneyLine({ key, source: null }, "en", "Kamala Rao");
    expect(RUPAY_COVER).toMatchObject({ before: 100_000, after: 200_000, enhancedFrom: "2018-08-28" });
    expect(line("rupay")).toBe(
      "If Kamala Rao's account was a Jan Dhan account with a RuPay card, ask about the card's own accident insurance: 1 lakh rupees, or 2 lakh rupees if the account was opened after 28 August 2018.",
    );
    // EPFO's page gives the maximum as both 7 lakh and 6 lakh: only the minimum is quoted.
    expect(EDLI.minimum).toBe(250_000);
    expect(line("edli")).toContain("at least 2.5 lakh rupees");
    expect(line("edli")).toMatch(/died while still in that job/);
    expect(line("edli")).not.toMatch(/up to|maximum|7 lakh|6 lakh/);
    expect(line("own_account")).toBe("The money in Kamala Rao's own account is a separate claim. Ask the bank how to claim it.");
  });

  it("asks, never promises, and fills every slot in every language", () => {
    const all: OtherMoney[] = (["own_account", "apy", "rupay", "edli"] as const).map((key) => ({ key, source: null }));
    for (const L of LANGS) {
      for (const m of all) {
        const text = otherMoneyLine(m, L, "X");
        expect(text, `${m.key} ${L}`).not.toMatch(/\{\w+\}/);
        expect(text.length, `${m.key} ${L}`).toBeGreaterThan(20);
      }
    }
    for (const m of all) expect(otherMoneyLine(m, "en", "X")).toMatch(/\bask\b/i);
    expect(all.map((m) => otherMoneyLine(m, "en", "X")).join(" ")).not.toMatch(/you will (get|receive)|guaranteed|entitled/i);
  });
});

describe("where to go if the answer is no", () => {
  // RB-IOS 2026 cl. 10(1)(f)-(g); Insurance Ombudsman Rules 2017 r.14(3).
  it("carries the ombudsman time limits and portals as the sources state them", () => {
    expect(ESCALATION.bank).toMatchObject({ replyDays: 30, fileWithinDays: 90, portal: "cms.rbi.org.in" });
    expect(ESCALATION.bank.source).toMatch(/Integrated Ombudsman Scheme, 2026, clause 10\(1\)\(e\)-\(g\)/);
    expect(ESCALATION.insurer).toMatchObject({ portal: "cioins.co.in" });
    expect(ESCALATION.insurer.source).toMatch(/Insurance Ombudsman Rules, 2017, rule 14/);
  });
});
