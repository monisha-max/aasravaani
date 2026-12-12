import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { personaById } from "./demo";
import { currentAssessment, start, turn, withPassbook } from "./dialogue";
import { buildPacket, type Packet } from "./packet";
import { fillOfficialForm } from "./pdf";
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

  it("prints the questions as page 2 of the official form, untouched otherwise", async () => {
    const template = new Uint8Array(readFileSync(join(process.cwd(), "public/forms/pmsby-claim-form.pdf")));
    const original = (await PDFDocument.load(template)).getPageCount();
    const rekha = packets("rekha").PMSBY;
    const withQ = await PDFDocument.load(await fillOfficialForm(template, "PMSBY", rekha.values, rekha.cover));
    expect(withQ.getPageCount()).toBe(original + 2);
    const sunita = packets("sunita").PMSBY;
    const without = await PDFDocument.load(await fillOfficialForm(template, "PMSBY", sunita.values, sunita.cover));
    expect(without.getPageCount()).toBe(original + 1);
  });
});
