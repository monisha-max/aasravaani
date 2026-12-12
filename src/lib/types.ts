import type { ISODate } from "./dates";

export type Scheme = "PMSBY" | "PMJJBY";
export const SCHEMES: Scheme[] = ["PMSBY", "PMJJBY"];

export type Lang = "hi" | "en" | "ta";
export const LANGS: Lang[] = ["hi", "en", "ta"];

/** BCP-47 tags used by Sarvam and by the browser. */
export const LANG_TAG: Record<Lang, string> = { hi: "hi-IN", en: "en-IN", ta: "ta-IN" };

export type CauseKind =
  | "road_accident"
  | "snakebite"
  | "fall_from_tree"
  | "drowning"
  | "electrocution"
  | "fire_burns"
  | "fall"
  | "animal_attack"
  | "lightning"
  | "natural_calamity"
  | "murder"
  | "other_accident"
  | "suicide"
  | "illness"
  | "unknown";

export const ACCIDENT_CAUSES: ReadonlySet<CauseKind> = new Set<CauseKind>([
  "road_accident",
  "snakebite",
  "fall_from_tree",
  "drowning",
  "electrocution",
  "fire_burns",
  "fall",
  "animal_attack",
  "lightning",
  // PMSBY FAQ Q14: "Natural calamities being in the nature of accidents, any death ... resulting from
  // such natural calamities is also covered under PMSBY. While death due to suicide is not covered,
  // that from murder is covered." Suicide is therefore not here: PMSBY excludes it, PMJJBY pays it.
  "natural_calamity",
  "murder",
  "other_accident",
]);

/**
 * Causes the claim forms name explicitly for the hospital-record-only route:
 * "In case of death due to accidents such as snake bite/ fall from tree, etc., hospital record ...
 * in lieu of (a), (b) and (c) above." We only auto-select that route for the two named causes; the
 * "etc." is left to the bank, so other causes see it as an option to ask about, never a promise.
 */
export const HOSPITAL_RECORD_CAUSES: ReadonlySet<CauseKind> = new Set<CauseKind>(["snakebite", "fall_from_tree"]);

export function isAccident(c: CauseKind | null | undefined): boolean {
  return !!c && ACCIDENT_CAUSES.has(c);
}

export interface Txn {
  date: ISODate;
  narration: string;
  debit?: number | null;
  credit?: number | null;
  balance?: number | null;
}

export interface Passbook {
  holderName?: string | null;
  accountNumber?: string | null;
  bankName?: string | null;
  branch?: string | null;
  ifsc?: string | null;
  address?: string | null;
  txns: Txn[];
}

export type Relation =
  | "wife"
  | "husband"
  | "son"
  | "daughter"
  | "mother"
  | "father"
  | "brother"
  | "sister"
  | "daughter_in_law"
  | "parent"
  | "child"
  | "sibling"
  | "other";

export type ClaimantRole = "nominee" | "appointee" | "legal_heir" | "unknown";

export type KycDoc = "aadhaar" | "epic" | "mgnrega" | "driving_licence" | "pan" | "passport";
export const KYC_DOCS: KycDoc[] = ["aadhaar", "epic", "mgnrega", "driving_licence", "pan", "passport"];

/** Documents a family may already hold. Names follow the claim forms' footnotes. */
export type DocKey =
  | "death_certificate"
  | "hospital_discharge"
  | "doctor_certificate"
  | "fir"
  | "postmortem"
  | "magistrate_certificate"
  | "hospital_record"
  | "kyc"
  | "claimant_passbook"
  | "advance_receipt"
  | "nominee_death_proof"
  | "legal_heir_certificate"
  | "aadhaar_pan";

/** Who died, from the speaker's point of view ("my husband"). Drives the claimant relation. */
export type DeceasedRole =
  | "husband"
  | "wife"
  | "son"
  | "daughter"
  | "father"
  | "mother"
  | "brother"
  | "sister"
  | "father_in_law"
  | "mother_in_law"
  | "other";

export interface ClaimData {
  deceasedRole: DeceasedRole | null;
  /** The claimant's relationship to the deceased, as the form asks it ("Wife"). */
  relation: Relation | null;
  deceasedName: string | null;
  deceasedAge: number | null;
  cause: CauseKind | null;
  causeText: string | null;
  deathDate: ISODate | null;
  accidentSameDay: boolean | null;
  accidentDate: ISODate | null;
  accidentTime: string | null; // "HH:MM" 24h
  accidentPlace: string | null;
  accidentNature: string | null;
  deceasedAccount: string | null;
  deceasedBank: string | null;
  deceasedBranch: string | null;
  address: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  pin: string | null;
  claimantRole: ClaimantRole | null;
  nomineePredeceased: boolean | null;
  minorNomineeName: string | null;
  minorNomineeAge: number | null;
  claimantName: string | null;
  claimantAge: number | null;
  mobile: string | null;
  payeeSameBank: boolean | null;
  payeeAccount: string | null;
  payeeBank: string | null;
  payeeIfsc: string | null;
  kycDoc: KycDoc | null;
  docsHave: DocKey[] | null;
}

export type SlotKey = keyof ClaimData;

/**
 * What the official consent-cum-declaration (joining) form asks for. Identity numbers (KYC ID, PAN,
 * Aadhaar) are deliberately absent: the person shows the card at the bank, and nobody says them aloud.
 */
export interface JoinData {
  schemes: Scheme[];
  name: string | null;
  /** Father's or husband's name, as the form asks. */
  relativeName: string | null;
  dob: ISODate | null;
  /** The address as one line (from the passbook, or composed from what was said). */
  addressLine: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  pin: string | null;
  mobile: string | null;
  account: string | null;
  bank: string | null;
  branch: string | null;
  ifsc: string | null;
  kycDoc: KycDoc | null;
  /** PMSBY only: "Whether suffering from any disability". */
  disability: boolean | null;
  disabilityDetail: string | null;
  nomineeName: string | null;
  /** Who the nominee is to the account holder ("wife" = my wife). */
  nomineeRole: DeceasedRole | null;
  nomineeDob: ISODate | null;
  nomineeAge: number | null;
  nomineeSameAddress: boolean | null;
  nomineeAddress: string | null;
  /** Guardian / appointee, only when the nominee is a minor. */
  appointeeName: string | null;
  /** Who the appointee is to the account holder; the form's "relationship with the nominee" is derived. */
  appointeeRole: DeceasedRole | null;
  nomineeMobile: string | null;
}

export function emptyJoin(): JoinData {
  return {
    schemes: [],
    name: null,
    relativeName: null,
    dob: null,
    addressLine: null,
    village: null,
    district: null,
    state: null,
    pin: null,
    mobile: null,
    account: null,
    bank: null,
    branch: null,
    ifsc: null,
    kycDoc: null,
    disability: null,
    disabilityDetail: null,
    nomineeName: null,
    nomineeRole: null,
    nomineeDob: null,
    nomineeAge: null,
    nomineeSameAddress: null,
    nomineeAddress: null,
    appointeeName: null,
    appointeeRole: null,
    nomineeMobile: null,
  };
}

export function emptyClaim(): ClaimData {
  return {
    deceasedRole: null,
    relation: null,
    deceasedName: null,
    deceasedAge: null,
    cause: null,
    causeText: null,
    deathDate: null,
    accidentSameDay: null,
    accidentDate: null,
    accidentTime: null,
    accidentPlace: null,
    accidentNature: null,
    deceasedAccount: null,
    deceasedBank: null,
    deceasedBranch: null,
    address: null,
    village: null,
    district: null,
    state: null,
    pin: null,
    claimantRole: null,
    nomineePredeceased: null,
    minorNomineeName: null,
    minorNomineeAge: null,
    claimantName: null,
    claimantAge: null,
    mobile: null,
    payeeSameBank: null,
    payeeAccount: null,
    payeeBank: null,
    payeeIfsc: null,
    kycDoc: null,
    docsHave: null,
  };
}
