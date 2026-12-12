/**
 * Stamps values onto the official, unmodified claim form PDFs and prepends a one-page cover sheet
 * (checklist + bank-desk notes), plus a page of questions for the branch when the renewal premium was
 * not taken. The government form pages themselves are never altered except for the stamped text, so a
 * bank clerk sees the form they already know.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { DASH_LIFT, FORM_MAP, ON_DASHES, PAGE_H, type FieldId } from "./formmap";
import type { FormValues } from "./fill";
import type { DocItem, DocRoute } from "./rules";
import type { Scheme } from "./types";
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

export interface CoverSheet {
  scheme: Scheme;
  deceasedName: string;
  amount: string;
  verdictLine: string;
  route: DocRoute;
  items: DocItem[];
  notes: string[];
  preparedOn: string;
  /** Printed as page 2, right after the cover sheet. */
  questions?: BankQuestions;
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
    drawCover(doc.insertPage(0, A4), font, bold, cover);
    if (cover.questions) drawQuestions(doc.insertPage(1, A4), font, bold, cover.scheme, cover.questions, cover.preparedOn);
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

/** A top-down text cursor for one page: wraps to the margins and moves down as it writes. */
function writer(page: PDFPage, font: PDFFont, start = 790) {
  const w = {
    y: start,
    line(text: string, opts: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; x?: number } = {}) {
      const size = opts.size ?? 10.5;
      const f = opts.f ?? font;
      const maxW = 595 - (opts.x ?? L) - 56;
      for (const chunk of wrap(pdfSafe(text), f, size, maxW)) {
        page.drawText(chunk, { x: opts.x ?? L, y: w.y, size, font: f, color: opts.color ?? rgb(0.1, 0.1, 0.1) });
        w.y -= size * 1.45;
      }
    },
    /** A ruled line to write on by hand. */
    rule(x = L, to = 539) {
      page.drawLine({ start: { x, y: w.y }, end: { x: to, y: w.y }, thickness: 0.5, color: rgb(0.55, 0.55, 0.55) });
      w.y -= 22;
    },
  };
  return w;
}

function header(page: PDFPage, bold: PDFFont, title: string) {
  page.drawRectangle({ x: 0, y: 812, width: 595.32, height: 30, color: rgb(0.08, 0.14, 0.18) });
  page.drawText(title, { x: L, y: 822, size: 12, font: bold, color: rgb(0.93, 0.95, 0.93) });
}

function drawCover(page: PDFPage, font: PDFFont, bold: PDFFont, c: CoverSheet) {
  const w = writer(page, font);
  const line = w.line;
  header(page, bold, "AasraVaani  |  Claim packet");

  line(`${c.scheme} claim for ${c.deceasedName}`, { size: 17, f: bold });
  w.y -= 2;
  line(`${c.verdictLine}  Amount under the scheme: ${c.amount}.`, { size: 11 });
  const next = c.questions
    ? "Page 2 has questions for the branch about the premium. The pages after it are the official claim-cum-discharge form from jansuraksha.gov.in, pre-filled in blue."
    : "The next pages are the official claim-cum-discharge form from jansuraksha.gov.in, pre-filled in blue.";
  line(`Prepared on ${c.preparedOn}. ${next}`, { size: 9.5, color: rgb(0.35, 0.35, 0.35) });
  w.y -= 10;

  line("Documents to carry", { size: 13, f: bold });
  line(c.route.label + ". " + c.route.why, { size: 9.5, color: rgb(0.3, 0.3, 0.3) });
  w.y -= 4;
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
    page.drawRectangle({ x: L + 6 + (prefix ? 14 : 0), y: w.y - 1, width: 9, height: 9, borderColor: rgb(0.2, 0.2, 0.2), borderWidth: 0.8, color: it.have ? rgb(0.85, 0.93, 0.85) : undefined });
    if (it.have) page.drawText("x", { x: L + 8.2 + (prefix ? 14 : 0), y: w.y + 0.5, size: 8, font: bold, color: rgb(0.1, 0.4, 0.1) });
    line(`${it.title}${it.optional ? " (optional)" : ""}${it.have ? "  - you have this" : ""}`, { size: 10.5, f: bold, x: L + 22 + (prefix ? 14 : 0) });
    line(`${it.detail} Where: ${it.whereToGet}`, { size: 9, x: L + 22 + (prefix ? 14 : 0), color: rgb(0.3, 0.3, 0.3) });
    w.y -= 3;
  }
  w.y -= 8;
  line("At the bank", { size: 13, f: bold });
  for (const n of c.notes) line("- " + n, { size: 10 });
  w.y -= 8;
  line("Before signing: read every blue entry. If anything is wrong, strike it out, write the correct value beside it and sign next to the change.", { size: 9, color: rgb(0.42, 0.13, 0.13) });

  page.drawText("Helpline: 1800-180-1111 / 1800-110-001 (national toll-free). State-wise numbers: jansuraksha.gov.in", { x: L, y: 40, size: 8.5, font, color: rgb(0.35, 0.35, 0.35) });
  page.drawText("AasraVaani is a helper, not the insurer. The bank and insurer decide the claim.", { x: L, y: 28, size: 8.5, font, color: rgb(0.35, 0.35, 0.35) });
}

/**
 * Page 2 when the renewal premium was not taken: the passbook facts, three questions, and lines for the
 * branch to answer and sign. A dated, signed answer is what the family can take further if they need to.
 */
function drawQuestions(page: PDFPage, font: PDFFont, bold: PDFFont, scheme: Scheme, q: BankQuestions, preparedOn: string) {
  const w = writer(page, font);
  const grey = rgb(0.35, 0.35, 0.35);
  header(page, bold, `AasraVaani  |  Questions for the branch (${scheme})`);

  w.line(`To: ${q.to}`, { size: 10.5 });
  w.line(`Date: ${preparedOn}`, { size: 10.5 });
  w.y -= 4;
  w.line(`Subject: ${q.subject}`, { size: 12, f: bold });
  w.y -= 6;
  w.line("What the passbook shows", { size: 11.5, f: bold });
  for (const f of q.facts) w.line("- " + f, { size: 10 });
  w.y -= 8;
  w.line("Please answer in writing, below or on your letterhead:", { size: 11.5, f: bold });
  w.y -= 2;
  q.questions.forEach((text, i) => {
    w.line(`${i + 1}. ${text}`, { size: 10.5, f: bold });
    w.y -= 6;
    for (let k = 0; k < 3; k++) w.rule(L + 14);
    w.y -= 2;
  });
  w.y -= 4;
  w.line("Received and answered by the branch", { size: 11, f: bold });
  w.y -= 14;
  w.rule(L, 300);
  page.drawText("Name and designation", { x: L, y: w.y + 12, size: 8.5, font, color: grey });
  w.y -= 12;
  w.rule(L, 300);
  page.drawText("Signature, branch stamp and date", { x: L, y: w.y + 12, size: 8.5, font, color: grey });
  w.y -= 12;
  w.line("Asked by", { size: 11, f: bold });
  w.y -= 14;
  w.rule(L, 300);
  page.drawText(`${q.from ? pdfSafe(q.from) + ", " : ""}signature and date`, { x: L, y: w.y + 12, size: 8.5, font, color: grey });

  page.drawText("Keep a copy of this page with the branch's answer. Helpline: 1800-180-1111 / 1800-110-001.", { x: L, y: 40, size: 8.5, font, color: grey });
  page.drawText("AasraVaani is a helper, not the insurer. The bank and insurer decide the claim.", { x: L, y: 28, size: 8.5, font, color: grey });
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
