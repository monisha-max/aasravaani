/**
 * The conversation. A deterministic state machine. The family tells the story once, in their own words;
 * Aasra writes down everything it can from that, reads the rest off the passbook, gives the verdict the
 * moment the passbook is seen, and then asks only what is still missing. Every number the family speaks
 * is read back digit by digit.
 *
 * Understanding comes from two places. The local parsers in nlu.ts always run (offline, no key). When a
 * language model is configured, the server passes its slot guesses as `hints`; the engine prefers them
 * for free text (names, places) and prefers the local parsers for digits, which a model can mishear or
 * invent. Either way the same validators decide what reaches the form, and the rules engine, never the
 * model, decides eligibility.
 */
import { CAUSE_SPOKEN, DOC_SPOKEN, RETRY_EXAMPLE, SCHEME_SPOKEN, bankSpoken, digitsSpoken, joinList, lakh, rupeesSpoken, say, speechText, spokenTime, uses, type CopyKey } from "./copy";
import { addDays, cmp, formatSpoken, isISODate, yearOf, type ISODate } from "./dates";
import type { FieldId } from "./formmap";
import {
  asksLater,
  asksRepeat,
  courtesy,
  dateNeedsReadback,
  has,
  mentionsMonth,
  naturalDeathText,
  parseAccidentNature,
  parseAccount,
  parseAddress,
  parseAge,
  parseBank,
  parseCause,
  parseClaimantRole,
  parseDate,
  parseDaysBefore,
  parseDeceasedAge,
  parseDeceasedRole,
  parseDocs,
  parseFaq,
  parseSelfAge,
  parseIfsc,
  parseKyc,
  parseMobile,
  parseNameParts,
  parseNomineeRelative,
  parsePlace,
  parseStoryPlace,
  parseTime,
  parseYesNo,
  saysDontKnow,
  saysSkip,
  saysNomineePredeceased,
  saysNotNominee,
  saysSameDay,
  saysVagueTime,
  storyPlaceClause,
  BEFORE_THIS_DEATH,
  type FaqId,
} from "./nlu";
import { firstNumber, norm, readBackDigits, readBackLetters, spokenDigits, tokens } from "./numbers";
import { TELE_MANAS, tollFreeSentence } from "./helpline";
import { OTHER_SCHEME_NAMES, mentionsOtherScheme, notADeath, parseCommand, parseMeta, saysDeath } from "./intents";
import { KYC_SPOKEN } from "./chat-copy";
import { SCHEME_INFO, assess, buildChecklist, carryList, formsToFile, primaryScheme, type Assessment, type DocRoute, type SchemeDecision } from "./rules";
import { titleCase } from "./translit";
import {
  emptyClaim,
  isAccident,
  type CauseKind,
  type ClaimData,
  type DeceasedRole,
  type DocKey,
  type Lang,
  type Passbook,
  type Relation,
  type Scheme,
  type SlotKey,
} from "./types";

// ---------------------------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------------------------

export type Step =
  | "who"
  | "name"
  | "deathDate"
  | "cause"
  | "accidentWhen"
  | "accidentTime"
  | "age"
  | "passbook"
  | "continueAnyway"
  | "accidentPlace"
  | "address"
  | "pin"
  | "deceasedAccount"
  | "claimantRole"
  | "minorNominee"
  | "claimantName"
  | "claimantAge"
  | "mobile"
  | "payeeAccount"
  | "payeeBank"
  | "payeeIfsc"
  | "docs"
  | "kyc"
  | "done"
  | "ended";

type ConfirmSlot = "deceasedAccount" | "payeeAccount" | "mobile" | "payeeIfsc" | "pin";

export interface DialogueState {
  lang: Lang;
  step: Step;
  claim: ClaimData;
  passbook: Passbook | null;
  passbookStatus: "none" | "requested" | "given" | "declined";
  /** A number the family said, read back and waiting for a yes/no. */
  confirm: { slot: ConfirmSlot; value: string } | null;
  /** Steps answered with "don't know" or skipped after retries. */
  skipped: Step[];
  retries: number;
  /** The deceased's name in the script it was spoken in, so the voice can say it naturally. */
  spokenName: string | null;
  verdictGiven: boolean;
  includeDoubtful: boolean;
  forms: Scheme[];
  askedNomineeWho: boolean;
  /** Another adult is the nominee, so the claim and the questions after this are about them, not the speaker. */
  nomineeOther: boolean;
  /** A son or daughter was named as the nominee with no age: "Is the nominee under 18?" was asked. */
  pendingNomineeMinor: DeceasedRole | null;
  /** "Poison" was said at the cause question, and how it happened was asked once. */
  poisonAsked: boolean;
  /** The speaker is the nominee and under 18: an adult signs as appointee, so "your name" now means theirs. */
  minorSpeaker: boolean;
  /** The "preferably within 30 days" note has been spoken; say it once per conversation. */
  lateNoted: boolean;
  /** "Start again?" was asked; the next answer is a yes or no to that. */
  pendingRestart: boolean;
  /**
   * A care line was just said ("no hurry", the Tele-MANAS number). The next reply may not answer the
   * open question, and should not be met with "sorry, I didn't catch that".
   */
  gentle: boolean;
  /** The Tele-MANAS line after a suicide has been said; once is enough. */
  careNoted: boolean;
}

export interface Utterance {
  /** What the caption shows. */
  text: string;
  /** What the voice says, if different (digits read one by one). */
  speech: string;
}

export type DialogueEvent =
  | { type: "request_passbook" }
  | { type: "verdict"; assessment: Assessment; forms: Scheme[]; branch: string | null }
  | { type: "route"; scheme: Scheme; route: DocRoute }
  | { type: "faq"; id: FaqId }
  | { type: "done"; forms: Scheme[] }
  /** A fact was corrected after the form was ready, and the verdict stayed the same: the papers changed. */
  | { type: "updated" }
  | { type: "ended" }
  /** The family asked to start again and said yes: everything written so far is cleared. */
  | { type: "restart" }
  /** A helpline was just said aloud; the screen shows it as a number to tap, after utterance `after`. */
  | { type: "helpline"; line: "tollfree" | "telemanas"; after: number }
  /** Voice only: "speak slowly" or "speak faster". The voice changes speed before this turn is spoken. */
  | { type: "pace"; pace: "slower" | "faster" }
  /** Voice only, form ready: "what do I say at the bank". The screen reads the bank brief aloud. */
  | { type: "brief" }
  /** Voice only, form ready: "save the form". The screen saves the PDF. */
  | { type: "save" };

export type Expect = "speech" | "yesno" | "digits" | "passbook" | "none";

export interface TurnResult {
  state: DialogueState;
  say: Utterance[];
  /** Claim fields that changed this turn, for the live form's "just written" animation. */
  filled: SlotKey[];
  events: DialogueEvent[];
  /** The form field being asked about, so the preview can point at it. */
  focus: FieldId | null;
  expect: Expect;
  /** Words to bias the speech recogniser toward for the next answer. */
  keyterms: string[];
}

export interface TurnOptions {
  today: ISODate;
  /** Slot guesses from a language model, if one is configured. Validated before use. */
  hints?: Partial<ClaimData> | null;
  /**
   * The answer came from a screen that can act on "speak slowly", "help", "what do I say at the bank" and
   * "save the form" (the home page, whether the answer was spoken, typed or tapped). Without it, as in
   * the chat, those words are read as answers like any other. "Read it back" and "how many are left"
   * work either way: every screen can answer them.
   */
  voice?: boolean;
  /**
   * The family cannot see the screen. Nothing is pointed at ("below", "tap the form"), and the verdict
   * says it is Aasra's check, not the bank's decision, since the card that says so is not shown.
   */
  voiceOnly?: boolean;
}

export function initialState(lang: Lang): DialogueState {
  return {
    lang,
    step: "who",
    claim: emptyClaim(),
    passbook: null,
    passbookStatus: "none",
    confirm: null,
    skipped: [],
    retries: 0,
    spokenName: null,
    verdictGiven: false,
    includeDoubtful: false,
    forms: [],
    askedNomineeWho: false,
    nomineeOther: false,
    pendingNomineeMinor: null,
    poisonAsked: false,
    minorSpeaker: false,
    lateNoted: false,
    pendingRestart: false,
    gentle: false,
    careNoted: false,
  };
}

// ---------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------

/** The opening: condolence, what Aasra does, and an invitation to tell the whole story at once. */
export function start(lang: Lang): TurnResult {
  const state = initialState(lang);
  const ctx = new Turn(state, "");
  ctx.utter(say(lang, "greet"));
  return ctx.finish();
}

/** One spoken (or typed) answer from the family. */
export function turn(prev: DialogueState, text: string, opts: TurnOptions): TurnResult {
  const ctx = new Turn(prev, text, opts);
  ctx.handle();
  return ctx.finish();
}

/** The passbook photo has been read (by the vision model, or a demo fixture). */
export function withPassbook(prev: DialogueState, passbook: Passbook, opts: TurnOptions): TurnResult {
  const ctx = new Turn(prev, "", opts);
  ctx.acceptPassbook(passbook);
  return ctx.finish();
}

/** The family switched language mid-conversation. Re-asks the current question in the new language. */
export function switchLanguage(prev: DialogueState, lang: Lang, opts: TurnOptions): TurnResult {
  const ctx = new Turn({ ...prev, lang }, "", opts);
  ctx.utter(say(lang, "lang_switched"));
  ctx.reask();
  return ctx.finish();
}

/** A correction typed or tapped on the form. Re-runs the rules; does not move the conversation. */
export function editSlot<K extends SlotKey>(prev: DialogueState, key: K, value: ClaimData[K], today: ISODate): DialogueState {
  const claim = { ...prev.claim, [key]: value };
  const state = { ...prev, claim };
  if (state.verdictGiven) {
    state.forms = formsToFile(assess({ claim, passbook: state.passbook }, today), { includeDoubtful: state.includeDoubtful });
  }
  return state;
}

export function currentAssessment(state: DialogueState, today: ISODate): Assessment {
  return assess({ claim: state.claim, passbook: state.passbook }, today);
}

// ---------------------------------------------------------------------------------------------
// Step metadata
// ---------------------------------------------------------------------------------------------

const ORDER: Step[] = [
  "who",
  "name",
  "deathDate",
  "cause",
  "accidentWhen",
  "accidentTime",
  "age",
  "passbook",
  "accidentPlace",
  "address",
  "pin",
  "deceasedAccount",
  "claimantRole",
  "minorNominee",
  "claimantName",
  "claimantAge",
  "mobile",
  "payeeAccount",
  "payeeBank",
  "payeeIfsc",
  "docs",
  "kyc",
];

/** Questions after the verdict only matter if a form is being prepared. */
const AFTER_VERDICT = new Set<Step>(ORDER.slice(ORDER.indexOf("accidentPlace")));

const FOCUS: Partial<Record<Step, FieldId>> = {
  who: "relationship",
  name: "deceasedName",
  deathDate: "deathDate",
  cause: "cause",
  accidentWhen: "accidentWhen",
  accidentTime: "accidentWhen",
  passbook: "account",
  accidentPlace: "accidentPlace",
  address: "address",
  pin: "pin",
  deceasedAccount: "account",
  claimantRole: "nomineeName",
  minorNominee: "nomineeName",
  claimantName: "nomineeName",
  claimantAge: "nomineeAge",
  mobile: "mobile",
  payeeAccount: "payeeAccount",
  payeeBank: "payeeBank",
  payeeIfsc: "payeeIfsc",
  kyc: "kycDoc",
  docs: "proofDoc",
};

const KEYTERMS: Partial<Record<Step, string[]>> = {
  who: ["पति", "पत्नी", "बेटा", "पिताजी", "देहांत", "सड़क दुर्घटना", "उसी दिन", "के पास", "கணவர்", "அப்பா", "பாம்பு கடித்து"],
  cause: ["सड़क दुर्घटना", "सांप ने काटा", "पेड़ से गिरे", "डूब गए", "करंट", "दिल का दौरा", "बीमारी", "பாம்பு கடித்து", "விபத்து"],
  accidentWhen: ["उसी दिन", "शाम", "साढ़े सात बजे", "அதே நாள்", "மணி"],
  accidentPlace: ["चौक", "हाईवे", "नेशनल हाईवे", "गाँव", "சாலை"],
  address: ["गाँव", "ज़िला", "पिन कोड", "बिहार", "உத்தரப் பிரதேசம்", "மாவட்டம்", "தமிழ்நாடு"],
  claimantRole: ["नॉमिनी", "नाबालिग", "कोई नॉमिनी नहीं", "நாமினி"],
  payeeAccount: ["वहीं", "उसी शाखा", "same branch", "அதே கிளை"],
  payeeBank: ["स्टेट बैंक", "उत्तर बिहार ग्रामीण बैंक", "पंजाब नेशनल बैंक", "इंडियन बैंक", "இந்தியன் வங்கி", "கனரா"],
  payeeIfsc: ["IFSC", "ज़ीरो", "डबल"],
  kyc: ["आधार", "वोटर कार्ड", "मनरेगा जॉब कार्ड", "ஆதார்", "வாக்காளர் அட்டை"],
  docs: ["मृत्यु प्रमाण पत्र", "एफआईआर", "पोस्टमार्टम रिपोर्ट", "अस्पताल का पर्चा", "இறப்புச் சான்றிதழ்", "மருத்துவமனை"],
};

const DIGIT_STEPS = new Set<Step>(["pin", "deceasedAccount", "mobile", "payeeAccount", "payeeIfsc"]);

/** Optional or "bank can fill" steps: "don't know" moves on instead of asking again. */
const SKIPPABLE = new Set<Step>(["age", "accidentTime", "accidentPlace", "pin", "claimantAge", "payeeBank", "payeeIfsc", "kyc", "deceasedAccount"]);

const MAX_RETRIES = 2;

/** Said at the cause question, poison is asked about, not guessed: it can be an accident, a suicide or a crime. */
const POISON = ["poison", "zeher", "zehar", "jahar", "ज़हर", "जहर", "विष", "कीटनाशक", "keetnashak", "pesticide", "insecticide", "விஷம்", "நஞ்சு", "பூச்சிக்கொல்லி"];
/** After that question, the family's own words for an accident. */
const ACCIDENTAL_POISON = [
  "spray", "छिड़क", "छिड़काव", "chhidak", "chhirak", "by accident", "accidentally", "by mistake", "galti se", "गलती से", "हादसे", "hadse",
  "தெளி", "தவறுதலா", "தெரியாமல் குடி",
];

/** At the mobile question: no number to give, so the line is left blank. */
const NO_PHONE = [
  "no phone", "don't have a phone", "do not have a phone", "don't have a mobile", "no mobile", "not have a phone",
  "फ़ोन नहीं", "फोन नहीं", "मोबाइल नहीं", "phone nahi", "mobile nahi", "போன் இல்லை", "மொபைல் இல்லை", "ஃபோன் இல்லை",
];
/** At the account question: no account yet, so the account lines are left blank. */
const NO_ACCOUNT = [
  "no account", "no bank account", "don't have an account", "do not have an account", "don't have a bank account", "do not have a bank account",
  "खाता नहीं है", "कोई खाता नहीं", "अकाउंट नहीं है", "कोई अकाउंट नहीं", "khata nahi hai", "account nahi hai", "koi account nahi",
  "கணக்கு இல்லை", "அக்கவுண்ட் இல்லை", "வங்கிக் கணக்கு இல்லை",
];

/** The passbook named, so "नहीं है" said with it is about the passbook, whatever the open question. */
const PASSBOOK_WORDS = ["पासबुक", "पास बुक", "passbook", "pass book", "paasbook", "பாஸ்புக்", "பாஸ் புக்", "கணக்குப் புத்தகம்"];

/** "पासबुक नहीं है", "I don't have it with me", "தொலைஞ்சு போச்சு": no photo is coming. */
const NO_PASSBOOK = [
  "नहीं है", "नहीं मिल", "खो गई", "खो गया", "गुम हो", "पास नहीं", "नहीं रखी", "नहीं ला", "no passbook", "lost", "don't have", "do not have", "dont have",
  "haven't got", "have not got", "not with me", "can't find", "cannot find", "nahi hai", "nahi mil", "kho gayi", "kho gaya", "paas nahi",
  "இல்லை", "இல்ல", "கிடைக்கல", "கிடைக்கவில்லை", "காணோம்", "தொலைஞ்சு", "தொலைந்து", "தொலைந்த",
];

/**
 * Where a spoken correction of the deceased's name, death date or age is listened for: the questions
 * about the death itself. Not the address, village or nominee steps, where "नाम" is a place or another
 * person's name.
 */
const CORRECTABLE_AT = new Set<Step>(["deathDate", "cause", "accidentWhen", "accidentTime", "age", "passbook", "continueAnyway"]);

/** Where an age is the nominee's or the speaker's, so a late correction does not take it as the deceased's. */
const OTHERS_AGE_AT = new Set<Step>(["claimantRole", "minorNominee", "claimantName", "claimantAge"]);

/** "his age", "उनकी उम्र", "அவர் வயது": the age is the deceased's, said with no "was". */
const THEIRS = /\b(his|her)\b|उनकी|उनका|उसकी|उसका|\bunki\b|\bunka\b|\buski\b|\buska\b|அவர/;

/** What the verdict comes to, to tell whether a correction changed it. */
function verdictOf(a: Assessment): string {
  return [a.headline, ...formsToFile(a), ...a.decisions.map((d) => `${d.scheme}:${d.verdict}`)].join("|");
}

const CORRECTION_CUE = /(नहीं|नही|गलत|गलती|सही|असल में|दरअसल|बदल|wrong|\bnot\b|\bno\b|\bwait\b|sorry|actually|correct|change|mistake|galat|galti|nahi|தவறு|இல்லை|இல்ல|மாத்த|மாற்ற)/;

/** Hindi and Tamil put the "no" after what is ruled out ("रमेश नहीं"); English puts "not" before it ("not Ramesh"). */
const NEG_AFTER_WORDS = new Set(["नहीं", "नही", "गलत", "galat", "nahi", "nahin", "wrong", "இல்லை", "இல்ல", "தவறு"].map(norm));
const NEG_BEFORE_WORDS = new Set(["not"]);

/**
 * The parts of a correction that say the new value: "नहीं, नाम रमेश नहीं, सुरेश कुमार है" keeps
 * "सुरेश कुमार है"; "no, his name is Suresh, not Ramesh" keeps "his name is Suresh".
 */
function keptClauses(text: string): string[] {
  const out: string[] = [];
  for (const clause of text.normalize("NFC").split(/[,.;!?।]+/)) {
    let seg: string[] = [];
    let negateNext = false;
    const flush = (negated: boolean) => {
      if (seg.length && !negated) out.push(seg.join(" "));
      seg = [];
    };
    for (const w of clause.split(/\s+/).filter(Boolean)) {
      const n = norm(w);
      if (NEG_AFTER_WORDS.has(n)) {
        flush(true);
        negateNext = false;
      } else if (NEG_BEFORE_WORDS.has(n)) {
        flush(negateNext);
        negateNext = true;
      } else if (n === "no") {
        flush(negateNext);
        negateNext = false;
      } else seg.push(w);
    }
    flush(negateNext);
  }
  return out;
}

const ROLE_PHRASE: Record<Lang, Record<DeceasedRole, string>> = {
  hi: {
    husband: "आपके पति", wife: "आपकी पत्नी", son: "आपके बेटे", daughter: "आपकी बेटी", father: "आपके पिताजी", mother: "आपकी माँ",
    brother: "आपके भाई", sister: "आपकी बहन", father_in_law: "आपके ससुर जी", mother_in_law: "आपकी सास", other: "उन",
  },
  en: {
    husband: "your husband", wife: "your wife", son: "your son", daughter: "your daughter", father: "your father", mother: "your mother",
    brother: "your brother", sister: "your sister", father_in_law: "your father-in-law", mother_in_law: "your mother-in-law", other: "they",
  },
  ta: {
    husband: "உங்கள் கணவர்", wife: "உங்கள் மனைவி", son: "உங்கள் மகன்", daughter: "உங்கள் மகள்", father: "உங்கள் அப்பா", mother: "உங்கள் அம்மா",
    brother: "உங்கள் சகோதரர்", sister: "உங்கள் சகோதரி", father_in_law: "உங்கள் மாமனார்", mother_in_law: "உங்கள் மாமியார்", other: "அவர்",
  },
};

// Tamil words are stems, as Tamil adds endings: "மாரடைப்ப" is in "மாரடைப்பு" and "மாரடைப்பால்".
const ILLNESS_DETAIL: Array<[string, string[]]> = [
  ["heart attack", ["दिल का दौरा", "हार्ट अटैक", "हार्ट", "heart attack", "heart", "மாரடைப்ப", "ஹார்ட்"]],
  ["cancer", ["कैंसर", "cancer", "புற்றுநோய", "கேன்சர"]],
  ["tuberculosis", ["टीबी", "tb", "tuberculosis", "காசநோய", "டிபி"]],
  ["kidney failure", ["किडनी", "kidney", "சிறுநீரக"]],
  ["stroke", ["लकवा", "स्ट्रोक", "stroke", "பக்கவாத"]],
  ["fever", ["बुखार", "fever", "காய்ச்சல"]],
  ["jaundice", ["पीलिया", "jaundice", "மஞ்சள் காமாலை"]],
  ["dengue", ["डेंगू", "dengue", "டெங்கு"]],
  ["malaria", ["मलेरिया", "malaria", "மலேரியா"]],
  ["COVID-19", ["कोविड", "कोरोना", "covid", "corona", "கோவிட்", "கொரோனா"]],
];

/** The illness as said back. Hindi in the form that takes "से" ("दिल के दौरे से"), as the recap adds it. */
const ILLNESS_SPOKEN: Record<string, { hi: string; ta: string }> = {
  "heart attack": { hi: "दिल के दौरे", ta: "மாரடைப்பு" },
  cancer: { hi: "कैंसर", ta: "புற்றுநோய்" },
  tuberculosis: { hi: "टीबी", ta: "காசநோய்" },
  "kidney failure": { hi: "किडनी की बीमारी", ta: "சிறுநீரகக் கோளாறு" },
  stroke: { hi: "लकवे", ta: "பக்கவாதம்" },
  fever: { hi: "बुखार", ta: "காய்ச்சல்" },
  jaundice: { hi: "पीलिया", ta: "மஞ்சள் காமாலை" },
  dengue: { hi: "डेंगू", ta: "டெங்கு" },
  malaria: { hi: "मलेरिया", ta: "மலேரியா" },
  "COVID-19": { hi: "कोविड", ta: "கோவிட்" },
};

/**
 * The deceased as Aasra says them in the conversation language: the name in the script it was spoken
 * in (with "जी" in Hindi), else the form's Latin spelling, else the relation ("your husband").
 */
export function deceasedSpoken(s: Pick<DialogueState, "lang" | "claim" | "spokenName">): string {
  const name = nameSpoken(s);
  if (name) return s.lang === "hi" ? `${name} जी` : name;
  return ROLE_PHRASE[s.lang][s.claim.deceasedRole ?? "other"];
}

/** The deceased's name in the script of the language being spoken, if it was said in it; else as written. */
function nameSpoken({ lang, claim, spokenName }: Pick<DialogueState, "lang" | "claim" | "spokenName">): string | null {
  const script = lang === "hi" ? /[ऀ-ॿ]/ : lang === "ta" ? /[஀-௿]/ : /^[\x00-\x7F]+$/;
  return spokenName && script.test(spokenName) ? spokenName : claim.deceasedName;
}

/**
 * What the passbook shows about a premium the bank did not take, as short spoken lines: the returned
 * auto-debit and the balance printed beside it, or the balance through the renewal week when no attempt
 * shows. Shared by the verdict and the bank brief so they say the same thing. Only facts the pages show;
 * nothing here judges who was at fault.
 */
export function missedFacts(decisions: SchemeDecision[], L: Lang): string[] {
  const amt = (n: number) => rupeesSpoken(n, L);
  const scheme = (s: Scheme) => SCHEME_SPOKEN[s][L];
  const missed = decisions
    .filter((d) => d.verdict === "premium_missed" && d.cover?.missed)
    .map((d) => ({ scheme: d.scheme, m: d.cover!.missed! }));
  // Both schemes usually renew together: one returned line each, same day, same balance. Say them once.
  const groups = new Map<string, typeof missed>();
  for (const x of missed) {
    const key = x.m.returned ? `${x.m.returned.date} ${x.m.balance}` : x.scheme;
    groups.set(key, [...(groups.get(key) ?? []), x]);
  }
  const out: string[] = [];
  for (const g of groups.values()) {
    const { m } = g[0];
    if (!m.returned) {
      if (m.enough && m.window && m.balance != null) {
        out.push(say(L, "missed_window_enough", {
          from: formatSpoken(m.window.from, L),
          to: formatSpoken(m.window.to, L),
          scheme: scheme(g[0].scheme),
          bal: amt(m.balance),
          amt: amt(m.premium),
        }));
      }
      continue;
    }
    const date = formatSpoken(m.returned.date, L);
    const reason = g.some((x) => x.m.insufficient) ? say(L, "missed_reason_insuff") : "";
    const one = (x: (typeof g)[number]) =>
      x.m.enough === true
        ? say(L, "missed_bal_enough_one", { bal: amt(x.m.balance!), amt: amt(x.m.premium) })
        : x.m.enough === false
          ? say(L, "missed_bal_short_one", { bal: amt(x.m.balance!), amt: amt(x.m.premium) })
          : "";
    if (g.length === 1) {
      out.push(say(L, "missed_returned_one", { date, scheme: scheme(g[0].scheme), amt: amt(m.premium), reason }));
      if (one(g[0])) out.push(one(g[0]));
      continue;
    }
    out.push(say(L, "missed_returned_both", { date, reason }));
    if (m.balance == null) continue;
    const bal = amt(m.balance);
    const enough = g.filter((x) => x.m.enough === true);
    const short = g.filter((x) => x.m.enough === false);
    const total = g.reduce((s, x) => s + x.m.premium, 0);
    if (enough.length === g.length && m.balance >= total) out.push(say(L, "missed_bal_enough_all", { bal }));
    else if (short.length === g.length) out.push(say(L, "missed_bal_short_all", { bal }));
    else if (enough.length === 1 && short.length === 1) {
      out.push(say(L, "missed_bal_split", {
        bal,
        short_scheme: scheme(short[0].scheme),
        short_amt: amt(short[0].m.premium),
        enough_scheme: scheme(enough[0].scheme),
        enough_amt: amt(enough[0].m.premium),
      }));
    } else {
      // Enough for each premium but not both together, or a line the pages cannot settle: one by one.
      for (const x of g) if (one(x)) out.push(one(x));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// A single turn
// ---------------------------------------------------------------------------------------------

class Turn {
  s: DialogueState;
  text: string;
  today: ISODate;
  hints: Partial<ClaimData>;
  out: Utterance[] = [];
  events: DialogueEvent[] = [];
  private before: ClaimData;
  private expectOverride: Expect | null = null;
  private voice: boolean;
  private voiceOnly: boolean;

  constructor(prev: DialogueState, text: string, opts?: TurnOptions) {
    this.s = { ...prev, claim: { ...prev.claim }, skipped: [...prev.skipped], forms: [...prev.forms] };
    this.text = text.trim();
    this.today = opts?.today ?? new Date().toISOString().slice(0, 10);
    this.hints = opts?.hints ?? {};
    this.voice = !!opts?.voice;
    this.voiceOnly = !!opts?.voiceOnly;
    this.before = prev.claim;
  }

  get lang() {
    return this.s.lang;
  }

  utter(text: string, speech?: string) {
    this.out.push({ text, speech: speech ?? speechText(text, this.lang) });
  }

  sayKey(key: CopyKey, vars: Record<string, string | number> = {}) {
    const L = this.lang;
    const base = { tollfree: tollFreeSentence(L, this.s.claim.state), ...vars };
    // 14416 is five digits, under the run speechText reads one by one, so the voice gets it spelled out.
    this.utter(say(L, key, { ...base, tm: TELE_MANAS }), speechText(say(L, key, { ...base, tm: digitsSpoken(TELE_MANAS, L) }), L));
    if (uses(key, "tm")) this.helpline("telemanas");
    if (uses(key, "tollfree") && !("tollfree" in vars)) this.helpline("tollfree");
  }

  private helpline(line: "tollfree" | "telemanas") {
    if (!this.events.some((e) => e.type === "helpline" && e.line === line)) this.events.push({ type: "helpline", line, after: this.out.length });
  }

  set<K extends SlotKey>(key: K, value: ClaimData[K]) {
    this.s.claim[key] = value;
  }

  /** The deceased, as the voice should say them: their name if known, else "your husband". */
  who(): string {
    return deceasedSpoken(this.s);
  }

  // ------------------------------------------------------------------ main dispatch

  handle() {
    const t = this.text;
    if (!t) {
      this.reask();
      return;
    }
    const gentle = this.s.gentle;
    this.s.gentle = false;
    if (this.s.pendingRestart) {
      this.s.pendingRestart = false;
      const yn = parseYesNo(t);
      if (yn === true) return this.restart();
      if (yn === false) {
        this.sayKey("restart_kept");
        this.reask();
        return;
      }
      // Neither: they have moved on, so take what they said as usual.
    }
    if (this.offScript()) return;
    if (this.command()) return;
    if (this.s.verdictGiven && !this.s.confirm && this.lateCorrection()) return;
    if (this.s.step === "done" || this.s.step === "ended") {
      const faq = parseFaq(t);
      const nice = courtesy(t);
      if (faq) this.answerFaq(faq, false);
      else {
        if (nice) this.sayKey(nice === "greeting" ? "greet_back" : "thanks_back");
        if (this.s.step === "done") this.sayDoneAgain();
        else this.sayKey("ended_again");
      }
      return;
    }
    if (this.s.confirm) {
      this.handleConfirm();
      return;
    }
    if (asksRepeat(t) && !this.looksLikeAnswer()) {
      this.reask();
      return;
    }
    const nice = courtesy(t);
    if (nice) {
      // "नमस्ते", "hello?", "धन्यवाद जी": answered in kind, not counted as a missed answer.
      this.sayKey(nice === "greeting" ? "greet_back" : "thanks_back");
      this.reask();
      return;
    }
    if (asksLater(t) && !this.looksLikeAnswer()) {
      // Not a "no", and not an answer: the conversation waits where it is.
      this.sayKey("later_ok");
      return;
    }
    const faq = parseFaq(t);
    if (faq && !this.looksLikeAnswer()) {
      this.answerFaq(faq, true);
      return;
    }
    // "मेरे पास पासबुक नहीं है" before the passbook is asked for: noted now, so it is not asked again.
    if (this.s.step !== "passbook" && this.s.passbookStatus !== "given" && has(t, PASSBOOK_WORDS) && has(t, NO_PASSBOOK) && !this.looksLikeAnswer()) {
      this.s.passbookStatus = "declined";
      this.sayKey("passbook_none_early");
      this.reask();
      return;
    }
    // A correction may come with the answer ("नाम सुरेश है, और तारीख बीस नवंबर"): then take both.
    if (this.tryCorrection() && !this.looksLikeAnswer()) {
      // "It was not an accident": the open accident question no longer applies, so move on.
      if (this.applies(this.s.step) && !this.isDone(this.s.step)) this.reask();
      else this.advance();
      return;
    }
    // "skip" on its own is never an answer, not even a name.
    if (saysSkip(t) && tokens(t).length <= 3) return this.skipAsked();
    const ok = this.fillStep(this.s.step);
    if (ok === "wait") return;
    if (ok) {
      this.s.retries = 0;
      this.advance();
    } else if (saysDontKnow(t) && SKIPPABLE.has(this.s.step)) {
      this.skip(this.s.step);
      this.sayKey("skip_ok");
      this.advance();
    } else if (saysSkip(t)) {
      this.skipAsked();
    } else if (gentle) {
      // "ठीक है", "okay", a sigh after a care line: carry on, without "sorry, I didn't catch that".
      if (this.isDone(this.s.step)) this.advance();
      else {
        this.sayKey("back_to");
        this.reask();
      }
    } else {
      this.retry();
    }
  }

  /**
   * Lines about the person or the conversation, not the open question. True if handled.
   *
   * Care comes first, before anything is parsed as an answer. What was said alongside it at the opening
   * (who died, when, how) is still written down, quietly, so nobody has to tell the story twice.
   */
  private offScript(): boolean {
    const t = this.text;
    const m = parseMeta(t);
    if (!m) return false;
    const ending = this.s.step === "done" || this.s.step === "ended";
    switch (m.kind) {
      case "self_harm":
      case "distress":
        if (this.s.step === "who" && this.looksLikeAnswer()) {
          this.quietly(() => {
            if (this.fillStep("who") === true) this.s.step = this.nextOpen() ?? "who";
          });
        }
        this.sayKey(m.kind);
        this.s.gentle = true;
        return true;
      case "frustrated":
        // "बेकार है, मेरे पति का नाम सुरेश है": the answer matters more than the mood.
        if (this.looksLikeAnswer()) return false;
        this.sayKey(this.voiceOnly ? "frustrated_vo" : "frustrated");
        this.reask();
        return true;
      case "hearing":
        if (this.looksLikeAnswer()) return false;
        this.sayKey("hear_you");
        this.reask();
        return true;
      case "human":
        this.answerFaq("human", !ending);
        return true;
      case "restart":
        if (!this.hasAnything()) {
          this.reask();
          return true;
        }
        this.s.pendingRestart = true;
        this.sayKey("restart_confirm");
        this.expectOverride = "yesno";
        return true;
      case "language":
        this.s.lang = m.lang;
        this.sayKey("lang_switched");
        this.reask();
        return true;
    }
  }

  /**
   * "Read it back", "how many questions are left", and, when the answer was spoken, "help", "speak slowly",
   * "what do I say at the bank" and "save the form". Someone who cannot see the screen can ask for anything
   * on it. Never when the words could be the answer itself. True if handled.
   */
  private command(): boolean {
    if (this.looksLikeAnswer()) return false;
    const c = parseCommand(this.text);
    if (!c) return false;
    const st = this.s.step;
    const ready = st === "done" && this.s.forms.length > 0;
    const back = () => {
      if (st !== "done") this.reask();
    };
    switch (c.kind) {
      case "read_back":
        this.readBack();
        back();
        return true;
      case "progress":
        this.progress();
        return true;
      case "help":
        if (!this.voice) return false;
        this.sayKey(ready ? "help_done" : "help");
        back();
        return true;
      case "pace":
        if (!this.voice) return false;
        this.events.push({ type: "pace", pace: c.pace });
        this.sayKey(c.pace === "slower" ? "pace_slower" : "pace_faster");
        back();
        return true;
      case "brief":
      case "save":
        if (!this.voice) return false;
        if (ready) {
          if (c.kind === "save") this.sayKey("saving");
          this.events.push({ type: c.kind });
        } else if (st === "ended") {
          this.reask();
        } else {
          this.sayKey(c.kind === "brief" ? "brief_not_yet" : "save_not_yet");
          this.reask();
        }
        return true;
    }
  }

  /**
   * Everything written on the form so far, as label and value, in at most three lines: the death, the home
   * and account, and the person claiming. Numbers are read the way they were confirmed, in groups.
   */
  private readBack() {
    const L = this.lang;
    const c = this.s.claim;
    const t = (key: CopyKey, vars: Record<string, string | number> = {}) => say(L, key, vars);
    const fact = (label: CopyKey, caption: string, spoken = caption) => ({
      caption: t("rb_fact", { label: t(label), v: caption }),
      spoken: t("rb_fact", { label: t(label), v: spoken }),
    });
    const digits = (label: CopyKey, slot: ConfirmSlot, value: string) => {
      const r = readback(slot, value, L);
      return fact(label, r.caption, r.spoken);
    };
    const age = (n: number) => ({ caption: t("rb_age_fact", { n }), spoken: t("rb_age_fact", { n }) });
    const bank = (name: string, branch: string | null) => {
      const spoken = bankSpoken(name, L);
      return branch ? t("branch_of", { bank: spoken, branch }) : spoken;
    };

    const death = [];
    if (c.deceasedRole && c.deceasedRole !== "other") death.push(fact("rb_who", ROLE_PHRASE[L][c.deceasedRole]));
    const name = nameSpoken(this.s);
    if (name) death.push(fact("rb_name", name));
    if (c.deathDate) death.push(fact("rb_deathDate", formatSpoken(c.deathDate, L)));
    const cause = this.causeSpoken();
    if (cause) death.push(fact("rb_cause", L === "hi" ? `${cause} से` : cause));
    if (isAccident(c.cause)) {
      const when = [c.accidentSameDay ? t("rb_same_day") : c.accidentDate && formatSpoken(c.accidentDate, L), c.accidentTime && spokenTime(c.accidentTime, L)].filter(Boolean);
      if (when.length) death.push(fact("rb_accident", when.join(", ")));
      if (c.accidentPlace) death.push(fact("rb_place", c.accidentPlace));
    }
    if (c.deceasedAge != null) death.push(age(c.deceasedAge));

    const home = [];
    const address = [c.village, c.district, c.state].filter(Boolean).join(", ") || c.address;
    if (address) home.push(fact("rb_address", address));
    if (c.pin) home.push(digits("rb_pin", "pin", c.pin));
    if (c.deceasedAccount) home.push(digits("rb_account", "deceasedAccount", c.deceasedAccount));
    if (c.deceasedBank) home.push(fact("rb_bank", bank(c.deceasedBank, c.deceasedBranch)));

    const claimant = [];
    if (c.minorNomineeName) {
      claimant.push(fact("rb_minor", c.minorNomineeName));
      if (c.minorNomineeAge != null) claimant.push(age(c.minorNomineeAge));
    }
    if (c.claimantName) {
      claimant.push(fact(this.s.minorSpeaker ? "rb_guardian" : this.s.nomineeOther ? "rb_claimant_other" : "rb_claimant", c.claimantName));
      if (c.claimantAge != null) claimant.push(age(c.claimantAge));
    }
    if (c.mobile) claimant.push(digits("rb_mobile", "mobile", c.mobile));
    if (c.payeeAccount) claimant.push(digits("rb_payee", "payeeAccount", c.payeeAccount));
    if (c.payeeBank) claimant.push(fact("rb_payeeBank", bank(c.payeeBank, null)));
    if (c.payeeIfsc) claimant.push(digits("rb_ifsc", "payeeIfsc", c.payeeIfsc));
    if (c.kycDoc) claimant.push(fact("rb_kyc", KYC_SPOKEN[c.kycDoc][L]));
    if (c.docsHave?.length) claimant.push(fact("rb_docs", joinList(c.docsHave.map((d) => DOC_SPOKEN[d]?.[L] ?? d), L)));

    const lines = [death, home, claimant].filter((g) => g.length);
    if (!lines.length) return this.sayKey("rb_nothing");
    lines.forEach((g, i) => {
      const intro = i === 0 ? `${t(this.s.step === "done" ? "rb_intro_done" : "rb_intro")} ` : "";
      this.utter(intro + g.map((f) => f.caption).join(" "), speechText(intro + g.map((f) => f.spoken).join(" "), L));
    });
  }

  /** "How many more questions?": the questions still open, counted to the verdict or to the end of the form. */
  private progress() {
    const st = this.s.step;
    if (st === "done") return this.sayKey("progress_done");
    if (st === "ended" || st === "continueAnyway") return this.reask();
    // Before the verdict, the questions after it do not apply yet, so this counts up to the verdict.
    const n = ORDER.filter((step) => this.applies(step) && !this.isDone(step)).length;
    const before = !this.s.verdictGiven;
    if (n <= 1) this.sayKey(before ? "progress_before_one" : "progress_after_one");
    else this.sayKey(before ? "progress_before" : "progress_after", { n });
    this.reask();
  }

  /** Runs a step's parser for what it writes down, and drops what it would have said. */
  private quietly(fn: () => unknown) {
    const said = this.out.length;
    const events = this.events.length;
    fn();
    this.out.length = said;
    this.events.length = events;
    this.expectOverride = null;
  }

  /** The first question still open, without asking it. */
  private nextOpen(): Step | null {
    return ORDER.find((st) => this.applies(st) && !this.isDone(st)) ?? null;
  }

  /** Anything written yet that a restart would throw away. */
  private hasAnything(): boolean {
    const c = this.s.claim;
    return !!c.deceasedRole || !!c.deceasedName || !!c.deathDate || !!c.cause || !!this.s.passbook || this.s.step !== "who";
  }

  /** "Start again", confirmed: a clean slate in the same language. */
  private restart() {
    const lang = this.lang;
    this.s = initialState(lang);
    this.sayKey("restart_done");
    this.sayKey("ask_who");
    this.events.push({ type: "restart" });
  }

  /** True if the utterance already answers the current question, so a stray "what"/"again" is not an interrupt. */
  private looksLikeAnswer(): boolean {
    const t = this.text;
    switch (this.s.step) {
      case "who":
        return !!parseDeceasedRole(t);
      case "cause":
        return !!parseCause(t);
      case "docs":
        return parseDocs(t).have.length + parseDocs(t).missing.length > 0;
      case "deathDate":
        return !!parseDate(t, this.today);
      default:
        return DIGIT_STEPS.has(this.s.step) ? spokenDigits(t).length >= 4 : false;
    }
  }

  /**
   * "skip": done, if the form can go without it; if not, say so, rather than "I didn't catch that". At the
   * passbook it means going on without one; "continue anyway?" needs a yes or a no.
   */
  private skipAsked() {
    if (this.s.step === "passbook") {
      this.s.passbookStatus = "declined";
      this.sayKey("no_passbook");
      this.s.retries = 0;
      return this.advance();
    }
    if (this.s.step === "continueAnyway") return this.retry();
    if (!SKIPPABLE.has(this.s.step)) return this.retry("skip_needed");
    this.skip(this.s.step);
    this.s.retries = 0;
    this.sayKey("skip_ok");
    this.advance();
  }

  private retry(lead?: CopyKey) {
    this.s.retries++;
    if (this.s.retries > MAX_RETRIES && this.s.step !== "who" && this.s.step !== "passbook" && this.s.step !== "continueAnyway") {
      // Never trap a grieving family in a loop: the bank can fill a missing line by hand.
      this.skip(this.s.step);
      this.s.retries = 0;
      this.sayKey("skip_ok");
      this.advance();
      return;
    }
    this.sayKey(lead ?? (this.s.retries === 1 ? "not_understood" : "say_again"));
    this.reask();
    // The second miss: show the shape of an answer, and that typing works too.
    const example = this.s.retries > 1 && !this.s.confirm ? RETRY_EXAMPLE[this.s.step]?.[this.lang] : undefined;
    if (example) this.sayKey(this.voiceOnly ? "retry_example_vo" : "retry_example", { example });
  }

  private skip(step: Step) {
    if (!this.s.skipped.includes(step)) this.s.skipped.push(step);
  }

  private answerFaq(id: FaqId, resume: boolean, vars: Record<string, string> = {}) {
    this.events.push({ type: "faq", id });
    if (id === "other_scheme" && !vars.scheme) {
      const other = mentionsOtherScheme(this.text);
      vars = { scheme: other ? OTHER_SCHEME_NAMES[other][this.lang] : say(this.lang, "that_scheme") };
    }
    this.sayKey(`faq_${id}` as CopyKey, vars);
    if (resume) {
      this.sayKey("back_to");
      this.reask();
    }
  }

  /**
   * "नहीं, नाम रमेश नहीं, सुरेश कुमार है", "तारीख गलत है, इक्कीस नवंबर थी", "the age is wrong, he was 52":
   * a fix to something already written, said while another question is open. Changes that line, says so,
   * and asks the open question again. Date and age only before the verdict, which was worked out from
   * them; after it, they are changed on the form.
   */
  private tryCorrection(): boolean {
    const t = this.text;
    const step = this.s.step;
    const c = this.s.claim;
    if (!CORRECTABLE_AT.has(step)) return false;
    const parts = keptClauses(t);
    const done: string[] = [];
    if (step !== "name" && /(नाम|naam|\bname\b|பெயர்)/i.test(t)) {
      const n = parts.map((p) => parseNameParts(p)).filter((x) => !!x).pop();
      if (n && n.latin !== c.deceasedName) {
        this.set("deceasedName", n.latin);
        this.s.spokenName = n.spoken;
        done.push(say(this.lang, "corrected_name", { name: this.who() }));
      }
    }
    const cue = CORRECTION_CUE.test(norm(t));
    if (cue && !this.s.verdictGiven && step !== "deathDate" && step !== "accidentWhen" && (/(तारीख|tarikh|\bdate\b|தேதி)/i.test(norm(t)) || mentionsMonth(t))) {
      const d = parts.map((p) => parseDate(p, this.today)).filter((x): x is ISODate => !!x).pop();
      if (d && d !== c.deathDate) {
        this.set("deathDate", d);
        if (c.accidentSameDay) this.set("accidentDate", d);
        done.push(say(this.lang, "corrected_date", { date: formatSpoken(d, this.lang) }));
      }
    }
    // "actually he was 39" says it with no word for age; parseAge reads that shape, a bare number it does not.
    const ageWord = /(उम्र|आयु|umar|umr|\bage\b|\baged\b|வயது|வயசு)/i.test(norm(t));
    if (cue && !this.s.verdictGiven && step !== "age") {
      const ref = c.deathDate ? yearOf(c.deathDate) : yearOf(this.today);
      const a = parts.map((p) => parseDeceasedAge(p, ref) ?? (ageWord ? firstNumber(p, 1, 110) : null)).filter((x): x is number => x != null).pop();
      if (a != null && a !== c.deceasedAge) {
        this.set("deceasedAge", a);
        done.push(say(this.lang, "corrected_age", { n: a }));
      }
    }
    // "पता नहीं" at the cause question, then "डॉक्टर ने बोला हार्ट अटैक" later; or "accident नहीं था, बीमारी थी".
    // Only a change between an accident and not, so "पासबुक एक्सीडेंट में खो गई" does not turn a road
    // accident into "other accident"; and never from a clause about the passbook, so it does not turn
    // an illness into an accident either.
    if (!this.s.verdictGiven && step !== "cause" && (cue || c.cause === "unknown")) {
      const clause = parts.filter((p) => !!parseCause(p) && !has(p, PASSBOOK_WORDS)).pop();
      const k = clause ? parseCause(clause) : null;
      if (k && k !== c.cause && (!c.cause || c.cause === "unknown" || isAccident(k) !== isAccident(c.cause))) {
        if (isAccident(c.cause) && !isAccident(k)) {
          for (const key of ["accidentDate", "accidentTime", "accidentPlace", "accidentNature", "accidentSameDay"] as const) this.set(key, null);
        }
        this.set("causeText", null);
        this.takeCause(clause!);
        const spoken = this.causeSpoken();
        if (spoken) done.push(say(this.lang, "cause_noted", { cause: spoken }));
      }
    }
    if (!done.length) return false;
    for (const line of done) this.utter(line);
    return true;
  }

  /**
   * "no, the date was 21 November", "wait, his age was 39": said after the verdict, even once the form is
   * ready. Both facts decide the verdict, so the change is taken and, if the verdict changes with it, the
   * verdict is given again. Needs a correction cue and a word for which fact it is, because at the later
   * questions numbers are answers (PIN, phone, account); and no age at the questions whose ages are the
   * nominee's or the speaker's.
   */
  private lateCorrection(): boolean {
    const t = this.text;
    const c = this.s.claim;
    const step = this.s.step;
    if (!CORRECTION_CUE.test(norm(t))) return false;
    const parts = keptClauses(t);
    let date: ISODate | null = null;
    let age: number | null = null;
    // The date of the death, not another one: "21 नवंबर को cremation हुआ" at the papers question is not.
    const dateWord = /(तारीख|tarikh|\bdate\b|தேதி)/i.test(norm(t));
    if (dateWord || (mentionsMonth(t) && (saysDeath(t) || tokens(t).length <= 6))) {
      const d = parts.map((p) => parseDate(p, this.today)).filter((x): x is ISODate => !!x).pop();
      if (d && d !== c.deathDate && cmp(d, this.today) <= 0) date = d;
    }
    if (!OTHERS_AGE_AT.has(step)) {
      const ref = yearOf(date ?? c.deathDate ?? this.today);
      const ageWord = /(उम्र|आयु|umar|umr|\bage\b|\baged\b|வயது|வயசு)/i;
      const a = parts.map((p) => parseDeceasedAge(p, ref) ?? (ageWord.test(norm(p)) && THEIRS.test(norm(p)) ? firstNumber(p, 1, 110) : null)).filter((x): x is number => x != null).pop();
      if (a != null && a !== c.deceasedAge) age = a;
    }
    if (date == null && age == null) return false;
    const before = verdictOf(currentAssessment(this.s, this.today));
    if (date != null) {
      this.set("deathDate", date);
      if (c.accidentSameDay) this.set("accidentDate", date);
      this.sayKey("corrected_date", { date: formatSpoken(date, this.lang) });
    }
    if (age != null) {
      this.set("deceasedAge", age);
      this.sayKey("corrected_age", { n: age });
    }
    if (verdictOf(currentAssessment(this.s, this.today)) !== before) {
      this.sayKey("verdict_changed");
      this.s.verdictGiven = false;
      // advance() walks from the first question, past every answered one, to the verdict and on.
      if (step === "done" || step === "ended" || step === "continueAnyway") this.s.step = "who";
      this.advance();
    } else if (step === "done") {
      this.sayKey("form_updated");
      this.events.push({ type: "updated" });
    } else if (step === "ended") {
      this.sayKey("ended_again");
    } else {
      this.reask();
    }
    return true;
  }

  // ------------------------------------------------------------------ slot filling

  /** Returns true when the step's slot was filled, "wait" when it asked a follow-up itself. */
  private fillStep(step: Step): boolean | "wait" {
    const t = this.text;
    const c = this.s.claim;
    const h = this.hints;
    switch (step) {
      case "who": {
        // "पापा ICU में हैं", "my husband is missing": no death, so no claim form yet. Said kindly, with
        // what the scheme rules say about it, and a way back in case Aasra misheard. A drowning with no
        // body found is still a death story, so "missing" needs no cause in the same breath.
        const not = notADeath(t);
        if (not === "alive" || (not === "missing" && !parseCause(t))) {
          this.sayKey(not === "alive" ? "alive_note" : "missing_note");
          this.answerFaq(not === "alive" ? "disability" : "missing", false);
          this.sayKey("offramp_misheard");
          return "wait";
        }
        const r = parseDeceasedRole(t) ?? (h.deceasedRole ? { role: h.deceasedRole, relation: h.relation ?? null, matched: "" } : null);
        if (!r) {
          const other = mentionsOtherScheme(t);
          if (other && !saysDeath(t)) {
            this.answerFaq("other_scheme", false, { scheme: OTHER_SCHEME_NAMES[other][this.lang] });
            this.sayKey("ask_who");
            return "wait";
          }
          if (saysDeath(t) || parseCause(t)) {
            // "वो चले गए, बीस नवंबर को, ट्रक ने टक्कर मार दी": the whole story, except who. Keep all of
            // it, and ask only that.
            this.takeDate();
            this.takeCause();
            const age = parseDeceasedAge(t);
            if (age != null) this.set("deceasedAge", age);
            const n = parseNameParts(t, { lead: true });
            if (n) {
              this.set("deceasedName", n.latin);
              this.s.spokenName = n.spoken;
            }
            if (n) this.sayKey("who_was_name", { name: n.spoken ?? n.latin });
            else this.sayKey("who_need");
            return "wait";
          }
          return false;
        }
        this.set("deceasedRole", r.role);
        if (r.relation) this.set("relation", r.relation);
        // "मेरे पति और बेटे दोनों": one form per person. Start with the first, and say so.
        if ("others" in r && r.others?.length) this.sayKey("multi_death", { n: ROLE_PHRASE[this.lang][r.role] });
        // Aasra invites the whole story at once: who, name, date, what happened, when, where, age.
        this.takeName(r.matched || null, false);
        this.takeDate();
        this.takeCause();
        const age = parseDeceasedAge(t);
        if (age != null) this.set("deceasedAge", age);
        const accident = isAccident(this.s.claim.cause);
        if (accident && this.s.claim.deathDate && saysSameDay(t)) {
          this.set("accidentSameDay", true);
          this.set("accidentDate", this.s.claim.deathDate);
        }
        const time = accident ? parseTime(t) : null;
        if (time) this.set("accidentTime", time);
        const place = accident ? (h.accidentPlace?.trim() || parseStoryPlace(t)) : null;
        if (place) this.set("accidentPlace", place);
        this.recap(place && !h.accidentPlace ? storyPlaceClause(t) : place);
        this.careForCause();
        return true;
      }
      case "name":
        return this.takeName(null, true);
      case "deathDate": {
        if (this.takeDate()) {
          // "बीस तारीख", "कल": say the full date, so a wrong month is caught now and not at the bank.
          if (dateNeedsReadback(t, this.today)) this.sayKey("date_heard", { date: formatSpoken(this.s.claim.deathDate!, this.lang) });
          return true;
        }
        // "5 January 2027": a slip of the year, most likely. Say what was heard, and ask again.
        const heard = parseDate(t, this.today);
        if (heard && cmp(heard, this.today) > 0 && this.s.retries < MAX_RETRIES) {
          this.s.retries++;
          this.sayKey("date_future", { date: formatSpoken(heard, this.lang) });
          this.reask();
          return "wait";
        }
        if (saysVagueTime(t) && this.s.retries < MAX_RETRIES) {
          this.s.retries++;
          this.sayKey("date_need_exact");
          this.reask();
          return "wait";
        }
        return false;
      }
      case "cause": {
        // After "how was it taken?": an accident only if the family says so ("while spraying", "by mistake").
        if (this.s.poisonAsked && has(t, ACCIDENTAL_POISON) && !parseCause(t)) {
          this.set("cause", "other_accident");
          this.set("accidentNature", "Accidental poisoning");
          this.set("causeText", "Accidental poisoning");
          return true;
        }
        if (this.takeCause()) {
          this.careForCause();
          return true;
        }
        // "Poison" alone can be an accident, a suicide or a crime; it is never guessed. Asked once, gently.
        if (has(t, POISON) && !this.s.poisonAsked) {
          this.s.poisonAsked = true;
          this.sayKey("cause_poison");
          return "wait";
        }
        if (saysDontKnow(t)) {
          this.set("cause", "unknown");
          return true;
        }
        return false;
      }
      case "accidentWhen": {
        const time = parseTime(t);
        const back = c.deathDate ? parseDaysBefore(t) : null;
        if (saysSameDay(t)) {
          this.set("accidentSameDay", true);
          this.set("accidentDate", c.deathDate);
        } else if (back != null) {
          // "the day before", "दो दिन पहले": counted back from the death, and said back in full.
          const d = addDays(c.deathDate!, -back);
          this.set("accidentDate", d);
          this.set("accidentSameDay", false);
          this.sayKey("date_heard", { date: formatSpoken(d, this.lang) });
        } else {
          const d = parseDate(t, this.today);
          if (d && (!c.deathDate || cmp(d, c.deathDate) <= 0)) {
            this.set("accidentDate", d);
            this.set("accidentSameDay", d === c.deathDate);
          } else if (!time) {
            if (!saysDontKnow(t)) return false;
            // Not known: false leaves the form's accident date blank, where null would print the death date.
            this.set("accidentSameDay", false);
            this.skip("accidentWhen");
            this.sayKey("accident_when_unknown");
            return true;
          } else {
            // Only a time: assume the same day, which is what people mean when they skip the date.
            this.set("accidentSameDay", true);
            this.set("accidentDate", c.deathDate);
          }
        }
        if (time) this.set("accidentTime", time);
        else if (saysDontKnow(t)) this.skip("accidentTime");
        return true;
      }
      case "accidentTime": {
        const time = parseTime(t);
        if (!time) return false;
        this.set("accidentTime", time);
        return true;
      }
      case "age": {
        const a = parseDeceasedAge(t, c.deathDate ? yearOf(c.deathDate) : yearOf(this.today)) ?? firstNumber(t, 1, 110) ?? (h.deceasedAge && h.deceasedAge > 0 && h.deceasedAge < 111 ? h.deceasedAge : null);
        if (a == null) return false;
        this.set("deceasedAge", a);
        return true;
      }
      case "passbook": {
        const yn = parseYesNo(t);
        if (yn === false || has(t, NO_PASSBOOK)) {
          this.s.passbookStatus = "declined";
          this.sayKey("no_passbook");
          return true;
        }
        this.s.passbookStatus = "requested";
        this.sayKey(this.voiceOnly ? "passbook_go_vo" : "passbook_go");
        this.events.push({ type: "request_passbook" });
        this.expectOverride = "passbook";
        return "wait";
      }
      case "continueAnyway": {
        const yn = parseYesNo(t);
        if (yn == null) return false;
        if (yn) {
          this.s.includeDoubtful = true;
          this.s.forms = formsToFile(currentAssessment(this.s, this.today), { includeDoubtful: true });
          if (!this.s.forms.length) {
            this.sayKey("end_kind");
            this.end();
            return "wait";
          }
          this.sayKey("ack");
          this.s.step = "accidentPlace"; // leave continueAnyway; advance() picks the next open question
          return true;
        }
        // A missed premium is still worth asking about at the bank; "no wasted trip" is for the other cases.
        const missed = currentAssessment(this.s, this.today).headline === "ask_in_writing";
        this.sayKey(missed ? "end_missed" : "end_kind");
        this.end();
        return "wait";
      }
      case "accidentPlace": {
        const p = (h.accidentPlace && h.accidentPlace.trim()) || parsePlace(t);
        if (!p) return false;
        this.set("accidentPlace", p);
        return true;
      }
      case "address": {
        const parts = parseAddress(t);
        const village = h.village ?? parts.village;
        if (!village && !parts.district) return false;
        if (village) this.set("village", titleCase(village));
        if (h.district ?? parts.district) this.set("district", titleCase((h.district ?? parts.district)!));
        if (h.state ?? parts.state) this.set("state", (h.state ?? parts.state)!);
        if (parts.pin) this.set("pin", parts.pin);
        this.set("address", composeAddress(this.s.claim));
        return true;
      }
      case "pin": {
        const d = spokenDigits(t);
        if (!/^[1-9]\d{5}$/.test(d)) return false;
        this.askConfirm("pin", d);
        return "wait";
      }
      case "deceasedAccount": {
        const d = parseAccount(t);
        if (!d) return false;
        this.askConfirm("deceasedAccount", d);
        return "wait";
      }
      case "claimantRole": {
        if (this.s.pendingNomineeMinor) {
          const a = parseAge(t) ?? firstNumber(t, 0, 110);
          const minor = a != null ? a < 18 : parseYesNo(t);
          if (minor == null) return false;
          const role = this.s.pendingNomineeMinor;
          this.s.pendingNomineeMinor = null;
          return this.nomineeIs(role, "mine", minor, a);
        }
        // "the nominee was my mother-in-law, she died last year"
        const rel = parseNomineeRelative(t);
        // Not the deceased ("my husband made me the nominee"), and not the speaker ("his wife", from the wife).
        const relOther = rel && !(rel.whose === "mine" && rel.role === c.deceasedRole) && !(rel.whose === "theirs" && rel.role === c.relation) ? rel : null;
        if (saysNomineePredeceased(t) || (relOther && saysDeath(t) && has(t, BEFORE_THIS_DEATH))) {
          this.set("nomineePredeceased", true);
          this.set("claimantRole", "legal_heir");
          this.sayKey("legal_heir_note");
          return true;
        }
        const role = parseClaimantRole(t) ?? (saysNotNominee(t) ? null : (h.claimantRole ?? null));
        // "my son, he is 12", "not me, my brother-in-law", "no, my son is the nominee"
        if (relOther && role !== "appointee" && role !== "legal_heir") {
          const a = parseAge(t);
          const child = relOther.role === "son" || relOther.role === "daughter";
          if (a == null && child && relOther.whose === "mine") {
            this.s.pendingNomineeMinor = relOther.role;
            this.sayKey("ask_nominee_minor");
            return "wait";
          }
          return this.nomineeIs(relOther.role, relOther.whose, a != null && a < 18, a);
        }
        if (!role) {
          if ((parseYesNo(t) === false || saysNotNominee(t)) && !this.s.askedNomineeWho) {
            this.s.askedNomineeWho = true;
            this.sayKey("ask_who_nominee");
            return "wait";
          }
          return false;
        }
        this.set("claimantRole", role);
        if (role === "appointee") this.sayKey("appointee_note");
        else if (role === "legal_heir") this.sayKey("legal_heir_note");
        else if (role === "unknown") this.sayKey("unknown_nominee_note");
        else this.sayKey("ack");
        return true;
      }
      case "minorNominee": {
        const n = parseNameParts(t);
        const name = h.minorNomineeName ?? n?.latin ?? null;
        if (!name) return false;
        this.set("minorNomineeName", name);
        const age = parseAge(t) ?? firstNumber(t, 0, 17) ?? h.minorNomineeAge ?? null;
        if (age != null && age < 18) this.set("minorNomineeAge", age);
        return true;
      }
      case "claimantName": {
        // "मेरा नाम सुनीता है, मेरे पति रमेश थे": the speaker's own name, not the one after "पति".
        const n = parseNameParts(t, { self: !this.s.nomineeOther });
        const name = (h.claimantName && h.claimantName.trim()) || n?.latin || null;
        if (!name) return false;
        this.set("claimantName", name);
        // "मेरा नाम सुनीता देवी है, उम्र बयालीस साल", "This is Anand speaking, I am 28"
        // Under 18 only from "I am 16", "सोलह साल की हूँ": in "शादी को 12 साल हुए" the number is not an age.
        const own = this.s.nomineeOther || this.s.minorSpeaker ? null : parseSelfAge(t, yearOf(this.today));
        if (own != null && own < 18) return this.nomineeUnder18(own);
        const age = own ?? parseAge(t);
        if (age != null && age >= 18) this.set("claimantAge", age);
        return true;
      }
      case "claimantAge": {
        // "I am 16", "सोलह साल की हूँ": a minor nominee, so an adult signs for them.
        const own = this.s.nomineeOther || this.s.minorSpeaker ? null : parseSelfAge(t, yearOf(this.today));
        const a = own ?? parseAge(t, yearOf(this.today)) ?? firstNumber(t, 1, 110) ?? (h.claimantAge && h.claimantAge >= 18 ? h.claimantAge : null);
        if (a == null) return false;
        if (a < 18 && !this.s.minorSpeaker) return this.nomineeUnder18(a);
        this.set("claimantAge", a);
        return true;
      }
      case "mobile": {
        const m = parseMobile(t);
        if (!m) {
          if (has(t, NO_PHONE)) {
            this.skip("mobile");
            this.sayKey("mobile_none");
            return true;
          }
          // "9876543": say how many digits were heard, so a dropped digit is found, not guessed.
          const d = spokenDigits(t);
          if (d.length >= 5 && d.length <= 13 && this.s.retries < MAX_RETRIES) {
            this.s.retries++;
            this.utter(
              say(this.lang, "mobile_count", { n: d.length, spoken: d }),
              say(this.lang, "mobile_count", { n: d.length, spoken: readBackDigits(d, this.lang, 5) }),
            );
            return "wait";
          }
          return false;
        }
        this.askConfirm("mobile", m);
        return "wait";
      }
      case "payeeAccount": {
        // "मेरा खाता भी वहीं है": the same branch has the same bank and IFSC, both already on the passbook.
        const pb = this.s.passbook;
        if (/(वही|उसी|same|அதே)/i.test(t) && pb && c.deceasedBank) {
          this.set("payeeBank", c.deceasedBank);
          if (pb.ifsc && !/(दूसरी|अलग|other|different|வேறு)/i.test(t)) this.set("payeeIfsc", pb.ifsc);
        }
        if (has(t, NO_ACCOUNT)) {
          for (const st of ["payeeAccount", "payeeBank", "payeeIfsc"] as const) this.skip(st);
          this.sayKey("payee_no_account");
          return true;
        }
        // "HDFC bank", "my account is in SBI, number ...": the bank, said with or before the number.
        const bank = !c.payeeBank ? parseBank(t) : null;
        if (bank) this.set("payeeBank", bank);
        const d = parseAccount(t);
        if (!d) {
          if (c.payeeBank && this.s.claim.payeeBank !== this.before.payeeBank) {
            this.sayKey("ask_payee_digits");
            return "wait";
          }
          return false;
        }
        this.askConfirm("payeeAccount", d);
        return "wait";
      }
      case "payeeBank": {
        if (/(वही|उसी|same|அதே)/i.test(t) && c.deceasedBank) {
          this.set("payeeBank", c.deceasedBank);
          return true;
        }
        const b = parseBank(t) ?? (h.payeeBank && h.payeeBank.trim()) ?? null;
        if (!b) return false;
        this.set("payeeBank", b);
        return true;
      }
      case "payeeIfsc": {
        const code = parseIfsc(t) ?? (h.payeeIfsc && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(h.payeeIfsc.toUpperCase()) ? h.payeeIfsc.toUpperCase() : null);
        if (!code) return false;
        this.askConfirm("payeeIfsc", code);
        return "wait";
      }
      case "kyc": {
        const k = parseKyc(t) ?? h.kycDoc ?? null;
        if (!k) return false;
        this.set("kycDoc", k);
        return true;
      }
      case "docs":
        return this.takeDocs();
      default:
        return false;
    }
  }

  /**
   * The nominee whose name was just given turns out to be under 18. The form then names them as the minor
   * nominee and an adult signs as appointee: the speaker, if the nominee is someone else; another adult,
   * if the speaker is the minor. A minor legal heir has no appointee line, so only the note is said.
   */
  private nomineeUnder18(age: number): true {
    const c = this.s.claim;
    if (c.claimantRole === "legal_heir") {
      this.set("claimantAge", age);
      this.sayKey("minor_heir_note");
      return true;
    }
    this.set("claimantRole", "appointee");
    this.set("minorNomineeName", c.claimantName ?? null);
    this.set("minorNomineeAge", age);
    this.set("claimantName", null);
    this.set("claimantAge", null);
    if (this.s.nomineeOther) {
      this.s.nomineeOther = false;
      this.sayKey("appointee_note");
    } else {
      this.s.minorSpeaker = true;
      this.sayKey("minor_speaker");
    }
    return true;
  }

  /**
   * The nominee is a relative the speaker named. A minor: the speaker claims as guardian. An adult: the
   * claim is in the nominee's name and they sign it, so the questions after this ask for their details.
   */
  private nomineeIs(role: DeceasedRole, whose: "mine" | "theirs", minor: boolean, age: number | null): true {
    if (minor) {
      this.set("claimantRole", "appointee");
      if (age != null) this.set("minorNomineeAge", age);
      this.sayKey("appointee_note");
      return true;
    }
    this.set("claimantRole", "nominee");
    this.s.nomineeOther = true;
    // The form asks the claimant's relation to the deceased: the nominee's now, never the speaker's.
    this.set("relation", nomineeRelation(role, whose, this.s.claim.relation, this.s.claim.deceasedRole));
    this.sayKey("nominee_other_note");
    return true;
  }

  /** After a suicide, once: a line about Tele-MANAS, for whoever is left carrying it. */
  private careForCause() {
    if (this.s.claim.cause !== "suicide" || this.s.careNoted) return;
    this.s.careNoted = true;
    this.sayKey("suicide_care");
  }

  /** After the story: say back what was written, so the family hears that they were understood. */
  private recap(spokenPlace: string | null) {
    const c = this.s.claim;
    const L = this.lang;
    const facts: string[] = [];
    if (c.deceasedName) facts.push(this.who());
    if (c.deathDate) facts.push(formatSpoken(c.deathDate, L));
    const cause = this.causeSpoken();
    if (cause) facts.push(L === "hi" ? `${cause} से` : cause);
    if (c.accidentTime) facts.push(spokenTime(c.accidentTime, L));
    if (spokenPlace) facts.push(spokenPlace);
    if (c.deceasedAge != null) facts.push(say(L, "age_years", { n: c.deceasedAge }));
    if (facts.length < 3) return this.sayKey("ack_soft");
    this.sayKey("recap", { facts: facts.join(", ") });
  }

  /** The cause as the voice says it: "a heart attack", "dengue", "सड़क दुर्घटना". */
  private causeSpoken(): string | null {
    const c = this.s.claim;
    const L = this.lang;
    if (!c.cause) return null;
    const label = c.causeText?.startsWith("Illness (") ? c.causeText.slice(9, -1) : null;
    // "a heart attack", but "dengue", "cancer", "kidney failure".
    const detail = !label ? null : L !== "en" ? (ILLNESS_SPOKEN[label]?.[L] ?? null) : /^(heart attack|stroke|fever)$/.test(label) ? `a ${label}` : label;
    const natural = c.causeText?.startsWith("Natural death") ? CAUSE_SPOKEN.natural[L] : null;
    return natural ?? detail ?? CAUSE_SPOKEN[c.cause]?.[L] ?? null;
  }

  private takeName(after: string | null, required: boolean): boolean {
    const n = parseNameParts(this.text, after ? { after } : {});
    const hint = this.hints.deceasedName?.trim();
    const latin = hint || n?.latin;
    if (!latin) return false;
    // At the opening turn only accept a name that came after the relation word (or from the model),
    // so "मेरे पति का देहांत हो गया" does not turn a verb into a name.
    if (!required && !hint && !after) return false;
    this.set("deceasedName", latin);
    this.s.spokenName = n?.spoken ?? null;
    return true;
  }

  private takeDate(): boolean {
    const d = parseDate(this.text, this.today) ?? (isISODate(this.hints.deathDate) ? this.hints.deathDate : null);
    if (!d || cmp(d, this.today) > 0) return false;
    this.set("deathDate", d);
    return true;
  }

  private takeCause(text = this.text): boolean {
    // Suicide rules out PMSBY, so it is taken only from the family's own words, never from a model hint.
    const hinted = this.hints.cause && this.hints.cause !== "unknown" && this.hints.cause !== "suicide" ? this.hints.cause : null;
    const cause: CauseKind | null = parseCause(text) ?? hinted;
    if (!cause) return false;
    this.set("cause", cause);
    if (isAccident(cause)) {
      const nature = this.hints.accidentNature?.trim() || parseAccidentNature(text, cause, this.s.claim.deceasedRole);
      if (nature) {
        this.set("accidentNature", nature);
        this.set("causeText", nature);
      }
    } else if (cause === "illness") {
      const n = text.toLowerCase();
      const found = ILLNESS_DETAIL.find(([, ws]) => ws.some((w) => n.includes(w.toLowerCase())));
      this.set("causeText", naturalDeathText(text) ?? (found ? `Illness (${found[0]})` : (this.hints.causeText?.trim() || null)));
    }
    return true;
  }

  private takeDocs(): boolean | "wait" {
    const route = this.primaryRoute();
    const t = this.text;
    const parsed = parseDocs(t);
    const have = new Set<DocKey>(this.s.claim.docsHave ?? []);
    const yn = parseYesNo(t);
    const routeDocs: DocKey[] =
      route?.id === "hospital_record" ? ["hospital_record"] : route?.id === "proof_only" ? ["death_certificate"] : ["death_certificate", "fir", "postmortem"];
    if (parsed.all) routeDocs.forEach((k) => have.add(k));
    parsed.have.forEach((k) => have.add(k));
    parsed.missing.forEach((k) => have.delete(k));
    // A bare "yes" to "do you have the hospital record?" means the one item asked about.
    if (!parsed.have.length && !parsed.missing.length && !parsed.all) {
      if (yn === true && routeDocs.length === 1) have.add(routeDocs[0]);
      else if (yn == null && !saysDontKnow(t)) {
        // "Aadhaar" alone: the second half of the question, answered first. Keep it, ask for the papers.
        const id = parseKyc(t);
        if (!id) return false;
        this.set("kycDoc", id);
        this.sayKey("ack");
        this.reask();
        return "wait";
      }
    }
    // "मृत्यु प्रमाण पत्र, एफआईआर और मेरा आधार कार्ड है": the ID card often comes in the same breath.
    const kyc = parseKyc(t) ?? this.hints.kycDoc ?? null;
    if (kyc && !this.s.claim.kycDoc) this.set("kycDoc", kyc);
    if (this.s.claim.kycDoc) have.add("kyc");
    this.set("docsHave", [...have]);
    return true;
  }

  // ------------------------------------------------------------------ confirmations

  private askConfirm(slot: ConfirmSlot, value: string) {
    this.s.confirm = { slot, value };
    const { caption, spoken } = readback(slot, value, this.lang);
    this.utter(say(this.lang, "confirm_digits", { spoken: caption }), say(this.lang, "confirm_digits", { spoken }));
  }

  private handleConfirm() {
    const conf = this.s.confirm!;
    const t = this.text;
    const yn = parseYesNo(t);
    if (yn === true) {
      this.commitConfirm(conf.slot, conf.value);
      this.s.confirm = null;
      this.s.retries = 0;
      this.sayKey("confirmed");
      this.advance();
      return;
    }
    // "नहीं, तीन आठ चार..." : a correction in the same breath.
    const corrected = this.parseConfirmSlot(conf.slot, t);
    if (corrected && corrected !== conf.value) {
      this.askConfirm(conf.slot, corrected);
      return;
    }
    if (yn === false) {
      this.s.confirm = null;
      this.sayKey("say_again");
      this.reask();
      return;
    }
    // "HDFC" while the account number is being checked: the bank it is at. Take it, then ask again.
    const bank = conf.slot === "payeeAccount" && !this.s.claim.payeeBank ? parseBank(t) : null;
    if (bank) {
      this.set("payeeBank", bank);
      this.sayKey("bank_noted", { bank: bankSpoken(bank, this.lang) });
      const { caption, spoken } = readback(conf.slot, conf.value, this.lang);
      this.utter(say(this.lang, "confirm_digits", { spoken: caption }), say(this.lang, "confirm_digits", { spoken }));
      return;
    }
    this.sayKey("yes_no_hint");
    const { caption, spoken } = readback(conf.slot, conf.value, this.lang);
    this.utter(say(this.lang, "confirm_digits", { spoken: caption }), say(this.lang, "confirm_digits", { spoken }));
  }

  private parseConfirmSlot(slot: ConfirmSlot, t: string): string | null {
    switch (slot) {
      case "deceasedAccount":
      case "payeeAccount":
        return parseAccount(t);
      case "mobile":
        return parseMobile(t);
      case "payeeIfsc":
        return parseIfsc(t);
      case "pin": {
        const d = spokenDigits(t);
        return /^[1-9]\d{5}$/.test(d) ? d : null;
      }
    }
  }

  private commitConfirm(slot: ConfirmSlot, value: string) {
    this.set(slot, value);
    if (slot === "pin") this.set("address", composeAddress(this.s.claim));
  }

  // ------------------------------------------------------------------ passbook and verdict

  acceptPassbook(pb: Passbook) {
    // A photo can come at any point: before Aasra asks for it, or after the verdict (a better photo, or
    // the passbook found later). Early, it is kept for the verdict; late, the verdict is worked out again.
    const early = !this.s.verdictGiven && ORDER.indexOf(this.s.step) < ORDER.indexOf("passbook");
    const again = this.s.verdictGiven;
    this.s.passbook = pb;
    this.s.passbookStatus = "given";
    this.sayKey(early ? "passbook_kept" : "passbook_seen");
    const c = this.s.claim;
    if (pb.holderName) {
      const holder = titleCase(pb.holderName);
      const first = (s: string) => s.split(/\s+/)[0]?.toLowerCase();
      if (!c.deceasedName || first(c.deceasedName) === first(holder)) {
        if (c.deceasedName && c.deceasedName !== holder) this.sayKey("name_from_passbook");
        this.set("deceasedName", holder);
      }
    }
    if (pb.bankName && !c.deceasedBank) this.set("deceasedBank", pb.bankName);
    if (pb.branch && !c.deceasedBranch) this.set("deceasedBranch", pb.branch);
    // What is printed on the passbook goes straight onto the form, without asking the family to confirm
    // it aloud: they can see it on the form, and the bank checks it against its own record anyway.
    if (pb.accountNumber && !c.deceasedAccount) this.set("deceasedAccount", pb.accountNumber);
    if (pb.address && !c.address && !c.village) {
      const parts = parseAddress(pb.address);
      this.set("address", pb.address);
      if (parts.village) this.set("village", titleCase(parts.village));
      if (parts.district) this.set("district", titleCase(parts.district));
      if (parts.state) this.set("state", parts.state);
      if (parts.pin) this.set("pin", parts.pin);
    }
    if (this.s.step === "passbook") return this.advance();
    if (early) return this.reask();
    if (again) {
      this.s.verdictGiven = false;
      this.s.includeDoubtful = false;
      this.s.forms = [];
      this.s.confirm = null;
      this.s.step = "passbook";
      this.advance();
    }
  }

  private giveVerdict() {
    const a = currentAssessment(this.s, this.today);
    this.s.verdictGiven = true;
    this.s.forms = formsToFile(a);
    const c = this.s.claim;
    const branch = c.deceasedBank ? [c.deceasedBank, c.deceasedBranch].filter(Boolean).join(", ") : null;
    this.events.push({ type: "verdict", assessment: a, forms: this.s.forms, branch });
    // First, so it frames every outcome below, including the ones that return early.
    if (this.voiceOnly) this.sayKey("not_bank_decision");
    const L = this.lang;
    const dec = (s: Scheme) => a.decisions.find((d) => d.scheme === s)!;
    const eligible = a.decisions.filter((d) => d.verdict === "eligible");
    const checkBank = a.decisions.filter((d) => d.verdict === "check_with_bank");

    if (a.headline === "go_to_bank") {
      const debits = eligible.map((d) => d.cover?.debit).filter((d): d is NonNullable<typeof d> => !!d);
      if (debits.length) {
        const dates = [...new Set(debits.map((d) => d.txn.date))];
        const amounts = joinList(debits.map((d) => rupeesSpoken(d.amount, L)), L);
        this.sayKey("v_found_debits", { n: this.who(), date: formatSpoken(dates[0], L), amounts });
        const cov = eligible[0].cover!;
        this.sayKey("v_cover_window", {
          from: formatSpoken(cov.coverFrom!, L),
          to: formatSpoken(cov.coverTo!, L),
          event: formatSpoken(cov.eventDate, L),
        });
      }
      const cause = CAUSE_SPOKEN[this.s.claim.cause ?? "other_accident"]?.[L] ?? "";
      if (eligible.length === 2) {
        this.sayKey("v_amount_both", { cause, total: lakh(a.totalLikely, L) });
      } else if (eligible[0].scheme === "PMJJBY" && dec("PMSBY").reasons.some((r) => r.code === "suicide_excluded")) {
        this.sayKey("v_amount_pmjjby_suicide");
      } else if (eligible[0].scheme === "PMJJBY" && dec("PMSBY").reasons.some((r) => r.code === "not_accident")) {
        this.sayKey("v_amount_pmjjby_only");
      } else {
        this.sayKey("v_amount_single", { scheme: SCHEME_SPOKEN[eligible[0].scheme][L], total: lakh(eligible[0].amount, L) });
        const other = a.decisions.find((d) => d !== eligible[0])!;
        if (other.verdict === "not_payable" || other.verdict === "unlikely") {
          this.sayKey("v_other_not", { scheme: SCHEME_SPOKEN[other.scheme][L], why: this.why(other.reasons.map((r) => r.code), other.scheme) });
        }
        if (other.verdict === "premium_missed") this.sayOtherMissed([other]);
      }
      if (eligible.some((d) => d.reasons.some((r) => r.code === "lien_accident_ok"))) this.sayKey("v_lien_accident");
      for (const d of checkBank) this.sayCheckBank(d);
    } else if (a.headline === "ask_bank_first") {
      for (const d of checkBank) this.sayCheckBank(d);
      for (const d of a.decisions.filter((x) => x.verdict === "not_payable" || x.verdict === "unlikely")) {
        this.sayKey("v_other_not", { scheme: SCHEME_SPOKEN[d.scheme][L], why: this.why(d.reasons.map((r) => r.code), d.scheme) });
      }
      this.sayOtherMissed(a.decisions.filter((x) => x.verdict === "premium_missed"));
    } else if (a.headline === "ask_in_writing") {
      this.askInWriting(a);
      return;
    } else if (a.headline === "do_not_travel") {
      this.doNotTravel(a);
      return;
    }
    if ((a.headline === "go_to_bank" || a.headline === "ask_bank_first") && this.s.passbookStatus === "given") {
      // Where to go, by name, and how little is left to ask.
      if (c.deceasedBank && c.deceasedBranch) this.sayKey("v_go_branch", { bank: bankSpoken(c.deceasedBank, L), branch: c.deceasedBranch });
      else if (c.deceasedBank) this.sayKey("v_go_bank", { bank: bankSpoken(c.deceasedBank, L) });
      // Only claim what actually came off the passbook.
      const pb = this.s.passbook;
      this.sayKey(pb?.accountNumber || pb?.address ? "v_rest" : "v_rest_short");
    }
    if (a.headline === "keep_talking") {
      // No passbook: "no_passbook" has explained already. Still say plainly which scheme the rules exclude.
      for (const d of a.decisions.filter((x) => x.verdict === "not_payable")) {
        this.sayKey("v_other_not", { scheme: SCHEME_SPOKEN[d.scheme][L], why: this.why(d.reasons.map((r) => r.code), d.scheme) });
      }
      this.sayOtherMissed(a.decisions.filter((x) => x.verdict === "premium_missed"));
    }
    if (a.lateNote) this.noteLate();
  }

  /** A scheme the bank has to confirm. An age at the cap says why, so it never sounds like a sure thing. */
  private sayCheckBank(d: SchemeDecision) {
    const L = this.lang;
    if (d.reasons.some((r) => r.code === "age_boundary")) {
      this.sayKey("v_check_bank_age", { scheme: SCHEME_SPOKEN[d.scheme][L], cap: SCHEME_INFO[d.scheme].coverEndsAtAge });
    } else {
      this.sayKey("v_check_bank", { scheme: SCHEME_SPOKEN[d.scheme][L] });
    }
  }

  /** The passbook's facts about a premium the bank did not take, then what to ask the bank in writing. */
  private sayMissed(ds: SchemeDecision[]) {
    for (const line of missedFacts(ds, this.lang)) this.utter(line);
    this.sayKey(ds.some((d) => d.cover?.missed?.enough) ? "missed_ask_enough" : "missed_ask");
  }

  /** One scheme's premium not taken while the other scheme stands: name it, then the facts. */
  private sayOtherMissed(ds: SchemeDecision[]) {
    if (!ds.length) return;
    for (const d of ds) this.sayKey("v_other_missed", { scheme: SCHEME_SPOKEN[d.scheme][this.lang] });
    this.sayMissed(ds);
  }

  /**
   * No scheme stands on these pages, and at least one renewal premium was not taken. Not "don't go":
   * only the bank can say why its auto-debit did not go through, so say what the passbook shows, what
   * to ask in writing, and offer the form with the questions printed for the counter.
   */
  private askInWriting(a: Assessment) {
    const L = this.lang;
    const missed = a.decisions.filter((d) => d.verdict === "premium_missed");
    const last = missed.map((d) => d.cover!.debit!.txn.date).sort(cmp).pop()!;
    this.sayKey("v_missed_intro", { last: formatSpoken(last, L), year: missed[0].cover!.coverYear.label });
    this.sayMissed(missed);
    for (const d of a.decisions.filter((x) => x.verdict === "not_payable" || x.verdict === "unlikely")) {
      this.sayKey("v_other_not", { scheme: SCHEME_SPOKEN[d.scheme][L], why: this.why(d.reasons.map((r) => r.code), d.scheme) });
    }
    this.sayKey("missed_helpline");
    if (a.lateNote) this.noteLate();
    this.sayKey("offer_missed");
    this.s.step = "continueAnyway";
  }

  private noteLate() {
    if (this.s.lateNoted) return;
    this.s.lateNoted = true;
    this.sayKey("late_note");
  }

  /** Only for rule exclusions, or no sign of enrolment on these pages. A missed premium is askInWriting. */
  private doNotTravel(a: Assessment) {
    const L = this.lang;
    const notFound = a.decisions.find((d) => d.cover?.status === "not_found");
    if (!notFound) {
      const why = a.decisions.map((d) => this.why(d.reasons.map((r) => r.code), d.scheme)).filter(Boolean);
      this.sayKey("v_do_not_travel_rules", { why: [...new Set(why)].join(" ") });
      this.sayKey("end_kind");
      this.end();
      return;
    }
    this.sayKey("v_do_not_travel_notfound", { event: formatSpoken(notFound.cover!.eventDate, L) });
    // The bank's record could still differ (another account). Offer, never push.
    if (formsToFile(a, { includeDoubtful: true }).length) {
      this.sayKey("offer_continue");
      this.s.step = "continueAnyway";
    } else {
      this.sayKey("end_kind");
      this.end();
    }
  }

  private why(codes: string[], scheme: Scheme): string {
    const L = this.lang;
    if (codes.includes("suicide_excluded")) return say(L, "why_suicide");
    if (codes.includes("not_accident")) return say(L, "why_not_accident");
    if (codes.includes("age_below_entry")) return say(L, "why_too_young", { scheme: SCHEME_SPOKEN[scheme][L] });
    if (codes.includes("lien")) return say(L, "why_lien");
    if (codes.includes("age_cap")) return say(L, "why_age", { scheme: SCHEME_SPOKEN[scheme][L], cap: scheme === "PMSBY" ? 70 : 55 });
    if (codes.includes("cover_not_started")) return say(L, "why_not_started");
    if (codes.includes("not_found")) return say(L, "why_not_found");
    return "";
  }

  private end() {
    this.s.step = "ended";
    this.s.confirm = null;
    this.events.push({ type: "ended" });
  }

  // ------------------------------------------------------------------ flow

  private applies(step: Step): boolean {
    const c = this.s.claim;
    if (AFTER_VERDICT.has(step) && !this.s.forms.length) return false;
    switch (step) {
      case "accidentWhen":
        return isAccident(c.cause);
      case "accidentTime":
        return isAccident(c.cause) && !!c.accidentDate;
      case "accidentPlace":
        return isAccident(c.cause) && this.s.forms.includes("PMSBY");
      case "minorNominee":
        return c.claimantRole === "appointee";
      default:
        return true;
    }
  }

  private isDone(step: Step): boolean {
    const c = this.s.claim;
    if (this.s.skipped.includes(step)) return true;
    switch (step) {
      case "who":
        return !!c.deceasedRole;
      case "name":
        return !!c.deceasedName;
      case "deathDate":
        return !!c.deathDate;
      case "cause":
        return !!c.cause;
      case "accidentWhen":
        return c.accidentSameDay != null || !!c.accidentDate;
      case "accidentTime":
        return !!c.accidentTime;
      case "age":
        return c.deceasedAge != null;
      case "passbook":
        return this.s.passbookStatus === "given" || this.s.passbookStatus === "declined";
      case "accidentPlace":
        return !!c.accidentPlace;
      case "address":
        return !!c.village || !!c.district || !!c.address;
      case "pin":
        return !!c.pin;
      case "deceasedAccount":
        return !!c.deceasedAccount;
      case "claimantRole":
        return !!c.claimantRole;
      case "minorNominee":
        return !!c.minorNomineeName;
      case "claimantName":
        return !!c.claimantName;
      case "claimantAge":
        return c.claimantAge != null;
      case "mobile":
        return !!c.mobile;
      case "payeeAccount":
        return !!c.payeeAccount;
      case "payeeBank":
        return !!c.payeeBank;
      case "payeeIfsc":
        return !!c.payeeIfsc;
      case "kyc":
        return !!c.kycDoc;
      case "docs":
        return c.docsHave != null;
      default:
        return true;
    }
  }

  /** Moves to the next open question, giving the verdict on the way past the passbook. */
  advance() {
    if (this.s.step === "ended" || this.s.step === "continueAnyway" && !this.s.includeDoubtful) return;
    for (const step of ORDER) {
      if (step === "accidentPlace" && !this.s.verdictGiven) {
        this.giveVerdict();
        if ((this.s.step as Step) === "ended" || (this.s.step as Step) === "continueAnyway") return;
      }
      if (!this.applies(step) || this.isDone(step)) continue;
      if (this.s.step !== step) this.s.retries = 0;
      this.s.step = step;
      this.ask(step);
      return;
    }
    if (!this.s.verdictGiven) {
      this.giveVerdict();
      if ((this.s.step as Step) === "ended" || (this.s.step as Step) === "continueAnyway") return;
    }
    this.finishClaim();
  }

  /** Repeats the question for the current step (after an FAQ, a "say again", or a language switch). */
  reask() {
    const st = this.s.step;
    if (this.s.confirm) {
      const { caption, spoken } = readback(this.s.confirm.slot, this.s.confirm.value, this.lang);
      this.utter(say(this.lang, "confirm_digits", { spoken: caption }), say(this.lang, "confirm_digits", { spoken }));
      return;
    }
    if (st === "done") return this.sayDoneAgain();
    if (st === "ended") return this.sayKey("ended_again");
    if (st === "continueAnyway") {
      return this.sayKey(currentAssessment(this.s, this.today).headline === "ask_in_writing" ? "offer_missed" : "offer_continue");
    }
    if (st === "claimantRole" && this.s.pendingNomineeMinor) return this.sayKey("ask_nominee_minor");
    if (st === "claimantRole" && this.s.askedNomineeWho) return this.sayKey("ask_who_nominee");
    this.ask(st);
  }

  private ask(step: Step) {
    const L = this.lang;
    const c = this.s.claim;
    const pb = this.s.passbook;
    switch (step) {
      case "who":
        return this.sayKey("ask_who");
      case "name":
        return this.sayKey("ask_name");
      case "deathDate":
        return this.sayKey("ask_deathDate", { n: this.who() });
      case "cause":
        return this.sayKey("ask_cause");
      case "accidentWhen":
        return this.sayKey("ask_accidentWhen");
      case "accidentTime":
        return this.sayKey("ask_accident_time_only");
      case "age":
        return this.sayKey("ask_age", { n: this.who() });
      case "passbook":
        this.events.push({ type: "request_passbook" });
        this.expectOverride = "passbook";
        return this.sayKey("ask_passbook", { n: this.who() });
      case "accidentPlace":
        return this.sayKey("ask_accidentPlace");
      case "address":
        return this.sayKey("ask_address");
      case "pin":
        return this.sayKey("ask_pin");
      case "deceasedAccount":
        return this.sayKey("ask_deceasedAccount", { n: this.who() });
      case "claimantRole":
        return this.sayKey("ask_claimantRole");
      case "minorNominee":
        return this.sayKey("ask_minorNominee");
      case "claimantName":
        return this.sayKey(this.s.minorSpeaker ? "ask_guardianName" : this.s.nomineeOther ? "ask_claimantName_other" : "ask_claimantName");
      case "claimantAge":
        return this.sayKey(this.s.minorSpeaker ? "ask_guardianAge" : this.s.nomineeOther ? "ask_claimantAge_other" : "ask_claimantAge");
      case "mobile":
        return this.sayKey(this.s.nomineeOther ? "ask_mobile_other" : "ask_mobile");
      case "payeeAccount":
        if (this.s.nomineeOther) return this.sayKey("ask_payeeAccount_other");
        if (pb && c.deceasedBank) {
          const where = c.deceasedBranch ? say(L, "branch_of", { bank: bankSpoken(c.deceasedBank, L), branch: c.deceasedBranch }) : bankSpoken(c.deceasedBank, L);
          return this.sayKey("ask_payeeAccount_same", { where });
        }
        return this.sayKey("ask_payeeAccount");
      case "payeeBank":
        return this.sayKey("ask_payeeBank");
      case "payeeIfsc":
        return this.sayKey("ask_payeeIfsc");
      case "kyc":
        return this.sayKey(this.s.nomineeOther ? "ask_kyc_other" : "ask_kyc");
      case "docs": {
        const route = this.primaryRoute();
        if (route) {
          this.events.push({ type: "route", scheme: primaryScheme(this.s.forms), route });
        }
        if (route?.id === "hospital_record") {
          this.sayKey("route_hospital");
          this.sayKey("ask_docs_hospital_record", { cause: CAUSE_SPOKEN[c.cause!]?.[L] ?? "" });
        } else if (route?.id === "proof_only") this.sayKey("ask_docs_proof_only");
        else this.sayKey("ask_docs_proof_fir_pm");
        if (!c.kycDoc) this.sayKey("ask_docs_id");
        return;
      }
    }
  }

  /** PMSBY's route governs when both forms are filed: it is the stricter of the two. */
  private primaryRoute(): DocRoute | null {
    const forms = this.s.forms;
    if (!forms.length || !this.s.claim.cause) return null;
    const scheme = primaryScheme(forms);
    const decision = currentAssessment(this.s, this.today).decisions.find((d) => d.scheme === scheme);
    return buildChecklist(scheme, this.s.claim, { lienApplies: decision?.lien?.applies }).route;
  }

  private finishClaim() {
    const L = this.lang;
    const forms = this.s.forms;
    const names = joinList(forms.map((f) => SCHEME_SPOKEN[f][L]), L);
    const formsLine = forms.length === 2 ? say(L, "forms_ready_both", { forms: names }) : say(L, "forms_ready", { forms: names });

    const scheme = primaryScheme(forms);
    const decision = currentAssessment(this.s, this.today).decisions.find((d) => d.scheme === scheme);
    const { items } = buildChecklist(scheme, this.s.claim, { lienApplies: decision?.lien?.applies });
    const carry = carryList(items);
    const bring = carry.bring.map((it) => DOC_SPOKEN[it.key][L]);
    const missing = carry.missing.map((it) => DOC_SPOKEN[it.key][L]);
    this.sayKey(this.voiceOnly ? "done_vo" : "done", { forms: formsLine, docs: joinList(bring, L) });
    if (missing.length) {
      this.sayKey(this.voiceOnly ? "still_missing_vo" : "still_missing", { docs: joinList(missing, L) });
      this.sayKey("missing_dont_wait", { docs: joinList(missing, L) });
    }
    if (currentAssessment(this.s, this.today).lateNote) this.noteLate();
    // Voice only has no brief card "below": the screen tells them, next, to ask for it by voice.
    if (!this.voiceOnly) this.sayKey("done_close", { n: this.who() });
    this.s.step = "done";
    this.events.push({ type: "done", forms });
  }

  /** Spoken to after the form is ready. Voice only cannot tap the form, so it hears what it can say. */
  private sayDoneAgain() {
    if (!this.voiceOnly) return this.sayKey("done_again");
    this.sayKey("progress_done");
    this.sayKey("help_done");
  }

  finish(): TurnResult {
    const filled = (Object.keys(this.s.claim) as SlotKey[]).filter((k) => JSON.stringify(this.s.claim[k]) !== JSON.stringify(this.before[k]));
    const st = this.s.step;
    let expect: Expect = this.expectOverride ?? "speech";
    if (!this.expectOverride) {
      if (this.s.confirm || st === "continueAnyway") expect = "yesno";
      else if (DIGIT_STEPS.has(st)) expect = "digits";
      else if (st === "done" || st === "ended") expect = "none";
    }
    const terms = [...(KEYTERMS[st] ?? [])];
    if (this.s.passbook?.holderName) terms.push(this.s.passbook.holderName);
    if (this.s.claim.deceasedName) terms.push(this.s.claim.deceasedName);
    return {
      state: this.s,
      say: this.out,
      filled,
      events: this.events,
      focus: FOCUS[st] ?? null,
      expect,
      keyterms: [...new Set(terms)].slice(0, 50).map((k) => k.slice(0, 64)),
    };
  }
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

function composeAddress(c: ClaimData): string {
  const parts = [c.village && `Vill ${c.village}`, c.district && `Dist ${c.district}`, c.state, c.pin && `PIN ${c.pin}`].filter(Boolean);
  return parts.join(", ");
}

/**
 * The nominee's relation to the deceased, from who the speaker said they are. Only where it follows:
 * "my son" from the widow is the deceased's son; "my mother" from a son whose father died is the wife.
 * Otherwise null, and the form leaves the line for the bank rather than print a guess.
 */
function nomineeRelation(role: DeceasedRole, whose: "mine" | "theirs", speaker: Relation | null, deceased: DeceasedRole | null): Relation | null {
  const direct: Partial<Record<DeceasedRole, Relation>> = { husband: "husband", wife: "wife", son: "son", daughter: "daughter", father: "father", mother: "mother", brother: "brother", sister: "sister" };
  if (whose === "theirs") return direct[role] ?? null;
  const spouse = speaker === "wife" || speaker === "husband";
  const child = speaker === "son" || speaker === "daughter" || speaker === "child";
  if (spouse && (role === "son" || role === "daughter")) return role;
  if (child && role === "mother" && deceased === "father") return "wife";
  if (child && role === "father" && deceased === "mother") return "husband";
  if (child && (role === "brother" || role === "sister") && (deceased === "father" || deceased === "mother")) return role === "brother" ? "son" : "daughter";
  return null;
}

function readback(slot: ConfirmSlot, value: string, lang: Lang): { caption: string; spoken: string } {
  switch (slot) {
    case "mobile":
      return { caption: value.replace(/^(\d{5})(\d{5})$/, "$1 $2"), spoken: readBackDigits(value, lang, 5) };
    case "pin":
      return { caption: value.replace(/^(\d{3})(\d{3})$/, "$1 $2"), spoken: readBackDigits(value, lang, 3) };
    case "payeeIfsc":
      return { caption: value, spoken: readBackLetters(value, lang) };
    default:
      return { caption: value.replace(/(.{4})(?=.)/g, "$1 "), spoken: readBackDigits(value, lang, 4) };
  }
}

