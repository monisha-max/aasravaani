/**
 * After the form is handed in: other money the family may be owed, and where to go if the claim is
 * refused or nobody answers.
 *
 * Every item is a question to ask, never a promise. Each scheme has its own conditions that only its
 * own records settle (whether the account was a Jan Dhan one, whether the job had PF), so the app names
 * the scheme, the condition and who to ask, and stops there. Each rule quotes its source.
 */
import { lakh, say } from "./copy";
import { formatSpoken } from "./dates";
import { isAccident, type ClaimData, type Lang, type Passbook } from "./types";

export type OtherMoneyKey = "own_account" | "apy" | "rupay" | "edli";

export interface OtherMoney {
  key: OtherMoneyKey;
  /** What the rule rests on. Null for the account's own balance, which is simply the holder's deposit. */
  source: string | null;
}

/** pmjdy.gov.in/scheme: "Accident Insurance Cover of Rs.1 lakh (enhanced to Rs. 2 lakh to new PMJDY accounts opened after 28.8.2018) is available with RuPay card". */
export const RUPAY_COVER = { before: 100_000, after: 200_000, enhancedFrom: "2018-08-28", source: "pmjdy.gov.in/scheme" } as const;

/**
 * epfo.gov.in, EDLI: "Minimum benefit: ₹2.5 lakh", "Admissible only in case of death while in service",
 * "EDLI benefit is payable to the persons eligible to receive the EPF dues", "No Employee Contribution".
 * The same page gives the maximum as both ₹7 lakh and ₹6 lakh, so only the minimum is quoted.
 */
export const EDLI = { minimum: 250_000, source: "epfo.gov.in, Employees' Deposit Linked Insurance (EDLI)" } as const;

/**
 * APY scheme notification (Gazette of India), para 13: on "the death of beneficiary ... before the age
 * of 60 years, the accumulated pension wealth till date would be given to the nominee"; para 3(ii): after
 * the subscriber's demise "the spouse ... shall be entitled to receive the same pension amount".
 */
export const APY_SOURCE = "Atal Pension Yojana scheme notification, paras 3 and 13";

/** An APY contribution in the narration. Banks print it as "APY", "APY CONTRIBUTION" or "ATAL PENSION". */
const APY_NARRATION = /\bAPY\b|ATAL\s*PENSION/i;

export function paysApy(pb: Passbook | null | undefined): boolean {
  return !!pb?.txns.some((t) => APY_NARRATION.test(t.narration));
}

/**
 * In the order to ask: the account's own balance (always theirs to claim), then what the passbook itself
 * shows (APY), then what depends on the death (RuPay, accidents only), then what depends on the job (EDLI).
 */
export function otherMoney(claim: Pick<ClaimData, "cause">, passbook: Passbook | null | undefined): OtherMoney[] {
  const out: OtherMoney[] = [{ key: "own_account", source: null }];
  if (paysApy(passbook)) out.push({ key: "apy", source: APY_SOURCE });
  // The card's cover is accident insurance: not named for illness or suicide, as isAccident leaves them out.
  if (isAccident(claim.cause)) out.push({ key: "rupay", source: RUPAY_COVER.source });
  out.push({ key: "edli", source: EDLI.source });
  return out;
}

/**
 * Where to go when the answer is no, or there is no answer. Both ombudsmen first need a written
 * complaint to the bank or insurer, and proof of it: that is why every visit ends by asking for a dated
 * acknowledgement.
 */
export const ESCALATION = {
  bank: {
    /** RB-IOS 2026 cl. 10(1)(f): no reply "within 30 days", or not satisfied with the reply. */
    replyDays: 30,
    /** Cl. 10(1)(g): "within 90 days from the date on which the timeline specified in sub-clause (1)(f) expires or the date of the last communication ..., whichever is later". */
    fileWithinDays: 90,
    portal: "cms.rbi.org.in",
    source: "Reserve Bank - Integrated Ombudsman Scheme, 2026, clause 10(1)(e)-(g)",
  },
  /**
   * Insurance Ombudsman Rules 2017, r.14(3)(a): a written representation first, then rejected, no reply
   * "within a period of one month", or not satisfied; r.14(3)(b): complain "within one year"; r.14(4):
   * the Ombudsman may condone a delay. cioins.co.in: "Insurance Ombudsman/CIO does not charge any fees
   * for grievance redressal." The month and the year are words in the copy, not numbers to compute with.
   */
  insurer: {
    portal: "cioins.co.in",
    source: "Insurance Ombudsman Rules, 2017, rule 14",
  },
} as const;

/** One item as said to the family (the brief) or printed for them (the packet, in English). `name` is how the deceased is referred to. */
export function otherMoneyLine(m: OtherMoney, lang: Lang, name: string): string {
  switch (m.key) {
    case "own_account":
      return say(lang, "more_own_account", { n: name });
    case "apy":
      return say(lang, "more_apy");
    case "rupay":
      return say(lang, "more_rupay", {
        n: name,
        before: lakh(RUPAY_COVER.before, lang),
        after: lakh(RUPAY_COVER.after, lang),
        date: formatSpoken(RUPAY_COVER.enhancedFrom, lang),
      });
    case "edli":
      return say(lang, "more_edli", { n: name, min: lakh(EDLI.minimum, lang) });
  }
}
