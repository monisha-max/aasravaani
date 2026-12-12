/**
 * Turns the collected claim facts into the text that goes into each field of the official form.
 * Pure function: the live preview and the PDF route both call it, so they always agree.
 */
import { formatIndian, toUTC, type ISODate } from "./dates";
import type { FieldId } from "./formmap";
import { buildChecklist, SCHEME_INFO, type Assessment } from "./rules";
import { pdfSafe } from "./translit";
import type { CauseKind, ClaimData, KycDoc, Passbook, Relation, Scheme } from "./types";

export type FormValues = Partial<Record<FieldId, string>>;

const RELATION_EN: Record<Relation, string> = {
  wife: "Wife",
  husband: "Husband",
  son: "Son",
  daughter: "Daughter",
  mother: "Mother",
  father: "Father",
  brother: "Brother",
  sister: "Sister",
  daughter_in_law: "Daughter-in-law",
  parent: "Parent",
  child: "Son / Daughter",
  sibling: "Brother / Sister",
  other: "Relative",
};

const CAUSE_EN: Record<CauseKind, string> = {
  road_accident: "Road accident",
  snakebite: "Snakebite",
  fall_from_tree: "Fall from tree",
  drowning: "Drowning",
  electrocution: "Electrocution",
  fire_burns: "Burn injuries (fire)",
  fall: "Fall from height",
  animal_attack: "Animal attack",
  lightning: "Lightning strike",
  natural_calamity: "Natural calamity",
  murder: "Murder",
  other_accident: "Accident",
  suicide: "Suicide",
  illness: "Illness",
  unknown: "",
};

const KYC_EN: Record<KycDoc, string> = {
  aadhaar: "Aadhaar card",
  epic: "Voter ID card (EPIC)",
  mgnrega: "MGNREGA job card",
  driving_licence: "Driving licence",
  pan: "PAN card",
  passport: "Passport",
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function weekday(d: ISODate): string {
  return WEEKDAYS[toUTC(d).getUTCDay()];
}

function time12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const ap = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${ap}`;
}

/** Groups digits in 4s so a bank clerk can read them back without losing their place. */
export function spaceDigits(s: string): string {
  const d = s.replace(/\D/g, "");
  return d.replace(/(.{4})(?=.)/g, "$1 ");
}

export function causeLine(claim: ClaimData): string {
  const base = claim.cause ? CAUSE_EN[claim.cause] : "";
  const detail = claim.causeText ? pdfSafe(claim.causeText) : "";
  if (base && detail) return detail.toLowerCase().includes(base.toLowerCase()) ? detail : `${base} - ${detail}`;
  return base || detail;
}

export function formValues(
  scheme: Scheme,
  claim: ClaimData,
  passbook: Passbook | null,
  assessment: Assessment | null,
  today: ISODate,
): FormValues {
  const v: FormValues = {};
  const put = (k: FieldId, val: string | null | undefined) => {
    if (val != null && String(val).trim() !== "") v[k] = pdfSafe(String(val).trim());
  };

  put("deceasedName", claim.deceasedName ?? passbook?.holderName);
  put("address", claim.address ?? passbook?.address);
  const acct = claim.deceasedAccount ?? passbook?.accountNumber;
  if (acct) put("account", `${spaceDigits(acct)}${claim.deceasedBank || passbook?.bankName ? `  (${claim.deceasedBank ?? passbook?.bankName})` : ""}`);
  put("village", claim.village);
  put("district", claim.district);
  put("state", claim.state);
  put("pin", claim.pin);

  if (scheme === "PMSBY") {
    const ad = claim.accidentDate ?? (claim.accidentSameDay !== false ? claim.deathDate : null);
    if (ad) put("accidentWhen", `${weekday(ad)}, ${formatIndian(ad)}${claim.accidentTime ? `, ${time12(claim.accidentTime)}` : ""}`);
    put("accidentPlace", claim.accidentPlace);
    put("accidentNature", claim.accidentNature ?? (claim.cause ? CAUSE_EN[claim.cause] : null));
    if (claim.deathDate) put("disabilityType", "Not applicable - death claim");
  }
  if (claim.deathDate) put("deathDate", formatIndian(claim.deathDate));
  put("cause", causeLine(claim));

  if (claim.cause) {
    const decision = assessment?.decisions.find((d) => d.scheme === scheme);
    const { route, items } = buildChecklist(scheme, claim, { lienApplies: decision?.lien?.applies });
    let proof: string;
    if (route.id === "hospital_record") proof = "Hospital record (in lieu of FIR & post-mortem, per footnote)";
    else if (route.id === "magistrate") proof = "Certificate of Executive Magistrate";
    else {
      const held = items.filter((i) => i.group === "proof" && i.have).map((i) => i.title);
      const first = held[0] ?? "Death certificate";
      proof = route.id === "proof_fir_pm" ? `${first}, FIR, post-mortem report` : first;
    }
    put("proofDoc", proof);
  }

  // Part 2: who is claiming. The form has separate lines for nominee, appointee (minor nominee) and claimant (no nominee).
  // "unknown" (family not sure who the nominee is) is filled as nominee; the bank matches it to its record.
  const role = !claim.claimantRole || claim.claimantRole === "unknown" ? "nominee" : claim.claimantRole;
  if (role === "nominee") {
    put("nomineeName", claim.claimantName);
    if (claim.claimantAge != null) put("nomineeAge", `${claim.claimantAge} years`);
  } else if (role === "appointee") {
    put("nomineeName", claim.minorNomineeName);
    if (claim.minorNomineeAge != null) put("nomineeAge", `${claim.minorNomineeAge} years (minor)`);
    put("appointeeName", claim.claimantName);
  } else if (role === "legal_heir") {
    put("claimantName", claim.claimantName);
  }
  if (claim.nomineePredeceased) put("nomineeDeathProof", "Death certificate of nominee attached");
  if (claim.relation) put("relationship", RELATION_EN[claim.relation]);
  if (claim.mobile) put("mobile", claim.mobile.replace(/\D/g, "").replace(/^(\d{5})(\d{5})$/, "$1 $2"));
  put("contactAddress", claim.address ?? passbook?.address);

  if (claim.payeeAccount) put("payeeAccount", spaceDigits(claim.payeeAccount));
  put("payeeBank", claim.payeeBank);
  put("payeeIfsc", claim.payeeIfsc?.toUpperCase());
  if (claim.kycDoc) put("kycDoc", KYC_EN[claim.kycDoc]);

  put("declDate", formatIndian(today));
  if (scheme === "PMSBY") put("receiptAmount", `${(SCHEME_INFO.PMSBY.deathBenefit).toLocaleString("en-IN")}/-`);
  put("receiptMember", claim.deceasedName ?? passbook?.holderName);
  return v;
}

/** Fields we leave blank on purpose, with the reason shown to the family. */
export const DELIBERATELY_BLANK: Partial<Record<FieldId, string>> = {
  deceasedAadhaar: "Optional on the form. We never ask for Aadhaar numbers by voice; write it at the bank if you wish.",
  deceasedPan: "Optional on the form.",
  payeeAadhaar: "Optional on the form.",
  payeePan: "Optional on the form.",
  email: "Optional. Add one at the bank if you have it.",
  receiptInsurer: "The bank knows which insurer covers its customers and fills this in.",
};
