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
import { CAUSE_SPOKEN, DOC_SPOKEN, SCHEME_SPOKEN, bankSpoken, joinList, lakh, rupeesSpoken, say, speechText, spokenTime, type CopyKey } from "./copy";
import { cmp, formatSpoken, isISODate, type ISODate } from "./dates";
import type { FieldId } from "./formmap";
import {
  asksLater,
  asksRepeat,
  courtesy,
  dateNeedsReadback,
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
  parseDeceasedRole,
  parseDocs,
  parseFaq,
  parseSelfAge,
  parseIfsc,
  parseKyc,
  parseMobile,
  parseNameParts,
  parsePlace,
  parseStoryPlace,
  parseTime,
  parseYesNo,
  saysDontKnow,
  saysNomineePredeceased,
  saysSameDay,
  saysVagueTime,
  storyPlaceClause,
  type FaqId,
} from "./nlu";
import { firstNumber, norm, readBackDigits, readBackLetters, spokenDigits } from "./numbers";
import { assess, buildChecklist, carryList, formsToFile, primaryScheme, type Assessment, type DocRoute, type SchemeDecision } from "./rules";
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
  /** The "preferably within 30 days" note has been spoken; say it once per conversation. */
  lateNoted: boolean;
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
  | { type: "ended" };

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
    lateNoted: false,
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

/**
 * Where a spoken correction of the deceased's name, death date or age is listened for: the questions
 * about the death itself. Not the address, village or nominee steps, where "नाम" is a place or another
 * person's name.
 */
const CORRECTABLE_AT = new Set<Step>(["deathDate", "cause", "accidentWhen", "accidentTime", "age", "passbook", "continueAnyway"]);

const CORRECTION_CUE = /(नहीं|नही|गलत|सही|असल में|दरअसल|बदल|wrong|\bnot\b|actually|correct|change|mistake|galat|nahi|தவறு|இல்லை|இல்ல|மாத்த|மாற்ற)/;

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
  const { lang, claim, spokenName } = s;
  const script = lang === "hi" ? /[ऀ-ॿ]/ : lang === "ta" ? /[஀-௿]/ : /^[\x00-\x7F]+$/;
  const name = spokenName && script.test(spokenName) ? spokenName : claim.deceasedName;
  if (name) return lang === "hi" ? `${name} जी` : name;
  return ROLE_PHRASE[lang][claim.deceasedRole ?? "other"];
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

  constructor(prev: DialogueState, text: string, opts?: TurnOptions) {
    this.s = { ...prev, claim: { ...prev.claim }, skipped: [...prev.skipped], forms: [...prev.forms] };
    this.text = text.trim();
    this.today = opts?.today ?? new Date().toISOString().slice(0, 10);
    this.hints = opts?.hints ?? {};
    this.before = prev.claim;
  }

  get lang() {
    return this.s.lang;
  }

  utter(text: string, speech?: string) {
    this.out.push({ text, speech: speech ?? speechText(text, this.lang) });
  }

  sayKey(key: CopyKey, vars: Record<string, string | number> = {}) {
    this.utter(say(this.lang, key, vars));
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
    if (this.s.step === "done" || this.s.step === "ended") {
      const faq = parseFaq(t);
      const nice = courtesy(t);
      if (faq) this.answerFaq(faq, false);
      else {
        if (nice) this.sayKey(nice === "greeting" ? "greet_back" : "thanks_back");
        this.sayKey(this.s.step === "done" ? "done_again" : "ended_again");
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
    // A correction may come with the answer ("नाम सुरेश है, और तारीख बीस नवंबर"): then take both.
    if (this.tryCorrection() && !this.looksLikeAnswer()) {
      // "It was not an accident": the open accident question no longer applies, so move on.
      if (this.applies(this.s.step) && !this.isDone(this.s.step)) this.reask();
      else this.advance();
      return;
    }
    const ok = this.fillStep(this.s.step);
    if (ok === "wait") return;
    if (ok) {
      this.s.retries = 0;
      this.advance();
    } else if (saysDontKnow(t) && SKIPPABLE.has(this.s.step)) {
      this.skip(this.s.step);
      this.sayKey("skip_ok");
      this.advance();
    } else {
      this.retry();
    }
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

  private retry() {
    this.s.retries++;
    if (this.s.retries > MAX_RETRIES && this.s.step !== "who" && this.s.step !== "passbook" && this.s.step !== "continueAnyway") {
      // Never trap a grieving family in a loop: the bank can fill a missing line by hand.
      this.skip(this.s.step);
      this.s.retries = 0;
      this.sayKey("skip_ok");
      this.advance();
      return;
    }
    this.sayKey(this.s.retries === 1 ? "not_understood" : "say_again");
    this.reask();
  }

  private skip(step: Step) {
    if (!this.s.skipped.includes(step)) this.s.skipped.push(step);
  }

  private answerFaq(id: FaqId, resume: boolean) {
    this.events.push({ type: "faq", id });
    this.sayKey(`faq_${id}` as CopyKey);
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
    if (cue && !this.s.verdictGiven && step !== "age" && /(उम्र|आयु|umar|umr|\bage\b|\baged\b|வயது|வயசு)/i.test(norm(t))) {
      const a = parts.map((p) => parseAge(p) ?? firstNumber(p, 1, 110)).filter((x): x is number => x != null).pop();
      if (a != null && a !== c.deceasedAge) {
        this.set("deceasedAge", a);
        done.push(say(this.lang, "corrected_age", { n: a }));
      }
    }
    // "पता नहीं" at the cause question, then "डॉक्टर ने बोला हार्ट अटैक" later; or "accident नहीं था, बीमारी थी".
    // Only a change between an accident and not, so "पासबुक एक्सीडेंट में खो गई" does not turn a road
    // accident into "other accident".
    if (!this.s.verdictGiven && step !== "cause" && (cue || c.cause === "unknown")) {
      const clause = parts.filter((p) => !!parseCause(p)).pop();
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

  // ------------------------------------------------------------------ slot filling

  /** Returns true when the step's slot was filled, "wait" when it asked a follow-up itself. */
  private fillStep(step: Step): boolean | "wait" {
    const t = this.text;
    const c = this.s.claim;
    const h = this.hints;
    switch (step) {
      case "who": {
        const r = parseDeceasedRole(t) ?? (h.deceasedRole ? { role: h.deceasedRole, relation: h.relation ?? null, matched: "" } : null);
        if (!r) return false;
        this.set("deceasedRole", r.role);
        if (r.relation) this.set("relation", r.relation);
        // Aasra invites the whole story at once: who, name, date, what happened, when, where, age.
        this.takeName(r.matched || null, false);
        this.takeDate();
        this.takeCause();
        const age = parseAge(t);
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
        if (saysVagueTime(t) && this.s.retries < MAX_RETRIES) {
          this.s.retries++;
          this.sayKey("date_need_exact");
          this.reask();
          return "wait";
        }
        return false;
      }
      case "cause": {
        if (this.takeCause()) return true;
        if (saysDontKnow(t)) {
          this.set("cause", "unknown");
          return true;
        }
        return false;
      }
      case "accidentWhen": {
        const time = parseTime(t);
        if (saysSameDay(t)) {
          this.set("accidentSameDay", true);
          this.set("accidentDate", c.deathDate);
        } else {
          const d = parseDate(t, this.today);
          if (d && (!c.deathDate || cmp(d, c.deathDate) <= 0)) {
            this.set("accidentDate", d);
            this.set("accidentSameDay", d === c.deathDate);
          } else if (!time) {
            return false;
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
        const a = parseAge(t) ?? firstNumber(t, 1, 110) ?? (h.deceasedAge && h.deceasedAge > 0 && h.deceasedAge < 111 ? h.deceasedAge : null);
        if (a == null) return false;
        this.set("deceasedAge", a);
        return true;
      }
      case "passbook": {
        const yn = parseYesNo(t);
        if (yn === false || /(नहीं है|नहीं मिल|खो गई|no passbook|lost|இல்லை)/i.test(t)) {
          this.s.passbookStatus = "declined";
          this.sayKey("no_passbook");
          return true;
        }
        this.s.passbookStatus = "requested";
        this.sayKey("passbook_go");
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
        if (saysNomineePredeceased(t)) {
          this.set("nomineePredeceased", true);
          this.set("claimantRole", "legal_heir");
          this.sayKey("legal_heir_note");
          return true;
        }
        const role = parseClaimantRole(t) ?? (h.claimantRole ?? null);
        if (!role) {
          if (parseYesNo(t) === false && !this.s.askedNomineeWho) {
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
        const n = parseNameParts(t);
        const name = (h.claimantName && h.claimantName.trim()) || n?.latin || null;
        if (!name) return false;
        this.set("claimantName", name);
        // "मेरा नाम सुनीता देवी है, उम्र बयालीस साल", "This is Anand speaking, I am 28"
        const age = parseAge(t) ?? parseSelfAge(t);
        if (age != null && age >= 18) this.set("claimantAge", age);
        return true;
      }
      case "claimantAge": {
        const a = parseAge(t) ?? firstNumber(t, 18, 110) ?? (h.claimantAge && h.claimantAge >= 18 ? h.claimantAge : null);
        if (a == null) return false;
        this.set("claimantAge", a);
        return true;
      }
      case "mobile": {
        const m = parseMobile(t);
        if (!m) return false;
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
    const cause: CauseKind | null = parseCause(text) ?? (this.hints.cause && this.hints.cause !== "unknown" ? this.hints.cause : null);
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

  private takeDocs(): boolean {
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
      else if (yn == null && !saysDontKnow(t)) return false;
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
    this.s.passbook = pb;
    this.s.passbookStatus = "given";
    this.sayKey("passbook_seen");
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
    if (this.s.step === "passbook") this.advance();
  }

  private giveVerdict() {
    const a = currentAssessment(this.s, this.today);
    this.s.verdictGiven = true;
    this.s.forms = formsToFile(a);
    const c = this.s.claim;
    const branch = c.deceasedBank ? [c.deceasedBank, c.deceasedBranch].filter(Boolean).join(", ") : null;
    this.events.push({ type: "verdict", assessment: a, forms: this.s.forms, branch });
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
      for (const d of checkBank) this.sayKey("v_check_bank", { scheme: SCHEME_SPOKEN[d.scheme][L] });
    } else if (a.headline === "ask_bank_first") {
      for (const d of checkBank) this.sayKey("v_check_bank", { scheme: SCHEME_SPOKEN[d.scheme][L] });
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
    if (codes.includes("not_accident")) return say(L, "why_not_accident");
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
    if (st === "done") return this.sayKey("done_again");
    if (st === "ended") return this.sayKey("ended_again");
    if (st === "continueAnyway") {
      return this.sayKey(currentAssessment(this.s, this.today).headline === "ask_in_writing" ? "offer_missed" : "offer_continue");
    }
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
        return this.sayKey("ask_claimantName");
      case "claimantAge":
        return this.sayKey("ask_claimantAge");
      case "mobile":
        return this.sayKey("ask_mobile");
      case "payeeAccount":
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
        return this.sayKey("ask_kyc");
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
    this.sayKey("done", { forms: formsLine, docs: joinList(bring, L) });
    if (missing.length) {
      this.sayKey("still_missing", { docs: joinList(missing, L) });
      this.sayKey("missing_dont_wait", { docs: joinList(missing, L) });
    }
    if (currentAssessment(this.s, this.today).lateNote) this.noteLate();
    this.sayKey("done_close", { n: this.who() });
    this.s.step = "done";
    this.events.push({ type: "done", forms });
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

