/**
 * The chat. One conversation that does the three things a family needs from these two schemes:
 *
 *   Check  - read a passbook photo aloud, say whether each cover is on, when the next premium is cut,
 *            and why a cover stopped.
 *   Join   - fill the official consent-cum-declaration form by voice, one question at a time.
 *   Claim  - after a death, hand the story to the claim dialogue (dialogue.ts), unchanged.
 *
 * Deterministic, like dialogue.ts: every status comes from rules.ts, never from a language model.
 * Spoken numbers are read back digit by digit; details taken from the passbook are confirmed, not re-read.
 */
import { formatSpoken, iso, yearOf, cmp, isISODate, type ISODate } from "./dates";
import { digitsSpoken, joinList, rupeesSpoken, say, speechText, uses, type CopyKey } from "./copy";
import { TELE_MANAS, tollFreeSentence } from "./helpline";
import { parseMeta } from "./intents";
import { CHAT, CHIP, chatSay, chipLabel, ID_CARD, KIND, KIND_ANY, KYC_SPOKEN, monthYear, ROLE_SPOKEN, type ChatKey, type ChipKey } from "./chat-copy";
import { start as claimStart, switchLanguage as claimSwitch, turn as claimTurn, withPassbook as claimPassbook, type DialogueState, type Expect, type TurnOptions, type TurnResult, type Utterance } from "./dialogue";
import { joiningPremium } from "./joinvalues";
import { asksRepeat, parseAddress, parseAge, parseAccount, parseDate, parseDeceasedRole, parseKyc, parseMobile, parseNameParts, parseYesNo, saysDontKnow } from "./nlu";
import { firstNumber, joinTens, norm, readBackDigits, spokenDigits, tokens, wordValue } from "./numbers";
import { checkCover, coverYearOf, coverYearPaidBy, detectFailedDebits, detectPremiumDebits, isCoverOn, namesScheme, SCHEME_INFO, type CoverStatus, type MissedRenewal } from "./rules";
import { hasIndic, titleCase, toLatin } from "./translit";
import { emptyJoin, SCHEMES, type JoinData, type Lang, type Passbook, type Scheme, type Txn } from "./types";

// ---------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------

export type Flow = "menu" | "check" | "join" | "claim";

export const JOIN_ORDER = [
  "joinDob",
  "joinSchemes",
  "joinName",
  "joinRelative",
  "joinAddress",
  "joinPin",
  "joinMobile",
  "joinAccount",
  "joinKyc",
  "joinDisability",
  "joinDisabilityDetail",
  "joinNominee",
  "joinNomineeName",
  "joinNomineeRole",
  "joinNomineeAge",
  "joinNomineeLives",
  "joinNomineeAddress",
  "joinAppointee",
] as const;

export type JoinStep = (typeof JOIN_ORDER)[number];

export type ChatStep = "menu" | "checkPassbook" | "checkNominee" | "checkOffer" | JoinStep | "joinReview" | "joinChange" | "joinDone" | "claim";

type DigitSlot = "mobile" | "account" | "pin";

export interface SchemeCover {
  scheme: Scheme;
  status: CoverStatus;
  /** Active: the cover year's last day. Lapsed: the last day the old premium paid for. */
  until: ISODate | null;
  lastPaid: { date: ISODate; amount: number } | null;
  bounced: ISODate | null;
  /** Lapsed only: the returned renewal and the balance beside it, from the rules engine. */
  missed: MissedRenewal | null;
}

export interface CoverSummary {
  today: ISODate;
  schemes: SchemeCover[];
  /** The next auto-debit window: "after 25th May and not later than on 1st of June". */
  renewFrom: ISODate;
  renewTo: ISODate;
  /** Annual premiums of the covers that are on: what to keep in the account that week. */
  keep: number;
  inWindow: boolean;
}

export type LedgerTone = "premium" | "maybe" | "bounce" | "in" | "out" | "other";

export interface LedgerRow {
  txn: Txn;
  tone: LedgerTone;
  gloss: string;
  scheme?: Scheme;
}

export type ChatCard =
  | { kind: "ledger"; rows: LedgerRow[]; holder: string | null; bank: string | null }
  /** A helpline just said aloud, shown after utterance `after` (a count of this turn's lines). */
  | { kind: "helpline"; line: "tollfree" | "telemanas"; after: number; state: string | null }
  | { kind: "cover"; summary: CoverSummary }
  | { kind: "joinReview"; join: JoinData; schemes: Scheme[]; premiums: Record<Scheme, number>; total: number }
  | {
      kind: "joinForms";
      join: JoinData;
      schemes: Scheme[];
      premiums: Record<Scheme, number>;
      total: number;
      coverTo: ISODate;
      lien: boolean;
      /** The renewal after this cover year, and what to keep for it: the covers joined plus any already on. */
      renewFrom: ISODate;
      renewTo: ISODate;
      keep: number;
    }
  | { kind: "share"; topic: "check" | "join" };

export interface QuickReply {
  label: string;
  /** What tapping it sends. Tokens start with "@"; the app handles @photo, @example and @share itself. */
  send: string;
}

export interface ChatState {
  lang: Lang;
  flow: Flow;
  step: ChatStep;
  passbook: Passbook | null;
  join: JoinData;
  done: JoinStep[];
  /** A number the person said, read back and waiting for a yes/no. */
  confirm: { slot: DigitSlot; value: string } | null;
  /** A PIN heard inside the address answer, read back when the PIN step comes. */
  pendingPin: string | null;
  /** The address answer lacked district or state; the next answer adds to it. */
  addrFollow: boolean;
  retries: number;
  /** Age in completed years, from the date of birth or as said. */
  age: number | null;
  /** The holder's and nominee's names as spoken, so the voice can say them in the person's script. */
  spokenName: string | null;
  nomineeSpoken: string | null;
  /** Schemes the person came to join (from the check's offer). Null when they chose from the menu. */
  preselected: Scheme[] | null;
  checked: CoverSummary | null;
  claim: DialogueState | null;
  offer: Scheme[];
}

export interface ChatResult {
  state: ChatState;
  say: Utterance[];
  cards: ChatCard[];
  quick: QuickReply[];
  expect: Expect;
  keyterms: string[];
  /** Joining-form fields written this turn, for the live form's "just written" mark. */
  filled: (keyof JoinData)[];
  /** The claim dialogue's own result, when this turn went to it (verdict, papers, forms). */
  claim?: TurnResult;
}

export type ChatOptions = TurnOptions;

// ---------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------

export function initialChat(lang: Lang): ChatState {
  return {
    lang,
    flow: "menu",
    step: "menu",
    passbook: null,
    join: emptyJoin(),
    done: [],
    confirm: null,
    pendingPin: null,
    addrFollow: false,
    retries: 0,
    age: null,
    spokenName: null,
    nomineeSpoken: null,
    preselected: null,
    checked: null,
    claim: null,
    offer: [],
  };
}

/** The first message: what the two schemes are, and the three things Aasra can do. */
export function chatStart(lang: Lang): ChatResult {
  const ctx = new Turn(initialChat(lang), "", { today: "2000-01-01" });
  ctx.line("hello", { a: ctx.money(20).text, b: ctx.money(436).text }, { a: ctx.money(20).speech, b: ctx.money(436).speech });
  ctx.menuChips();
  return ctx.finish();
}

/** One spoken (or typed, or tapped) message. */
export function chatTurn(prev: ChatState, text: string, opts: ChatOptions): ChatResult {
  const ctx = new Turn(prev, text, opts);
  ctx.handle();
  return ctx.finish();
}

/** A passbook photo has been read (by the vision model, or an example). */
export function chatPassbook(prev: ChatState, pb: Passbook, opts: ChatOptions): ChatResult {
  const ctx = new Turn(prev, "", opts);
  ctx.acceptPassbook(pb);
  return ctx.finish();
}

/** The person switched language. Re-asks the current question in the new language. */
export function chatSwitchLanguage(prev: ChatState, lang: Lang, opts: ChatOptions): ChatResult {
  const ctx = new Turn({ ...prev, lang }, "", opts);
  if (prev.step === "claim" && prev.claim) {
    ctx.takeClaim(claimSwitch(prev.claim, lang, opts));
  } else {
    ctx.line("lang_switched");
    ctx.reask();
  }
  return ctx.finish();
}

/** The auto-debit window of a renewal year: "after 25th May and not later than on 1st of June". */
function renewalWindow(year: number): { renewFrom: ISODate; renewTo: ISODate } {
  return { renewFrom: iso(year, 5, 25), renewTo: iso(year, 6, 1) };
}

/** What the bank will try to debit at renewal for these covers: the full annual premium, not the joining rate. */
function annualPremiums(schemes: Scheme[]): number {
  return schemes.reduce((n, sc) => n + SCHEME_INFO[sc].premiums[0], 0);
}

/** What the cover check concludes from a passbook, as of today. Pure; the cover card draws this. */
export function summarise(pb: Passbook, today: ISODate): CoverSummary {
  const schemes = SCHEMES.map((scheme): SchemeCover => {
    // checkCover already says "can't tell" when the pages end before this year's renewal.
    const c = checkCover(pb, scheme, today);
    const status = c.status;
    const other: Scheme = scheme === "PMSBY" ? "PMJJBY" : "PMSBY";
    const bounce = c.failedDebits.filter((t) => namesScheme(t.narration, scheme) || !namesScheme(t.narration, other)).pop();
    let until: ISODate | null = null;
    if (isCoverOn(status)) until = c.coverTo;
    else if (status === "lapsed" && c.debit) until = coverYearPaidBy(c.debit.txn.date, scheme, c.debit.amount).end;
    return {
      scheme,
      status,
      until,
      lastPaid: c.debit ? { date: c.debit.txn.date, amount: c.debit.amount } : null,
      bounced: status === "lapsed" || status === "not_found" ? (bounce?.date ?? null) : null,
      missed: c.missed,
    };
  });
  const y = cmp(today, iso(yearOf(today), 6, 1)) <= 0 ? yearOf(today) : yearOf(today) + 1;
  const { renewFrom, renewTo } = renewalWindow(y);
  // "Probably on" counts too: if that debit was the premium, the bank will try it again, and a short
  // balance is what stops a cover.
  const keep = annualPremiums(schemes.filter((s) => isCoverOn(s.status)).map((s) => s.scheme));
  return { today, schemes, renewFrom, renewTo, keep, inWindow: cmp(today, renewFrom) >= 0 && cmp(today, renewTo) <= 0 };
}

/** A margin note for each passbook line, in the person's language. */
export function ledgerRows(pb: Passbook, lang: Lang): LedgerRow[] {
  const premiums = detectPremiumDebits(pb);
  const failed = new Set(detectFailedDebits(pb));
  return pb.txns.map((txn): LedgerRow => {
    const mine = premiums.filter((d) => d.txn === txn);
    const sure = mine.find((d) => d.strength === "confirmed");
    if (sure) {
      const paid = coverYearPaidBy(txn.date, sure.scheme, sure.amount);
      const gloss = cap(chatSay(lang, "g_premium", { kind: KIND[sure.scheme][lang], from: monthYear(paid.start, lang), to: monthYear(paid.end, lang) }), lang);
      return { txn, tone: "premium", gloss, scheme: sure.scheme };
    }
    if (mine.length) return { txn, tone: "maybe", gloss: chatSay(lang, "g_maybe"), scheme: mine[0].scheme };
    if (failed.has(txn)) {
      const scheme = SCHEMES.find((s) => namesScheme(txn.narration, s));
      return { txn, tone: "bounce", gloss: chatSay(lang, /INSUF/i.test(txn.narration) ? "g_bounce_insuff" : "g_bounce"), scheme };
    }
    const n = txn.narration.toUpperCase();
    const credit = Number(txn.credit ?? 0) > 0;
    const tone: LedgerTone = credit ? "in" : Number(txn.debit ?? 0) > 0 ? "out" : "other";
    const key: ChatKey | null = /PM\s*-?\s*KISAN/.test(n)
      ? "g_kisan"
      : /M?G?NREGA|MNREGA/.test(n)
        ? "g_nrega"
        : /\b(DBT|SUBSIDY|LPG|SCHOLAR)/.test(n)
          ? "g_dbt"
          : /PENSION/.test(n)
            ? "g_pension"
            : /\bINT(EREST)?\b.*\b(CR|CREDIT)|INTEREST/.test(n)
              ? "g_interest"
              : /\bATM\b/.test(n)
                ? "g_atm"
                : /CASH\s*DEP/.test(n)
                  ? "g_cash_in"
                  : /\bWDL\b|WITHDRAW/.test(n)
                    ? "g_cash_out"
                    : /\b(SMS|CHRG|CHARGES?|FEE|MIN\s*BAL|AMC|GST)\b/.test(n)
                      ? "g_charges"
                      : null;
    if (key) return { txn, tone, gloss: chatSay(lang, key) };
    if (/\b(NEFT|IMPS|RTGS|UPI|CLG|TRF|TRANSFER|BY|TO)\b/.test(n)) {
      const who = counterparty(txn.narration);
      if (who) return { txn, tone, gloss: chatSay(lang, credit ? "g_in_from" : "g_out_to", { who }) };
    }
    if (tone === "other") return { txn, tone, gloss: chatSay(lang, "g_unknown") };
    return { txn, tone, gloss: chatSay(lang, credit ? "g_in" : "g_out") };
  });
}

// ---------------------------------------------------------------------------------------------
// Step metadata
// ---------------------------------------------------------------------------------------------

/** "Don't know" or Skip moves on: the bank can fill these at the counter. */
const SKIPPABLE = new Set<JoinStep>(["joinRelative", "joinPin", "joinMobile", "joinKyc", "joinDisabilityDetail", "joinNomineeAge", "joinNomineeAddress", "joinAppointee"]);

const MAX_RETRIES = 2;

const KEYTERMS: Partial<Record<ChatStep, string[]>> = {
  menu: ["बीमा चालू", "जुड़ना है", "देहांत", "पासबुक", "check my insurance", "join", "காப்பீடு", "சேர வேண்டும்"],
  joinDob: ["जनवरी", "मार्च", "अगस्त", "उन्नीस सौ", "January", "nineteen", "ஆகஸ்ட்", "மார்ச்"],
  joinSchemes: ["दोनों", "दुर्घटना बीमा", "जीवन बीमा", "both", "accident", "life", "இரண்டும்", "விபத்து", "ஆயுள்"],
  joinAddress: ["गाँव", "ज़िला", "पिन कोड", "बिहार", "उत्तर प्रदेश", "district", "மாவட்டம்", "தமிழ்நாடு"],
  joinKyc: ["आधार", "वोटर कार्ड", "मनरेगा जॉब कार्ड", "Aadhaar", "voter ID", "ஆதார்", "வாக்காளர் அட்டை"],
  joinNominee: ["मेरे पति", "मेरी पत्नी", "मेरा बेटा", "my wife", "my mother", "என் மனைவி", "என் மகள்"],
  joinAppointee: ["मेरे पति", "मेरी पत्नी", "my husband", "என் கணவர்"],
};

const FIELD_CHIPS: Array<[ChipKey, string]> = [
  ["f_name", "@f_name"],
  ["f_dob", "@f_dob"],
  ["f_schemes", "@f_schemes"],
  ["f_address", "@f_address"],
  ["f_mobile", "@f_mobile"],
  ["f_account", "@f_account"],
  ["f_kyc", "@f_kyc"],
  ["f_nominee", "@f_nominee"],
];

// Intent words for the menu. Substring match on normalised text, so stems cover inflections.
const CLAIM_WORDS = ["गुज़र", "गुजर", "देहांत", "निधन", "मृत्यु", "मौत", "नहीं रहे", "नहीं रही", "died", "death", "passed away", "dead", "claim", "दावा", "இறந்து", "காலமானார்", "இறப்பு", "கோரிக்கை"];
const JOIN_WORDS = ["जुड़", "जोड़", "जुड", "जोड", "join", "enrol", "enroll", "sign up", "apply", "சேர", "பதிவு செய்ய"];
const CHECK_WORDS = ["चालू", "चेक", "जाँच", "जांच", "कवर", "check", "cover", "active", "पासबुक", "passbook", "சரிபார்", "செயலில்", "இருக்கா", "பாஸ்புக்"];
const MENU_WORDS = ["@menu", "मेनू", "शुरू से", "menu", "start over", "மெனு", "முதலிலிருந்து"];

const BOTH_WORDS = ["दोनों", "दोनो", "both", "இரண்டும்", "ரெண்டும்", "இரண்டையும்"];
const ACCIDENT_WORDS = ["दुर्घटना", "सुरक्षा", "accident", "suraksha", "விபத்து", "சுரக்ஷா"];
const LIFE_WORDS = ["जीवन", "ज्योति", "life", "jyoti", "jeevan", "ஆயுள்", "ஜீவன்"];

const FIELD_WORDS: Array<[ChipKey, string[]]> = [
  ["f_dob", ["जन्म", "birth", "dob", "பிறந்த"]],
  ["f_schemes", ["कौन सा बीमा", "which insurance", "scheme", "எந்தக் காப்பீடு"]],
  ["f_nominee", ["नॉमिनी", "नामिनी", "nominee", "நாமினி"]],
  ["f_address", ["पता", "address", "முகவரி"]],
  ["f_mobile", ["मोबाइल", "फ़ोन", "फोन", "mobile", "phone", "கைபேசி", "மொபைல்"]],
  ["f_account", ["खाता", "account", "கணக்கு"]],
  ["f_kyc", ["पहचान", "आधार", "वोटर", "id card", " id ", "ஆதார்", "அடையாள"]],
  ["f_name", ["नाम", "name", "பெயர்"]],
];

const YESNO_TOKENS = new Set(
  ["हाँ", "हां", "हा", "जी", "नहीं", "नही", "ना", "सही", "ठीक", "है", "yes", "yeah", "yep", "no", "nope", "ok", "okay", "correct", "right", "wrong", "ஆம்", "ஆமாம்", "ஆமா", "இல்லை", "இல்ல", "சரி"].map(norm),
);

// ---------------------------------------------------------------------------------------------
// The turn
// ---------------------------------------------------------------------------------------------

type Outcome = "ok" | "retry" | "skip" | "stay";

class Turn {
  state: ChatState;
  private t: string;
  private opts: ChatOptions;
  private out: Utterance[] = [];
  private cards: ChatCard[] = [];
  private quick: QuickReply[] = [];
  private expect: Expect = "speech";
  private keyterms: string[] = [];
  private claimResult: TurnResult | undefined;
  private before: JoinData;

  constructor(prev: ChatState, text: string, opts: ChatOptions) {
    this.state = structuredClone(prev);
    this.t = text.trim();
    this.opts = opts;
    this.before = structuredClone(prev.join);
  }

  get lang(): Lang {
    return this.state.lang;
  }

  get today(): ISODate {
    return this.opts.today;
  }

  finish(): ChatResult {
    const filled = (Object.keys(this.state.join) as (keyof JoinData)[]).filter(
      (k) => this.state.join[k] != null && JSON.stringify(this.state.join[k]) !== JSON.stringify(this.before[k]),
    );
    return {
      state: this.state,
      say: this.out,
      cards: this.cards,
      quick: this.quick,
      expect: this.expect,
      keyterms: this.keyterms.length ? this.keyterms : (KEYTERMS[this.state.step] ?? []),
      filled,
      claim: this.claimResult,
    };
  }

  // ----- speaking ---------------------------------------------------------------------------

  /** Caption from vars; voice from vars overridden by speechVars (money and digits read aloud). */
  line(key: ChatKey, vars: Record<string, string | number> = {}, speechVars: Record<string, string | number> = {}) {
    const text = chatSay(this.lang, key, vars);
    const spoken = chatSay(this.lang, key, { ...vars, ...speechVars });
    this.out.push({ text: cap(text, this.lang), speech: speechText(cap(spoken, this.lang), this.lang) });
  }

  money(n: number): { text: string; speech: string } {
    return { text: `₹${n}`, speech: rupeesSpoken(n, this.lang) };
  }

  private date(d: ISODate): string {
    return formatSpoken(d, this.lang);
  }

  private kinds(schemes: Scheme[]): string {
    return schemes.length ? joinList(schemes.map((s) => KIND[s][this.lang]), this.lang) : KIND_ANY[this.lang];
  }

  private chip(key: ChipKey, send: string, vars: Record<string, string | number> = {}) {
    this.quick.push({ label: chipLabel(this.lang, key, vars), send });
  }

  menuChips() {
    this.quick = [];
    this.chip("check", "@check");
    this.chip("join", "@join");
    this.chip("claim", "@claim");
  }

  private yesNoChips(dontKnow = false) {
    this.quick = [];
    this.chip("yes", "@yes");
    this.chip("no", "@no");
    if (dontKnow) this.chip("dontknow", "@dontknow");
    this.expect = "yesno";
  }

  private isTok(tok: string): boolean {
    return this.t.toLowerCase() === tok;
  }

  private yn(): boolean | null {
    if (this.isTok("@yes") || this.isTok("@make")) return true;
    if (this.isTok("@no")) return false;
    if (this.t.startsWith("@")) return null;
    return parseYesNo(this.t);
  }

  private dontKnow(): boolean {
    return this.isTok("@dontknow") || this.isTok("@skip") || saysDontKnow(this.t);
  }

  // ----- routing ----------------------------------------------------------------------------

  handle() {
    const s = this.state;
    if (s.step === "claim" && s.claim) {
      if (this.isTok("@menu")) return this.toMenu();
      return this.takeClaim(claimTurn(s.claim, this.claimText(), this.opts));
    }
    if (!this.t) return this.reask();
    if (this.offScript()) return;
    if (hasAny(this.t, MENU_WORDS)) return this.toMenu();
    if (asksRepeat(this.t)) return this.reask();
    switch (s.step) {
      case "menu":
      case "joinDone":
        return this.route();
      case "checkPassbook":
        return this.checkPassbookAnswer();
      case "checkNominee":
        return this.checkNomineeAnswer();
      case "checkOffer":
        return this.checkOfferAnswer();
      case "joinReview":
        return this.reviewAnswer();
      case "joinChange":
        return this.changeAnswer();
      case "claim":
        return this.toMenu();
      default:
        return this.joinAnswer(s.step);
    }
  }

  /**
   * Care, a mic check, a person, a language: answered alike in the check and the joining form. (Inside a
   * claim, the claim dialogue answers these itself.)
   */
  private offScript(): boolean {
    if (this.t.startsWith("@")) return false;
    const m = parseMeta(this.t);
    switch (m?.kind) {
      case "self_harm":
      case "distress":
        this.care(m.kind);
        return true;
      case "hearing":
      case "frustrated":
      case "human":
        this.care(m.kind === "hearing" ? "hear_you" : m.kind === "human" ? "faq_human" : "frustrated");
        this.reask();
        return true;
      case "language":
        this.state.lang = m.lang;
        this.line("lang_switched");
        this.reask();
        return true;
      default:
        return false;
    }
  }

  /** A line from the claim's copy that may carry a helpline, with the number as a card under it. */
  private care(key: CopyKey) {
    const L = this.lang;
    const st = this.state.join.state;
    const base = { tollfree: tollFreeSentence(L, st) };
    // 14416 is five digits, under the run speechText reads one by one, so the voice gets it spelled out.
    this.out.push({ text: say(L, key, { ...base, tm: TELE_MANAS }), speech: speechText(say(L, key, { ...base, tm: digitsSpoken(TELE_MANAS, L) }), L) });
    if (uses(key, "tm")) this.cards.push({ kind: "helpline", line: "telemanas", after: this.out.length, state: st });
    if (uses(key, "tollfree")) this.cards.push({ kind: "helpline", line: "tollfree", after: this.out.length, state: st });
  }

  /** The chips' tokens mean nothing to the claim dialogue; send it the words instead. */
  private claimText(): string {
    const map: Record<string, ChipKey> = { "@yes": "yes", "@no": "no", "@dontknow": "dontknow" };
    const k = map[this.t.toLowerCase()];
    return k ? CHIP[k][this.lang] : this.t;
  }

  private route() {
    const t = this.t;
    if (this.isTok("@check")) return this.askPassbook();
    if (this.isTok("@join")) return this.startJoin(null);
    if (this.isTok("@claim")) return this.startClaim(null);
    if (hasAny(t, CLAIM_WORDS)) return this.startClaim(t);
    if (hasAny(t, JOIN_WORDS)) return this.startJoin(null);
    if (hasAny(t, CHECK_WORDS)) return this.askPassbook();
    this.line("not_caught");
    this.line("menu_again");
    this.menuChips();
  }

  toMenu() {
    const s = this.state;
    s.flow = "menu";
    s.step = "menu";
    s.confirm = null;
    s.retries = 0;
    this.line("menu_again");
    this.menuChips();
  }

  reask() {
    const s = this.state;
    switch (s.step) {
      case "menu":
        this.line("menu_again");
        return this.menuChips();
      case "joinDone":
        this.line("join_after");
        return this.doneChips();
      case "checkPassbook":
        this.line("check_ask");
        return this.passbookChips();
      case "checkNominee":
        this.line("chk_nominee");
        return this.yesNoChips(true);
      case "checkOffer":
        return this.sayOffer();
      case "joinReview":
        return this.review();
      case "joinChange":
        return this.askChange();
      case "claim":
        if (s.claim) return this.takeClaim(claimTurn(s.claim, "", this.opts));
        return this.toMenu();
      default:
        return this.ask(s.step);
    }
  }

  // ----- claim ------------------------------------------------------------------------------

  private startClaim(story: string | null) {
    const s = this.state;
    s.flow = "claim";
    s.step = "claim";
    // A passbook checked earlier in this chat is the speaker's own; the claim needs the deceased's,
    // so the claim dialogue always asks for it afresh.
    const opening = claimStart(this.lang);
    this.takeClaim(story ? claimTurn(opening.state, story, this.opts) : opening);
  }

  takeClaim(r: TurnResult) {
    const s = this.state;
    s.claim = r.state;
    s.lang = r.state.lang;
    s.flow = "claim";
    s.step = "claim";
    const offset = this.out.length;
    // The verdict card and the papers carry the toll-free line; Tele-MANAS always gets its own card.
    const carded = r.events.some((e) => e.type === "verdict" || e.type === "done");
    for (const e of r.events) {
      if (e.type === "helpline" && !(e.line === "tollfree" && carded)) this.cards.push({ kind: "helpline", line: e.line, after: offset + e.after, state: r.state.claim.state });
    }
    this.out.push(...r.say);
    this.claimResult = r;
    this.expect = r.expect;
    this.keyterms = r.keyterms;
    this.quick = [];
    if (r.expect === "yesno") this.yesNoChips();
    if (r.expect === "passbook") this.passbookChips();
    if (r.events.some((e) => e.type === "done" || e.type === "ended" || e.type === "updated")) {
      this.quick = [];
      this.chip("share", "@share");
      this.chip("menu", "@menu");
    }
  }

  // ----- passbook ---------------------------------------------------------------------------

  acceptPassbook(pb: Passbook) {
    const s = this.state;
    // The deceased's passbook goes to the claim only; it must never prefill the speaker's own joining form.
    if (s.step === "claim" && s.claim) return this.takeClaim(claimPassbook(s.claim, pb, this.opts));
    s.passbook = pb;
    if (s.flow === "join" && (JOIN_ORDER as readonly string[]).includes(s.step)) {
      this.prefillFromPassbook(pb);
      return this.ask(s.step as JoinStep);
    }
    this.runCheck(pb);
  }

  private passbookChips() {
    this.quick = [];
    this.chip("photo", "@photo");
    this.chip("example", "@example");
    this.chip("nopb", "@nopb");
    this.expect = "passbook";
  }

  private askPassbook() {
    const s = this.state;
    s.flow = "check";
    s.step = "checkPassbook";
    this.line("check_ask");
    this.passbookChips();
  }

  private checkPassbookAnswer() {
    if (this.isTok("@nopb") || this.dontKnow() || this.yn() === false) {
      this.line("check_no_pb");
      this.state.flow = "menu";
      this.state.step = "menu";
      this.quick = [];
      this.chip("join_now", "@join");
      this.chip("menu", "@menu");
      return;
    }
    if (hasAny(this.t, CLAIM_WORDS) || hasAny(this.t, JOIN_WORDS)) return this.route();
    this.line("check_ask_again");
    this.passbookChips();
  }

  // ----- check ------------------------------------------------------------------------------

  private runCheck(pb: Passbook) {
    const s = this.state;
    const lang = this.lang;
    s.flow = "check";
    const sum = summarise(pb, this.today);
    s.checked = sum;
    this.cards.push({ kind: "ledger", rows: ledgerRows(pb, lang), holder: pb.holderName ?? null, bank: pb.bankName ?? null });
    this.cards.push({ kind: "cover", summary: sum });
    this.line("read_intro", { n: pb.txns.length });

    // What the passbook shows, read aloud: premiums cut, and premiums the bank sent back.
    const sure = detectPremiumDebits(pb).filter((d) => d.strength === "confirmed");
    const byDate = groupBy(sure, (d) => d.txn.date);
    for (const [date, ds] of [...byDate].slice(-3)) {
      const items = (m: (n: number) => string) =>
        joinList(ds.map((d) => chatSay(lang, "item_premium", { kind: KIND[d.scheme][lang], amt: m(d.amount) })), lang);
      this.line("read_premium", { date: this.date(date), items: items((n) => `₹${n}`) }, { items: items((n) => rupeesSpoken(n, lang)) });
    }
    const bounces = groupBy(detectFailedDebits(pb), (t) => t.date);
    for (const [date, ts] of [...bounces].slice(-2)) {
      const named = SCHEMES.filter((sc) => ts.some((t) => namesScheme(t.narration, sc)));
      const reason = ts.some((t) => /INSUF/i.test(t.narration)) ? say(lang, "missed_reason_insuff") : "";
      this.line("read_bounce", { date: this.date(date), kinds: this.kinds(named), reason });
    }
    if (!sure.length && !bounces.size && !sum.schemes.some((x) => x.status === "likely_active")) this.line("read_none");

    // What that means for each cover, today.
    const of = (st: CoverStatus) => sum.schemes.filter((x) => x.status === st);
    const active = of("active");
    if (active.length === 2 && active[0].until === active[1].until) this.line("st_active_both", { until: this.date(active[0].until!) });
    else for (const a of active) this.line("st_active", { kind: KIND[a.scheme][lang], until: this.date(a.until!) });
    for (const l of of("likely_active")) {
      const m = this.money(l.lastPaid?.amount ?? 0);
      this.line("st_likely", { amt: m.text, date: this.date(l.lastPaid!.date), kind: KIND[l.scheme][lang] }, { amt: m.speech });
    }
    if (sum.keep > 0) {
      const m = this.money(sum.keep);
      if (sum.inWindow) this.line("renew_now", { amt: m.text }, { amt: m.speech });
      else this.line("renew", { year: yearOf(sum.renewFrom), amt: m.text }, { amt: m.speech });
    }
    const lapsed = of("lapsed");
    for (const group of groupBy(lapsed, (x) => x.until ?? "").values()) {
      this.line("st_lapsed", { kinds: this.kinds(group.map((x) => x.scheme)), ended: this.date(group[0].until!) });
      // The balance beside the returned premium, compared by the rules engine. Said once per balance.
      let said = false;
      for (const sub of groupBy(group.filter((x) => x.missed?.enough != null && x.missed.balance != null), (x) => `${!!x.missed!.returned} ${x.missed!.enough} ${x.missed!.balance}`).values()) {
        const m = sub[0].missed!;
        const bal = this.money(m.balance!);
        const key = m.returned ? (m.enough ? "lapsed_enough" : "lapsed_short") : m.enough ? "lapsed_window_enough" : "lapsed_window_short";
        this.line(key, { bal: bal.text, kinds: this.kinds(sub.map((x) => x.scheme)) }, { bal: bal.speech });
        said = true;
      }
      if (!said && (!group.some((x) => x.bounced) || !bounces.size)) this.line("lapsed_why_none");
    }
    for (const l of lapsed) {
      const m = this.money(joiningPremium(l.scheme, this.today));
      this.line(l.scheme === "PMSBY" ? "restart_PMSBY" : "restart_PMJJBY", { amt: m.text }, { amt: m.speech });
    }
    const missing = of("not_found");
    if (missing.length) this.line("st_not_found", { kinds: this.kinds(missing.map((x) => x.scheme)) });
    const unknown = [...of("no_evidence"), ...of("not_yet_started")];
    if (unknown.length) this.line("st_no_evidence", { kinds: this.kinds(unknown.map((x) => x.scheme)) });

    s.offer = [...lapsed, ...missing].map((x) => x.scheme);
    if (active.length) {
      s.step = "checkNominee";
      this.line("chk_nominee");
      return this.yesNoChips(true);
    }
    if (s.offer.length) return this.sayOffer();
    if (unknown.length) {
      s.step = "checkPassbook";
      this.quick = [];
      this.chip("photo", "@photo");
      this.chip("example", "@example");
      this.chip("menu", "@menu");
      this.expect = "passbook";
      return;
    }
    this.share("check");
  }

  private checkNomineeAnswer() {
    const yn = this.yn();
    if (yn === true) this.line("nominee_yes");
    else if (yn === false || this.dontKnow()) this.line("nominee_no");
    else {
      this.line("not_caught");
      this.line("chk_nominee");
      return this.yesNoChips(true);
    }
    if (this.state.offer.length) return this.sayOffer();
    this.share("check");
  }

  private sayOffer() {
    const s = this.state;
    s.step = "checkOffer";
    const restart = s.offer.some((sc) => s.checked?.schemes.find((x) => x.scheme === sc)?.status === "lapsed");
    if (restart) this.line("offer_restart");
    else this.line("offer_join", { kinds: this.kinds(s.offer) });
    this.quick = [];
    this.chip("join_now", "@yes");
    this.chip("no", "@no");
    this.expect = "yesno";
  }

  private checkOfferAnswer() {
    const yn = this.isTok("@join") ? true : this.yn();
    if (yn === true || hasAny(this.t, JOIN_WORDS)) return this.startJoin(this.state.offer);
    if (yn === false) return this.share("check");
    this.line("not_caught");
    this.sayOffer();
  }

  private share(topic: "check" | "join") {
    const s = this.state;
    this.line(topic === "check" ? "share_check" : "share_join");
    this.cards.push({ kind: "share", topic });
    s.flow = "menu";
    s.step = topic === "join" ? "joinDone" : "menu";
    this.quick = [];
    this.chip("share", "@share");
    if (topic === "check") {
      this.chip("join", "@join");
      this.chip("check", "@check");
    } else this.chip("menu", "@menu");
  }

  // ----- join -------------------------------------------------------------------------------

  private startJoin(preselect: Scheme[] | null) {
    const s = this.state;
    s.flow = "join";
    s.join = emptyJoin();
    this.before = emptyJoin();
    s.done = [];
    s.confirm = null;
    s.pendingPin = null;
    s.addrFollow = false;
    s.retries = 0;
    s.age = null;
    s.spokenName = null;
    s.nomineeSpoken = null;
    s.preselected = preselect && preselect.length ? [...preselect] : null;
    this.line("join_intro");
    if (s.passbook) {
      this.prefillFromPassbook(s.passbook);
      this.line("join_intro_pb");
    }
    this.goNext();
  }

  /** Name, account and address come off the passbook; each is confirmed when its turn comes. */
  private prefillFromPassbook(pb: Passbook) {
    const s = this.state;
    const j = s.join;
    const done = new Set(s.done);
    if (!done.has("joinName") && pb.holderName) j.name = titleCase(pb.holderName);
    if (!done.has("joinAccount") && pb.accountNumber) {
      j.account = pb.accountNumber;
      j.bank = pb.bankName ?? null;
      j.branch = pb.branch ?? null;
      j.ifsc = pb.ifsc ?? null;
    }
    if (!done.has("joinAddress") && pb.address) {
      const a = parseAddress(pb.address);
      j.addressLine = pb.address.replace(/\s*\b\d{6}\b\s*$/, "").trim();
      j.village = a.village ?? null;
      j.district = a.district ?? null;
      j.state = a.state ?? null;
      if (!done.has("joinPin")) j.pin = a.pin ?? null;
    }
  }

  private eligible(): Scheme[] {
    const age = this.state.age;
    if (age == null) return [...SCHEMES];
    return SCHEMES.filter((sc) => age >= SCHEME_INFO[sc].entryAge[0] && age <= SCHEME_INFO[sc].entryAge[1] && age < SCHEME_INFO[sc].coverEndsAtAge);
  }

  /** Covers already on (from a check in this chat) are never offered again: joining twice forfeits. */
  private alreadyOn(): Scheme[] {
    return (this.state.checked?.schemes ?? []).filter((x) => isCoverOn(x.status)).map((x) => x.scheme);
  }

  private applies(step: JoinStep): boolean {
    const j = this.state.join;
    switch (step) {
      case "joinSchemes":
        return j.schemes.length === 0;
      case "joinPin":
        return !j.pin;
      case "joinDisability":
        return j.schemes.includes("PMSBY");
      case "joinDisabilityDetail":
        return j.schemes.includes("PMSBY") && j.disability === true;
      case "joinNomineeName":
        return !j.nomineeName;
      case "joinNomineeRole":
        return !j.nomineeRole;
      case "joinNomineeAddress":
        return j.nomineeSameAddress === false;
      case "joinAppointee":
        return j.nomineeAge != null && j.nomineeAge < 18;
      default:
        return true;
    }
  }

  private goNext(): void {
    const s = this.state;
    s.retries = 0;
    for (const step of JOIN_ORDER) {
      if (s.done.includes(step) || !this.applies(step)) continue;
      s.step = step;
      return this.ask(step);
    }
    this.review();
  }

  private nomineeSaid(): string {
    const j = this.state.join;
    const spoken = this.state.nomineeSpoken;
    if (spoken && scriptOf(spoken) === this.lang) return spoken;
    if (j.nomineeName) return j.nomineeName;
    return ROLE_SPOKEN[j.nomineeRole ?? "other"][this.lang];
  }

  private holderSaid(): string {
    const s = this.state;
    if (s.spokenName && scriptOf(s.spokenName) === this.lang) return s.spokenName;
    return s.join.name ?? "";
  }

  private readback(slot: DigitSlot, value: string) {
    const group = slot === "mobile" ? 5 : slot === "pin" ? 3 : 4;
    const shown = value.replace(new RegExp(`(\\d{${group}})(?=\\d)`, "g"), "$1 ");
    this.line("readback", { digits: shown }, { digits: readBackDigits(value, this.lang, group) });
    this.yesNoChips();
  }

  ask(step: JoinStep): void {
    const s = this.state;
    const j = s.join;
    this.quick = [];
    this.expect = "speech";
    if (s.confirm) return this.readback(s.confirm.slot, s.confirm.value);
    switch (step) {
      case "joinDob":
        this.line("ask_dob");
        break;
      case "joinSchemes": {
        const el = this.eligible().filter((sc) => !this.alreadyOn().includes(sc));
        if (el.length < 2) {
          j.schemes = el.length ? el : ["PMSBY"];
          s.done.push("joinSchemes");
          return this.goNext();
        }
        const a = this.money(20);
        const bAmt = joiningPremium("PMJJBY", this.today);
        const b = this.money(bAmt);
        this.line(bAmt === 436 ? "choose_full" : "choose", { a: a.text, b: b.text }, { a: a.speech, b: b.speech });
        this.chip("both", "@both", { sum: 20 + bAmt });
        this.chip("pmsby", "@pmsby");
        this.chip("pmjjby", "@pmjjby", { b: bAmt });
        break;
      }
      case "joinName":
        if (j.name) {
          this.line("name_pb", { name: j.name });
          return this.yesNoChips();
        }
        this.line("ask_name");
        break;
      case "joinRelative":
        this.line("ask_relative");
        break;
      case "joinAddress":
        if (s.addrFollow) this.line("ask_addr_more");
        else if (j.addressLine) {
          this.line("addr_pb", { addr: j.addressLine });
          return this.yesNoChips();
        } else this.line("ask_address");
        break;
      case "joinPin":
        if (s.pendingPin) {
          s.confirm = { slot: "pin", value: s.pendingPin };
          s.pendingPin = null;
          return this.readback("pin", s.confirm.value);
        }
        this.line("ask_pin");
        this.expect = "digits";
        break;
      case "joinMobile":
        this.line("ask_mobile");
        this.expect = "digits";
        break;
      case "joinAccount":
        if (j.account) {
          const last4 = j.account.slice(-4);
          this.line("acct_pb", { last4 }, { last4: readBackDigits(last4, this.lang) });
          return this.yesNoChips();
        }
        this.line("ask_account");
        this.expect = "digits";
        break;
      case "joinKyc":
        this.line("ask_kyc");
        for (const k of ["aadhaar", "epic", "mgnrega"] as const) this.quick.push({ label: cap(KYC_SPOKEN[k][this.lang], this.lang), send: KYC_SPOKEN[k][this.lang] });
        break;
      case "joinDisability":
        this.line("ask_disability");
        return this.yesNoChips();
      case "joinDisabilityDetail":
        this.line("ask_disability_detail");
        break;
      case "joinNominee":
        this.line("ask_nominee");
        break;
      case "joinNomineeName":
        this.line("ask_nominee_name");
        break;
      case "joinNomineeRole":
        this.line("ask_nominee_role", { n: this.nomineeSaid() });
        break;
      case "joinNomineeAge":
        this.line("ask_nominee_age", { n: this.nomineeSaid() });
        break;
      case "joinNomineeLives":
        this.line("ask_nominee_lives", { n: this.nomineeSaid() });
        return this.yesNoChips();
      case "joinNomineeAddress":
        this.line("ask_nominee_addr", { n: this.nomineeSaid() });
        break;
      case "joinAppointee":
        this.line("ask_appointee", { n: this.nomineeSaid() });
        break;
    }
    if (SKIPPABLE.has(step)) this.chip("skip", "@skip");
  }

  private joinAnswer(step: JoinStep) {
    const s = this.state;
    let outcome: Outcome;
    if (s.confirm) outcome = this.confirmDigits();
    else if (SKIPPABLE.has(step) && this.dontKnow()) outcome = "skip";
    else outcome = this.fill(step);

    if (s.flow !== "join") return; // the answer ended the form (too young, nothing left to join)
    if (outcome === "ok") {
      if (!s.done.includes(step)) s.done.push(step);
      return this.goNext();
    }
    if (outcome === "skip") {
      if (!s.done.includes(step)) s.done.push(step);
      this.line("skip_ok");
      return this.goNext();
    }
    if (outcome === "retry") {
      s.retries++;
      if (s.retries > MAX_RETRIES && SKIPPABLE.has(step)) {
        s.done.push(step);
        this.line("skip_ok");
        return this.goNext();
      }
      this.line("not_caught");
      if (s.retries >= MAX_RETRIES) this.line("type_hint");
      return this.ask(step);
    }
  }

  private confirmDigits(): Outcome {
    const s = this.state;
    const c = s.confirm!;
    const fresh = digitsFor(c.slot, this.t.startsWith("@") ? "" : this.t);
    if (fresh && fresh !== c.value) {
      c.value = fresh;
      this.readback(c.slot, fresh);
      return "stay";
    }
    const yn = this.yn();
    if (yn === true || fresh === c.value) {
      if (c.slot === "pin") s.join.pin = c.value;
      if (c.slot === "mobile") s.join.mobile = c.value;
      if (c.slot === "account") s.join.account = c.value;
      s.confirm = null;
      return "ok";
    }
    if (yn === false) {
      s.confirm = null;
      this.line("digits_again");
      this.expect = "digits";
      return "stay";
    }
    return "retry";
  }

  private fill(step: JoinStep): Outcome {
    const s = this.state;
    const j = s.join;
    const t = this.t;
    switch (step) {
      case "joinDob":
        return this.fillDob();

      case "joinSchemes": {
        const acc = this.isTok("@pmsby") || hasAny(t, ACCIDENT_WORDS) || /(^|\s)20(\s|$)/.test(t);
        const life = this.isTok("@pmjjby") || hasAny(t, LIFE_WORDS) || /(^|\s)(436|228|342|114)(\s|$)/.test(t);
        if (this.isTok("@both") || hasAny(t, BOTH_WORDS) || (acc && life) || this.yn() === true) j.schemes = ["PMSBY", "PMJJBY"];
        else if (acc) j.schemes = ["PMSBY"];
        else if (life) j.schemes = ["PMJJBY"];
        else return "retry";
        this.line("chose", { kinds: this.kinds(j.schemes) });
        return "ok";
      }

      case "joinName": {
        const given = nameFrom(t);
        if (given) {
          j.name = given.latin;
          s.spokenName = given.spoken;
          return "ok";
        }
        const yn = this.yn();
        if (j.name && yn === true) return "ok";
        if (j.name && yn === false) {
          j.name = null;
          s.spokenName = null;
          this.ask("joinName");
          return "stay";
        }
        return "retry";
      }

      case "joinRelative": {
        const given = nameFrom(t);
        if (!given) return "retry";
        j.relativeName = given.latin;
        return "ok";
      }

      case "joinAddress":
        return this.fillAddress();

      case "joinPin": {
        const pin = digitsFor("pin", t);
        if (!pin) return "retry";
        s.confirm = { slot: "pin", value: pin };
        this.readback("pin", pin);
        return "stay";
      }

      case "joinMobile": {
        const m = digitsFor("mobile", t);
        if (!m) return "retry";
        s.confirm = { slot: "mobile", value: m };
        this.readback("mobile", m);
        return "stay";
      }

      case "joinAccount": {
        const a = digitsFor("account", t);
        if (a && a !== j.account) {
          j.account = null;
          j.bank = j.branch = j.ifsc = null;
          s.confirm = { slot: "account", value: a };
          this.readback("account", a);
          return "stay";
        }
        const yn = this.yn();
        if (j.account && yn === true) return "ok";
        if (j.account && yn === false) {
          j.account = j.bank = j.branch = j.ifsc = null;
          this.ask("joinAccount");
          return "stay";
        }
        return "retry";
      }

      case "joinKyc": {
        const k = parseKyc(t);
        if (!k) return "retry";
        j.kycDoc = k;
        this.line("kyc_ok", { doc: KYC_SPOKEN[k][this.lang] });
        return "ok";
      }

      case "joinDisability": {
        const yn = this.yn();
        if (yn == null) return "retry";
        j.disability = yn;
        if (!yn) j.disabilityDetail = null;
        return "ok";
      }

      case "joinDisabilityDetail": {
        if (t.startsWith("@")) return "retry";
        j.disabilityDetail = latinLine(t).slice(0, 60);
        return "ok";
      }

      case "joinNominee": {
        const r = parseDeceasedRole(t);
        const n = parseNameParts(stripYesNo(t), { after: r?.matched });
        if (!r && !n) return "retry";
        j.nomineeRole = r?.role ?? null;
        j.nomineeName = n?.latin ?? null;
        s.nomineeSpoken = n?.spoken ?? null;
        return "ok";
      }

      case "joinNomineeName": {
        const n = nameFrom(t);
        if (!n) return "retry";
        j.nomineeName = n.latin;
        s.nomineeSpoken = n.spoken;
        return "ok";
      }

      case "joinNomineeRole": {
        const r = parseDeceasedRole(t);
        if (!r) return "retry";
        j.nomineeRole = r.role;
        return "ok";
      }

      case "joinNomineeAge": {
        const b = parseBirth(t, this.today);
        if (b?.dob) {
          j.nomineeDob = b.dob;
          j.nomineeAge = completedYears(b.dob, this.today);
          return "ok";
        }
        if (b?.age != null) {
          j.nomineeAge = b.age;
          return "ok";
        }
        return "retry";
      }

      case "joinNomineeLives": {
        const yn = this.yn();
        if (yn == null) return "retry";
        j.nomineeSameAddress = yn;
        if (yn) j.nomineeAddress = null;
        return "ok";
      }

      case "joinNomineeAddress": {
        if (t.startsWith("@")) return "retry";
        j.nomineeAddress = latinLine(t).slice(0, 80);
        return "ok";
      }

      case "joinAppointee": {
        const r = parseDeceasedRole(t);
        const n = parseNameParts(stripYesNo(t), { after: r?.matched });
        if (!r && !n) return "retry";
        j.appointeeRole = r?.role ?? null;
        j.appointeeName = n?.latin ?? null;
        return "ok";
      }
    }
  }

  private fillDob(): Outcome {
    const s = this.state;
    const j = s.join;
    const b = parseBirth(this.t, this.today);
    if (!b) return "retry";
    if (b.needYear) {
      this.line("dob_need_year");
      return "stay";
    }
    if (b.dob) {
      j.dob = b.dob;
      s.age = completedYears(b.dob, this.today);
      this.line("dob_said", { date: this.date(b.dob), age: s.age });
    } else if (b.age != null) {
      s.age = b.age;
      this.line("age_said", { age: b.age });
    } else return "retry";

    const age = s.age!;
    if (age < 18) {
      this.line("too_young");
      return this.endJoin();
    }
    if (age >= SCHEME_INFO.PMSBY.coverEndsAtAge) {
      this.line("too_old");
      return this.endJoin();
    }
    const open = this.eligible().filter((sc) => !this.alreadyOn().includes(sc));
    const want = s.preselected ?? (j.schemes.length ? j.schemes : null);
    let chosen = want ? want.filter((sc) => open.includes(sc)) : null;
    if (chosen && chosen.length === 0) chosen = open; // what they came for is closed to them; offer what is open
    if (!open.length) {
      this.line("life_too_old");
      return this.endJoin();
    }
    const lifeClosed = !open.includes("PMJJBY") && !this.alreadyOn().includes("PMJJBY");
    if (chosen) j.schemes = chosen;
    else if (open.length === 1) j.schemes = open;
    else j.schemes = [];
    if (lifeClosed && j.schemes.includes("PMSBY")) this.line("only_pmsby", { age, a: this.money(20).text }, { a: this.money(20).speech });
    if (j.schemes.length) {
      s.done = s.done.filter((x) => x !== "joinSchemes");
      s.done.push("joinSchemes");
    }
    return "ok";
  }

  private endJoin(): Outcome {
    const s = this.state;
    s.flow = "menu";
    s.step = "menu";
    s.confirm = null;
    this.quick = [];
    this.chip("share", "@share");
    this.chip("menu", "@menu");
    this.cards.push({ kind: "share", topic: "join" });
    return "stay";
  }

  private fillAddress(): Outcome {
    const s = this.state;
    const j = s.join;
    const t = this.t;
    const p = t.startsWith("@") ? {} : parseAddress(t);
    const found = !!(p.village || p.district || p.state);

    if (s.addrFollow) {
      if (!found && !p.pin) return "retry";
      j.village ??= p.village ?? null;
      j.district ??= p.district ?? null;
      j.state ??= p.state ?? null;
      if (p.pin && !j.pin) s.pendingPin = p.pin;
      if (j.addressLine && !hasIndic(j.addressLine)) {
        if (j.district && !j.addressLine.toLowerCase().includes(j.district.toLowerCase())) j.addressLine += `, Dist ${j.district}`;
        if (j.state && !j.addressLine.toLowerCase().includes(j.state.toLowerCase())) j.addressLine += `, ${j.state}`;
      } else j.addressLine = composeAddress(j);
      s.addrFollow = false;
      return "ok";
    }

    if (j.addressLine && !found) {
      const yn = this.yn();
      if (yn === true) return "ok";
      if (yn === false) {
        j.addressLine = j.village = j.district = j.state = j.pin = null;
        this.ask("joinAddress");
        return "stay";
      }
      return "retry";
    }
    if (!found) return "retry";

    j.village = p.village ?? null;
    j.district = p.district ?? null;
    j.state = p.state ?? null;
    j.pin = null;
    s.pendingPin = p.pin ?? null;
    j.addressLine = hasIndic(t) ? composeAddress(j) : t.replace(/[.।]+$/, "").replace(/,?\s*(?:pin\s*(?:code)?\s*)?[:\-]?\s*\d{6}\s*$/i, "").trim();
    if (!j.district || !j.state) {
      s.addrFollow = true;
      this.line("ask_addr_more");
      return "stay";
    }
    return "ok";
  }

  // ----- review -----------------------------------------------------------------------------

  private premiums(): Record<Scheme, number> {
    return { PMSBY: joiningPremium("PMSBY", this.today), PMJJBY: joiningPremium("PMJJBY", this.today) };
  }

  private total(): number {
    const p = this.premiums();
    return this.state.join.schemes.reduce((n, sc) => n + p[sc], 0);
  }

  private review() {
    const s = this.state;
    const j = s.join;
    s.step = "joinReview";
    const name = this.holderSaid();
    const who = j.dob ? chatSay(this.lang, "review_who", { name, dob: this.date(j.dob) }) : name;
    const role = j.nomineeRole ? ROLE_SPOKEN[j.nomineeRole][this.lang] : "";
    const nom = [j.nomineeName ? this.nomineeSaid() : "", role].filter(Boolean).join(", ") || "-";
    const total = this.money(this.total());
    const last4 = j.account?.slice(-4);
    const acct = last4 ? chatSay(this.lang, "review_acct", { last4 }) : chatSay(this.lang, "review_acct_none");
    const acctSpoken = last4 ? chatSay(this.lang, "review_acct", { last4: readBackDigits(last4, this.lang) }) : acct;
    this.line("review", { who, nom, kinds: cap(this.kinds(j.schemes), this.lang), total: total.text, acct }, { total: total.speech, acct: acctSpoken });
    this.cards.push({ kind: "joinReview", join: structuredClone(j), schemes: [...j.schemes], premiums: this.premiums(), total: this.total() });
    this.quick = [];
    this.chip("make", "@make");
    this.chip("change", "@change");
    this.expect = "yesno";
  }

  private reviewAnswer() {
    if (this.isTok("@change")) return this.askChange();
    const field = this.fieldIn();
    if (field) return this.change(field);
    const yn = this.yn();
    if (yn === true) return this.finishJoin();
    if (yn === false) return this.askChange();
    this.line("not_caught");
    this.review();
  }

  private askChange() {
    this.state.step = "joinChange";
    this.line("ask_change");
    this.quick = [];
    for (const [k, send] of FIELD_CHIPS) {
      if (k === "f_schemes" && this.eligible().filter((sc) => !this.alreadyOn().includes(sc)).length < 2) continue;
      this.chip(k, send);
    }
  }

  private fieldIn(): ChipKey | null {
    const tok = this.t.toLowerCase();
    const chip = FIELD_CHIPS.find(([, send]) => send === tok);
    if (chip) return chip[0];
    if (this.t.startsWith("@")) return null;
    for (const [k, ws] of FIELD_WORDS) if (hasAny(` ${this.t} `, ws)) return k;
    return null;
  }

  private changeAnswer() {
    const field = this.fieldIn();
    if (field) return this.change(field);
    if (this.yn() === false || this.isTok("@make")) return this.review();
    this.line("not_caught");
    this.askChange();
  }

  private change(field: ChipKey) {
    const s = this.state;
    const j = s.join;
    const drop = (...steps: JoinStep[]) => (s.done = s.done.filter((x) => !steps.includes(x)));
    switch (field) {
      case "f_name":
        j.name = null;
        s.spokenName = null;
        drop("joinName");
        break;
      case "f_dob":
        j.dob = null;
        s.age = null;
        j.schemes = [];
        drop("joinDob", "joinSchemes");
        break;
      case "f_schemes":
        j.schemes = [];
        s.preselected = null;
        drop("joinSchemes");
        break;
      case "f_address":
        j.addressLine = j.village = j.district = j.state = j.pin = null;
        s.pendingPin = null;
        s.addrFollow = false;
        drop("joinAddress", "joinPin");
        break;
      case "f_mobile":
        j.mobile = null;
        drop("joinMobile");
        break;
      case "f_account":
        j.account = j.bank = j.branch = j.ifsc = null;
        drop("joinAccount");
        break;
      case "f_kyc":
        j.kycDoc = null;
        drop("joinKyc");
        break;
      case "f_nominee":
        j.nomineeName = j.nomineeRole = j.nomineeDob = j.nomineeAge = j.nomineeSameAddress = j.nomineeAddress = null;
        j.appointeeName = j.appointeeRole = null;
        s.nomineeSpoken = null;
        drop("joinNominee", "joinNomineeName", "joinNomineeRole", "joinNomineeAge", "joinNomineeLives", "joinNomineeAddress", "joinAppointee");
        break;
    }
    s.confirm = null;
    this.goNext();
  }

  private finishJoin() {
    const s = this.state;
    const j = s.join;
    const total = this.money(this.total());
    const kyc = j.kycDoc ? KYC_SPOKEN[j.kycDoc][this.lang] : ID_CARD[this.lang];
    this.line("join_done", { kyc, total: total.text }, { total: total.speech });
    const lien = j.schemes.includes("PMJJBY");
    if (lien) this.line("join_done_lien");
    // The joining premium buys cover to 31 May; from then the full annual premium is auto-debited,
    // for these covers and any the check found already on.
    const coverTo = coverYearOf(this.today).end;
    const on = this.alreadyOn();
    const keep = annualPremiums(SCHEMES.filter((sc) => j.schemes.includes(sc) || on.includes(sc)));
    const keepSaid = this.money(keep);
    this.line("renew", { year: yearOf(coverTo), amt: keepSaid.text }, { amt: keepSaid.speech });
    this.cards.push({
      kind: "joinForms",
      join: structuredClone(j),
      schemes: [...j.schemes],
      premiums: this.premiums(),
      total: this.total(),
      coverTo,
      lien,
      ...renewalWindow(yearOf(coverTo)),
      keep,
    });
    this.share("join");
  }

  private doneChips() {
    this.quick = [];
    this.chip("share", "@share");
    this.chip("menu", "@menu");
  }
}

// ---------------------------------------------------------------------------------------------
// Parsing helpers
// ---------------------------------------------------------------------------------------------

/**
 * Finds a year said in words ("उन्नीस सौ बानवे", "nineteen ninety two", "two thousand one") or digits,
 * and returns it with the text rewritten so the year is one digit token ("चौदह मार्च 1992").
 */
function spokenYear(text: string): { year: number; text: string } | null {
  const toks = joinTens(tokens(text));
  const at = (i: number, j: number, year: number) => ({ year, text: [...toks.slice(0, i), String(year), ...toks.slice(j)].join(" ") });
  for (const t of toks) if (/^(19|20)\d{2}$/.test(t)) return { year: Number(t), text: toks.join(" ") };
  const hundred = new Set(["सौ", "सो", "hundred"].map(norm));
  const thousand = new Set(["हजार", "thousand"].map(norm));
  const and = new Set(["and", norm("और")]);
  for (let i = 0; i < toks.length; i++) {
    const v = wordValue(toks[i]);
    if (v === 2 && thousand.has(toks[i + 1] ?? "")) {
      let k = i + 2;
      if (and.has(toks[k] ?? "")) k++;
      const n = toks[k] != null ? wordValue(toks[k]) : null;
      return n != null && n < 100 ? at(i, k + 1, 2000 + n) : at(i, i + 2, 2000);
    }
    if (v === 19 || v === 20) {
      let k = i + 1;
      if (hundred.has(toks[k] ?? "")) k++;
      const n = toks[k] != null ? wordValue(toks[k]) : null;
      if (n != null && n >= 0 && n < 100) return at(i, k + 1, v * 100 + n);
    }
  }
  return null;
}

interface Birth {
  dob?: ISODate;
  age?: number;
  needYear?: boolean;
}

/** A date of birth (day, month and year said any way), or an age. */
export function parseBirth(text: string, today: ISODate): Birth | null {
  // The year rewritten as digits, so its words are not read as the day ("उन्नीस" is also 19).
  const y = spokenYear(text);
  const d = parseDate(y?.text ?? text, today);
  if (d) {
    if (!y) return { needYear: true };
    const dob = `${y.year}-${d.slice(5)}`;
    if (!isISODate(dob) || cmp(dob, today) >= 0) return null;
    return { dob };
  }
  const age = parseAge(text);
  if (age != null) return { age };
  if (tokens(text).length <= 4 && !y) {
    const n = firstNumber(text, 1, 110);
    if (n != null) return { age: n };
  }
  return null;
}

function completedYears(dob: ISODate, today: ISODate): number {
  let y = yearOf(today) - yearOf(dob);
  if (today.slice(5) < dob.slice(5)) y--;
  return y;
}

function digitsFor(slot: DigitSlot, text: string): string | null {
  if (!text) return null;
  if (slot === "mobile") return parseMobile(text);
  if (slot === "account") return parseAccount(text);
  const d = spokenDigits(text);
  return /^[1-9]\d{5}$/.test(d) ? d : null;
}

function stripYesNo(text: string): string {
  return text
    .split(/\s+/)
    .filter((w) => !YESNO_TOKENS.has(norm(w.replace(/[,.!?।]/g, ""))))
    .join(" ");
}

function nameFrom(text: string): { latin: string; spoken: string } | null {
  if (text.startsWith("@")) return null;
  const rest = stripYesNo(text);
  if (!rest.trim()) return null;
  return parseNameParts(rest);
}

function composeAddress(j: JoinData): string | null {
  const parts = [j.village ? `Vill ${j.village}` : null, j.district ? `Dist ${j.district}` : null, j.state].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

function latinLine(t: string): string {
  const s = t.trim().replace(/[.।]+$/, "");
  return hasIndic(s) ? titleCase(toLatin(s)) : s;
}

function hasAny(text: string, words: string[]): boolean {
  const n = norm(` ${text} `);
  return words.some((w) => n.includes(norm(w)));
}

/** "UPI/RAHUL KIRANA" -> "Rahul Kirana"; "BY CLG MILK SOCIETY" -> "Milk Society". */
function counterparty(narration: string): string | null {
  const segs = narration.split("/").map((x) => x.trim()).filter((x) => /[A-Za-z]{3,}/.test(x));
  const last = segs[segs.length - 1] ?? "";
  const cleaned = last
    .replace(/\b(BY|TO|CLG|NEFT|IMPS|RTGS|UPI|TRF|TRANSFER|CR|DR)\b/gi, " ")
    .replace(/[^A-Za-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length >= 3 ? titleCase(cleaned) : null;
}

function scriptOf(s: string): Lang {
  return /[ऀ-ॿ]/.test(s) ? "hi" : /[஀-௿]/.test(s) ? "ta" : "en";
}

function cap(s: string, lang: Lang): string {
  return lang === "en" && s ? s[0].toUpperCase() + s.slice(1) : s;
}

function groupBy<T>(xs: T[], key: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of xs) {
    const k = key(x);
    const arr = m.get(k);
    if (arr) {
      if (!arr.includes(x)) arr.push(x);
    } else m.set(k, [x]);
  }
  return m;
}

/** For tests and the UI: the copy tables, so a missing key fails loudly. */
export const _copy = { CHAT, CHIP };
