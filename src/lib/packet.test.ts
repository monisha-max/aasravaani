import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { personaById } from "./demo";
import { currentAssessment, start, turn, withPassbook } from "./dialogue";
import { buildPacket, type Packet } from "./packet";
import { fillOfficialForm, fitted, pageGuide } from "./pdf";
import type { Scheme } from "./types";

const today = "2026-11-28";

function packets(id: string): Record<Scheme, Packet> {
  const p = personaById(id)!;
  let r = start(p.lang);
  for (const line of p.lines) r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
  const a = currentAssessment(r.state, today);
  const make = (s: Scheme) => buildPacket(s, r.state.claim, r.state.passbook, a, today);
  return { PMSBY: make("PMSBY"), PMJJBY: make("PMJJBY") };
}

// PMSBY's form counts from the accident, PMJJBY's from the death; neither scheme's rules set a cut-off.
const THIRTY_DAYS = `The form asks for submission "preferably within 30 days" of the accident. We found no cut-off date in the scheme rules.`;
const THIRTY_DAYS_PMJJBY = `The form asks for submission "preferably within 30 days" of death. We found no cut-off date in the scheme rules.`;

describe("claim packet", () => {
  it("Rekha: a page of questions for the branch, built only from what the passbook shows", () => {
    const { PMSBY, PMJJBY } = packets("rekha");
    const q = PMSBY.cover.questions!;
    expect(q.to).toMatch(/^The Branch Manager, .+, Rosera branch$/);
    expect(q.subject).toMatch(/^PMSBY renewal premium not debited from a\/c \d+$/);
    expect(q.facts.join(" ")).toContain("Last PMSBY premium in the passbook: Rs 20 on 25/05/2024");
    expect(q.facts.join(" ")).toContain("Premium due at the 2026-27 renewal: Rs 20.");
    expect(q.facts.join(" ")).toMatch(/Passbook entry on 26\/05\/2026: ".*INSUF.*"\. Balance shown: Rs 96\./);
    expect(q.questions).toHaveLength(3);
    expect(q.questions[0]).toBe("Why was the PMSBY premium of Rs 20 not debited on 26/05/2026, when the passbook shows a balance of Rs 96?");
    expect(q.questions[2]).toMatch(/through this account or any other\?$/);
    expect(q.from).toBe("Rekha Yadav");
    // Rs 96 was short of Rs 436: the question asks why, but does not claim the money was there.
    expect(PMJJBY.cover.questions!.questions[0]).toBe("Why was the PMJJBY premium of Rs 436 not debited on 26/05/2026?");
    // Facts, not accusation.
    expect(JSON.stringify(q)).not.toMatch(/negligen|fault|liable|deficien/i);
  });

  it("Rekha: the cover sheet never prints the 2024 debit as this year's cover", () => {
    const { PMSBY } = packets("rekha");
    const notes = PMSBY.cover.notes.join(" ");
    expect(notes).not.toMatch(/Cover runs/);
    expect(notes).toMatch(/The last PMSBY premium in the passbook is Rs 20 on 25\/05\/2024\. The 2026-27 premium was not debited\. Ask the questions on page 2/);
    expect(PMSBY.cover.verdictLine).toMatch(/not taken from the account.*its records decide/);
    expect(notes).toContain(THIRTY_DAYS);
    expect(notes).not.toMatch(/reason for the delay/);
  });

  it("Sunita: no questions page; the debit and cover dates; the 30-day note on every packet", () => {
    const { PMSBY } = packets("sunita");
    expect(PMSBY.cover.questions).toBeUndefined();
    const notes = PMSBY.cover.notes.join(" ");
    expect(notes).toMatch(/Premium of Rs 20 was debited on 26\/05\/2026.*Cover runs 01\/06\/2026 to 31\/05\/2027/);
    expect(notes).toContain(THIRTY_DAYS);
    expect(packets("sunita").PMJJBY.cover.notes).toContain(THIRTY_DAYS_PMJJBY);
    expect(notes).not.toMatch(/reason for the delay/);
  });

  it("past 30 days: the same note, and ask the bank to record the reason", () => {
    const { PMSBY } = packets("lakshmi");
    expect(PMSBY.cover.notes.join(" ")).toContain(`${THIRTY_DAYS} Ask the bank to note the reason for the delay.`);
  });

  it("prints the questions as page 2 and the after page next, the official form untouched otherwise", async () => {
    const template = new Uint8Array(readFileSync(join(process.cwd(), "public/forms/pmsby-claim-form.pdf")));
    const original = (await PDFDocument.load(template)).getPageCount();
    const rekha = packets("rekha").PMSBY;
    const withQ = await PDFDocument.load(await fillOfficialForm(template, "PMSBY", rekha.values, rekha.cover));
    expect(withQ.getPageCount()).toBe(original + 3);
    const sunita = packets("sunita").PMSBY;
    const without = await PDFDocument.load(await fillOfficialForm(template, "PMSBY", sunita.values, sunita.cover));
    expect(without.getPageCount()).toBe(original + 2);
  });

  it("the cover says what each following page is, numbered as they are printed", () => {
    expect(pageGuide(packets("rekha").PMSBY.cover)).toBe(
      "Page 2: questions for the branch about the premium. Page 3: what to do after you hand in the form. Then the official claim-cum-discharge form from jansuraksha.gov.in, pre-filled in blue.",
    );
    expect(pageGuide(packets("sunita").PMSBY.cover)).toMatch(/^Page 2: what to do after you hand in the form\. Then the official/);
    expect(pageGuide({})).toMatch(/^The next pages are the official/);
  });

  it("the after page: other money as questions, and both complaint routes with their limits and sources", () => {
    const after = packets("sunita").PMSBY.cover.after!;
    expect(after.otherMoney[0]).toMatch(/^The money in .+'s own account is a separate claim\./);
    expect(after.otherMoney.join(" ")).toMatch(/RuPay card.*1 lakh rupees, or 2 lakh rupees if the account was opened after 28 August 2018/);
    const [bank, insurer] = after.routes;
    expect(bank.steps.join(" ")).toMatch(/no reply within 30 days.*RBI Ombudsman online at cms\.rbi\.org\.in/);
    expect(bank.steps.join(" ")).toMatch(/within 90 days after those 30 days end, or after the bank's last reply, whichever is later/);
    expect(bank.source).toBe("Reserve Bank - Integrated Ombudsman Scheme, 2026, clause 10(1)(e)-(g)");
    expect(insurer.steps.join(" ")).toMatch(/does not reply within one month.*nominee or a legal heir can complain to the Insurance Ombudsman within one year\. Online: cioins\.co\.in/);
    expect(insurer.steps.join(" ")).toMatch(/charges no fee, and may accept a complaint that is late/);
    expect(insurer.source).toBe("Insurance Ombudsman Rules, 2017, rule 14");
    // Neither the RBI scheme's text nor ours says its route is free: only the insurance one is said to be.
    expect(bank.steps.join(" ")).not.toMatch(/free|no fee/i);
    // Anand's mother died of an illness: no accident cover from the card.
    expect(packets("anand").PMJJBY.cover.after!.otherMoney.join(" ")).not.toMatch(/RuPay/);
  });

  it("every cover carries the extra-papers note (MicroSave 2017)", () => {
    for (const id of ["sunita", "rekha", "anand"]) {
      expect(packets(id).PMSBY.cover.notes.join(" ")).toMatch(/papers the form does not list, most often an address proof.*ask them to write down which paper/);
    }
  });
});

describe("printed pages fit above the footer", () => {
  async function blank() {
    const doc = await PDFDocument.create();
    return { page: doc.addPage([595, 842]), font: await doc.embedFont(StandardFonts.Helvetica) };
  }
  const lines = (n: number) => (w: { line: (text: string, opts?: { size?: number }) => void }) => {
    for (let i = 0; i < n; i++) w.line(`Line ${i}`, { size: 10 });
  };
  const FOOTER_TOP = 60;

  it("keeps the type at full size when the body fits", async () => {
    const { page, font } = await blank();
    expect(fitted(page, font, FOOTER_TOP, lines(20)).scale).toBe(1);
  });

  it("steps the type down until a long body ends above the footer", async () => {
    const { page, font } = await blank();
    const r = fitted(page, font, FOOTER_TOP, lines(55));
    expect(r.scale).toBeLessThan(1);
    expect(r.scale).toBeGreaterThan(0.8);
    expect(r.y).toBeGreaterThanOrEqual(FOOTER_TOP + 4);
  });

  it("never prints below 80%, even when the body cannot fit", async () => {
    const { page, font } = await blank();
    expect(fitted(page, font, FOOTER_TOP, lines(90)).scale).toBe(0.8);
  });
});
