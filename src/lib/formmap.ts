/**
 * Field coordinates on the official PMSBY / PMJJBY claim-cum-discharge forms (jansuraksha.gov.in).
 *
 * Both PDFs are flat Word exports with no form fields, so we stamp text at coordinates.
 * Coordinates were measured with `pdftotext -bbox` on the downloaded files:
 *   x   = right edge of the printed label + ~5pt
 *   top = the label's top edge, measured from the top of the page (pdftotext convention)
 * The PDF filler converts `top` into pdf-lib's bottom-up y. Page size is A4: 595.32 x 841.92 pt.
 *
 * The same map drives the live on-screen preview (as percentages), so the screen and the printed
 * PDF never disagree about where a value lands.
 */
import type { Scheme } from "./types";

export const PAGE_W = 595.32;
export const PAGE_H = 841.92;

export type FieldId =
  | "deceasedName"
  | "address"
  | "account"
  | "village"
  | "district"
  | "state"
  | "pin"
  | "accidentWhen"
  | "accidentPlace"
  | "accidentNature"
  | "deathDate"
  | "cause"
  | "disabilityType"
  | "proofDoc"
  | "deceasedAadhaar"
  | "deceasedPan"
  | "nomineeName"
  | "nomineeAge"
  | "appointeeName"
  | "claimantName"
  | "nomineeDeathProof"
  | "relationship"
  | "mobile"
  | "email"
  | "contactAddress"
  | "payeeAccount"
  | "payeeBank"
  | "payeeIfsc"
  | "payeeAadhaar"
  | "payeePan"
  | "kycDoc"
  | "declDate"
  | "receiptInsurer"
  | "receiptAmount"
  | "receiptMember";

export interface FieldBox {
  page: number; // 0-based
  x: number;
  top: number;
  height: number;
  /** Right edge available for text. Long values shrink to fit, then wrap if `lines` > 1. */
  maxX: number;
  lines?: number;
  label: string;
  /** Hindi label for the live preview caption. */
  labelHi: string;
}

const B = (page: number, x: number, top: number, bottom: number, maxX: number, label: string, labelHi: string, lines = 1): FieldBox => ({
  page,
  x,
  top,
  height: bottom - top,
  maxX,
  lines,
  label,
  labelHi,
});

const RIGHT = 545;

/**
 * Fields printed as "Name of District-------". Writing on the usual baseline puts the dashes through
 * the middle of the value, so it reads as struck out. These sit on the dashes instead, like a ruled line.
 */
export const ON_DASHES: ReadonlySet<FieldId> = new Set<FieldId>(["village", "district", "state", "pin"]);
/** Points to lift a value so the hyphens (about a quarter em above the baseline) sit just under it. */
export const DASH_LIFT = 4;

export const FORM_MAP: Record<Scheme, Partial<Record<FieldId, FieldBox>>> = {
  PMSBY: {
    deceasedName: B(0, 154, 174.2, 185.0, RIGHT, "(1) Name", "नाम"),
    address: B(0, 166, 200.0, 210.8, RIGHT, "(2) Address", "पता"),
    account: B(0, 292, 225.8, 236.6, RIGHT, "(3) Account number", "खाता संख्या"),
    village: B(0, 263, 245.6, 256.4, 352, "(4) Village / Town", "गाँव / शहर"),
    district: B(0, 438, 245.6, 256.4, RIGHT, "District", "ज़िला"),
    state: B(0, 191, 265.4, 276.2, 280, "(5) State", "राज्य"),
    pin: B(0, 331, 265.4, 276.2, 417, "PIN", "पिन"),
    accidentWhen: B(0, 276, 291.3, 302.1, RIGHT, "(6) Day, date, time of accident", "दुर्घटना का दिन, तारीख़, समय"),
    accidentPlace: B(0, 221, 317.1, 327.9, RIGHT, "(7) Place of occurrence", "दुर्घटना की जगह"),
    accidentNature: B(0, 219, 342.0, 352.8, RIGHT, "(8) Nature of accident", "दुर्घटना का प्रकार"),
    deathDate: B(0, 191, 368.7, 379.5, RIGHT, "(9) Date of death", "मृत्यु की तारीख़"),
    cause: B(0, 334, 393.6, 404.4, RIGHT, "(10) Cause of death", "मृत्यु का कारण"),
    disabilityType: B(0, 405, 420.3, 431.1, RIGHT, "(11) Type of disability", "विकलांगता"),
    proofDoc: B(0, 419, 445.2, 456.0, RIGHT, "(12) Proof of death attached", "मृत्यु का प्रमाण"),
    deceasedAadhaar: B(0, 263, 471.0, 481.8, RIGHT, "(13) Aadhaar (optional)", "आधार"),
    deceasedPan: B(0, 412, 496.8, 507.6, RIGHT, "(14) PAN (optional)", "पैन"),
    nomineeName: B(0, 220, 578.7, 589.5, RIGHT, "2.1 Name of nominee", "नामांकित व्यक्ति"),
    nomineeAge: B(0, 193, 604.5, 615.3, RIGHT, "2.2 Age of nominee", "उम्र"),
    appointeeName: B(0, 379, 629.4, 640.2, RIGHT, "2.3 Appointee (minor nominee)", "संरक्षक"),
    claimantName: B(0, 162, 669.0, 679.8, RIGHT, "2.4 Claimant (no nominee)", "दावेदार"),
    nomineeDeathProof: B(0, 507, 694.8, 705.6, RIGHT, "2.5 Nominee death proof", "नामित की मृत्यु का प्रमाण"),
    relationship: B(0, 385, 721.5, 732.3, RIGHT, "2.6 Relationship", "रिश्ता"),
    mobile: B(0, 230, 747.3, 758.1, RIGHT, "2.7 Mobile", "मोबाइल"),
    email: B(0, 222, 773.1, 783.9, RIGHT, "2.8 Email", "ईमेल"),
    contactAddress: B(0, 193, 798.9, 809.7, RIGHT, "2.9 Contact address", "संपर्क पता"),
    payeeAccount: B(1, 233, 63.8, 74.6, RIGHT, "10(1)(a) Account number", "आपका खाता"),
    payeeBank: B(1, 220, 83.6, 94.4, RIGHT, "(b) Name of bank", "बैंक"),
    payeeIfsc: B(1, 236, 103.4, 114.2, RIGHT, "(c) IFS Code", "IFSC"),
    payeeAadhaar: B(1, 269, 122.4, 133.2, RIGHT, "(2) Aadhaar (optional)", "आपका आधार"),
    payeePan: B(1, 270, 142.2, 153.0, RIGHT, "(3) PAN (optional)", "आपका पैन"),
    kycDoc: B(1, 351, 162.0, 172.8, RIGHT, "(4) KYC document", "पहचान पत्र"),
    declDate: B(1, 121, 257.6, 268.4, 300, "Date", "तारीख़"),
    receiptInsurer: B(2, 487, 253.4, 264.2, 546, "Insurer", "बीमा कंपनी"),
    receiptAmount: B(2, 278, 267.2, 278.0, 366, "Amount (Rs)", "राशि"),
    receiptMember: B(2, 231, 308.7, 319.5, 330, "Member", "सदस्य"),
  },
  PMJJBY: {
    deceasedName: B(0, 145, 159.5, 170.3, RIGHT, "(1) Name", "नाम"),
    address: B(0, 156, 179.3, 190.1, RIGHT, "(2) Address", "पता"),
    village: B(0, 254, 199.1, 209.9, 343, "(3) Village / Town", "गाँव / शहर"),
    district: B(0, 429, 199.1, 209.9, RIGHT, "District", "ज़िला"),
    state: B(0, 181, 218.9, 229.7, 270, "(4) State", "राज्य"),
    pin: B(0, 321, 218.9, 229.7, 408, "PIN", "पिन"),
    account: B(0, 283, 238.7, 249.5, RIGHT, "(5) Account number", "खाता संख्या"),
    deathDate: B(0, 181, 258.5, 269.3, RIGHT, "(6) Date of death", "मृत्यु की तारीख़"),
    cause: B(0, 381, 277.4, 288.2, RIGHT, "(7) Cause of death", "मृत्यु का कारण"),
    proofDoc: B(0, 379, 311.0, 321.8, RIGHT, "(8) Proof of death attached", "मृत्यु का प्रमाण"),
    deceasedAadhaar: B(0, 251, 330.8, 341.6, RIGHT, "(9) Aadhaar (optional)", "आधार"),
    deceasedPan: B(0, 420, 350.6, 361.4, RIGHT, "(10) PAN (optional)", "पैन"),
    nomineeName: B(0, 220, 432.5, 443.3, RIGHT, "2.1 Name of nominee", "नामांकित व्यक्ति"),
    nomineeAge: B(0, 193, 452.3, 463.1, RIGHT, "2.2 Age of nominee", "उम्र"),
    appointeeName: B(0, 379, 471.1, 481.9, RIGHT, "2.3 Appointee (minor nominee)", "संरक्षक"),
    claimantName: B(0, 162, 504.7, 515.5, RIGHT, "2.4 Claimant (no nominee)", "दावेदार"),
    nomineeDeathProof: B(0, 503, 524.5, 535.3, RIGHT, "2.5 Nominee death proof", "नामित की मृत्यु का प्रमाण"),
    relationship: B(0, 385, 545.2, 556.0, RIGHT, "2.6 Relationship", "रिश्ता"),
    mobile: B(0, 230, 565.0, 575.8, RIGHT, "2.7 Mobile", "मोबाइल"),
    email: B(0, 222, 584.8, 595.6, RIGHT, "2.8 Email", "ईमेल"),
    contactAddress: B(0, 193, 604.6, 615.4, RIGHT, "2.9 Contact address", "संपर्क पता"),
    payeeAccount: B(0, 233, 664.0, 674.8, RIGHT, "10(1)(a) Account number", "आपका खाता"),
    payeeBank: B(0, 220, 683.8, 694.6, RIGHT, "(b) Name of bank", "बैंक"),
    payeeIfsc: B(0, 236, 703.6, 714.4, RIGHT, "(c) IFS Code", "IFSC"),
    payeeAadhaar: B(0, 269, 722.6, 733.4, RIGHT, "(2) Aadhaar (optional)", "आपका आधार"),
    payeePan: B(0, 270, 742.4, 753.2, RIGHT, "(3) PAN (optional)", "आपका पैन"),
    kycDoc: B(0, 351, 762.2, 773.0, RIGHT, "(4) KYC document", "पहचान पत्र"),
    declDate: B(1, 121, 79.8, 90.6, 300, "Date", "तारीख़"),
    receiptInsurer: B(2, 487, 84.5, 95.3, 546, "Insurer", "बीमा कंपनी"),
    receiptMember: B(2, 91, 125.9, 136.7, 165, "Member", "सदस्य"),
  },
};

/** The fields shown in the live preview, in conversational order. Page 0 is the hero. */
export const PREVIEW_PAGE = 0;

/**
 * Where the hospital-record footnote sits on each form's last page (0-based page 3), in PDF points
 * from the top. Measured with `pdftotext -bbox` on the jansuraksha.gov.in PDFs:
 *  PMSBY 6(3) and PMJJBY 5(3), "In case of death due to accidents such as snake bite/ fall from tree,
 *  etc., hospital record ... in lieu of (a), (b) and (c) above."
 */
export interface FootnoteBox {
  page: number;
  x: number;
  maxX: number;
  top: number;
  bottom: number;
  /** The footnote's number as printed, for the caption. */
  ref: string;
}

export const HOSPITAL_RECORD_FOOTNOTE: Record<Scheme, FootnoteBox> = {
  PMSBY: { page: 3, x: 111.38, maxX: 545.67, top: 713.46, bottom: 751.86, ref: "6(3)" },
  PMJJBY: { page: 3, x: 90.02, maxX: 545.56, top: 560.19, bottom: 598.59, ref: "5(3)" },
};
