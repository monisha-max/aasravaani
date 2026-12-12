/**
 * The small grey lines at the foot of every page Aasra prints. Drawn bottom-up so a longer toll-free
 * line never runs into the disclaimer, and wrapped so no line runs off the page.
 */
import { rgb, type PDFFont, type PDFPage } from "pdf-lib";

const SIZE = 8.5;
const LEAD = 12;
const GREY = rgb(0.35, 0.35, 0.35);

/** Draws `lines` above y=28, last line lowest. Returns the y of the top line, so callers can keep clear of it. */
export function drawFooter(page: PDFPage, font: PDFFont, lines: string[], x = 56, maxW = 483): number {
  const rows = lines.flatMap((l) => wrapWords(l, font, maxW));
  let y = 28 + LEAD * (rows.length - 1);
  const top = y;
  for (const r of rows) {
    page.drawText(r, { x, y, size: SIZE, font, color: GREY });
    y -= LEAD;
  }
  return top;
}

function wrapWords(text: string, font: Pick<PDFFont, "widthOfTextAtSize">, maxW: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && font.widthOfTextAtSize(next, SIZE) > maxW) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}
