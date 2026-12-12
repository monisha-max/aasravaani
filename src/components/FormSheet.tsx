"use client";
/**
 * The official claim form, live. The page image is the government PDF rendered as-is; every value
 * is placed with the same FORM_MAP coordinates the PDF filler uses, so what the family watches being
 * written is exactly what prints.
 */
import { useEffect, useRef } from "react";
import { withBase } from "@/lib/base";
import { DELIBERATELY_BLANK, type FormValues } from "@/lib/fill";
import { DASH_LIFT, FORM_MAP, ON_DASHES, PAGE_H, PAGE_W, type FieldBox, type FieldId, type FootnoteBox } from "@/lib/formmap";
import type { Lang, Scheme } from "@/lib/types";
import { UI } from "@/lib/ui-copy";

export interface Stamp {
  title: string;
  amount: string | null;
  sub: string;
  tone: "go" | "ask" | "stop";
}

export function pagesFor(scheme: Scheme): number[] {
  return [...new Set(Object.values(FORM_MAP[scheme]).map((b) => (b as FieldBox).page))].sort((a, b) => a - b);
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Kalam 700's average advance is a little over half an em; estimate on the wide side so values are never cut. */
const KALAM_EM = 0.56;

/** Font size in container-width units, shrunk to fit the printed line like the PDF filler does. */
function fit(box: FieldBox, text: string): number {
  const available = box.maxX - box.x;
  const base = 11.5; // pt; Kalam reads a touch smaller than Helvetica at the same size
  const pt = Math.max(5.5, Math.min(base, available / (text.length * KALAM_EM)));
  return (pt / PAGE_W) * 100;
}

export function FormSheet(props: {
  scheme: Scheme;
  values: FormValues;
  focus: FieldId | null;
  page: number;
  stamp: Stamp | null;
  filing: boolean | null;
  lang: Lang;
  listView: boolean;
  /** A line of the form's own small print to mark for the counter (the snakebite footnote). */
  highlight?: (FootnoteBox & { label: string; note: string }) | null;
}) {
  const { scheme, values, focus, page, stamp, filing, lang, listView, highlight } = props;
  const map = FORM_MAP[scheme];
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const focusBox = focus ? map[focus] : undefined;

  // The parent turns to the page of the field being asked about (or of the marked footnote); here we
  // scroll that line into view.
  const showHighlight = !!highlight && highlight.page === page;
  const target = showHighlight ? highlight.top : focusBox && focusBox.page === page ? focusBox.top : null;
  useEffect(() => {
    const sc = scroller.current;
    const sh = sheet.current;
    if (!sc || !sh || target == null || sc.scrollHeight <= sc.clientHeight + 4) return;
    const y = (target / PAGE_H) * sh.offsetHeight - sc.clientHeight * 0.35;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sc.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
  }, [target, page, listView]);

  // Fetch every page of this form as soon as it is chosen, not when it is turned to: if the signal
  // drops halfway, a later page would otherwise come up blank. The claim shows each page anyway.
  useEffect(() => {
    for (const p of pagesFor(scheme)) new Image().src = withBase(`/forms/${scheme.toLowerCase()}-${p + 1}.png`);
  }, [scheme]);

  const entries = (Object.entries(map) as [FieldId, FieldBox][]).filter(([, b]) => b.page === page);
  const filled = (Object.keys(map) as FieldId[]).filter((id) => values[id]).length;
  const total = Object.keys(map).length;
  const label = (b: FieldBox) => (lang === "hi" ? b.labelHi : b.label.replace(/^\(?[\d.]+\)?\s*|^\d+\(\d\)\(\w\)\s*|^\(\w\)\s*/, ""));

  if (listView) {
    const all = (Object.entries(map) as [FieldId, FieldBox][]).sort((a, b) => a[1].page - b[1].page || a[1].top - b[1].top);
    const anyValue = all.some(([id]) => values[id]);
    return (
      <div className="sheet-list" ref={scroller}>
        {!anyValue && <p className="muted">{UI.emptyList[lang]}</p>}
        {highlight && (
          <p className="fn-list">
            <strong>{highlight.label}</strong> {highlight.note}
          </p>
        )}
        <dl>
          {all.map(([id, b]) => {
            const v = values[id];
            const blank = DELIBERATELY_BLANK[id];
            if (!v && !blank && id !== focus) return null;
            return (
              <div key={id} className={`row${id === focus ? " is-focus" : ""}`}>
                <dt>
                  {label(b)}
                  {lang !== "en" && <span className="en-label" lang="en">{b.label}</span>}
                </dt>
                <dd>
                  {v ? <span className="hand" lang="en">{v}</span> : id === focus ? <span className="asking">{UI.nowAsking[lang]}…</span> : <span className="blank-why">{UI.leftBlank[lang]}: <span lang="en">{blank}</span></span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    );
  }

  return (
    <div className="sheet-scroll" ref={scroller}>
      <div
        className={`sheet${filing === false ? " not-filing" : ""}`}
        ref={sheet}
        role="img"
        aria-label={`${scheme} ${UI.formLabel[lang]}, ${UI.page[lang]} ${page + 1}: ${filled}/${total}${showHighlight ? `. ${highlight.label}: ${highlight.note}` : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static scan of the government form; exact pixel size matters for the overlay */}
        <img src={withBase(`/forms/${scheme.toLowerCase()}-${page + 1}.png`)} alt="" width={1191} height={1684} draggable={false} fetchPriority={page === 0 ? "high" : "auto"} />

        {focusBox && focusBox.page === page && (
          <div
            className="focus-band"
            style={{
              left: pct(focusBox.x - 6, PAGE_W),
              width: pct(focusBox.maxX - focusBox.x + 10, PAGE_W),
              top: pct(focusBox.top - 3.5, PAGE_H),
              height: pct(focusBox.height + 7, PAGE_H),
            }}
          >
            {!values[focus!] && <span className="pen" />}
          </div>
        )}

        {entries.map(([id, b]) => {
          const v = values[id];
          if (!v) return null;
          return (
            <span
              key={`${id}:${v}`}
              className="ink"
              lang="en"
              style={{
                left: pct(b.x, PAGE_W),
                width: pct(b.maxX - b.x, PAGE_W),
                top: pct(b.top - 4 - (ON_DASHES.has(id) ? DASH_LIFT : 0), PAGE_H),
                height: pct(b.height + 4, PAGE_H),
                fontSize: `${fit(b, v)}cqw`,
                ["--d" as string]: `${Math.min(1.5, 0.3 + v.length * 0.03)}s`,
              }}
            >
              {v}
            </span>
          );
        })}

        {showHighlight && (
          <>
            <div
              className="fn-band"
              style={{
                left: pct(highlight.x - 7, PAGE_W),
                width: pct(highlight.maxX - highlight.x + 14, PAGE_W),
                top: pct(highlight.top - 4, PAGE_H),
                height: pct(highlight.bottom - highlight.top + 8, PAGE_H),
              }}
            />
            <div className="fn-tag" style={{ left: pct(highlight.x - 7, PAGE_W), bottom: pct(PAGE_H - highlight.top + 9, PAGE_H) }} aria-hidden="true">
              <span className="fn-arrow">↓</span> {highlight.label}
            </div>
          </>
        )}

        {stamp && page === 0 && (
          <div className={`stamp tone-${stamp.tone}`} aria-hidden="true">
            <span className="stamp-tag">{stamp.sub}</span>
            <span className="stamp-title">{stamp.title}</span>
            {stamp.amount && <span className="stamp-amt">{stamp.amount}</span>}
          </div>
        )}

        {filing === false && (
          <div className="ribbon" aria-hidden="true">
            {UI.notFiling[lang]}
          </div>
        )}
      </div>
    </div>
  );
}
