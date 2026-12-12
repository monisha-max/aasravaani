/**
 * AasraVaani rules engine.
 *
 * Every eligibility decision in the product is made here, deterministically, from the scheme rules
 * and claim forms published on jansuraksha.gov.in. The language model never decides whether a
 * family is covered; it only helps collect the facts this module needs.
 *
 * Sources (fetched 2026-11-28):
 *  - PMSBY Rules w.e.f. 1.6.2022   https://jansuraksha.gov.in/Files/PMSBY/English/Rules.pdf
 *  - PMJJBY Rules w.e.f. 1.6.2022  https://jansuraksha.gov.in/Files/PMJJBY/English/Rules.pdf
 *  - PMSBY / PMJJBY claim-cum-discharge forms  .../Files/<scheme>/English/ClaimForm.pdf
 */
import { addDays, ageNearerBirthday, cmp, daysBetween, monthOf, yearOf, iso, type ISODate } from "./dates";
import {
  HOSPITAL_RECORD_CAUSES,
  isAccident,
  type CauseKind,
  type ClaimData,
  type DocKey,
  type Passbook,
  type Scheme,
  type Txn,
} from "./types";

// ---------------------------------------------------------------------------------------------
// Scheme constants (each line cites the rule it comes from)
// ---------------------------------------------------------------------------------------------

export const SCHEME_INFO = {
  PMSBY: {
    name: "Pradhan Mantri Suraksha Bima Yojana",
    kind: "accident",
    // "Premium: Rs. 20/- per annum per member."
    premiums: [20],
    // "a Death  Rs. 2 Lakh"
    deathBenefit: 200_000,
    // "On attaining age 70 years (age nearest birthday)."
    coverEndsAtAge: 70,
    entryAge: [18, 70] as const,
    formUrl: "https://jansuraksha.gov.in/Files/PMSBY/English/ClaimForm.pdf",
    rulesUrl: "https://jansuraksha.gov.in/Files/PMSBY/English/Rules.pdf",
    faqUrl: "https://jansuraksha.gov.in/Files/PMSBY/English/FAQ.pdf",
  },
  PMJJBY: {
    name: "Pradhan Mantri Jeevan Jyoti Bima Yojana",
    kind: "life",
    // "Rs.436/- per annum", and pro-rata 342 / 228 / 114 for late enrolment (para 3).
    premiums: [436, 342, 228, 114],
    // "Rs.2 lakh is payable on member's death due to any cause."
    deathBenefit: 200_000,
    // "On attaining age 55 years (age near birth day)" ... "entry ... not ... beyond the age of 50"
    coverEndsAtAge: 55,
    entryAge: [18, 50] as const,
    formUrl: "https://jansuraksha.gov.in/Files/PMJJBY/English/ClaimForm.pdf",
    rulesUrl: "https://jansuraksha.gov.in/Files/PMJJBY/English/Rules.pdf",
    faqUrl: "https://jansuraksha.gov.in/Files/PMJJBY/English/FAQ.pdf",
  },
} as const;

/** PMJJBY Rules para 3: the premium due for enrolment in a given calendar month. */
export function pmjjbyProRataPremium(month: number): number {
  if (month >= 6 && month <= 8) return 436;
  if (month >= 9 && month <= 11) return 342;
  if (month === 12 || month <= 2) return 228;
  return 114; // March, April, May
}

/** PMJJBY Rules para 4: "insurance cover shall not be available for death (other than due to accident) occurring during the first 30 days". */
export const PMJJBY_LIEN_DAYS = 30;

/**
 * The full annual premium the bank should debit at the renewal for the cover year starting `coverStart`.
 * The current Rules (w.e.f. 1.6.2022) set Rs 20 and Rs 436; before that revision they were Rs 12 and Rs 330.
 */
export function renewalPremium(scheme: Scheme, coverStart: ISODate): number {
  if (cmp(coverStart, "2022-06-01") < 0) return scheme === "PMSBY" ? 12 : 330;
  return SCHEME_INFO[scheme].premiums[0];
}

/** The auto-debit window opens this many days before cover starts: "after 25th May and not later than on 1st of June". */
const RENEWAL_LEAD_DAYS = 7;

// ---------------------------------------------------------------------------------------------
// Cover year
// ---------------------------------------------------------------------------------------------

/** Both rules: "The cover shall be for the one-year period stretching from 1st June to 31st May". */
export function coverYearOf(date: ISODate): { start: ISODate; end: ISODate; label: string } {
  const y = yearOf(date);
  const startYear = monthOf(date) >= 6 ? y : y - 1;
  return {
    start: iso(startYear, 6, 1),
    end: iso(startYear + 1, 5, 31),
    label: `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`,
  };
}

/**
 * Banks debit "preferably in May" for the cover year that starts on 1 June. A debit in May therefore
 * pays for the cover year starting the following 1 June, not the one ending on 31 May.
 *
 * We treat a debit made in May as paying for the next cover year (the renewal), except the PMJJBY Rs 114
 * pro-rata premium, which is late enrolment for the current year. This is an inference from "preferably
 * in May", not a stated rule, so the UI shows the matched debit and its reasoning.
 */
export function coverYearPaidBy(debitDate: ISODate, scheme: Scheme, amount: number): { start: ISODate; end: ISODate; label: string } {
  const m = monthOf(debitDate);
  // Rs 114 is the PMJJBY pro-rata premium for joining in March-May: it buys cover to 31 May only.
  const proRataToMay31 = scheme === "PMJJBY" && amount === 114;
  if (m === 5 && !proRataToMay31) {
    const y = yearOf(debitDate);
    return { start: iso(y, 6, 1), end: iso(y + 1, 5, 31), label: `${y}-${String((y + 1) % 100).padStart(2, "0")}` };
  }
  return coverYearOf(debitDate);
}

// ---------------------------------------------------------------------------------------------
// Passbook premium detection
// ---------------------------------------------------------------------------------------------

/**
 * Narration patterns seen on Indian passbooks for these premiums. These are HEURISTICS: banks do not
 * publish a standard narration, so we match the scheme acronym and common variants. An amount that
 * matches a premium but carries no recognisable narration is surfaced as "possible", never "confirmed".
 */
const NARRATION = {
  PMSBY: /\b(PMSBY|P\s?M\s?S\s?B\s?Y|SURAKSHA|SURKSHA|PMSB|ACCIDENT\s*INS|SBY)\b/i,
  PMJJBY: /\b(PMJJBY|P\s?M\s?J\s?J\s?B\s?Y|JEEVAN\s*JYOTI|JYOTI|PMJJB|JJBY|LIFE\s*INS)\b/i,
} as const;

export type MatchStrength = "confirmed" | "possible";

export interface PremiumDebit {
  scheme: Scheme;
  txn: Txn;
  amount: number;
  strength: MatchStrength;
  reason: string;
}

export function detectPremiumDebits(pb: Passbook): PremiumDebit[] {
  const out: PremiumDebit[] = [];
  for (const txn of pb.txns) {
    const amount = Number(txn.debit ?? 0);
    if (!amount) continue;
    const n = txn.narration ?? "";
    for (const scheme of ["PMSBY", "PMJJBY"] as Scheme[]) {
      const premiums: readonly number[] = SCHEME_INFO[scheme].premiums;
      const amountMatch = premiums.includes(amount);
      const nameMatch = NARRATION[scheme].test(n);
      if (amountMatch && nameMatch) {
        out.push({ scheme, txn, amount, strength: "confirmed", reason: `Rs ${amount} debit labelled "${n.trim()}"` });
      } else if (nameMatch) {
        out.push({ scheme, txn, amount, strength: "possible", reason: `"${n.trim()}" names the scheme but Rs ${amount} is not a listed premium` });
      } else if (amountMatch && /\b(INS|BIMA|PREM|POLICY|AUTO\s*DEBIT|ATD|SI\b)/i.test(n)) {
        out.push({ scheme, txn, amount, strength: "possible", reason: `Rs ${amount} insurance-like debit "${n.trim()}" without the scheme name` });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Cover status on the date of death
// ---------------------------------------------------------------------------------------------

export type CoverStatus =
  | "active" // a confirmed debit pays for the cover year containing the event
  | "likely_active" // only a "possible" debit; worth asking the bank
  | "not_yet_started" // a debit exists in that cover year but after the event
  | "lapsed" // debits exist, but none for the cover year of the event
  | "not_found" // the pages cover the renewal window and show no premium: probably not enrolled via this account
  | "no_evidence"; // the pages do not cover the renewal window, so we cannot tell

/** A cover counts as on when the passbook shows its premium, or very probably does. */
export function isCoverOn(status: CoverStatus): boolean {
  return status === "active" || status === "likely_active";
}

export interface CoverCheck {
  scheme: Scheme;
  status: CoverStatus;
  eventDate: ISODate;
  coverYear: { start: ISODate; end: ISODate; label: string };
  coverFrom: ISODate | null;
  coverTo: ISODate | null;
  debit: PremiumDebit | null;
  history: PremiumDebit[];
  firstEnrolment: ISODate | null;
  /** Auto-debit returns ("insufficient balance") seen around the renewal date. */
  failedDebits: Txn[];
  /** Lapsed covers only: what the passbook shows about the renewal that was not paid. */
  missed: MissedRenewal | null;
  explanation: string;
}

/**
 * The renewal that should have paid for the event's cover year, as the passbook shows it. A returned
 * auto-debit marked "insufficient balance" is the bank's reason, not a fact we have checked; the balance
 * printed on the passbook is what lets the family check it.
 */
export interface MissedRenewal {
  /** The returned auto-debit for this scheme, when the bank's attempt shows in the passbook. */
  returned: Txn | null;
  /** The returned line gives "insufficient balance" as the reason. */
  insufficient: boolean;
  /** The balance the passbook shows: on the returned line, or through the renewal window when no attempt shows. */
  balance: number | null;
  /** The annual premium due at that renewal. */
  premium: number;
  /** true: the balance covered the premium. false: it did not. null: the pages cannot say. */
  enough: boolean | null;
  /** When no attempt shows: the renewal window the balance was read over. */
  window: { from: ISODate; to: ISODate } | null;
}

const FAILED_DEBIT = /(INSUF|INSUFF|RETURN|RTN|FAIL|BOUNCE|UNPAID|REJECT)/i;

/** Passbook lines that look like a failed premium auto-debit. */
export function detectFailedDebits(pb: Passbook): Txn[] {
  return pb.txns.filter((t) => FAILED_DEBIT.test(t.narration ?? "") && /(ATD|AUTO|PMSBY|PMJJBY|PREM|INS|SI\b|ECS|NACH)/i.test(t.narration ?? ""));
}

/** Whether a returned auto-debit line names this scheme. A line may name neither. */
export function namesScheme(narration: string, scheme: Scheme): boolean {
  return scheme === "PMSBY" ? /PMSBY|SURAKSHA|SURKSHA/i.test(narration) : /PMJJBY|JYOTI|JEEVAN/i.test(narration);
}

/** The balance on a line, or on the nearest earlier line that prints one (a returned debit moves no money). */
function balanceOn(pb: Passbook, txn: Txn): number | null {
  for (let i = pb.txns.indexOf(txn); i >= 0; i--) {
    const b = pb.txns[i].balance;
    if (b != null && Number.isFinite(Number(b))) return Number(b);
  }
  return null;
}

/**
 * Compares the passbook balance with the premium at the renewal that did not happen.
 *  - If the bank's attempt shows (a returned auto-debit for this scheme, from two months before cover
 *    starts up to the event), the balance on that line decides. Of several attempts, the one with the
 *    most money behind it counts: one attempt with enough is enough to ask about. A line that names
 *    neither scheme may have been both premiums together, so it counts as enough only if it covered both.
 *  - If no attempt shows, the balance through the auto-debit window (25 May to 1 June) decides, and only
 *    when the pages run past the window: enough if it never fell below the premium, short if it never
 *    reached it.
 */
function missedRenewal(pb: Passbook, scheme: Scheme, cy: { start: ISODate }, eventDate: ISODate, failed: Txn[]): MissedRenewal {
  const premium = renewalPremium(scheme, cy.start);
  const other: Scheme = scheme === "PMSBY" ? "PMJJBY" : "PMSBY";
  const tries = failed.filter(
    (t) => cmp(t.date, addDays(cy.start, -60)) >= 0 && cmp(t.date, eventDate) <= 0 && (namesScheme(t.narration, scheme) || !namesScheme(t.narration, other)),
  );
  if (tries.length) {
    const scored = tries.map((t) => ({ t, balance: balanceOn(pb, t) }));
    const best = scored.filter((x) => x.balance != null).sort((a, b) => b.balance! - a.balance!)[0] ?? scored[scored.length - 1];
    // One line for one scheme is that premium. A line naming both, or neither, was the two together.
    const alone = namesScheme(best.t.narration, scheme) && !namesScheme(best.t.narration, other);
    const need = alone ? premium : premium + renewalPremium(other, cy.start);
    const enough = best.balance == null ? null : best.balance >= need ? true : best.balance < premium ? false : null;
    return { returned: best.t, insufficient: /INSUF/i.test(best.t.narration), balance: best.balance, premium, enough, window: null };
  }

  const window = { from: addDays(cy.start, -RENEWAL_LEAD_DAYS), to: cy.start };
  const entering = pb.txns.filter((t) => cmp(t.date, window.from) < 0 && t.balance != null).pop();
  const inside = pb.txns.filter((t) => cmp(t.date, window.from) >= 0 && cmp(t.date, window.to) <= 0 && t.balance != null);
  const runsPast = pb.txns.some((t) => cmp(t.date, window.to) > 0);
  const balances = [...(entering ? [entering] : []), ...inside].map((t) => Number(t.balance));
  if (!runsPast || !balances.length) return { returned: null, insufficient: false, balance: null, premium, enough: null, window };
  const low = Math.min(...balances);
  const high = Math.max(...balances);
  if (low >= premium) return { returned: null, insufficient: false, balance: low, premium, enough: true, window };
  if (high < premium) return { returned: null, insufficient: false, balance: high, premium, enough: false, window };
  return { returned: null, insufficient: false, balance: null, premium, enough: null, window };
}

/** The missed renewal, for the bank's reading. Plain English, like the rest of `explanation`. */
function missedNote(m: MissedRenewal, scheme: Scheme): string {
  if (m.returned) {
    const head = ` On ${m.returned.date} the ${scheme} auto-debit was returned ("${m.returned.narration.trim()}")`;
    if (m.balance == null) return `${head}.`;
    if (m.enough === true) return `${head}, while the passbook shows a balance of Rs ${m.balance}, more than the Rs ${m.premium} premium.`;
    if (m.enough === false) return `${head}; the passbook shows Rs ${m.balance}, less than the Rs ${m.premium} premium.`;
    return `${head}; the passbook shows Rs ${m.balance}.`;
  }
  if (!m.window || m.enough == null) return "";
  return m.enough
    ? ` No ${scheme} auto-debit appears from ${m.window.from} to ${m.window.to}, though the balance stayed at Rs ${m.balance} or more, above the Rs ${m.premium} premium.`
    : ` From ${m.window.from} to ${m.window.to} the balance was at most Rs ${m.balance}, below the Rs ${m.premium} premium.`;
}

/**
 * Decides whether a scheme's cover was in force on eventDate (the accident date for PMSBY, the date of
 * death for PMJJBY).
 *
 * Rules applied:
 *  - Cover runs 1 June to 31 May.
 *  - PMSBY: "where auto debit takes place after 1st June, the cover shall commence from the date of auto debit".
 *  - PMJJBY: late enrolment "for which risk will start from the date of auto-debit of the premium".
 */
export function checkCover(pb: Passbook, scheme: Scheme, eventDate: ISODate): CoverCheck {
  const history = detectPremiumDebits(pb)
    .filter((d) => d.scheme === scheme)
    .sort((a, b) => cmp(a.txn.date, b.txn.date));
  const cy = coverYearOf(eventDate);
  const firstEnrolment = history.find((d) => d.strength === "confirmed")?.txn.date ?? history[0]?.txn.date ?? null;

  const paying = history.filter((d) => {
    const paid = coverYearPaidBy(d.txn.date, scheme, d.amount);
    return paid.start === cy.start;
  });

  const failedDebits = detectFailedDebits(pb).filter((t) => {
    const d = daysBetween(t.date, cy.start);
    return d >= -60 && d <= 400;
  });
  const base = { scheme, eventDate, coverYear: cy, history, firstEnrolment, failedDebits, missed: null };
  const failedNote = failedDebits.length
    ? ` The passbook also shows ${failedDebits.length === 1 ? "a failed auto-debit" : "failed auto-debits"} (${failedDebits.map((t) => `${t.date} "${t.narration.trim()}"`).join(", ")}).`
    : "";

  if (paying.length === 0) {
    if (history.length === 0) {
      // Do the pages span the renewal window for this cover year (May before cover start, up to the event)?
      const windowStart = addDays(cy.start, -31);
      const before = pb.txns.some((t) => cmp(t.date, windowStart) <= 0);
      const after = pb.txns.some((t) => cmp(t.date, cy.start) >= 0 && cmp(t.date, eventDate) <= 0);
      if (before && after) {
        return {
          ...base,
          status: "not_found",
          coverFrom: null,
          coverTo: null,
          debit: null,
          explanation: `These pages run from before the renewal date through ${eventDate}, and show no ${scheme} premium.${failedNote}`,
        };
      }
      return { ...base, status: "no_evidence", coverFrom: null, coverTo: null, debit: null, explanation: `These pages do not cover the ${scheme} renewal period (May to ${eventDate}), so we cannot tell.${failedNote}` };
    }
    const last = history[history.length - 1];
    const lastPaid = `The last ${scheme} premium we found (Rs ${last.amount} on ${last.txn.date}) paid for cover year ${coverYearPaidBy(last.txn.date, scheme, last.amount).label}.`;
    // "Lapsed" needs pages that reach the last day the renewal could be debited (1 June). Pages that stop
    // earlier, even inside the auto-debit window, only show it had not been taken yet.
    const latest = pb.txns.reduce<ISODate | null>((m, t) => (!m || cmp(t.date, m) > 0 ? t.date : m), null);
    if (!latest || cmp(latest, cy.start) < 0) {
      return {
        ...base,
        status: "no_evidence",
        coverFrom: null,
        coverTo: null,
        debit: null,
        explanation: `${lastPaid} These pages end${latest ? ` on ${latest}` : ""}, before the ${cy.label} premium was due by ${cy.start}, so we cannot tell whether it was paid.`,
      };
    }
    const missed = missedRenewal(pb, scheme, cy, eventDate, failedDebits);
    return {
      ...base,
      status: "lapsed",
      coverFrom: null,
      coverTo: null,
      debit: last,
      missed,
      explanation: `${lastPaid} No premium was found for ${cy.label}, the year of ${eventDate}.${failedNote}${missedNote(missed, scheme)}`,
    };
  }

  // Prefer a confirmed match, and the earliest one in that cover year.
  const chosen = paying.find((d) => d.strength === "confirmed") ?? paying[0];
  const coverFrom = cmp(chosen.txn.date, cy.start) > 0 ? chosen.txn.date : cy.start;

  if (cmp(eventDate, coverFrom) < 0) {
    return {
      ...base,
      status: "not_yet_started",
      coverFrom,
      coverTo: cy.end,
      debit: chosen,
      explanation: `The premium for ${cy.label} was debited on ${chosen.txn.date}, after ${eventDate}. Cover starts from the debit date.`,
    };
  }

  return {
    ...base,
    status: chosen.strength === "confirmed" ? "active" : "likely_active",
    coverFrom,
    coverTo: cy.end,
    debit: chosen,
    explanation:
      chosen.strength === "confirmed"
        ? `${chosen.reason} on ${chosen.txn.date} keeps cover in force from ${coverFrom} to ${cy.end}.`
        : `${chosen.reason} on ${chosen.txn.date} may be the premium. The bank can confirm from its enrolment records.`,
  };
}

// ---------------------------------------------------------------------------------------------
// Scheme eligibility for this death
// ---------------------------------------------------------------------------------------------

/**
 * eligible        - the rules and the passbook both say this claim should pay
 * check_with_bank - plausible, but only the bank's enrolment record can confirm
 * unlikely        - no sign of enrolment in the pages shown; worth one phone call, not a trip
 * premium_missed  - enrolled, but this year's premium was not taken. The insurer will go by the premium;
 *                   why it was not taken is the bank's to answer, in writing
 * not_payable     - the rules exclude this claim (wrong cause, cover not yet started, lien, age)
 * need_info       - we have not collected enough yet
 */
export type Verdict = "eligible" | "check_with_bank" | "unlikely" | "premium_missed" | "not_payable" | "need_info";

export interface Reason {
  code: string;
  text: string;
  source?: string;
}

export interface SchemeDecision {
  scheme: Scheme;
  verdict: Verdict;
  amount: number;
  cover: CoverCheck | null;
  reasons: Reason[];
  lien?: { days: number; enrolledOn: ISODate; applies: boolean };
}

export interface DecideInput {
  claim: ClaimData;
  passbook: Passbook | null;
  /** Optional date of birth, if known from KYC. Used only for the age caps. */
  dob?: ISODate | null;
}

/**
 * PMSBY pays on accidental death only ("PMSBY is an Accident Insurance Scheme").
 * The cover check uses the accident date, because the accident must happen within cover.
 */
export function decidePMSBY({ claim, passbook, dob }: DecideInput): SchemeDecision {
  const reasons: Reason[] = [];
  const amount = SCHEME_INFO.PMSBY.deathBenefit;

  if (!claim.cause || claim.cause === "unknown") {
    return { scheme: "PMSBY", verdict: "need_info", amount, cover: null, reasons: [{ code: "cause_needed", text: "We need to know how the death happened. PMSBY pays only for accidental death." }] };
  }
  if (claim.cause === "suicide") {
    return {
      scheme: "PMSBY",
      verdict: "not_payable",
      amount,
      cover: null,
      reasons: [{ code: "suicide_excluded", text: 'PMSBY does not pay for suicide. Its FAQ (Q14) says: "While death due to suicide is not covered, that from murder is covered."', source: SCHEME_INFO.PMSBY.faqUrl }],
    };
  }
  if (!isAccident(claim.cause)) {
    return {
      scheme: "PMSBY",
      verdict: "not_payable",
      amount,
      cover: null,
      reasons: [{ code: "not_accident", text: "PMSBY covers accidental death only. A death from illness is not covered by PMSBY.", source: SCHEME_INFO.PMSBY.rulesUrl }],
    };
  }
  reasons.push({ code: "accident", text: "Accidental death is covered by PMSBY." });
  if (claim.cause === "murder") {
    reasons.push({ code: "murder_covered", text: 'PMSBY covers murder (FAQ Q14: "that from murder is covered"). A death involving a crime must be reported to the police, so the FIR is needed (FAQ Q22).', source: SCHEME_INFO.PMSBY.faqUrl });
  }
  if (claim.cause === "natural_calamity") {
    reasons.push({ code: "calamity_covered", text: 'PMSBY FAQ Q14: "Natural calamities being in the nature of accidents, any death ... resulting from such natural calamities is also covered under PMSBY."', source: SCHEME_INFO.PMSBY.faqUrl });
  }

  const event = claim.accidentDate ?? claim.deathDate;
  if (!event) {
    return { scheme: "PMSBY", verdict: "need_info", amount, cover: null, reasons: [...reasons, { code: "date_needed", text: "We need the date of the accident." }] };
  }

  const age = ageCheck("PMSBY", dob ?? null, claim.deceasedAge, event);
  if (age?.ruledOut) {
    return { scheme: "PMSBY", verdict: "not_payable", amount, cover: null, reasons: [...reasons, age.reason] };
  }

  if (!passbook) {
    return { scheme: "PMSBY", verdict: "need_info", amount, cover: null, reasons: [...reasons, { code: "passbook_needed", text: "A photo of the deceased's passbook lets us check whether the Rs 20 premium was paid." }] };
  }

  const cover = checkCover(passbook, "PMSBY", event);
  const out: SchemeDecision = { scheme: "PMSBY", amount, cover, ...coverToVerdict(cover, reasons) };
  // Rules, termination (4): after a returned auto-debit "the risk cover will be suspended and
  // reinstatement of risk cover will be at the sole discretion of Insurance Company".
  const back = reinstatedAfterReturn(cover);
  if (back && out.verdict === "eligible") {
    out.verdict = "check_with_bank";
    out.reasons.push({
      code: "reinstated_discretion",
      text: `The renewal auto-debit was returned on ${back.returned.date} and the premium was taken later, on ${back.paid.date}. PMSBY Rules say reinstatement after a lapse "will be at the sole discretion of Insurance Company", so ask the bank whether the cover was reinstated.`,
      source: SCHEME_INFO.PMSBY.rulesUrl,
    });
  }
  return withAgeBoundary(out, age);
}

/**
 * PMJJBY pays on death from any cause, except a non-accidental death within the 30-day lien
 * that applies to first-time enrolment (or re-joining) on or after 1 June 2021.
 */
export function decidePMJJBY({ claim, passbook, dob }: DecideInput): SchemeDecision {
  const reasons: Reason[] = [];
  const amount = SCHEME_INFO.PMJJBY.deathBenefit;
  const death = claim.deathDate;
  if (!death) {
    return { scheme: "PMJJBY", verdict: "need_info", amount, cover: null, reasons: [{ code: "date_needed", text: "We need the date of death." }] };
  }

  const age = ageCheck("PMJJBY", dob ?? null, claim.deceasedAge, death);
  if (age?.ruledOut) {
    return { scheme: "PMJJBY", verdict: "not_payable", amount, cover: null, reasons: [age.reason] };
  }

  reasons.push({ code: "any_cause", text: "PMJJBY pays Rs 2 lakh on death from any cause.", source: SCHEME_INFO.PMJJBY.rulesUrl });
  if (claim.cause === "suicide" || claim.cause === "murder" || claim.cause === "natural_calamity") {
    reasons.push({
      code: "any_cause_named",
      text: 'PMJJBY FAQ Q17, on natural calamities, suicide and murder: "All these events are covered as PMJJBY covers death due to any reason."',
      source: SCHEME_INFO.PMJJBY.faqUrl,
    });
  }

  if (!passbook) {
    return { scheme: "PMJJBY", verdict: "need_info", amount, cover: null, reasons: [...reasons, { code: "passbook_needed", text: "A photo of the deceased's passbook lets us check whether the PMJJBY premium was paid." }] };
  }

  const cover = checkCover(passbook, "PMJJBY", death);
  const base = coverToVerdict(cover, reasons);

  // Lien: only meaningful if cover is in force. "Enrolment" is the start of the current continuous
  // run of yearly premiums; a gap year means the cover restarted ("treated as fresh").
  let lien: SchemeDecision["lien"];
  if (isCoverOn(cover.status) && cover.coverFrom) {
    const enrolledOn = continuousEnrolmentStart(cover);
    const days = daysBetween(enrolledOn, death);
    const within = days < PMJJBY_LIEN_DAYS;
    const afterJune2021 = cmp(enrolledOn, "2021-06-01") >= 0;
    const applies = within && afterJune2021;
    lien = { days: PMJJBY_LIEN_DAYS, enrolledOn, applies };
    const notAccident = !!claim.cause && claim.cause !== "unknown" && !isAccident(claim.cause);
    // "Within 30 days" does not say whether the debit day is day 0 or day 1, and the passbook shows the
    // debit, not the enrolment. A non-accidental death a day either side of the line goes to the bank.
    if (afterJune2021 && notAccident && Math.abs(days - PMJJBY_LIEN_DAYS) <= 1) {
      return withAgeBoundary(
        {
          scheme: "PMJJBY",
          verdict: "check_with_bank",
          amount,
          cover,
          lien,
          reasons: [
            ...base.reasons,
            {
              code: "lien_boundary",
              text: `Death came ${days} days after the premium that began this cover (${enrolledOn}), right at the 30-day line, and the form does not say how the days are counted. Ask the bank for the enrolment date on its record.`,
              source: SCHEME_INFO.PMJJBY.formUrl,
            },
          ],
        },
        age,
      );
    }
    if (applies) {
      if (claim.cause && isAccident(claim.cause)) {
        base.reasons.push({
          code: "lien_accident_ok",
          text: `Death was within 30 days of enrolment (${enrolledOn}), but it was an accident, so the lien does not apply. Proof of accidental death is needed.`,
          source: SCHEME_INFO.PMJJBY.formUrl,
        });
      } else if (!claim.cause || claim.cause === "unknown") {
        return { scheme: "PMJJBY", verdict: "need_info", amount, cover, lien, reasons: [...base.reasons, { code: "lien_cause_needed", text: `Death was within 30 days of enrolment (${enrolledOn}). Whether it was an accident decides this claim.` }] };
      } else {
        return {
          scheme: "PMJJBY",
          verdict: "not_payable",
          amount,
          cover,
          lien,
          reasons: [
            ...base.reasons,
            {
              code: "lien",
              text: `Death from illness within 30 days of enrolment (${enrolledOn}) is not covered: "No claim shall be payable in case of death occurring within 30 days from the date of joining/rejoining the policy, except in case of death due to accident."`,
              source: SCHEME_INFO.PMJJBY.formUrl,
            },
          ],
        };
      }
    }
  }

  return withAgeBoundary({ scheme: "PMJJBY", amount, cover, lien, ...base }, age);
}

/**
 * A renewal auto-debit that came back, followed by a later premium in the same cover year: a lapse
 * and a reinstatement, not a renewal. PMJJBY treats that cover "as fresh" with the 30-day lien again
 * (Rules 9(4)); for PMSBY, reinstatement is at the insurer's discretion.
 */
function reinstatedAfterReturn(cover: CoverCheck): { returned: Txn; paid: Txn } | null {
  const paid = cover.debit?.txn;
  if (!paid || !isCoverOn(cover.status) || cmp(paid.date, cover.coverYear.start) <= 0) return null;
  const other: Scheme = cover.scheme === "PMSBY" ? "PMJJBY" : "PMSBY";
  const returned = cover.failedDebits
    .filter((t) => cmp(t.date, addDays(cover.coverYear.start, -60)) >= 0 && cmp(t.date, paid.date) < 0)
    .filter((t) => namesScheme(t.narration, cover.scheme) || !namesScheme(t.narration, other))
    .pop();
  return returned ? { returned, paid } : null;
}

function coverToVerdict(cover: CoverCheck, reasons: Reason[]): { verdict: Verdict; reasons: Reason[] } {
  switch (cover.status) {
    case "active":
      return { verdict: "eligible", reasons: [...reasons, { code: "cover_active", text: cover.explanation }] };
    case "likely_active":
      return { verdict: "check_with_bank", reasons: [...reasons, { code: "cover_possible", text: cover.explanation }] };
    case "not_yet_started":
      return { verdict: "not_payable", reasons: [...reasons, { code: "cover_not_started", text: cover.explanation }] };
    case "lapsed":
      return {
        verdict: "premium_missed",
        reasons: [
          ...reasons,
          { code: "cover_lapsed", text: cover.explanation },
          cover.missed?.enough
            ? {
                code: "bank_to_explain",
                text: "The account held enough for the premium, yet it was not taken. Ask the branch to explain in writing why, and whether the account holder was told.",
              }
            : { code: "ask_if_told", text: "Ask the branch in writing whether the account holder was told that the premium had not been taken." },
          { code: "ask_bank", text: "If another account or a later passbook page shows the premium, the answer changes. The bank holds the enrolment record, so ask it to check." },
        ],
      };
    case "not_found":
      return {
        verdict: "unlikely",
        reasons: [...reasons, { code: "not_found", text: `${cover.explanation} They may have been enrolled through another account; one call to the bank or the Jan Suraksha toll-free line for the state can confirm.` }],
      };
    case "no_evidence":
      return {
        verdict: "check_with_bank",
        reasons: [...reasons, { code: "no_evidence", text: `${cover.explanation} Ask the bank to check its enrolment record.` }],
      };
  }
}

/** Walks back through yearly premiums with no missing cover year. Returns the date the run began. */
function continuousEnrolmentStart(cover: CoverCheck): ISODate {
  const back = reinstatedAfterReturn(cover);
  if (back) return back.paid.date;
  const years = new Map<string, ISODate>();
  for (const d of cover.history) {
    const cy = coverYearPaidBy(d.txn.date, cover.scheme, d.amount);
    const start = cmp(d.txn.date, cy.start) > 0 ? d.txn.date : cy.start;
    const prev = years.get(cy.start);
    if (!prev || cmp(start, prev) < 0) years.set(cy.start, start);
  }
  let cur = cover.coverYear.start;
  let start = years.get(cur) ?? cover.coverFrom!;
  for (;;) {
    const prevYear = iso(yearOf(cur) - 1, 6, 1);
    const s = years.get(prevYear);
    if (!s) break;
    start = s;
    cur = prevYear;
  }
  return start;
}

interface AgeFinding {
  reason: Reason;
  /** true: the rules exclude the claim. false: the age is at the line, so the bank's record decides. */
  ruledOut: boolean;
}

/**
 * The age caps, and the entry age. An age told to us is a guess and "age nearer birthday" moves the
 * line by half a year, so an age at the cap (or one past it, when nobody has the date of birth) is
 * sent to the bank rather than ruled out. PMJJBY's "On attaining age 55 years ... subject to annual
 * renewal up to that date" is also open to more than one reading at the line.
 */
function ageCheck(scheme: Scheme, dob: ISODate | null, statedAge: number | null, on: ISODate): AgeFinding | null {
  const cap = SCHEME_INFO[scheme].coverEndsAtAge;
  const minAge = SCHEME_INFO[scheme].entryAge[0];
  const age = dob ? ageNearerBirthday(dob, on) : statedAge;
  if (age == null) return null;
  const told = dob ? "" : ", as told to us";
  if (age < minAge) {
    return {
      ruledOut: true,
      reason: {
        code: "age_below_entry",
        text: `${scheme} enrols only people aged ${minAge} and over. The age we have is ${age}${told}. If that age is wrong, the bank's KYC record decides.`,
        source: SCHEME_INFO[scheme].rulesUrl,
      },
    };
  }
  // Families give age in completed years; the rules count age nearer birthday. Someone told as one
  // year under the cap may already be at it by that count, so the bank's date of birth decides.
  if (!dob && age === cap - 1) {
    return {
      ruledOut: false,
      reason: {
        code: "age_boundary",
        text: `${scheme} cover ends on attaining age ${cap}, counted as age nearer birthday. The age we have is ${age}${told}; at ${age} a person can already count as ${cap}, so the bank's record of the date of birth decides.`,
        source: SCHEME_INFO[scheme].rulesUrl,
      },
    };
  }
  if (age >= cap) {
    return {
      ruledOut: true,
      reason: {
        code: "age_cap",
        text: `${scheme} cover ends at age ${cap} (age nearer birthday). The age we have is ${age}${told}. If that age is wrong, the bank's KYC record decides.`,
        source: SCHEME_INFO[scheme].rulesUrl,
      },
    };
  }
  return null;
}

/** An age at the cap never makes a claim "eligible": it becomes a question for the bank. */
function withAgeBoundary(d: SchemeDecision, age: AgeFinding | null): SchemeDecision {
  if (!age || age.ruledOut) return d;
  return { ...d, verdict: d.verdict === "eligible" ? "check_with_bank" : d.verdict, reasons: [...d.reasons, age.reason] };
}

// ---------------------------------------------------------------------------------------------
// Document checklist
// ---------------------------------------------------------------------------------------------

export interface DocItem {
  key: DocKey;
  title: string;
  detail: string;
  /** Alternatives: the family needs ONE item from a group with the same `group` id. */
  group?: string;
  whereToGet: string;
  have: boolean;
  optional?: boolean;
  footnote?: string;
}

export interface DocRoute {
  id: "hospital_record" | "proof_fir_pm" | "magistrate" | "proof_only";
  label: string;
  why: string;
}

const PROOF_OF_DEATH_ITEMS: Array<Pick<DocItem, "key" | "title" | "detail" | "whereToGet">> = [
  {
    key: "death_certificate",
    title: "Death certificate",
    detail: "Issued by the registrar of births and deaths for the local area.",
    whereToGet: "Gram panchayat or municipal office where the death was registered.",
  },
  {
    key: "hospital_discharge",
    title: "Hospital discharge summary or certificate",
    detail: "Must show name, father's or husband's name, address, and the date, time and cause of death.",
    whereToGet: "The hospital's records desk.",
  },
  {
    key: "doctor_certificate",
    title: "Certificate from the last attending doctor",
    detail: "Must be countersigned with seal by a Gazetted officer, or by an officer of the deceased's bank, a public sector bank or a public sector insurer.",
    whereToGet: "The doctor who last treated them, then the bank branch for the countersignature.",
  },
];

/**
 * Builds the document list from the claim form footnotes. Key rule:
 *  PMSBY fn 6 / PMJJBY fn 5 (accidental death):
 *   (1) proof of death + FIR/Panchnama + post-mortem report, OR
 *   (2) a District/Executive Magistrate certificate, OR
 *   (3) "In case of death due to accidents such as snake bite/ fall from tree, etc., hospital record ...
 *       in lieu of (a), (b) and (c) above."
 *  PMJJBY fn 4 (any death): death certificate / hospital certificate / doctor certificate / magistrate certificate.
 *  PMJJBY needs accidental-death proof only when the death is within 30 days of joining.
 */
export function buildChecklist(scheme: Scheme, claim: ClaimData, opts: { lienApplies?: boolean } = {}): { route: DocRoute; items: DocItem[] } {
  const have = new Set(claim.docsHave ?? []);
  const accident = isAccident(claim.cause);
  const needsAccidentProof = scheme === "PMSBY" || (accident && !!opts.lienApplies);
  const items: DocItem[] = [];
  let route: DocRoute;

  // The accident-route "hospital record" (fn 6(3) / 5(3)) and the PMJJBY proof "hospital discharge
  // summary/certificate" (fn 4(ii)) are specified identically on the forms: "name, father's/husband's
  // name, address and the date, time and cause of death". So one such hospital paper serves both.
  const holds = (k: DocKey) => have.has(k) || (k === "hospital_discharge" && have.has("hospital_record"));
  const proofGroup = (group: string) =>
    PROOF_OF_DEATH_ITEMS.map((p) => ({ ...p, group, have: holds(p.key) }));

  if (needsAccidentProof && claim.cause && HOSPITAL_RECORD_CAUSES.has(claim.cause)) {
    route = {
      id: "hospital_record",
      label: claim.cause === "snakebite" ? "Snakebite: hospital record is enough" : "Fall from a tree: hospital record is enough",
      why: 'The claim form says that for "snake bite/ fall from tree, etc." a hospital record replaces the death proof, FIR and post-mortem report.',
    };
    items.push({
      key: "hospital_record",
      title: "Hospital record",
      detail: "Must show the deceased's name, father's or husband's name, address, and the date, time and cause of death.",
      whereToGet: "The hospital or primary health centre where they were taken.",
      have: have.has("hospital_record"),
      footnote: scheme === "PMSBY" ? "PMSBY claim form, footnote 6(3)" : "PMJJBY claim form, footnote 5(3)",
    });
  } else if (needsAccidentProof) {
    const hasFirAndPm = have.has("fir") && have.has("postmortem");
    const hasMagistrate = have.has("magistrate_certificate");
    route = hasMagistrate && !hasFirAndPm
      ? { id: "magistrate", label: "Magistrate certificate route", why: "A certificate from the District Magistrate or an Executive Magistrate replaces the other three documents." }
      : { id: "proof_fir_pm", label: "Accident: proof of death + FIR + post-mortem", why: "For an accidental death the form asks for one proof of death, the FIR or panchnama, and the post-mortem report, or a magistrate certificate instead." };
    if (route.id === "proof_fir_pm") {
      items.push(...proofGroup("proof"));
      items.push({
        key: "fir",
        title: "FIR or panchnama",
        detail: "A copy of the police report about the accident.",
        whereToGet: "The police station that registered the case.",
        have: have.has("fir"),
        footnote: scheme === "PMSBY" ? "PMSBY claim form, footnote 6(1)(b)" : "PMJJBY claim form, footnote 5(1)(a)",
      });
      items.push({
        key: "postmortem",
        title: "Post-mortem report",
        detail: "Issued by the hospital that did the post-mortem.",
        whereToGet: "The government hospital that conducted the post-mortem, or the police station.",
        have: have.has("postmortem"),
        footnote: scheme === "PMSBY" ? "PMSBY claim form, footnote 6(1)(c)" : "PMJJBY claim form, footnote 5(1)(b)",
      });
    }
    items.push({
      key: "magistrate_certificate",
      title: route.id === "magistrate" ? "Magistrate certificate" : "Or instead: a Magistrate certificate",
      detail: "From the District Magistrate, Collector, Deputy Commissioner or an authorised Executive Magistrate (SDM, Tehsildar), in the prescribed form.",
      whereToGet: "The Tehsil or SDM office.",
      have: hasMagistrate,
      optional: route.id !== "magistrate",
      footnote: scheme === "PMSBY" ? "PMSBY claim form, footnote 6(2)" : "PMJJBY claim form, footnote 5(2)",
    });
  } else {
    route = { id: "proof_only", label: "Any one proof of death", why: "For PMJJBY, any one of the listed proofs of death is enough." };
    items.push(...proofGroup("proof"));
    items.push({
      key: "magistrate_certificate",
      title: "Magistrate certificate",
      detail: "From the District Magistrate or an authorised Executive Magistrate, in the prescribed form.",
      group: "proof",
      whereToGet: "The Tehsil or SDM office.",
      have: have.has("magistrate_certificate"),
      footnote: "PMJJBY claim form, footnote 4(iv)",
    });
  }

  // Items both forms list under "Attached documents".
  items.push({
    key: "kyc",
    title: "Your ID proof (KYC)",
    detail: "Any one: Aadhaar, voter ID (EPIC), MGNREGA job card, driving licence, PAN card or passport.",
    whereToGet: "You likely have this already.",
    have: have.has("kyc") || !!claim.kycDoc,
  });
  items.push({
    key: "claimant_passbook",
    title: "Your passbook (first two pages) or a cancelled cheque",
    detail: "For the account the money should go into.",
    whereToGet: "Your own bank passbook.",
    have: have.has("claimant_passbook"),
  });
  items.push({
    key: "aadhaar_pan",
    title: "Aadhaar and PAN numbers of the deceased and of you",
    detail: "The form marks these optional, but they help the bank match records.",
    whereToGet: "Aadhaar card, PAN card.",
    have: have.has("aadhaar_pan"),
    optional: true,
  });
  if (claim.nomineePredeceased) {
    items.push({
      key: "nominee_death_proof",
      title: "Proof of death of the nominee",
      detail: "Because the nominee died before the account holder.",
      whereToGet: "Same as any proof of death.",
      have: have.has("nominee_death_proof"),
    });
  }
  if (claim.claimantRole === "legal_heir") {
    items.push({
      key: "legal_heir_certificate",
      title: "Legal heir certificate or succession certificate",
      detail: "Needed because there is no living nominee. Issued by a competent court or authority.",
      whereToGet: "Tehsil / revenue office for a legal heir certificate, or the civil court for a succession certificate.",
      have: have.has("legal_heir_certificate"),
      footnote: "Claim form, footnote 2",
    });
  }
  items.push({
    key: "advance_receipt",
    title: "Advance receipt, signed",
    detail: "Page 3 of the claim form. We pre-fill it; you sign it at the bank.",
    whereToGet: "Included in the filled form we give you.",
    have: true,
  });

  return { route, items };
}

/** The scheme whose paper list covers the visit: PMSBY's accident list includes everything PMJJBY asks. */
export function primaryScheme(forms: Scheme[]): Scheme {
  return forms.includes("PMSBY") ? "PMSBY" : "PMJJBY";
}

/**
 * What to carry to the bank, from a checklist, split into the papers they can pack today and the ones
 * they still have to get. One paper per "any one of" group (the one they hold, else the first). A paper
 * they do not have goes in `missing` only, never in both lists: "take the post-mortem report" followed by
 * "you still need the post-mortem report" is a contradiction. The family's own ID and passbook are always
 * in `bring`; they are asked to bring them, not to obtain them.
 */
export function carryList(items: DocItem[]): { bring: DocItem[]; missing: DocItem[] } {
  const bring: DocItem[] = [];
  const missing: DocItem[] = [];
  const groups = new Set<string>();
  for (const it of items) {
    if (it.optional || it.key === "advance_receipt") continue;
    let doc = it;
    if (it.group) {
      if (groups.has(it.group)) continue;
      groups.add(it.group);
      doc = items.find((x) => x.group === it.group && x.have) ?? it;
    }
    if (doc.have || doc.key === "kyc" || doc.key === "claimant_passbook") bring.push(doc);
    else missing.push(doc);
  }
  return { bring, missing };
}

/** True if the family already holds what the chosen route needs (ignores optional items). */
export function checklistComplete(items: DocItem[]): boolean {
  const groups = new Map<string, boolean>();
  for (const it of items) {
    if (it.optional) continue;
    if (it.group) groups.set(it.group, (groups.get(it.group) ?? false) || it.have);
    else if (!it.have) return false;
  }
  return [...groups.values()].every(Boolean);
}

// ---------------------------------------------------------------------------------------------
// Overall assessment
// ---------------------------------------------------------------------------------------------

export type Headline = "go_to_bank" | "ask_bank_first" | "ask_in_writing" | "do_not_travel" | "keep_talking";

export interface Assessment {
  decisions: SchemeDecision[];
  totalLikely: number;
  totalPossible: number;
  /**
   * The plain-language next step. Never says "rejected" for lateness: the forms only say "preferably within 30 days".
   * "do_not_travel" is for rule exclusions and no sign of enrolment; a premium the bank did not take is
   * "ask_in_writing", because only the bank can say why.
   */
  headline: Headline;
  daysSinceDeath: number | null;
  lateNote: string | null;
}

export function assess(input: DecideInput, today: ISODate): Assessment {
  const decisions = [decidePMSBY(input), decidePMJJBY(input)];
  const totalLikely = decisions.filter((d) => d.verdict === "eligible").reduce((s, d) => s + d.amount, 0);
  const totalPossible = decisions.filter((d) => d.verdict === "eligible" || d.verdict === "check_with_bank").reduce((s, d) => s + d.amount, 0);

  const all = (...vs: Verdict[]) => decisions.every((d) => vs.includes(d.verdict));
  let headline: Headline;
  if (decisions.some((d) => d.verdict === "eligible")) headline = "go_to_bank";
  else if (decisions.some((d) => d.verdict === "check_with_bank")) headline = "ask_bank_first";
  else if (all("not_payable", "unlikely")) headline = "do_not_travel";
  else if (all("not_payable", "unlikely", "premium_missed")) headline = "ask_in_writing";
  else headline = "keep_talking";

  const death = input.claim.deathDate;
  const daysSinceDeath = death ? daysBetween(death, today) : null;
  // PMSBY's form counts its 30 days from "the occurrence of the accident", PMJJBY's from the death.
  const accident = input.claim.accidentDate ?? death;
  const daysSinceAccident = accident ? daysBetween(accident, today) : null;
  const pmsbyInPlay = decisions.some((d) => d.scheme === "PMSBY" && d.verdict !== "not_payable");
  const lateBy =
    pmsbyInPlay && daysSinceAccident != null && daysSinceAccident > 30
      ? { days: daysSinceAccident, since: "the accident" }
      : daysSinceDeath != null && daysSinceDeath > 30
        ? { days: daysSinceDeath, since: "the death" }
        : null;
  const lateNote = lateBy
    ? `It has been ${lateBy.days} days since ${lateBy.since}. The form asks for submission "preferably within 30 days"; we found no cut-off date in the scheme rules, so still file. Ask the bank to note the reason for the delay.`
    : null;

  return { decisions, totalLikely, totalPossible, headline, daysSinceDeath, lateNote };
}

/** Reasons that exclude a scheme by rule, whatever the bank's records say. */
const RULED_OUT = new Set(["not_accident", "suicide_excluded", "lien", "age_cap", "age_below_entry", "cover_not_started"]);

/**
 * Which scheme forms to prepare. Eligible and check-with-bank always. "need_info" too, because the
 * missing fact (usually the enrolment record) is one the bank holds. "unlikely" and "premium_missed" are
 * left out unless the family chooses to go ahead anyway (`includeDoubtful`): because they believe another
 * account paid the premium, or because they want the bank's written answer on a premium it did not take.
 * Rule exclusions (illness under PMSBY, the PMJJBY lien, the age cap) are never prepared: the claim
 * cannot succeed.
 */
export function formsToFile(a: Assessment, opts: { includeDoubtful?: boolean } = {}): Scheme[] {
  return a.decisions
    .filter((d) => {
      if (d.verdict === "eligible" || d.verdict === "check_with_bank" || d.verdict === "need_info") return true;
      return !!opts.includeDoubtful && !d.reasons.some((r) => RULED_OUT.has(r.code));
    })
    .map((d) => d.scheme);
}

export function rupees(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

export { addDays };
export type { CauseKind };
