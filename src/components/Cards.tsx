"use client";
/**
 * The cards inside the conversation: the passbook as read, the verdict, the papers + download, and
 * the one-minute bank brief.
 */
import { Fragment, useEffect, useRef, useState } from "react";
import type { Brief, BriefSectionId } from "@/lib/brief";
import { DOC_SPOKEN } from "@/lib/copy";
import { formatIndian, type ISODate } from "@/lib/dates";
import type { DialogueState } from "@/lib/dialogue";
import { ESCALATION } from "@/lib/next-steps";
import { stateSpoken, TELE_MANAS, TELE_MANAS_LONG, TELE_MANAS_SOURCE, TOLLFREE, TOLLFREE_SOURCE, tollFreeFor } from "@/lib/helpline";
import { buildChecklist, detectFailedDebits, detectPremiumDebits, rupees, type Assessment, type DocItem, type Verdict } from "@/lib/rules";
import type { Lang, Passbook, Scheme } from "@/lib/types";
import { ROUTE_UI, SCHEME_KIND, SCHEME_UI, STAMP_LINE, UI, VERDICT_UI, ui } from "@/lib/ui-copy";

const dash = (d: ISODate) => formatIndian(d).replace(/\//g, "-");
const mask = (acct: string) => (acct.length > 4 ? "X".repeat(acct.length - 4) + acct.slice(-4) : acct);
const money = (n: number | null | undefined) => (n ? n.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : "");

// ------------------------------------------------------------------------------------- passbook

export function PassbookCard({ pb, lang }: { pb: Passbook; lang: Lang }) {
  const premium = new Map(detectPremiumDebits(pb).map((d) => [d.txn, d]));
  const failed = new Set(detectFailedDebits(pb));
  const rows = pb.txns.slice(-9);
  return (
    <figure className="card passbook">
      <figcaption>
        <span className="card-eyebrow">{UI.passbookTitle[lang]}</span>
        <span className="pb-head" lang="en">
          {[pb.holderName, pb.bankName, pb.branch].filter(Boolean).join(" · ")}
          {pb.accountNumber && (
            <>
              {" · "}
              {UI.pbAccount[lang]} {mask(pb.accountNumber)}
            </>
          )}
        </span>
      </figcaption>
      <div className="pb-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{UI.pbDate[lang]}</th>
              <th scope="col">{UI.pbParticulars[lang]}</th>
              <th scope="col" className="num">{UI.pbWithdrawal[lang]}</th>
              <th scope="col" className="num">{UI.pbDeposit[lang]}</th>
              <th scope="col" className="num">{UI.pbBalance[lang]}</th>
            </tr>
          </thead>
          <tbody lang="en">
            {rows.map((t, i) => {
              const p = premium.get(t);
              const f = failed.has(t);
              const marked = p || f;
              return (
                <Fragment key={i}>
                  <tr className={[p ? "is-premium" : f ? "is-failed" : "", marked ? "has-note" : ""].join(" ").trim() || undefined} style={{ ["--i" as string]: i }}>
                    <td>{dash(t.date)}</td>
                    <td>
                      <span className={marked ? "circled" : undefined}>{t.narration}</span>
                    </td>
                    <td className="num">{money(t.debit)}</td>
                    <td className="num">{money(t.credit)}</td>
                    <td className="num">{money(t.balance)}</td>
                  </tr>
                  {marked && (
                    <tr className="pb-note-row" style={{ ["--i" as string]: i }}>
                      <td colSpan={5} lang={lang}>
                        <span className="pb-note">{p ? `${UI.pbPremium[lang]} (${p.scheme})` : UI.pbFailed[lang]}</span>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

// -------------------------------------------------------------------------------------- verdict

/** A missed premium is "ask", not "stop": only the bank can say why it was not taken. */
export function tone(v: Verdict): "go" | "ask" | "stop" {
  return v === "eligible" ? "go" : v === "unlikely" || v === "not_payable" ? "stop" : "ask";
}

/** No amount to show: excluded by rule, or no cover on these pages. */
const noAmount = (v: Verdict) => v === "unlikely" || v === "not_payable" || v === "premium_missed";

function sentence(s: string, lang: Lang) {
  return lang === "en" ? s.charAt(0) + s.slice(1).toLowerCase() : s;
}

/** Which official document a reason cites, by its URL, so the link says what it opens. */
function sourceLabel(url: string) {
  if (/FAQ\.pdf$/i.test(url)) return "FAQ";
  if (/ClaimForm\.pdf$/i.test(url)) return "Claim form";
  return "Rules";
}

export function VerdictCard({ a, lang, forms, state }: { a: Assessment; lang: Lang; forms: Scheme[]; state?: string | null }) {
  const possible = a.decisions.filter((d) => !noAmount(d.verdict)).reduce((s, d) => s + d.amount, 0);
  const headTone = a.headline === "go_to_bank" ? "go" : a.headline === "do_not_travel" ? "stop" : "ask";
  return (
    <section className={`card verdict tone-${headTone}`} aria-labelledby="verdict-h">
      <span className="card-eyebrow">{UI.verdictTitle[lang]}</span>
      <h2 id="verdict-h" className="verdict-head">
        {sentence(STAMP_LINE[a.headline][lang], lang)}
      </h2>
      <p className="verdict-amt">
        {a.totalLikely > 0 ? (
          <>
            <span>{UI.canReceive[lang]}</span> <strong>{rupees(a.totalLikely)}</strong>
          </>
        ) : possible > 0 ? (
          <>
            <span>{UI.askBankUpTo[lang]}</span> <strong>{rupees(possible)}</strong>
          </>
        ) : a.headline === "ask_in_writing" ? (
          <span>{UI.missedPremium[lang]}</span>
        ) : (
          <span>{UI.nothingDue[lang]}</span>
        )}
      </p>
      <ul className="verdict-schemes">
        {a.decisions.map((d) => (
          <li key={d.scheme} className={`tone-${tone(d.verdict)}`}>
            <span className="vs-name">
              {SCHEME_UI[d.scheme][lang]} <span className="vs-code">{d.scheme}</span>
              <span className="vs-kind">{SCHEME_KIND[d.scheme][lang]}</span>
            </span>
            <span className="vs-verdict">{VERDICT_UI[d.verdict][lang]}</span>
            <span className="vs-amt">{noAmount(d.verdict) ? "—" : rupees(d.amount)}</span>
            {forms.includes(d.scheme) ? null : <span className="sr-only">{UI.notFiling[lang]}</span>}
          </li>
        ))}
      </ul>
      <details className="for-bank">
        <summary>{UI.forTheBank[lang]}</summary>
        <div lang="en">
          {a.decisions.map((d) => (
            <div key={d.scheme} className="fb-block">
              <h3>{d.scheme}</h3>
              <ul>
                {d.reasons.map((r, i) => (
                  <li key={i}>
                    {r.text}
                    {r.source && (
                      <>
                        {" "}
                        <a href={r.source} target="_blank" rel="noreferrer noopener">
                          {sourceLabel(r.source)}
                        </a>
                      </>
                    )}
                  </li>
                ))}
                {d.cover && <li>{d.cover.explanation}</li>}
              </ul>
            </div>
          ))}
          {a.lateNote && <p>{a.lateNote}</p>}
        </div>
      </details>
      <p className="fine">{UI.notBankDecision[lang]}</p>
      <TollFreeLine state={state} lang={lang} />
    </section>
  );
}

/**
 * A helpline Aasra has just said aloud, as numbers to tap. Tele-MANAS for someone who is not okay; the
 * Jan Suraksha line (with its state picker) when an answer pointed there before any verdict card.
 */
export function HelplineCard({ line, state, lang }: { line: "tollfree" | "telemanas"; state?: string | null; lang: Lang }) {
  if (line === "tollfree") {
    return (
      <div className="helpline">
        <TollFreeLine state={state} lang={lang} />
      </div>
    );
  }
  return (
    <div className="helpline care">
      <div className="tollfree">
        <span className="tf-label">{UI.teleManasTitle[lang]}</span>
        <span className="tf-nums">
          {[TELE_MANAS, TELE_MANAS_LONG].map((n) => (
            <a key={n} className="tf-num" href={`tel:${n.replace(/\D/g, "")}`} lang="en">
              {n}
            </a>
          ))}
        </span>
        <span className="tf-none">{UI.teleManasNote[lang]}</span>
        <a className="tf-src" href={`https://${TELE_MANAS_SOURCE}`} target="_blank" rel="noreferrer noopener">
          {UI.officialSite[lang]}
        </a>
      </div>
    </div>
  );
}

/**
 * The Jan Suraksha toll-free line. Each state has its own number, so this shows the family's state
 * when Aasra knows it and a state picker when it does not: the voice says "pick your state on the
 * screen" in that case, and this is the screen it means.
 */
export function TollFreeLine({ state, lang }: { state?: string | null; lang: Lang }) {
  const known = tollFreeFor(state);
  const [picked, setPicked] = useState("");
  const t = known ?? tollFreeFor(picked);
  const options = [...TOLLFREE].sort((x, y) => stateSpoken(x.state, lang).localeCompare(stateSpoken(y.state, lang), lang));
  return (
    <div className="tollfree">
      <span className="tf-label">{UI.tollFreeTitle[lang]}</span>
      {state && !known ? (
        <span className="tf-none">{UI.tollFreeNone[lang]}</span>
      ) : !known ? (
        <label className="tf-pick">
          <span className="sr-only">{UI.pickState[lang]}</span>
          <select value={picked} onChange={(e) => setPicked(e.target.value)}>
            <option value="">{UI.pickState[lang]}</option>
            {options.map((o) => (
              <option key={o.state} value={o.state}>
                {stateSpoken(o.state, lang)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {t && (
        <span className="tf-nums" aria-live="polite">
          {known && <span className="tf-state">{stateSpoken(t.state, lang)}</span>}
          {t.numbers.map((n) => (
            <a key={n} className="tf-num" href={`tel:${n.replace(/\D/g, "")}`} lang="en">
              {n}
            </a>
          ))}
        </span>
      )}
      <a className="tf-src" href={`https://${TOLLFREE_SOURCE}`} target="_blank" rel="noreferrer noopener">
        {UI.officialList[lang]}
      </a>
    </div>
  );
}

// ---------------------------------------------------------------------------------- papers + PDF

function docName(it: DocItem, lang: Lang) {
  return DOC_SPOKEN[it.key]?.[lang] ?? it.title;
}

function DocList({ items, lang }: { items: DocItem[]; lang: Lang }) {
  const out: React.ReactNode[] = [];
  const groups = new Map<string, DocItem[]>();
  for (const it of items) if (it.group) groups.set(it.group, [...(groups.get(it.group) ?? []), it]);
  const seen = new Set<string>();
  for (const it of items) {
    if (it.group) {
      if (seen.has(it.group)) continue;
      seen.add(it.group);
      const g = groups.get(it.group)!;
      const ok = g.some((x) => x.have);
      out.push(
        <li key={it.group} className={`doc group${ok ? " have" : ""}`}>
          <span className="doc-state" aria-hidden="true">{ok ? "✓" : ""}</span>
          <div>
            <span className="doc-title">{UI.anyOne[lang]}</span>
            <ul className="doc-alts">
              {g.map((x) => (
                <li key={x.key} className={x.have ? "have" : undefined}>
                  {docName(x, lang)} {lang !== "en" && <span className="doc-en" lang="en">({x.title})</span>}
                  {x.have && <span className="sr-only"> {UI.haveIt[lang]}</span>}
                </li>
              ))}
            </ul>
          </div>
          <span className="doc-tag">{ok ? UI.haveIt[lang] : UI.needIt[lang]}</span>
        </li>,
      );
    } else {
      out.push(
        <li key={it.key} className={`doc${it.have ? " have" : ""}`}>
          <span className="doc-state" aria-hidden="true">{it.have ? "✓" : ""}</span>
          <div>
            <span className="doc-title">
              {docName(it, lang)} {it.optional && <em>({UI.optional[lang]})</em>}
            </span>
            <span className="doc-where" lang="en">
              {lang !== "en" && <>{it.title}. </>}
              {it.whereToGet}
            </span>
          </div>
          <span className="doc-tag">{it.have ? UI.haveIt[lang] : UI.needIt[lang]}</span>
        </li>,
      );
    }
  }
  return <ul className="docs">{out}</ul>;
}

export function PapersCard({ state, a, lang, today, onDownload }: { state: DialogueState; a: Assessment; lang: Lang; today: ISODate; onDownload: (s: Scheme) => Promise<void> }) {
  const [busy, setBusy] = useState<Scheme | null>(null);
  const [failed, setFailed] = useState(false);
  const forms = state.forms;
  if (!forms.length) return null;
  const done = state.step === "done";
  return (
    <section className="card papers" aria-labelledby="papers-h">
      <span className="card-eyebrow">{UI.docsTitle[lang]}</span>
      <h2 id="papers-h" className="papers-head">
        {done ? (forms.length > 1 ? UI.doneTitleBoth[lang] : UI.doneTitle[lang]) : UI.docsTitle[lang]}
      </h2>
      {forms.map((s) => {
        const d = a.decisions.find((x) => x.scheme === s);
        const { route, items } = buildChecklist(s, state.claim, { lienApplies: d?.lien?.applies });
        return (
          <div key={s} className="papers-scheme">
            <h3>
              {SCHEME_UI[s][lang]} <span className="vs-code">{s}</span>
            </h3>
            <p className="route">{ROUTE_UI[route.id][lang]}</p>
            <DocList items={items} lang={lang} />
            {done && (
              <button
                type="button"
                className="btn btn-ink"
                disabled={busy !== null}
                aria-busy={busy === s}
                onClick={async () => {
                  setBusy(s);
                  setFailed(false);
                  try {
                    await onDownload(s);
                  } catch {
                    setFailed(true);
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
                  <path d="M12 3v12m0 0-5-5m5 5 5-5M4 20h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {busy === s ? UI.downloading[lang] : `${UI.download[lang]} · ${s}`}
              </button>
            )}
          </div>
        );
      })}
      {failed && <p role="alert" className="notice warn">{UI.pdfFailed[lang]}</p>}
      {done && <p className="fine">{UI.downloadNote[lang]}</p>}
      <TollFreeLine state={state.claim.state} lang={lang} />
      <p className="fine" lang="en">
        {formatIndian(today)}
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------------- bank brief

/**
 * The one-minute brief: a counter slip the family can carry in their head. Each section lights up
 * while the voice reads it. "Show at the counter" puts the counter sentences full screen, large, so
 * the phone can be turned to the bank officer.
 */
export function BriefCard({
  brief,
  lang,
  playing,
  onListen,
  onStop,
  onShowFootnote,
}: {
  brief: Brief;
  lang: Lang;
  /** The section the voice is reading, or null when quiet. */
  playing: BriefSectionId | "starting" | null;
  onListen: () => void;
  onStop: () => void;
  onShowFootnote?: () => void;
}) {
  const [heard, setHeard] = useState(false);
  const [packed, setPacked] = useState<Set<number>>(() => new Set());
  const [counterOpen, setCounterOpen] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (playing) setHeard(true);
  }, [playing]);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (counterOpen && !d.open) d.showModal();
    if (!counterOpen && d.open) d.close();
  }, [counterOpen]);

  const on = (id: BriefSectionId) => (playing === id ? " is-reading" : "");
  const amount = brief.amount == null ? null : rupees(brief.amount);
  const debitsByDate = new Map<string, typeof brief.debits>();
  for (const d of brief.debits) debitsByDate.set(d.date, [...(debitsByDate.get(d.date) ?? []), d]);
  const isPlaying = playing !== null;

  return (
    <section className="card brief" aria-labelledby="brief-h">
      <header className="brief-top">
        <span className="card-eyebrow">{UI.briefEyebrow[lang]}</span>
        <h2 id="brief-h" className="brief-head">
          {UI.briefTitle[lang]}
        </h2>
        <button type="button" className={`btn btn-ink brief-listen${isPlaying ? " is-on" : ""}`} onClick={isPlaying ? onStop : onListen} aria-pressed={isPlaying}>
          {isPlaying ? <StopIcon /> : <PlayIcon />}
          {isPlaying ? UI.briefStop[lang] : heard ? UI.briefListenAgain[lang] : UI.briefListen[lang]}
          {isPlaying && <span className="eq" aria-hidden="true"><i /><i /><i /></span>}
        </button>
      </header>

      <dl className="brief-grid">
        <div className={`b-row b-where${on("where")}`}>
          <dt>{UI.briefWhere[lang]}</dt>
          <dd>
            {brief.bank ? (
              <>
                <span className="b-big">{brief.bank}</span>
                {brief.branch && (
                  <span className="b-big">
                    <span lang="en">{brief.branch}</span> {UI.branchWord[lang]}
                  </span>
                )}
              </>
            ) : (
              brief.sections.find((x) => x.id === "where")?.text
            )}
          </dd>
        </div>

        <div className={`b-row b-claim${on("claim")}`}>
          <dt>{UI.briefClaim[lang]}</dt>
          <dd>
            {brief.formName && (
              <span className="b-big" lang="en">
                {brief.formName}
              </span>
            )}
            <span className="b-schemes">
              {brief.schemes.map((s) => (
                <span key={s} className="b-scheme">
                  {SCHEME_UI[s][lang]} <span className="vs-code">{s}</span>
                </span>
              ))}
            </span>
            {amount ? (
              <span className="b-amt">
                <span>{UI.upTo[lang]}</span> <strong>{amount}</strong>
              </span>
            ) : (
              <span className="b-amt b-amt-missed">{UI.missedPremium[lang]}</span>
            )}
            {brief.last4 && (
              <span className="b-acct">
                {UI.accountEnds[lang]}
                <span lang="en" className="b-dots">{brief.last4}</span>
              </span>
            )}
          </dd>
        </div>

        <div className={`b-row b-premium${on("premium")}`}>
          <dt>{UI.briefPremium[lang]}</dt>
          <dd>
            {brief.debits.length ? (
              <>
                <ul className="b-debits" lang="en">
                  {[...debitsByDate.values()].map((ds) => (
                    <li key={ds[0].date}>
                      <span className="b-date">{dash(ds[0].date)}</span>
                      {ds.map((d) => (
                        <span key={d.scheme} className="circled b-debit">
                          {d.scheme} ₹{d.amount}
                        </span>
                      ))}
                    </li>
                  ))}
                </ul>
                {brief.missedNote && <p className="b-missed">{brief.missedNote}</p>}
              </>
            ) : (
              brief.sections.find((x) => x.id === "premium")?.text
            )}
          </dd>
        </div>

        <div className={`b-row b-bag${on("bag")}`}>
          <dt>
            {UI.briefBag[lang]} <span className="b-hint">{UI.briefPacked[lang]}</span>
          </dt>
          <dd>
            <ul className="b-checks">
              {brief.bag.map((item, i) => (
                <li key={i}>
                  <label>
                    <input
                      type="checkbox"
                      checked={packed.has(i)}
                      onChange={(e) => {
                        const next = new Set(packed);
                        if (e.target.checked) next.add(i);
                        else next.delete(i);
                        setPacked(next);
                      }}
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
          </dd>
        </div>

        <div className={`b-row b-not${on("not_needed")}`}>
          <dt>{UI.briefNotNeeded[lang]}</dt>
          <dd>
            {brief.notNeeded.map((n, i) => (
              <p key={i}>{n}</p>
            ))}
            {brief.footnote && onShowFootnote && (
              <button type="button" className="btn b-fn" onClick={onShowFootnote}>
                <span aria-hidden="true">¶</span> {UI.briefShowFootnote[lang]} {brief.footnote.ref}
              </button>
            )}
          </dd>
        </div>

        {brief.missing && (
          <div className={`b-row b-missing${on("missing")}`}>
            <dt>{UI.briefMissing[lang]}</dt>
            <dd>{brief.missing}</dd>
          </div>
        )}
        {brief.late && (
          <div className={`b-row b-late${on("late")}`}>
            <dt>{UI.briefLate[lang]}</dt>
            <dd>{brief.late}</dd>
          </div>
        )}
        {brief.nominee && (
          <div className={`b-row b-nominee${on("nominee")}`}>
            <dt>{UI.briefNominee[lang]}</dt>
            <dd>{brief.nominee}</dd>
          </div>
        )}
      </dl>

      <div className={`b-counter${on("counter")}`}>
        <h3>{UI.briefCounter[lang]}</h3>
        <ol>
          {brief.counter.map((c, i) => (
            <li key={i}>
              <q>{c}</q>
            </li>
          ))}
        </ol>
        <button ref={opener} type="button" className="btn b-show" onClick={() => setCounterOpen(true)}>
          <PhoneIcon /> {UI.briefShowCounter[lang]}
        </button>
      </div>

      <dl className="brief-grid brief-after">
        <div className={`b-row b-also${on("also_ask")}`}>
          <dt>{UI.briefAlsoAsk[lang]}</dt>
          <dd>
            <ul className="b-also-list">
              {brief.alsoAsk.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div className={`b-row b-refused${on("if_refused")}`}>
          <dt>{UI.briefIfRefused[lang]}</dt>
          <dd>
            <p>{brief.ifRefused}</p>
            <p className="b-portals" lang="en">
              {ESCALATION.bank.portal} · {ESCALATION.insurer.portal}
            </p>
          </dd>
        </div>
      </dl>

      <p className={`b-close${on("close")}`}>
        <span className="b-close-1">{brief.close}</span>
        <span className="b-close-2">{brief.farewell}</span>
      </p>

      <dialog
        ref={dlg}
        className="counter-sheet"
        aria-labelledby="counter-h"
        lang={lang}
        onClose={() => {
          setCounterOpen(false);
          opener.current?.focus();
        }}
        onCancel={() => setCounterOpen(false)}
      >
        <p className="cs-hint">{UI.briefCounterHint[lang]}</p>
        <h2 id="counter-h" className="sr-only">
          {UI.briefCounter[lang]}
        </h2>
        <ol className="cs-lines">
          {brief.counter.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
        <div className="cs-facts" lang="en">
          <span>{brief.schemes.join(" + ")}</span>
          {brief.formName && <span>{brief.formName}</span>}
          {brief.last4 && <span>A/c …{brief.last4}</span>}
          {brief.debits.length > 0 && <span>Premium {[...debitsByDate.values()].map((ds) => `${dash(ds[0].date)}: ${ds.map((d) => `₹${d.amount}`).join(" + ")}`).join("; ")}</span>}
          {brief.missed.map((m) => (
            <span key={m.scheme}>
              {m.scheme} ₹{m.premium} not debited{m.returnedOn ? ` (returned ${dash(m.returnedOn)}${m.balance != null ? `, balance ₹${m.balance}` : ""})` : ""}
            </span>
          ))}
          {brief.footnote && <span>Claim form footnote {brief.footnote.ref}</span>}
        </div>
        <button type="button" className="btn btn-ink cs-close" onClick={() => setCounterOpen(false)} autoFocus>
          {ui(lang, "close")}
        </button>
      </dialog>
    </section>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
    </svg>
  );
}
function StopIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
