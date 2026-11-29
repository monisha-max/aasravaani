/**
 * Everything needed to print one scheme's claim packet: the field values, the document checklist,
 * and the cover sheet text. Pure; used by the PDF route and by the on-screen preview so both agree.
 */
import { formatIndian, type ISODate } from "./dates";
import { formValues, type FormValues } from "./fill";
import { buildChecklist, rupees, SCHEME_INFO, type Assessment } from "./rules";
import type { CoverSheet } from "./pdf";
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
  if (c?.debit) {
    notes.push(
      `Premium of Rs ${c.debit.amount} was debited on ${formatIndian(c.debit.txn.date)} ("${c.debit.txn.narration}"). ` +
        `Cover runs ${c.coverFrom ? formatIndian(c.coverFrom) : "?"} to ${c.coverTo ? formatIndian(c.coverTo) : "?"}. Show this passbook entry at the desk.`,
    );
  } else if (c?.status === "no_evidence" || !passbook) {
    notes.push(`Ask the branch to check whether ${scheme} was active on the account. The pages we saw did not show the renewal debit.`);
  }
  if (decision?.verdict === "check_with_bank") notes.push("Ask the branch to confirm enrolment before they take the form.");
  if (decision?.lien?.applies) notes.push("The member joined less than 30 days before death; this scheme then pays only for accidental death.");
  if (assessment.lateNote) notes.push(`The form asks for submission "preferably within 30 days". This is a preference, not a cut-off. Ask the bank to note the reason for the delay.`);
  notes.push("The bank forwards the claim to the insurer. Ask for an acknowledgement with the date.");
  notes.push("Sign the form only at the bank, in front of the official.");

  const verdictLine =
    decision?.verdict === "eligible"
      ? "Your passbook shows this cover was active."
      : decision?.verdict === "check_with_bank"
        ? "This cover may be active. The bank can confirm."
        : decision?.verdict === "need_info"
          ? "We could not confirm the cover from the passbook. The bank can check."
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
    },
  };
}
