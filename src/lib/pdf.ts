/**
 * Stamps values onto the official, unmodified claim form PDFs and prepends a one-page cover sheet
 * (checklist + bank-desk notes), a page of questions for the branch when the renewal premium was not
 * taken, and a page for after the form is handed in. The government form pages themselves are never
 * altered except for the stamped text, so a bank clerk sees the form they already know.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { DASH_LIFT, FORM_MAP, ON_DASHES, PAGE_H, type FieldId } from "./formmap";
import type { FormValues } from "./fill";
import type { DocItem, DocRoute } from "./rules";
import type { Scheme } from "./types";
import { tollFreePrinted } from "./helpline";
import { drawFooter } from "./pdffooter";
import { pdfSafe } from "./translit";

const INK = rgb(0.05, 0.16, 0.42); // ballpoint blue, so filled values stand out from the print

/** Questions for the branch about a premium its auto-debit did not take, with room for a signed reply. */
export interface BankQuestions {
  to: string;
  subject: string;
  /** What the passbook shows, one fact per line. */
  facts: string[];
  questions: string[];
  /** The claimant, when known, for the "asked by" line. */
  from: string | null;
}

/** For the family to keep: what to ask about next, and where to go if the answer is no. */
export interface AfterPage {
  otherMoney: string[];
  routes: { title: string; steps: string[]; source: string }[];
}

export interface CoverSheet {
  scheme: Scheme;
  deceasedName: string;
  amount: string;
  verdictLine: string;
  route: DocRoute;
  items: DocItem[];
  notes: string[];
  preparedOn: string;
  /** The family's state, for the right Jan Suraksha toll-free number. */
  state?: string | null;
  /** Printed as page 2, right after the cover sheet. */
  questions?: BankQuestions;
  /** Printed after the cover sheet and any questions page, before the official form. */
  after?: AfterPage;
}

const A4: [number, number] = [595.32, 841.92];

export async function fillOfficialForm(template: Uint8Array, scheme: Scheme, values: FormValues, cover?: CoverSheet): Promise<Uint8Array> {
  const doc = await PDFDocument.load(template);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const map = FORM_MAP[scheme];

  for (const [id, raw] of Object.entries(values) as [FieldId, string][]) {
    const box = map[id];
    if (!box || !raw) continue;
    const page = pages[box.page];
    if (!page) continue;
    drawFitted(page, font, pdfSafe(raw), box.x, box.top - (ON_DASHES.has(id) ? DASH_LIFT : 0), box.maxX, box.height);
  }

  doc.setTitle(`${scheme} claim form (pre-filled)`);
  doc.setSubject("Pre-filled with AasraVaani. Check every entry before signing.");
  doc.setProducer("AasraVaani");
  doc.setCreator("AasraVaani");

  if (cover) {
    let at = 0;
    drawCover(doc.insertPage(at++, A4), font, bold, cover);
    if (cover.questions) drawQuestions(doc.insertPage(at++, A4), font, bold, cover.scheme, cover.questions, cover.preparedOn, cover.state);
    if (cover.after) drawAfter(doc.insertPage(at++, A4), font, bold, cover.scheme, cover.after, cover.state);
  }
  return doc.save();
}

/** Writes on the baseline just above the label's bottom edge; shrinks long values to fit the line. */
function drawFitted(page: PDFPage, font: PDFFont, text: string, x: number, top: number, maxX: number, height: number) {
  const available = Math.max(30, maxX - x);
  let size = 10;
  while (size > 6 && font.widthOfTextAtSize(text, size) > available) size -= 0.5;
  let t = text;
  if (font.widthOfTextAtSize(t, size) > available) {
    while (t.length > 1 && font.widthOfTextAtSize(t + "...", size) > available) t = t.slice(0, -1);
    t += "...";
  }
  const baseline = PAGE_H - (top + height) + 2.2;
  page.drawText(t, { x, y: baseline, size, font, color: INK });
}

const L = 56;

/**
 * A top-down text cursor for one page: wraps to the margins and moves down as it writes. `scale` shrinks
 * the type and the spacing together; `dry` measures without drawing (see fitted).
 */
function writer(page: PDFPage, font: PDFFont, scale = 1, dry = false) {
  const w = {
    y: 790,
    dry,
    line(text: string, opts: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; x?: number } = {}) {
      const size = (opts.size ?? 10.5) * scale;
      const f = opts.f ?? font;
      const maxW = 595 - (opts.x ?? L) - 56;
      for (const chunk of wrap(pdfSafe(text), f, size, maxW)) {
        if (!dry) page.drawText(chunk, { x: opts.x ?? L, y: w.y, size, font: f, color: opts.color ?? rgb(0.1, 0.1, 0.1) });
        w.y -= size * 1.45;
      }
    },
    /** Space between blocks, shrunk with the type. */
    gap(pt: number) {
      w.y -= pt * scale;
    },
    /** A ruled line to write on by hand. Its height is room for handwriting, so it does not shrink. */
    rule(x = L, to = 539) {
      if (!dry) page.drawLine({ start: { x, y: w.y }, end: { x: to, y: w.y }, thickness: 0.5, color: rgb(0.55, 0.55, 0.55) });
      w.y -= 22;
    },
  };
  return w;
}

type Writer = ReturnType<typeof writer>;

/**
 * Draws a page's body so it ends above the footer. A dense packet (the accident route, a legal heir,
 * several notes) can run long, so the type steps down until it fits (FIT_SCALES). Each size is
 * measured with a dry run first, so nothing is drawn twice.
 */
export function fitted(page: PDFPage, font: PDFFont, footerTop: number, draw: (w: Writer) => void): { scale: number; y: number } {
  // The last line's baseline sits about 1.45 sizes above w.y; this keeps its descenders clear of the footer.
  const floor = footerTop + 4;
  const scale = FIT_SCALES.find((s) => {
    const dry = writer(page, font, s, true);
    draw(dry);
    return dry.y >= floor;
  }) ?? FIT_SCALES[FIT_SCALES.length - 1];
  const w = writer(page, font, scale);
  draw(w);
  return { scale, y: w.y };
}

/** Type sizes fitted tries, largest first. At 80% the smallest print (8.5pt source lines) is already 6.8pt. */
const FIT_SCALES = [1, 0.96, 0.92, 0.88, 0.84, 0.8] as const;

function header(page: PDFPage, bold: PDFFont, title: string) {
  page.drawRectangle({ x: 0, y: 812, width: 595.32, height: 30, color: rgb(0.08, 0.14, 0.18) });
  page.drawText(title, { x: L, y: 822, size: 12, font: bold, color: rgb(0.93, 0.95, 0.93) });
}

/** The cover's line saying what each following page is, in the order fillOfficialForm inserts them. */
export function pageGuide(c: Pick<CoverSheet, "questions" | "after">): string {
  const pages = [c.questions ? "questions for the branch about the premium" : "", c.after ? "what to do after you hand in the form" : ""].filter(Boolean);
  const form = "the official claim-cum-discharge form from jansuraksha.gov.in, pre-filled in blue.";
  return pages.length ? `${pages.map((p, i) => `Page ${i + 2}: ${p}.`).join(" ")} Then ${form}` : `The next pages are ${form}`;
}

function drawCover(page: PDFPage, font: PDFFont, bold: PDFFont, c: CoverSheet) {
  header(page, bold, "AasraVaani  |  Claim packet");
  const footerTop = drawFooter(page, font, [...tollFreePrinted(c.state), "AasraVaani is a helper, not the insurer. The bank and insurer decide the claim."]);

  fitted(page, font, footerTop, (w) => {
    const line = w.line;
    line(`${c.scheme} claim for ${c.deceasedName}`, { size: 17, f: bold });
    w.gap(2);
    line(`${c.verdictLine}  Amount under the scheme: ${c.amount}.`, { size: 11 });
    line(`Prepared on ${c.preparedOn}. ${pageGuide(c)}`, { size: 9.5, color: rgb(0.35, 0.35, 0.35) });
    w.gap(10);

    line("Documents to carry", { size: 13, f: bold });
    line(c.route.label + ". " + c.route.why, { size: 9.5, color: rgb(0.3, 0.3, 0.3) });
    w.gap(4);
    const groupsSeen = new Set<string>();
    for (const it of c.items) {
      let prefix = "";
      if (it.group) {
        if (!groupsSeen.has(it.group)) {
          groupsSeen.add(it.group);
          line("Any ONE of:", { size: 10, f: bold, x: L + 4 });
        }
        prefix = "   ";
      }
      if (!w.dry) {
        page.drawRectangle({ x: L + 6 + (prefix ? 14 : 0), y: w.y - 1, width: 9, height: 9, borderColor: rgb(0.2, 0.2, 0.2), borderWidth: 0.8, color: it.have ? rgb(0.85, 0.93, 0.85) : undefined });
        if (it.have) page.drawText("x", { x: L + 8.2 + (prefix ? 14 : 0), y: w.y + 0.5, size: 8, font: bold, color: rgb(0.1, 0.4, 0.1) });
      }
      line(`${it.title}${it.optional ? " (optional)" : ""}${it.have ? "  - you have this" : ""}`, { size: 10.5, f: bold, x: L + 22 + (prefix ? 14 : 0) });
      line(`${it.detail} Where: ${it.whereToGet}`, { size: 9, x: L + 22 + (prefix ? 14 : 0), color: rgb(0.3, 0.3, 0.3) });
      w.gap(3);
    }
    w.gap(8);
    line("At the bank", { size: 13, f: bold });
    for (const n of c.notes) line("- " + n, { size: 10 });
    w.gap(8);
    line("Before signing: read every blue entry. If anything is wrong, strike it out, write the correct value beside it and sign next to the change.", { size: 9, color: rgb(0.42, 0.13, 0.13) });
  });
}

/**
 * Page 2 when the renewal premium was not taken: the passbook facts, three questions, and lines for the
 * branch to answer and sign. A dated, signed answer is what the family can take further if they need to.
 */
function drawQuestions(page: PDFPage, font: PDFFont, bold: PDFFont, scheme: Scheme, q: BankQuestions, preparedOn: string, state?: string | null) {
  const grey = rgb(0.35, 0.35, 0.35);
  header(page, bold, `AasraVaani  |  Questions for the branch (${scheme})`);
  const footerTop = drawFooter(page, font, [
    "Keep a copy of this page with the branch's answer.",
    ...tollFreePrinted(state),
    "AasraVaani is a helper, not the insurer. The bank and insurer decide the claim.",
  ]);

  fitted(page, font, footerTop, (w) => {
    const label = (text: string) => {
      if (!w.dry) page.drawText(text, { x: L, y: w.y + 12, size: 8.5, font, color: grey });
    };
    w.line(`To: ${q.to}`, { size: 10.5 });
    w.line(`Date: ${preparedOn}`, { size: 10.5 });
    w.gap(4);
    w.line(`Subject: ${q.subject}`, { size: 12, f: bold });
    w.gap(6);
    w.line("What the passbook shows", { size: 11.5, f: bold });
    for (const f of q.facts) w.line("- " + f, { size: 10 });
    w.gap(8);
    w.line("Please answer in writing, below or on your letterhead:", { size: 11.5, f: bold });
    w.gap(2);
    q.questions.forEach((text, i) => {
      w.line(`${i + 1}. ${text}`, { size: 10.5, f: bold });
      w.gap(6);
      for (let k = 0; k < 3; k++) w.rule(L + 14);
      w.gap(2);
    });
    w.gap(4);
    w.line("Received and answered by the branch", { size: 11, f: bold });
    w.gap(14);
    w.rule(L, 300);
    label("Name and designation");
    w.gap(12);
    w.rule(L, 300);
    label("Signature, branch stamp and date");
    w.gap(12);
    w.line("Asked by", { size: 11, f: bold });
    w.gap(14);
    w.rule(L, 300);
    label(`${q.from ? pdfSafe(q.from) + ", " : ""}signature and date`);
  });
}

/**
 * After the form is handed in: room to note the acknowledgement, other money to ask about, and the two
 * complaint routes. Kept by the family, so it goes before the official form, which the bank keeps.
 */
function drawAfter(page: PDFPage, font: PDFFont, bold: PDFFont, scheme: Scheme, a: AfterPage, state?: string | null) {
  const grey = rgb(0.35, 0.35, 0.35);
  header(page, bold, `AasraVaani  |  After you hand in the form (${scheme})`);
  const footerTop = drawFooter(page, font, [...tollFreePrinted(state), "AasraVaani is a helper, not the insurer. The bank and insurer decide the claim."]);

  fitted(page, font, footerTop, (w) => {
    w.line("Keep the bank's dated acknowledgement with this page.", { size: 12, f: bold });
    w.gap(12);
    for (const label of ["Date handed in", "Acknowledgement or reference no.", "Received by (name and designation)"]) {
      w.rule(L, 340);
      if (!w.dry) page.drawText(label, { x: L, y: w.y + 12, size: 8.5, font, color: grey });
      w.gap(8);
    }
    w.gap(4);

    w.line("Other money to ask about", { size: 13, f: bold });
    w.line("These are questions to ask, not promises. Each scheme has its own rules, and its office decides.", { size: 9.5, color: grey });
    w.gap(2);
    for (const m of a.otherMoney) w.line("- " + m, { size: 10 });
    w.gap(8);

    w.line("If the answer is no, or there is no answer", { size: 13, f: bold });
    w.line("Both ombudsmen first need proof that you complained in writing. Keep a dated copy of every letter.", { size: 9.5, color: grey });
    for (const r of a.routes) {
      w.gap(4);
      w.line(r.title, { size: 10.5, f: bold });
      r.steps.forEach((s, i) => w.line(`${i + 1}. ${s}`, { size: 10, x: L + 8 }));
      w.line(`Source: ${r.source}.`, { size: 8.5, color: grey, x: L + 8 });
    }
  });
}

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (font.widthOfTextAtSize(next, size) > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}
