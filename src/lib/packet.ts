/**
 * Everything needed to print one scheme's claim packet: the field values, the document checklist,
 * the cover sheet text, a page of questions for the bank when the renewal premium was not taken, and
 * a page for after the form is handed in (other money to ask about, and where to go if the answer is no).
 * Pure, so it can be tested without a PDF.
 */
import { formatIndian, type ISODate } from "./dates";
import { formValues, type FormValues } from "./fill";
import { ESCALATION, otherMoney, otherMoneyLine } from "./next-steps";
import { buildChecklist, isCoverOn, rupees, SCHEME_INFO, type Assessment, type SchemeDecision } from "./rules";
import type { AfterPage, BankQuestions, CoverSheet } from "./pdf";
import type { ClaimData, Passbook, Scheme } from "./types";

export interface Packet {
  scheme: Scheme;
  values: FormValues;
  cover: CoverSheet;
}

export function buildPacket(scheme: Scheme, claim: ClaimData, passbook: Passbook | null, assessment: Assessment, today: ISODate): Packet {
  const decision = assessment.decisions.find((d) => d.scheme === scheme);
  const { route, items } = buildChecklist(scheme, claim, { lienApplies: decision?.lien?.applies });
  const values = formValues(scheme, claim, passbook, assessment, today);

  const notes: string[] = [];
  const c = decision?.cover;
  const questions = decision?.verdict === "premium_missed" ? bankQuestions(scheme, claim, decision, values.deceasedName) : undefined;
  if (c?.debit && isCoverOn(c.status)) {
    notes.push(
      `Premium of Rs ${c.debit.amount} was debited on ${formatIndian(c.debit.txn.date)} ("${c.debit.txn.narration}"). ` +
        `Cover runs ${c.coverFrom ? formatIndian(c.coverFrom) : "?"} to ${c.coverTo ? formatIndian(c.coverTo) : "?"}. Show this passbook entry at the desk.`,
    );
  } else if (c?.status === "lapsed" && c.debit) {
    // The last debit paid an earlier year: say so, never print it as this year's cover.
    notes.push(
      `The last ${scheme} premium in the passbook is Rs ${c.debit.amount} on ${formatIndian(c.debit.txn.date)}. ` +
        `The ${c.coverYear.label} premium was not debited. Ask the questions on page 2 and get the answer in writing.`,
    );
  } else if (c?.status === "not_found") {
    notes.push(`These passbook pages show no ${scheme} premium. Ask the branch to check its enrolment record, for this account and any other.`);
  } else if (c?.status === "no_evidence" || !passbook) {
    notes.push(`Ask the branch to check whether ${scheme} was active on the account. The pages we saw did not show the renewal debit.`);
  }
  if (decision?.verdict === "check_with_bank") notes.push("Ask the branch to confirm enrolment before they take the form.");
  if (decision?.lien?.applies) notes.push("The member joined less than 30 days before death; this scheme then pays only for accidental death.");
  // On every packet: families wait for papers and then fear they are too late.
  notes.push(
    // The two forms count from different days: PMSBY "of the occurrence of the accident", PMJJBY "of death".
    `The form asks for submission "preferably within 30 days" of ${scheme === "PMSBY" ? "the accident" : "death"}. We found no cut-off date in the scheme rules.` +
      (assessment.lateNote ? " Ask the bank to note the reason for the delay." : ""),
  );
  // A third of claimants were asked for papers the form does not list, mostly ID and address proof
  // (MicroSave, "Securing the Masses", Policy Brief 20, 2017).
  notes.push(
    "Some branches ask for papers the form does not list, most often an address proof. Carry photocopies of your ID and address proof (Aadhaar, voter ID or ration card). " +
      "If they ask for anything else, ask them to write down which paper, so you only need to come back once.",
  );
  notes.push("The bank forwards the claim to the insurer. Ask for an acknowledgement with the date.");
  notes.push("Sign the form only at the bank, in front of the official.");

  const verdictLine =
    decision?.verdict === "eligible"
      ? "Your passbook shows this cover was active."
      : decision?.verdict === "check_with_bank"
        ? "This cover may be active. The bank can confirm."
        : decision?.verdict === "need_info"
          ? "We could not confirm the cover from the passbook. The bank can check."
          : decision?.verdict === "premium_missed"
            ? "This year's premium was not taken from the account. Only the bank can say why; its records decide."
            : decision?.verdict === "unlikely"
              ? "These pages show no premium for this scheme; you asked us to prepare it anyway. The bank's records decide."
              : "The rules suggest this scheme may not pay; you asked us to prepare it anyway.";

  return {
    scheme,
    values,
    cover: {
      scheme,
      deceasedName: values.deceasedName ?? "the member",
      amount: rupees(decision?.amount || SCHEME_INFO[scheme].deathBenefit),
      verdictLine,
      route,
      items,
      notes,
      preparedOn: formatIndian(today),
      state: claim.state,
      questions,
      after: afterPage(claim, passbook, values.deceasedName),
    },
  };
}

/**
 * The page the family keeps: the acknowledgement details, other money to ask about, and the two
 * complaint routes with their time limits. The same rules as the spoken brief (next-steps.ts).
 */
export function afterPage(claim: ClaimData, passbook: Passbook | null, deceasedName: string | null | undefined): AfterPage {
  const name = deceasedName || claim.deceasedName || "the account holder";
  const { bank, insurer } = ESCALATION;
  return {
    otherMoney: otherMoney(claim, passbook).map((m) => otherMoneyLine(m, "en", name)),
    routes: [
      {
        title: "If the bank does not forward the claim, or does not answer",
        steps: [
          "Write to the Branch Manager: what you handed in, on which date, and what you are waiting for. Ask the branch to sign and date your copy.",
          `If there is no reply within ${bank.replyDays} days, or you are not satisfied with the reply, you can complain to the RBI Ombudsman online at ${bank.portal}.`,
          `Do it within ${bank.fileWithinDays} days after those ${bank.replyDays} days end, or after the bank's last reply, whichever is later.`,
        ],
        source: bank.source,
      },
      {
        title: "If the insurer rejects the claim, or does not answer",
        steps: [
          "Ask the bank for the insurer's name and address. Write to the insurer, and keep a dated copy.",
          `If the insurer rejects it, does not reply within one month, or you are not satisfied with its reply, the nominee or a legal heir can complain to the Insurance Ombudsman within one year. Online: ${insurer.portal}.`,
          "The Insurance Ombudsman charges no fee, and may accept a complaint that is late.",
        ],
        source: insurer.source,
      },
    ],
  };
}

/**
 * The bank's own auto-debit did not go through. The questions only the branch can answer, with the
 * passbook facts they rest on and room for a signed reply. Facts only, no accusation: the branch may
 * well have a record (another account, a later debit) that these pages do not show.
 */
export function bankQuestions(scheme: Scheme, claim: ClaimData, d: SchemeDecision, deceasedName: string | null | undefined): BankQuestions {
  const c = d.cover!;
  const m = c.missed;
  const name = deceasedName || claim.deceasedName || "the account holder";
  const acct = claim.deceasedAccount ? `a/c ${claim.deceasedAccount}` : "the account";
  const premium = m?.premium ?? SCHEME_INFO[scheme].premiums[0];
  const facts = [
    `Account holder: ${name}${claim.deceasedAccount ? `, savings account no. ${claim.deceasedAccount}` : ""}.`,
    `${scheme === "PMSBY" ? "Date of accident" : "Date of death"}: ${formatIndian(c.eventDate)}.`,
  ];
  if (c.debit) facts.push(`Last ${scheme} premium in the passbook: Rs ${c.debit.amount} on ${formatIndian(c.debit.txn.date)} ("${c.debit.txn.narration}").`);
  facts.push(`Premium due at the ${c.coverYear.label} renewal: Rs ${premium}.`);
  if (m?.returned) {
    facts.push(
      `Passbook entry on ${formatIndian(m.returned.date)}: "${m.returned.narration}".` + (m.balance != null ? ` Balance shown: Rs ${m.balance}.` : ""),
    );
  } else if (m?.window && m.enough && m.balance != null) {
    facts.push(`No ${scheme} debit between ${formatIndian(m.window.from)} and ${formatIndian(m.window.to)}. The balance shown stayed at Rs ${m.balance} or more.`);
  }
  const when = m?.returned ? `on ${formatIndian(m.returned.date)}` : `at the ${c.coverYear.label} renewal`;
  const held = m?.enough && m.balance != null ? `, when the passbook shows a balance of Rs ${m.balance}` : "";
  return {
    to: ["The Branch Manager", claim.deceasedBank, claim.deceasedBranch ? `${claim.deceasedBranch} branch` : null].filter(Boolean).join(", "),
    subject: `${scheme} renewal premium not debited from ${acct}`,
    facts,
    questions: [
      `Why was the ${scheme} premium of Rs ${premium} not debited ${when}${held}?`,
      "Was the account holder told that the premium had not been debited? If yes, when and how (SMS, letter or call)?",
      `Do the bank's records show ${scheme} cover on ${formatIndian(c.eventDate)}, through this account or any other?`,
    ],
    from: claim.claimantName,
  };
}
