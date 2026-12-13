import { describe, expect, it } from "vitest";
import { personaById } from "./demo";
import { currentAssessment, start, turn, withPassbook, type TurnResult } from "./dialogue";
import { buildBrief, briefSpeech, type Brief } from "./brief";

const today = "2026-11-28";

function play(id: string): TurnResult {
  const p = personaById(id)!;
  let r = start(p.lang);
  for (const line of p.lines) r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
  return r;
}

function brief(id: string): Brief | null {
  const r = play(id);
  return buildBrief(r.state, currentAssessment(r.state, today));
}

const all = (b: Brief) => b.sections.map((s) => s.text).join(" ");

describe("the one-minute bank brief", () => {
  it("after the counter: other money to ask about, then where to go if the answer is no, then the close", () => {
    const b = brief("anand")!;
    const ids = b.sections.map((x) => x.id);
    expect(ids.slice(-4)).toEqual(["counter", "also_ask", "if_refused", "close"]);
    // Illness: the RuPay card's accident cover is not named; the account balance and EDLI are.
    expect(b.alsoAsk).toHaveLength(2);
    expect(b.alsoAsk[0]).toMatch(/own account is a separate claim/);
    expect(b.alsoAsk[1]).toMatch(/PF office \(EPFO\).*at least 2\.5 lakh rupees/);
    expect(b.alsoAsk.join(" ")).not.toMatch(/RuPay/);
    expect(b.ifRefused).toMatch(/does not reply in 30 days, you can complain to the RBI Ombudsman/);
    expect(b.ifRefused).toMatch(/Insurance Ombudsman, within a year/);
    // Sunita's husband died in a road accident: the card's accident cover is worth asking about.
    expect(brief("sunita")!.alsoAsk.join(" ")).toMatch(/RuPay/);
  });

  it("carries an address proof photocopy, and asks for any extra paper to be written down (MicroSave 2017)", () => {
    const b = brief("anand")!;
    expect(b.bag[b.bag.length - 1]).toBe("a photocopy of your address proof, like a ration card or voter ID, in case they ask");
    expect(b.notNeeded.join(" ")).toMatch(/Aadhaar number on the form is optional.*ask them to write down which one/);
  });

  it("Sunita: branch, both schemes, the May debit, the bag, and the missing post-mortem", () => {
    const b = brief("sunita")!;
    expect(b.schemes).toEqual(["PMSBY", "PMJJBY"]);
    expect(b.amount).toBe(400_000);
    expect(b.last4).toBe("9563");
    expect(b.debits.map((d) => [d.scheme, d.date, d.amount])).toEqual([
      ["PMSBY", "2026-05-26", 20],
      ["PMJJBY", "2026-05-26", 436],
    ]);
    const text = all(b);
    expect(text).toContain("उत्तर बिहार ग्रामीण बैंक, Mohanpur शाखा");
    expect(text).toContain("26 मई 2026 को 20 रुपये और 436 रुपये");
    expect(b.bag.join(" ")).toMatch(/मृत्यु प्रमाण पत्र.*FIR/);
    // The post-mortem she does not have yet is in "missing", not in the bag as well.
    expect(b.bag.join(" ")).not.toContain("पोस्टमार्टम");
    // Missing paper: go anyway and ask; never "wait at home".
    expect(b.missing).toMatch(/घर पर इंतज़ार मत कीजिए/);
    expect(b.counter.join(" ")).toMatch(/आज जमा करके वह बाद में दे सकते हैं\?/);
    expect(b.footnote).toBeNull();
    expect(b.late).toBeNull();
  });

  it("Lakshmi: snakebite takes the footnote route, and the late note says 'preferably'", () => {
    const b = brief("lakshmi")!;
    expect(b.footnote).toEqual({ scheme: "PMSBY", ref: "6(3)" });
    expect(b.notNeeded.join(" ")).toMatch(/FIR, பிரேத பரிசோதனை அறிக்கை தேவையில்லை/);
    expect(b.bag.join(" ")).toContain("மருத்துவமனை பதிவு");
    expect(b.bag.join(" ")).not.toContain("FIR");
    expect(b.late).toMatch(/முடிந்தவரை 30 நாட்களுக்குள்/);
    expect(b.missing).toBeNull();
    expect(b.counter.some((c) => c.includes("6(3)"))).toBe(true);
  });

  it("Anand: one scheme, one proof of death, no accident papers", () => {
    const b = brief("anand")!;
    expect(b.schemes).toEqual(["PMJJBY"]);
    expect(b.amount).toBe(200_000);
    expect(b.debits).toHaveLength(1);
    expect(b.debits[0]).toMatchObject({ scheme: "PMJJBY", date: "2026-05-29", amount: 436 });
    expect(b.notNeeded.join(" ")).toContain("needs no FIR or post-mortem");
    expect(b.bag.join(" ")).not.toMatch(/FIR|post-mortem/);
    expect(b.bag[0]).toBe("the printed form, not yet signed");
  });

  it("Rekha: the missed premium, what the passbook showed that day, and the questions page", () => {
    const b = brief("rekha")!;
    expect(b.schemes).toEqual(["PMSBY", "PMJJBY"]);
    // No scheme shows this year's premium, so the brief names no figure (as the verdict did not).
    expect(b.amount).toBeNull();
    expect(b.sections.find((x) => x.id === "claim")!.text).not.toMatch(/लाख|तक/);
    // The 2024 debit is an earlier year's cover: never shown as this year's.
    expect(b.debits).toEqual([]);
    expect(b.missed.map((m) => [m.scheme, m.returnedOn, m.balance, m.premium, m.enough])).toEqual([
      ["PMSBY", "2026-05-26", 96, 20, true],
      ["PMJJBY", "2026-05-26", 96, 436, false],
    ]);
    const premium = b.sections.find((x) => x.id === "premium")!.text;
    expect(premium).toBe(b.missedNote);
    expect(premium).toMatch(/96 रुपये/);
    expect(premium).toMatch(/दूसरे पन्ने/);
    expect(premium).not.toMatch(/2024/);
    expect(b.counter[0]).toMatch(/इस साल का प्रीमियम खाते से नहीं कटा। कृपया लिखकर बताइए/);
    expect(b.counter[0]).toMatch(/हरि प्रसाद यादव जी को इसकी ख़बर/);
  });

  it("one scheme paid, one missed: the debit is shown and the missed one is still named", () => {
    const r = play("sunita");
    const a = currentAssessment(r.state, today);
    // Make Jeevan Jyoti's renewal look missed while Suraksha's stands.
    const j = a.decisions.find((d) => d.scheme === "PMJJBY")!;
    const missed = { ...j, verdict: "premium_missed" as const, cover: { ...j.cover!, status: "lapsed" as const, missed: { returned: null, insufficient: false, balance: 900, premium: 436, enough: true, window: { from: "2026-05-25", to: "2026-06-01" } } } };
    const b = buildBrief(r.state, { ...a, decisions: a.decisions.map((d) => (d.scheme === "PMJJBY" ? missed : d)) })!;
    expect(b.amount).toBe(400_000);
    expect(b.debits.map((d) => d.scheme)).toEqual(["PMSBY"]);
    expect(b.missedNote).toMatch(/900 रुपये/);
    expect(all(b)).toContain(b.missedNote!);
  });

  it("is honest: asks politely for a dated acknowledgement, says the bank decides, never promises a free form", () => {
    for (const id of ["sunita", "lakshmi", "anand", "rekha"]) {
      const b = brief(id)!;
      expect(b.counter[b.counter.length - 1]).toMatch(/पावती|acknowledgement|ஒப்புகை/);
      expect(b.close).toMatch(/बैंक का फ़ैसला नहीं|not the bank's decision|வங்கியின் முடிவு அல்ல/);
      expect(all(b)).not.toMatch(/free|मुफ़्त|निःशुल्क|இலவச/i);
      // The bank fills Part 3, including the nominee, from its own enrolment records.
      expect(b.nominee).toMatch(/भाग 3|Part 3|பகுதி 3/);
    }
  });

  it("speaks the account's last four digits one by one, and each part fits one voice request", () => {
    const b = brief("anand")!;
    const speech = briefSpeech(b);
    expect(speech.join(" ")).toContain("six five one two");
    expect(speech.join(" ")).not.toMatch(/\b6512\b/);
    for (const id of ["sunita", "lakshmi", "anand", "rekha"]) for (const part of briefSpeech(brief(id)!)) expect(part.length).toBeLessThan(2500);
  });
});
