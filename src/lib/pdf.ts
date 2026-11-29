/**
 * Stamps values onto the official, unmodified claim form PDFs and prepends a one-page cover sheet
 * (checklist + bank-desk notes). The government form pages themselves are never altered except
 * for the stamped text, so a bank clerk sees the form they already know.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { DASH_LIFT, FORM_MAP, ON_DASHES, PAGE_H, type FieldId } from "./formmap";
import type { FormValues } from "./fill";
import type { DocItem, DocRoute } from "./rules";
import type { Scheme } from "./types";
import { pdfSafe } from "./translit";

const INK = rgb(0.05, 0.16, 0.42); // ballpoint blue, so filled values stand out from the print

export interface CoverSheet {
  scheme: Scheme;
  deceasedName: string;
  amount: string;
  verdictLine: string;
  route: DocRoute;
  items: DocItem[];
  notes: string[];
  preparedOn: string;
}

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
    const page = doc.insertPage(0, [595.32, 841.92]);
    drawCover(page, font, bold, cover);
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

function drawCover(page: PDFPage, font: PDFFont, bold: PDFFont, c: CoverSheet) {
  const L = 56;
  let y = 790;
  const line = (text: string, opts: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; x?: number } = {}) => {
    const size = opts.size ?? 10.5;
    const f = opts.f ?? font;
    const maxW = 595 - (opts.x ?? L) - 56;
    for (const chunk of wrap(pdfSafe(text), f, size, maxW)) {
      page.drawText(chunk, { x: opts.x ?? L, y, size, font: f, color: opts.color ?? rgb(0.1, 0.1, 0.1) });
      y -= size * 1.45;
    }
  };

  page.drawRectangle({ x: 0, y: 812, width: 595.32, height: 30, color: rgb(0.08, 0.14, 0.18) });
  page.drawText("AasraVaani  |  Claim packet", { x: L, y: 822, size: 12, font: bold, color: rgb(0.93, 0.95, 0.93) });

  line(`${c.scheme} claim for ${c.deceasedName}`, { size: 17, f: bold });
  y -= 2;
  line(`${c.verdictLine}  Amount under the scheme: ${c.amount}.`, { size: 11 });
  line(`Prepared on ${c.preparedOn}. The next pages are the official claim-cum-discharge form from jansuraksha.gov.in, pre-filled in blue.`, { size: 9.5, color: rgb(0.35, 0.35, 0.35) });
  y -= 10;

  line("Documents to carry", { size: 13, f: bold });
  line(c.route.label + ". " + c.route.why, { size: 9.5, color: rgb(0.3, 0.3, 0.3) });
  y -= 4;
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
    page.drawRectangle({ x: L + 6 + (prefix ? 14 : 0), y: y - 1, width: 9, height: 9, borderColor: rgb(0.2, 0.2, 0.2), borderWidth: 0.8, color: it.have ? rgb(0.85, 0.93, 0.85) : undefined });
    if (it.have) page.drawText("x", { x: L + 8.2 + (prefix ? 14 : 0), y: y + 0.5, size: 8, font: bold, color: rgb(0.1, 0.4, 0.1) });
    line(`${it.title}${it.optional ? " (optional)" : ""}${it.have ? "  - you have this" : ""}`, { size: 10.5, f: bold, x: L + 22 + (prefix ? 14 : 0) });
    line(`${it.detail} Where: ${it.whereToGet}`, { size: 9, x: L + 22 + (prefix ? 14 : 0), color: rgb(0.3, 0.3, 0.3) });
    y -= 3;
  }
  y -= 8;
  line("At the bank", { size: 13, f: bold });
  for (const n of c.notes) line("- " + n, { size: 10 });
  y -= 8;
  line("Before signing: read every blue entry. If anything is wrong, strike it out, write the correct value beside it and sign next to the change.", { size: 9, color: rgb(0.42, 0.13, 0.13) });

  page.drawText("Helpline: 1800-180-1111 / 1800-110-001 (national toll-free). State-wise numbers: jansuraksha.gov.in", { x: L, y: 40, size: 8.5, font, color: rgb(0.35, 0.35, 0.35) });
  page.drawText("AasraVaani is a helper, not the insurer. The bank and insurer decide the claim.", { x: L, y: 28, size: 8.5, font, color: rgb(0.35, 0.35, 0.35) });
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
