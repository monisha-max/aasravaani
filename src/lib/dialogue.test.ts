import { describe, expect, it } from "vitest";
import { PERSONAS, PASSBOOK_RAMESH, personaById } from "./demo";
import { editSlot, start, switchLanguage, turn, withPassbook, type TurnResult } from "./dialogue";
import { formValues } from "./fill";
import { assess } from "./rules";
import { speechText } from "./copy";

const today = "2026-11-28";

function play(id: string, upto?: number): TurnResult {
  const p = personaById(id)!;
  let r = start(p.lang);
  const lines = upto == null ? p.lines : p.lines.slice(0, upto);
  for (const line of lines) {
    r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
  }
  return r;
}

const said = (r: TurnResult) => r.say.map((u) => u.text).join(" ");

describe("demo personas run end to end", () => {
  it("Sunita: road accident, both schemes, FIR + post-mortem, post-mortem still missing", () => {
    const r = play("sunita");
    expect(r.state.step).toBe("done");
    expect(r.state.forms).toEqual(["PMSBY", "PMJJBY"]);
    const c = r.state.claim;
    expect(c).toMatchObject({
      deceasedName: "Ramesh Kumar",
      relation: "wife",
      cause: "road_accident",
      deathDate: "2026-11-20",
      accidentTime: "19:30",
      accidentPlace: "Near Barauni Chowk, NH-31",
      deceasedAccount: "38471029563",
      claimantName: "Sunita Devi",
      mobile: "9876543210",
      payeeIfsc: "UBGB0000417",
      kycDoc: "aadhaar",
    });
    expect(c.docsHave).toEqual(expect.arrayContaining(["death_certificate", "fir"]));
    expect(c.docsHave).not.toContain("postmortem");
    expect(said(r)).toMatch(/पोस्टमार्टम रिपोर्ट बनवाना बाकी/);
    // A missing paper is not a reason to wait at home; the branch decides whether it can come later.
    expect(said(r)).toMatch(/घर पर इंतज़ार मत कीजिए/);
    expect(said(r)).toMatch(/बाद में दे सकते हैं/);
  });

  it("Sunita: one spoken paragraph fills the story, and Aasra says back what it wrote", () => {
    const r = play("sunita", 1);
    expect(r.state.claim).toMatchObject({
      deceasedRole: "husband",
      deceasedName: "Ramesh Kumar",
      deathDate: "2026-11-20",
      cause: "road_accident",
      accidentSameDay: true,
      accidentDate: "2026-11-20",
      accidentTime: "19:30",
      accidentPlace: "Near Barauni Chowk, NH-31",
      deceasedAge: 38,
    });
    expect(r.state.step).toBe("passbook");
    expect(said(r)).toMatch(/मैंने लिख लिया है: रमेश कुमार जी, 20 नवंबर 2026, सड़क दुर्घटना से, शाम साढ़े 7 बजे, बरौनी चौक के पास/);
  });

  it("Sunita: the passbook fills the account and address without asking, then only a few questions remain", () => {
    const p = personaById("sunita")!;
    const r = play("sunita", p.lines.indexOf("<passbook>") + 1);
    expect(r.state.claim).toMatchObject({ deceasedAccount: "38471029563", village: "Mohanpur", district: "Samastipur", state: "Bihar", pin: "848101" });
    expect(r.state.confirm).toBeNull();
    expect(r.state.step).toBe("claimantRole");
    expect(said(r)).toMatch(/उत्तर बिहार ग्रामीण बैंक, Mohanpur शाखा जाइए/);
    // Everything after the passbook: role, name+age, mobile (+yes), account (+yes), papers.
    expect(p.lines.length - p.lines.indexOf("<passbook>") - 1).toBeLessThanOrEqual(7);
  });

  it("Sunita: 'my account is at the same branch' takes the bank and IFSC from the passbook, but still reads her digits back", () => {
    const p = personaById("sunita")!;
    const at = p.lines.findIndex((l) => l.startsWith("मेरा खाता भी वहीं"));
    const r = play("sunita", at + 1);
    expect(r.state.claim.payeeBank).toBe("Uttar Bihar Gramin Bank");
    expect(r.state.claim.payeeIfsc).toBe("UBGB0000417");
    expect(r.state.confirm).toEqual({ slot: "payeeAccount", value: "62201983745" });
    expect(r.say.some((u) => u.speech.includes("छह दो दो शून्य"))).toBe(true);
  });

  it("Sunita: the verdict names the debit, the cover window and Rs 4 lakh", () => {
    const p = personaById("sunita")!;
    const idx = p.lines.indexOf("<passbook>");
    const r = play("sunita", idx + 1);
    const ev = r.events.find((e) => e.type === "verdict");
    expect(ev && ev.type === "verdict" && ev.assessment.totalLikely).toBe(400000);
    expect(said(r)).toMatch(/26 मई 2026/);
    expect(said(r)).toMatch(/4 लाख/);
  });

  it("Lakshmi (Tamil): snakebite takes the hospital-record route, late filing is only a note", () => {
    const r = play("lakshmi");
    expect(r.state.step).toBe("done");
    expect(r.state.claim.cause).toBe("snakebite");
    expect(r.state.claim.claimantName).toBe("Lakshmi");
    expect(r.state.claim.payeeIfsc).toBe("IDIB000T072");
    expect(r.state.claim.kycDoc).toBe("aadhaar");
    const a = assess({ claim: r.state.claim, passbook: r.state.passbook }, today);
    expect(formValues("PMSBY", r.state.claim, r.state.passbook, a, today).proofDoc).toMatch(/Hospital record/);
  });

  it("Lakshmi: the 'preferably within 30 days' note is spoken once, not again at the end", () => {
    const p = PERSONAS.find((x) => x.id === "lakshmi")!;
    let r = start(p.lang);
    let notes = 0;
    for (const line of p.lines) {
      r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
      notes += r.say.filter((u) => u.text.includes("30")).length;
    }
    expect(notes).toBe(1);
  });

  it("Rekha: lapsed cover, honest 'do not travel', ends without preparing forms", () => {
    const r = play("rekha");
    expect(r.state.step).toBe("ended");
    expect(r.state.forms).toEqual([]);
    const p = personaById("rekha")!;
    const atVerdict = play("rekha", p.lines.indexOf("<passbook>") + 1);
    expect(said(atVerdict)).toMatch(/बैंक का चक्कर मत लगाइए/);
    expect(said(atVerdict)).toMatch(/25 मई 2024/);
    expect(said(atVerdict)).toMatch(/पैसे कम होने से/);
    expect(said(atVerdict)).toMatch(/2025 और 2026/);
    expect(said(atVerdict)).toMatch(/बस का किराया/);
    expect(said(atVerdict)).toMatch(/1800 180 1111/);
    expect(said(atVerdict)).toMatch(/किसी और खाते/);
    // The verdict comes straight after the story and the passbook: no other questions first.
    expect(p.lines.indexOf("<passbook>")).toBe(1);
    expect(atVerdict.state.step).toBe("continueAnyway");
  });

  it("Rekha: saying yes to 'prepare anyway' continues with both forms", () => {
    const p = personaById("rekha")!;
    const atVerdict = play("rekha", p.lines.indexOf("<passbook>") + 1);
    const r = turn(atVerdict.state, "हाँ, तैयार कर दीजिए", { today });
    expect(r.state.forms).toEqual(["PMSBY", "PMJJBY"]);
    expect(r.state.step).toBe("accidentPlace");
  });

  it("Anand (English): illness, PMJJBY only, discharge summary is the proof", () => {
    const r = play("anand");
    expect(r.state.step).toBe("done");
    expect(r.state.forms).toEqual(["PMJJBY"]);
    expect(r.state.claim.claimantAge).toBe(28);
    expect(r.state.claim.payeeIfsc).toBe("CNRB0002216");
    expect(r.state.claim.causeText).toBe("Illness (heart attack)");
    expect(r.state.claim.kycDoc).toBe("pan");
    expect(r.state.claim.accidentTime).toBeNull();
  });
});

describe("conversation behaviour", () => {
  const atClaimantRole = () => play("sunita", personaById("sunita")!.lines.indexOf("<passbook>") + 1);
  const opening = () => turn(start("hi").state, "मेरे पति रमेश कुमार का 20 नवंबर को सड़क दुर्घटना में देहांत हो गया", { today });

  it("takes several facts from one sentence", () => {
    const r = opening();
    expect(r.state.claim).toMatchObject({ deceasedRole: "husband", deceasedName: "Ramesh Kumar", deathDate: "2026-11-20", cause: "road_accident" });
    expect(r.state.step).toBe("accidentWhen");
  });

  it("does not take a verb for a name when no name is given", () => {
    const r = turn(start("hi").state, "मेरे पति का देहांत हो गया", { today });
    expect(r.state.claim.deceasedName).toBeNull();
    expect(r.state.step).toBe("name");
  });

  it("answers a question mid-form, then repeats the pending question", () => {
    const r = turn(opening().state, "कितना पैसा मिलेगा?", { today });
    expect(r.events.some((e) => e.type === "faq" && e.id === "how_much")).toBe(true);
    expect(r.state.step).toBe("accidentWhen");
    expect(said(r)).toMatch(/2 लाख/);
  });

  it("reads digits back and accepts a correction in the same breath", () => {
    let r = withPassbook(turn(turn(opening().state, "उसी दिन शाम सात बजे", { today }).state, "अड़तीस साल", { today }).state, { ...PASSBOOK_RAMESH, address: null, accountNumber: null }, { today });
    // Nothing came off this passbook, so Aasra must not say it filled the account and address.
    expect(said(r)).not.toMatch(/पासबुक से खाता नंबर और पता/);
    r = turn(r.state, "बरौनी चौक", { today });
    r = turn(r.state, "गाँव मोहनपुर, ज़िला समस्तीपुर, बिहार", { today });
    expect(r.state.step).toBe("pin");
    r = turn(r.state, "आठ चार आठ एक शून्य एक", { today });
    expect(r.state.confirm).toEqual({ slot: "pin", value: "848101" });
    expect(r.expect).toBe("yesno");
    expect(r.say.some((u) => u.speech.includes("आठ चार आठ"))).toBe(true); // read back digit by digit
    r = turn(r.state, "नहीं, आठ चार आठ एक शून्य दो", { today });
    expect(r.state.confirm?.value).toBe("848102");
    r = turn(r.state, "हाँ", { today });
    expect(r.state.claim.pin).toBe("848102");
    expect(r.state.step).toBe("deceasedAccount");
  });

  it("speaks long digit runs one digit at a time", () => {
    expect(speechText("हेल्पलाइन 1800 180 1111 पर", "hi")).toContain("एक आठ शून्य शून्य, एक आठ शून्य, एक एक एक एक");
    expect(speechText("on 26 May 2026", "en")).toBe("on 26 May 2026");
  });

  it("never loops forever: skips a line the bank can fill after repeated misses", () => {
    let r = opening();
    r = turn(r.state, "उसी दिन", { today });
    expect(r.state.step).toBe("accidentTime");
    r = turn(r.state, "अरे", { today });
    r = turn(r.state, "अरे", { today });
    r = turn(r.state, "अरे", { today });
    expect(r.state.skipped).toContain("accidentTime");
    expect(r.state.step).toBe("age");
  });

  it("without a passbook, still prepares the forms and says which scheme the rules exclude", () => {
    let r = turn(start("en").state, "My father Raju died of fever on 10 November", { today });
    r = turn(r.state, "forty five", { today });
    expect(r.state.step).toBe("passbook");
    r = turn(r.state, "no, we don't have the passbook", { today });
    expect(r.state.passbookStatus).toBe("declined");
    expect(r.state.forms).toEqual(["PMJJBY"]);
    expect(said(r)).toMatch(/Suraksha Bima pays only for accidental death/);
  });

  it("legal heir path when the nominee died earlier", () => {
    let r = atClaimantRole();
    expect(r.state.step).toBe("claimantRole");
    r = turn(r.state, "नॉमिनी मेरी सास थीं, वो पहले ही गुज़र गईं", { today });
    expect(r.state.claim.claimantRole).toBe("legal_heir");
    expect(r.state.claim.nomineePredeceased).toBe(true);
    expect(said(r)).toMatch(/वारिस प्रमाण पत्र/);
  });

  it("minor nominee: the claimant signs as appointee", () => {
    let r = atClaimantRole();
    r = turn(r.state, "नॉमिनी मेरा बेटा है, वो नाबालिग है", { today });
    expect(r.state.claim.claimantRole).toBe("appointee");
    expect(r.state.step).toBe("minorNominee");
    r = turn(r.state, "उसका नाम राहुल कुमार है, बारह साल", { today });
    expect(r.state.claim.minorNomineeName).toBe("Rahul Kumar");
    expect(r.state.claim.minorNomineeAge).toBe(12);
  });

  it("switching language re-asks the current question in the new language", () => {
    const r = switchLanguage(opening().state, "en", { today });
    expect(r.state.lang).toBe("en");
    expect(said(r)).toMatch(/On what day, and around what time/);
  });

  it("a typed correction re-runs the rules", () => {
    const p = personaById("sunita")!;
    const r = play("sunita", p.lines.indexOf("<passbook>") + 1);
    const s = editSlot(r.state, "cause", "illness", today);
    expect(s.forms).toEqual(["PMJJBY"]);
  });

  it("biases the recogniser toward the expected answer", () => {
    const r = opening();
    expect(r.keyterms.length).toBeGreaterThan(0);
    expect(r.keyterms.length).toBeLessThanOrEqual(50);
    expect(r.keyterms.every((k) => k.length <= 64)).toBe(true);
    expect(r.keyterms).toContain("Ramesh Kumar");
  });

  it("prefers a language-model hint for free text, but validates it", () => {
    const r = turn(start("hi").state, "मेरे पति", { today, hints: { deceasedName: "Ramesh Kumar", deathDate: "2027-01-01" as string } });
    expect(r.state.claim.deceasedName).toBe("Ramesh Kumar");
    expect(r.state.claim.deathDate).toBeNull(); // a future date is rejected whatever its source
  });
});
