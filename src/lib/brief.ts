/**
 * The one-minute bank brief: everything the family needs at the branch, in the order they will need
 * it, shown on one card and read aloud on "Listen".
 *
 * It is built from the same sources the conversation uses (the rules engine's checklist and cover
 * check, the passbook, the copy table), so the card, the voice and the PDF cannot disagree. Nothing
 * here decides eligibility; it only restates what rules.ts already decided.
 */
import { CAUSE_SPOKEN, DOC_SPOKEN, SCHEME_SPOKEN, bankSpoken, joinList, lakh, rupeesSpoken, say, speechText, type CopyKey } from "./copy";
import { formatSpoken, type ISODate } from "./dates";
import { deceasedSpoken, missedFacts, type DialogueState } from "./dialogue";
import { HOSPITAL_RECORD_FOOTNOTE, type FootnoteBox } from "./formmap";
import { ESCALATION, otherMoney, otherMoneyLine } from "./next-steps";
import { readBackDigits } from "./numbers";
import { buildChecklist, carryList, isCoverOn, primaryScheme, type Assessment } from "./rules";
import type { Lang, Scheme } from "./types";
import { ui } from "./ui-copy";

export type BriefSectionId =
  | "intro"
  | "where"
  | "claim"
  | "premium"
  | "bag"
  | "not_needed"
  | "missing"
  | "late"
  | "nominee"
  | "counter"
  | "also_ask"
  | "if_refused"
  | "close";

export interface BriefSection {
  id: BriefSectionId;
  /** What the card shows. */
  text: string;
  /** What the voice says: the account's last four digits one by one, long digit runs spelled out. */
  speech: string;
}

export interface BriefDebit {
  scheme: Scheme;
  date: ISODate;
  dateText: string;
  amount: number;
}

/** A renewal premium the bank did not take, as the passbook shows it. For the bank officer's eyes. */
export interface BriefMissed {
  scheme: Scheme;
  /** The returned auto-debit's date, when the passbook shows the attempt. */
  returnedOn: ISODate | null;
  balance: number | null;
  premium: number;
  enough: boolean | null;
}

export interface Brief {
  lang: Lang;
  /** The bank as said in the conversation language, and the branch. */
  bank: string | null;
  branch: string | null;
  schemes: Scheme[];
  /**
   * The most the filed forms can pay: the sum of their scheme amounts. Null when no filed scheme shows
   * this year's premium (every one is premium_missed): then the brief names no figure, as the verdict does not.
   */
  amount: number | null;
  /** The deceased's name as the bank's records have it (the form's script). */
  formName: string | null;
  last4: string | null;
  /** Premiums the passbook shows for the cover in force. */
  debits: BriefDebit[];
  /** Renewal premiums not taken, when a form is filed anyway: the questions page goes with these. */
  missed: BriefMissed[];
  /** What the passbook shows about those missed premiums, and the ask. Null when nothing was missed. */
  missedNote: string | null;
  /** Papers to carry, in order. */
  bag: string[];
  /** Papers they do NOT need, and why, from the form's own footnotes. */
  notNeeded: string[];
  missing: string | null;
  late: string | null;
  nominee: string | null;
  /** What to say at the counter. The first is the claim itself; the last is the polite ask for a dated receipt. */
  counter: string[];
  /** Other money to ask about once the claim is in: questions, never promises (next-steps.ts). */
  alsoAsk: string[];
  /** Where to go if the bank or insurer says no, or does not answer. */
  ifRefused: string;
  /** For snakebite / fall from a tree: the footnote line to show at the bank. */
  footnote: { scheme: Scheme; ref: string } | null;
  /** "Aasra's check, the bank decides." */
  close: string;
  /** The last, human line. */
  farewell: string;
  /** The spoken script, in order. One section per voice request, each well under the 2500-character limit. */
  sections: BriefSection[];
}

/**
 * Snakebite or a fall from a tree, on the accident form: the form's own footnote lets a hospital record
 * replace the FIR and post-mortem. Returns which form and where the footnote is, so the screen can
 * mark that line for the family to show at the counter.
 */
export function footnoteToShow(state: Pick<DialogueState, "forms" | "claim">, a: Assessment): { scheme: Scheme; box: FootnoteBox } | null {
  if (!state.forms.length || !state.claim.cause) return null;
  const scheme = primaryScheme(state.forms);
  const decision = a.decisions.find((d) => d.scheme === scheme);
  const { route } = buildChecklist(scheme, state.claim, { lienApplies: decision?.lien?.applies });
  return route.id === "hospital_record" ? { scheme, box: HOSPITAL_RECORD_FOOTNOTE[scheme] } : null;
}

/**
 * Returns null when no form is being filed (the family said no, or the rules exclude every scheme).
 * `readToMe`: the family is using Aasra without the screen, so the counter lines ask the bank to read the
 * form aloud before it is signed.
 */
export function buildBrief(state: DialogueState, a: Assessment, opts: { readToMe?: boolean } = {}): Brief | null {
  const forms = state.forms;
  if (!forms.length) return null;
  const L = state.lang;
  const c = state.claim;
  const t = (key: CopyKey, vars?: Record<string, string | number>) => say(L, key, vars);
  const sections: BriefSection[] = [];
  const add = (id: BriefSectionId, text: string, speech = speechText(text, L)) => {
    if (text) sections.push({ id, text, speech });
  };

  const primary = primaryScheme(forms);
  const decisions = a.decisions.filter((d) => forms.includes(d.scheme));
  const amount = decisions.every((d) => d.verdict === "premium_missed") ? null : decisions.reduce((s, d) => s + d.amount, 0);
  const schemesSpoken = joinList(forms.map((f) => SCHEME_SPOKEN[f][L]), L);
  const name = deceasedSpoken(state);
  // The counter sentences are said BY the family, so "your husband" would be the wrong voice.
  const counterName = c.deceasedName || state.spokenName ? name : t("brief_family_member");
  const last4 = c.deceasedAccount && c.deceasedAccount.length >= 4 ? c.deceasedAccount.slice(-4) : null;
  const last4Spoken = last4 ? readBackDigits(last4, L) : "";

  add("intro", t("brief_intro"));

  // Where to go.
  const bank = c.deceasedBank ? bankSpoken(c.deceasedBank, L) : null;
  const where = bank && c.deceasedBranch ? t("v_go_branch", { bank, branch: c.deceasedBranch }) : t("brief_where_unknown");
  add("where", where);

  // What the claim is, and whose.
  const claimLine = amount == null ? t("brief_claim_only", { n: name, schemes: schemesSpoken }) : t("brief_claim", { n: name, schemes: schemesSpoken, amount: lakh(amount, L) });
  if (last4) {
    const l4 = t("brief_last4", { last4 });
    add("claim", `${claimLine} ${l4}`, `${speechText(claimLine, L)} ${t("brief_last4", { last4: last4Spoken })}`);
  } else add("claim", claimLine);

  // The premium the passbook shows for the cover in force. Grouped by date, because both schemes usually
  // renew together. A lapsed cover's last debit is an earlier year's: never show it as this year's.
  const debits: BriefDebit[] = decisions
    .filter((d) => d.cover && isCoverOn(d.cover.status))
    .map((d) => d.cover?.debit)
    .filter((d): d is NonNullable<typeof d> => !!d)
    .map((d) => ({ scheme: d.scheme, date: d.txn.date, dateText: formatSpoken(d.txn.date, L), amount: d.amount }));
  const byDate = new Map<string, BriefDebit[]>();
  for (const d of debits) byDate.set(d.date, [...(byDate.get(d.date) ?? []), d]);
  const debitsSpoken = joinList(
    [...byDate.values()].map((ds) => t("brief_debit_on", { date: ds[0].dateText, amounts: joinList(ds.map((d) => rupeesSpoken(d.amount, L)), L) })),
    L,
  );
  // A renewal the bank did not take: the same facts the verdict said, and where the questions are.
  const missedDecisions = decisions.filter((d) => d.verdict === "premium_missed" && d.cover?.missed);
  const missed: BriefMissed[] = missedDecisions.map((d) => {
    const m = d.cover!.missed!;
    return { scheme: d.scheme, returnedOn: m.returned?.date ?? null, balance: m.balance, premium: m.premium, enough: m.enough };
  });
  const missedNote = missed.length ? [...missedFacts(missedDecisions, L), t("brief_missed_ask")].join(" ") : null;
  const premiumParts = [debits.length ? `${t("brief_premium", { debits: debitsSpoken })} ${t("brief_show_passbook")}` : "", missedNote ?? ""].filter(Boolean);
  add("premium", premiumParts.length ? premiumParts.join(" ") : t("brief_premium_ask"));

  // The bag.
  const decision = a.decisions.find((d) => d.scheme === primary);
  const checklist = buildChecklist(primary, c, { lienApplies: decision?.lien?.applies });
  const carry = carryList(checklist.items);
  const bag = [
    forms.length === 2 ? t("brief_forms_both") : t("brief_forms_one"),
    ...(state.passbook ? [t("brief_pb_of", { n: name })] : []),
    ...carry.bring.map((it) => DOC_SPOKEN[it.key][L]),
    t("brief_address_proof"),
  ];
  add("bag", t("brief_bag", { docs: joinList(bag, L) }));

  // What they do not need. Only what the form itself says.
  const notNeeded: string[] = [];
  const shown = footnoteToShow(state, a);
  const footnote: Brief["footnote"] = shown ? { scheme: shown.scheme, ref: shown.box.ref } : null;
  if (footnote && c.cause) {
    notNeeded.push(t("brief_not_needed_hospital", { ref: footnote.ref, cause: CAUSE_SPOKEN[c.cause][L] }));
  } else if (checklist.route.id === "proof_only") {
    notNeeded.push(t("brief_not_needed_proof_only"));
  }
  notNeeded.push(t("brief_aadhaar_optional"), t("brief_extra_paper"));
  add("not_needed", notNeeded.join(" "));

  // A paper still missing is not a reason to wait at home.
  const missingDocs = carry.missing.map((it) => DOC_SPOKEN[it.key][L]);
  const missing = missingDocs.length ? t("missing_dont_wait", { docs: joinList(missingDocs, L) }) : null;
  if (missing) add("missing", missing);

  const late = a.lateNote ? t("late_note") : null;
  if (late) add("late", late);

  // The bank fills Part 3 (including the nominee) from its own enrolment records: both forms say so.
  const nominee = c.claimantRole === "legal_heir" ? null : t("brief_nominee");
  if (nominee) add("nominee", nominee);

  // What to say at the counter.
  const premiumLine = [
    debits.length ? t("counter_premium", { debits: debitsSpoken }) : "",
    missed.length ? t("counter_missed_premium", { n: counterName }) : "",
  ].filter(Boolean);
  const first = [t("counter_claim", { n: counterName, schemes: schemesSpoken }), last4 ? t("counter_last4", { last4 }) : "", ...premiumLine]
    .filter(Boolean)
    .join(" ");
  const firstSpoken = [t("counter_claim", { n: counterName, schemes: schemesSpoken }), last4 ? t("counter_last4", { last4: last4Spoken }) : "", ...premiumLine]
    .filter(Boolean)
    .join(" ");
  const counter = [first];
  const counterSpoken = [firstSpoken];
  if (footnote && c.cause) {
    const line = t("counter_footnote", { ref: footnote.ref, cause: CAUSE_SPOKEN[c.cause][L] });
    counter.push(line);
    counterSpoken.push(speechText(line, L));
  }
  if (missingDocs.length) {
    const line = t("counter_missing", { docs: joinList(missingDocs, L) });
    counter.push(line);
    counterSpoken.push(line);
  }
  if (opts.readToMe) {
    counter.push(t("counter_read_to_me"));
    counterSpoken.push(t("counter_read_to_me"));
  }
  counter.push(t("counter_ack"));
  counterSpoken.push(t("counter_ack"));
  add("counter", `${t("brief_counter_intro")} ${counter.join(" ")}`, `${t("brief_counter_intro")} ${counterSpoken.join(" ")}`);

  // Once the claim is in: other money that may be the family's, then what to do if the answer is no.
  const alsoAsk = otherMoney(c, state.passbook).map((m) => otherMoneyLine(m, L, name));
  add("also_ask", `${t("more_intro")} ${alsoAsk.join(" ")}`);
  const ifRefused = t("brief_refused", { bankDays: ESCALATION.bank.replyDays });
  add("if_refused", ifRefused);

  const close = ui(L, "notBankDecision");
  const farewell = t("brief_not_alone");
  add("close", `${close} ${farewell}`);

  return {
    lang: L,
    bank,
    branch: c.deceasedBranch,
    schemes: forms,
    amount,
    formName: c.deceasedName,
    last4,
    debits,
    missed,
    missedNote,
    bag,
    notNeeded,
    missing,
    late,
    nominee,
    counter,
    alsoAsk,
    ifRefused,
    footnote,
    close,
    farewell,
    sections,
  };
}

/** The voice script: one request per section. */
export function briefSpeech(b: Brief): string[] {
  return b.sections.map((s) => s.speech);
}
