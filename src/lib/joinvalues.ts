/**
 * What goes in each cell of the PMSBY / PMJJBY joining forms, and what joining costs today. Pure, with
 * no PDF code, so the chat can show and price the form without loading pdf-lib; joinform.ts writes it.
 */
import { formatIndian, type ISODate } from "./dates";
import { pmjjbyProRataPremium, SCHEME_INFO } from "./rules";
import { pdfSafe } from "./translit";
import type { DeceasedRole, JoinData, KycDoc, Scheme } from "./types";

export type JoinFieldId =
  | "holderName"
  | "relativeName"
  | "address"
  | "city"
  | "district"
  | "state"
  | "pin"
  | "mobile"
  | "account"
  | "ifsc"
  | "kycDoc"
  | "dob"
  | "disability"
  | "disabilityDetail"
  | "nominee"
  | "nomineeDob"
  | "nomineeRelation"
  | "appointee"
  | "appointeeRelation"
  | "nomineeMobile"
  | "kycEnclosed"
  | "slipName"
  | "slipAccount";

export type JoinValues = Partial<Record<JoinFieldId, string>>;

export const KYC_EN: Record<KycDoc, string> = {
  aadhaar: "Aadhaar card",
  epic: "Voter ID card (EPIC)",
  mgnrega: "MGNREGA job card",
  driving_licence: "Driving licence",
  pan: "PAN card",
  passport: "Passport",
};

const ROLE_EN: Record<DeceasedRole, string> = {
  husband: "Husband",
  wife: "Wife",
  son: "Son",
  daughter: "Daughter",
  father: "Father",
  mother: "Mother",
  brother: "Brother",
  sister: "Sister",
  father_in_law: "Father-in-law",
  mother_in_law: "Mother-in-law",
  other: "Relative",
};

/**
 * The form asks the guardian's relationship *with the nominee*. People say who the guardian is to
 * them ("my wife"), so derive the common cases and otherwise say it plainly.
 */
export function appointeeRelationToNominee(nominee: DeceasedRole | null, appointee: DeceasedRole | null): string | null {
  if (!appointee) return null;
  const child = nominee === "son" || nominee === "daughter";
  if (child) {
    if (appointee === "wife") return "Mother";
    if (appointee === "husband") return "Father";
    if (appointee === "father" || appointee === "father_in_law") return "Grandfather";
    if (appointee === "mother" || appointee === "mother_in_law") return "Grandmother";
    if (appointee === "brother") return "Uncle";
    if (appointee === "sister") return "Aunt";
    if (appointee === "son") return "Brother";
    if (appointee === "daughter") return "Sister";
  }
  if ((nominee === "brother" || nominee === "sister") && (appointee === "father" || appointee === "mother")) return ROLE_EN[appointee];
  return `${ROLE_EN[appointee]} of account holder`;
}

/** The address as the form's "Address" cell shows it. */
export function addressText(d: JoinData): string | null {
  if (d.addressLine) return d.addressLine;
  const parts = [d.village ? `Vill ${d.village}` : null, d.district ? `Dist ${d.district}` : null].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Pure: the text that goes in each cell. The chat preview and the PDF both use it. */
export function joinValues(scheme: Scheme, d: JoinData): JoinValues {
  const v: JoinValues = {};
  const put = (id: JoinFieldId, s: string | null | undefined) => {
    if (s && s.trim()) v[id] = pdfSafe(s.trim());
  };
  put("holderName", d.name);
  put("relativeName", d.relativeName);
  put("address", addressText(d));
  put("city", d.village);
  put("district", d.district);
  put("state", d.state);
  put("pin", d.pin);
  put("mobile", d.mobile);
  put("account", d.account);
  put("ifsc", d.ifsc);
  if (d.kycDoc) {
    put("kycDoc", KYC_EN[d.kycDoc]);
    put("kycEnclosed", KYC_EN[d.kycDoc]);
  }
  put("dob", d.dob ? formatIndian(d.dob) : null);
  if (scheme === "PMSBY" && d.disability != null) {
    put("disability", d.disability ? "Yes" : "No");
    if (d.disability) put("disabilityDetail", d.disabilityDetail);
  }
  if (d.nomineeName) {
    const addr = d.nomineeSameAddress ? "Same address as account holder" : d.nomineeAddress;
    put("nominee", addr ? `${d.nomineeName}. ${addr}` : d.nomineeName);
  }
  put("nomineeDob", d.nomineeDob ? formatIndian(d.nomineeDob) : d.nomineeAge != null ? `Age ${d.nomineeAge} years` : null);
  put("nomineeRelation", d.nomineeRole ? ROLE_EN[d.nomineeRole] : null);
  if (d.appointeeName) {
    put("appointee", d.nomineeSameAddress !== false ? `${d.appointeeName}. Same address as account holder` : d.appointeeName);
    put("appointeeRelation", appointeeRelationToNominee(d.nomineeRole, d.appointeeRole));
  }
  put("nomineeMobile", d.nomineeMobile);
  put("slipName", d.name);
  put("slipAccount", d.account);
  return v;
}

/** The premium the bank will debit on joining today (PMJJBY Rules para 3 pro-rata; PMSBY is a flat Rs 20). */
export function joiningPremium(scheme: Scheme, today: ISODate): number {
  return scheme === "PMSBY" ? SCHEME_INFO.PMSBY.premiums[0] : pmjjbyProRataPremium(Number(today.slice(5, 7)));
}
