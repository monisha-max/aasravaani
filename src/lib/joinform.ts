/**
 * The official PMSBY / PMJJBY consent-cum-declaration (joining) forms, from jansuraksha.gov.in:
 *   /Files/PMSBY/English/ApplicationForm.pdf and /Files/PMJJBY/English/ApplicationForm.pdf
 *
 * Both are flat 3-page Word exports (US Letter, 612 x 792 pt) with no form fields. Page 1 is the consent
 * text, page 2 the details table and declaration, page 3 the bank's office-use block and the
 * acknowledgement slip. Only page 2 is written on.
 *
 * Cell boxes were measured from the table's ruled lines (rendered at 144 dpi; vertical rules found as
 * dark columns, horizontal rules as dark rows). `top`/`bottom` are measured from the top of the page.
 * The PMJJBY table sits ~35 pt lower and ~3.5 pt to the right, and has no disability row.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { rupees, SCHEME_INFO } from "./rules";
import { tollFreePrinted } from "./helpline";
import { drawFooter } from "./pdffooter";
import { pdfSafe } from "./translit";
import type { Scheme } from "./types";
import type { JoinFieldId, JoinValues } from "./joinvalues";

export const JOIN_PAGE_W = 612;
export const JOIN_PAGE_H = 792;
/** 0-based index of the page that carries the details table. */
export const JOIN_TABLE_PAGE = 1;

/** A table cell on page 2, in PDF points from the page's top-left. */
export interface Cell {
  x0: number;
  x1: number;
  top: number;
  bottom: number;
  label: string;
  labelHi: string;
}

/** Left-hand value column, right-hand value column (x0, x1) and the row rules, per form. */
const GRID = {
  PMSBY: { L: [182, 295.5], R: [435, 534] },
  PMJJBY: { L: [185.5, 299], R: [431, 530] },
} as const;

/** A printed blank ("my ------- as proof", "Shri / Ms. ......"): write just above the dashes or dots. */
export interface Blank {
  page: number;
  x: number;
  baseline: number;
  maxX: number;
  label: string;
}

/**
 * Off-table blanks: the KYC document named in the declaration on page 2, and the holder's name and account
 * number on the page 3 acknowledgement slip, which the bank stamps and the person keeps.
 */
export const JOIN_BLANKS: Record<Scheme, Partial<Record<JoinFieldId, Blank>>> = {
  PMSBY: {
    kycEnclosed: { page: 1, x: 217, baseline: 436.2, maxX: 286, label: "Proof of identity enclosed" },
    slipName: { page: 2, x: 60, baseline: 232.2, maxX: 212, label: "Acknowledgement slip: name" },
    slipAccount: { page: 2, x: 76, baseline: 246.0, maxX: 218, label: "Acknowledgement slip: account" },
  },
  PMJJBY: {
    kycEnclosed: { page: 1, x: 217, baseline: 418.0, maxX: 286, label: "Proof of identity enclosed" },
    slipName: { page: 2, x: 60, baseline: 253.7, maxX: 212, label: "Acknowledgement slip: name" },
    slipAccount: { page: 2, x: 76, baseline: 267.5, maxX: 221, label: "Acknowledgement slip: account" },
  },
};

function cells(scheme: Scheme): Partial<Record<JoinFieldId, Cell>> {
  const g = GRID[scheme];
  const L = (top: number, bottom: number, label: string, labelHi: string): Cell => ({ x0: g.L[0], x1: g.L[1], top, bottom, label, labelHi });
  const R = (top: number, bottom: number, label: string, labelHi: string): Cell => ({ x0: g.R[0], x1: g.R[1], top, bottom, label, labelHi });
  if (scheme === "PMSBY") {
    return {
      holderName: L(12, 40, "Name of the account holder", "खाताधारक का नाम"),
      relativeName: R(12, 40, "Father's / husband's name", "पिता / पति का नाम"),
      address: L(40, 68, "Address", "पता"),
      city: R(40, 68, "City / town / village", "शहर / गाँव"),
      district: L(68, 82, "District", "ज़िला"),
      state: R(68, 82, "State", "राज्य"),
      pin: L(82, 110, "PIN code", "पिन कोड"),
      mobile: R(82, 110, "Mobile", "मोबाइल"),
      account: L(110, 137.5, "Account no.", "खाता संख्या"),
      ifsc: R(110, 137.5, "IFSC", "IFSC"),
      kycDoc: L(137.5, 165.5, "KYC document", "पहचान पत्र"),
      dob: L(193.5, 221.5, "Date of birth", "जन्म तिथि"),
      disability: L(221.5, 249, "Any disability", "कोई विकलांगता"),
      disabilityDetail: R(221.5, 249, "Disability details", "विकलांगता का विवरण"),
      nominee: L(249, 305, "Nominee name and address", "नॉमिनी का नाम और पता"),
      nomineeDob: R(249, 277, "Nominee's date of birth", "नॉमिनी की जन्म तिथि"),
      nomineeRelation: R(277, 305, "Nominee's relationship", "नॉमिनी से रिश्ता"),
      appointee: L(305, 346.5, "Guardian (minor nominee)", "संरक्षक (नाबालिग नॉमिनी)"),
      appointeeRelation: R(305, 346.5, "Guardian's relationship", "संरक्षक का रिश्ता"),
      nomineeMobile: L(346.5, 374.5, "Nominee's mobile", "नॉमिनी का मोबाइल"),
    };
  }
  return {
    holderName: L(47.5, 75.5, "Name of the account holder", "खाताधारक का नाम"),
    relativeName: R(47.5, 75.5, "Father's / husband's name", "पिता / पति का नाम"),
    address: L(75.5, 103, "Address", "पता"),
    city: R(75.5, 103, "City / town / village", "शहर / गाँव"),
    district: L(103, 117.5, "District", "ज़िला"),
    state: R(103, 117.5, "State", "राज्य"),
    pin: L(117.5, 145, "PIN code", "पिन कोड"),
    mobile: R(117.5, 145, "Mobile", "मोबाइल"),
    account: L(145, 173, "Account no.", "खाता संख्या"),
    ifsc: R(145, 173, "IFSC", "IFSC"),
    kycDoc: L(173, 201, "KYC document", "पहचान पत्र"),
    dob: L(228.5, 256.5, "Date of birth", "जन्म तिथि"),
    nominee: L(256.5, 298.5, "Nominee name and address", "नॉमिनी का नाम और पता"),
    nomineeDob: R(256.5, 270.5, "Nominee's date of birth", "नॉमिनी की जन्म तिथि"),
    nomineeRelation: R(270.5, 298.5, "Nominee's relationship", "नॉमिनी से रिश्ता"),
    appointee: L(298.5, 340, "Guardian (minor nominee)", "संरक्षक (नाबालिग नॉमिनी)"),
    appointeeRelation: R(298.5, 340, "Guardian's relationship", "संरक्षक का रिश्ता"),
    nomineeMobile: L(340, 368, "Nominee's mobile", "नॉमिनी का मोबाइल"),
  };
}

export const JOIN_MAP: Record<Scheme, Partial<Record<JoinFieldId, Cell>>> = { PMSBY: cells("PMSBY"), PMJJBY: cells("PMJJBY") };

/**
 * Cells left empty on purpose, with the reason the printed summary gives. Identity numbers are never
 * collected by voice: the bank reads them off the card it verifies anyway.
 */
export const JOIN_LEFT_BLANK = ["KYC ID number", "PAN", "Aadhaar number", "E-mail", "Date and signature"] as const;

// ---------------------------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------------------------

const INK = rgb(0.05, 0.16, 0.42); // ballpoint blue, as on the claim forms

export interface JoinCover {
  name: string;
  schemes: Scheme[];
  premiums: Record<Scheme, number>;
  kycDoc: string | null;
  preparedOn: string;
  /** Cover year the joining premium buys, e.g. "to 31/05/2027". */
  coverTo: string;
  lienNote: boolean;
  /** The joiner's state, for the right Jan Suraksha toll-free number. */
  state?: string | null;
}

export async function fillJoinForm(template: Uint8Array, scheme: Scheme, values: JoinValues, cover?: JoinCover): Promise<Uint8Array> {
  const doc = await PDFDocument.load(template);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const page = pages[JOIN_TABLE_PAGE];
  for (const [id, text] of Object.entries(values) as [JoinFieldId, string][]) {
    if (!text) continue;
    const b = JOIN_BLANKS[scheme][id];
    if (b) {
      if (pages[b.page]) drawLine(pages[b.page], font, text, b.x, JOIN_PAGE_H - b.baseline, b.maxX - b.x, 9);
      continue;
    }
    const c = JOIN_MAP[scheme][id];
    if (c) drawInCell(page, font, text, c);
  }
  doc.setTitle(`${scheme} joining form (pre-filled)`);
  doc.setSubject("Pre-filled with AasraVaani. Check every entry, then sign at the bank.");
  doc.setProducer("AasraVaani");
  doc.setCreator("AasraVaani");
  if (cover) drawCover(doc.insertPage(0, [JOIN_PAGE_W, JOIN_PAGE_H]), font, bold, scheme, cover);
  return doc.save();
}

/** Wraps into the cell, shrinking from 9 pt to 6.5 pt until it fits; truncates only as a last resort. */
export function layoutCell(font: Pick<PDFFont, "widthOfTextAtSize">, text: string, c: Cell): { size: number; lines: string[] } {
  const pad = 3;
  const w = c.x1 - c.x0 - pad * 2;
  const h = c.bottom - c.top - pad;
  for (let size = 9; size >= 6.5; size -= 0.5) {
    const maxLines = Math.max(1, Math.floor(h / (size * 1.12)));
    const lines = wrap(text, font, size, w);
    if (lines.length <= maxLines && lines.every((l) => font.widthOfTextAtSize(l, size) <= w)) return { size, lines };
  }
  const size = 6.5;
  const maxLines = Math.max(1, Math.floor(h / (size * 1.12)));
  const lines = wrap(text, font, size, w).slice(0, maxLines);
  let last = lines[lines.length - 1];
  while (last.length > 1 && font.widthOfTextAtSize(last + "...", size) > w) last = last.slice(0, -1);
  lines[lines.length - 1] = last + "...";
  return { size, lines };
}

function drawInCell(page: PDFPage, font: PDFFont, text: string, c: Cell) {
  const { size, lines } = layoutCell(font, text, c);
  const lh = size * 1.12;
  // Centre the block vertically in the cell, like a hand-filled entry.
  const blockH = lines.length * lh;
  let y = JOIN_PAGE_H - (c.top + (c.bottom - c.top - blockH) / 2) - size * 0.9;
  for (const l of lines) {
    page.drawText(l, { x: c.x0 + 3, y, size, font, color: INK });
    y -= lh;
  }
}

function drawLine(page: PDFPage, font: PDFFont, text: string, x: number, y: number, maxW: number, start: number) {
  let size = start;
  while (size > 6 && font.widthOfTextAtSize(text, size) > maxW) size -= 0.5;
  page.drawText(text, { x, y, size, font, color: INK });
}

function wrap(text: string, font: Pick<PDFFont, "widthOfTextAtSize">, size: number, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && font.widthOfTextAtSize(next, size) > maxW) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

function drawCover(page: PDFPage, font: PDFFont, bold: PDFFont, scheme: Scheme, c: JoinCover) {
  const L = 56;
  let y = 740;
  const line = (text: string, opts: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; x?: number } = {}) => {
    const size = opts.size ?? 10.5;
    const f = opts.f ?? font;
    const x = opts.x ?? L;
    for (const chunk of wrap(pdfSafe(text), f, size, JOIN_PAGE_W - x - 56)) {
      page.drawText(chunk, { x, y, size, font: f, color: opts.color ?? rgb(0.1, 0.1, 0.1) });
      y -= size * 1.45;
    }
  };
  const info = SCHEME_INFO[scheme];
  page.drawRectangle({ x: 0, y: 762, width: JOIN_PAGE_W, height: 30, color: rgb(0.08, 0.14, 0.18) });
  page.drawText("AasraVaani  |  Joining form", { x: L, y: 772, size: 12, font: bold, color: rgb(0.93, 0.95, 0.93) });

  line(`${scheme} for ${c.name || "the account holder"}`, { size: 17, f: bold });
  line(
    scheme === "PMSBY"
      ? `Accident cover of Rs 2 lakh (death or total disability), Rs 1 lakh for partial disability. Premium ${rupees(c.premiums.PMSBY)} a year.`
      : `Life cover of Rs 2 lakh for death from any cause. Premium this year ${rupees(c.premiums.PMJJBY)} (joining-month rate), then Rs 436 every year.`,
    { size: 11 },
  );
  line(`Prepared on ${c.preparedOn}. The next pages are the official consent-cum-declaration form from jansuraksha.gov.in, pre-filled in blue.`, {
    size: 9.5,
    color: rgb(0.35, 0.35, 0.35),
  });
  y -= 12;
  line("At the bank or Bank Mitra", { size: 13, f: bold });
  const steps = [
    `Read every blue entry. Correct anything wrong by hand.`,
    `Sign under the declaration on the details page and write the date. Aasra never signs for you.`,
    c.kycDoc ? `Carry your ${c.kycDoc} and a photocopy. The form says you enclose a copy of it.` : `Carry one ID (Aadhaar, voter ID, MGNREGA job card, driving licence, PAN or passport) and a photocopy.`,
    `Keep at least ${rupees(c.schemes.reduce((s, k) => s + c.premiums[k], 0))} in the account so the premium can be debited.`,
    `Ask the bank to sign and seal the last page, the acknowledgement slip cum certificate of insurance. Keep it with your passbook.`,
  ];
  steps.forEach((s, i) => line(`${i + 1}. ${s}`, { size: 10.5 }));
  y -= 10;
  line("What the rules say", { size: 13, f: bold });
  line(`Cover runs from the date the premium is debited to 31 May (${c.coverTo}). It renews by auto-debit between 25 May and 1 June every year.`, { size: 10 });
  if (scheme === "PMJJBY" && c.lienNote) {
    line("For the first 30 days after joining, only death by accident is covered (PMJJBY lien clause).", { size: 10 });
  }
  line(`Entry age ${info.entryAge[0]} to ${info.entryAge[1]}. Cover ends at age ${info.coverEndsAtAge}.`, { size: 10 });
  line("Join through one account only. Joining twice does not double the cover, and the extra premium is liable to be forfeited.", { size: 10 });
  y -= 10;
  line("Left blank on purpose: KYC ID number, PAN, Aadhaar number, e-mail, date and signature. Write these at the bank if they ask.", {
    size: 9,
    color: rgb(0.42, 0.13, 0.13),
  });
  drawFooter(page, font, [...tollFreePrinted(c.state), "AasraVaani is a helper, not the bank or the insurer. The bank enrols you."], L);
}
