/**
 * Off-script lines: how people actually talk when nobody has rehearsed them. Each one here once broke
 * the flow (a wrong name, a lost date, "I did not understand" to a hello), or is the kind of thing a
 * mentor says when trying the app cold. Kept as tests so they stay fixed.
 */
import { describe, expect, it } from "vitest";
import { PASSBOOK_RAMESH, personaById } from "./demo";
import { start, turn, withPassbook, type TurnResult } from "./dialogue";
import { asksLater, courtesy, parseAccidentNature, parseAge, parseSelfAge } from "./nlu";
import type { Lang } from "./types";
import { tallyLine } from "./ui-copy";

const today = "2026-11-28";

/** A persona's scripted conversation, stopped after `n` lines. */
function after(id: string, n: number): TurnResult {
  const p = personaById(id)!;
  let r = start(p.lang);
  for (const line of p.lines.slice(0, n)) r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
  return r;
}

/** Plays lines from a fresh start, or from `r`. */
function talk(from: Lang | TurnResult, ...lines: string[]): TurnResult {
  let r = typeof from === "string" ? start(from) : from;
  for (const line of lines) r = turn(r.state, line, { today });
  return r;
}

const said = (r: TurnResult) => r.say.map((u) => u.text).join(" ");
const faqs = (r: TurnResult) => r.events.filter((e) => e.type === "faq").map((e) => ("id" in e ? e.id : ""));

describe("openings told in people's own words", () => {
  it("Hindi, with no name in it, does not invent one", () => {
    const r = talk("hi", "मेरे पति रोज़ की तरह काम पर गए थे, शाम को खबर आई कि ट्रक ने टक्कर मार दी, उसी रात चले गए, बीस नवंबर की बात है");
    expect(r.state.claim).toMatchObject({ deceasedRole: "husband", cause: "road_accident", deathDate: "2026-11-20", accidentNature: "Road accident involving a truck" });
    expect(r.state.claim.deceasedName).toBeFalsy();
    expect(r.state.step).toBe("name");
  });

  it("snakebite, hospital, no name", () => {
    const r = talk("hi", "मेरी माँ को सांप ने काट लिया था, अस्पताल ले गए पर बचा नहीं पाए");
    expect(r.state.claim).toMatchObject({ deceasedRole: "mother", cause: "snakebite" });
    expect(r.state.claim.deceasedName).toBeFalsy();
  });

  it("Hinglish and Hindi typed in Latin letters", () => {
    expect(talk("hi", "मेरे हस्बैंड का एक्सीडेंट हो गया").state.claim).toMatchObject({ deceasedRole: "husband", cause: "other_accident" });
    expect(talk("hi", "mere pati ka accident ho gaya 12 november ko").state.claim).toMatchObject({ deceasedRole: "husband", deathDate: "2026-11-12" });
    expect(talk("hi", "papa ki death ho gayi, heart attack tha").state.claim).toMatchObject({ deceasedRole: "father", causeText: "Illness (heart attack)" });
  });

  it("a vague time is not taken as a date", () => {
    const r = talk("hi", "मेरे husband की death हो गई last week, accident में");
    expect(r.state.claim.deathDate).toBeFalsy();
    expect(r.state.claim.cause).toBe("other_accident");
  });

  it("'yesterday night', a self-correction, old age, dengue last month", () => {
    expect(talk("hi", "मेरे पति का कल रात हार्ट फेल हो गया").state.claim).toMatchObject({ cause: "illness", deathDate: "2026-11-27" });
    expect(talk("hi", "पति नहीं, मेरे बेटे की मौत हुई है, डूब गया था नदी में").state.claim).toMatchObject({ deceasedRole: "son", cause: "drowning" });
    expect(talk("hi", "हमारे ससुर जी का स्वर्गवास हो गया, बुढ़ापे की वजह से").state.claim).toMatchObject({
      deceasedRole: "father_in_law",
      causeText: "Natural death (old age)",
    });
    expect(talk("hi", "मेरी मम्मी को डेंगू हो गया था, पिछले महीने की पंद्रह तारीख को गुज़र गईं").state.claim).toMatchObject({
      deceasedRole: "mother",
      causeText: "Illness (dengue)",
      deathDate: "2026-10-15",
    });
  });

  it("an age said without the word for years", () => {
    expect(talk("hi", "मेरे पति सड़क दुर्घटना में गुज़र गए, पचास के थे").state.claim.deceasedAge).toBe(50);
    const r = talk("en", "my father, he had a stroke, he was 62, it was on the twenty first of november");
    expect(r.state.claim).toMatchObject({ causeText: "Illness (stroke)", deceasedAge: 62, deathDate: "2026-11-21" });
  });

  it("English: names inside the story, ordinals, 'my late husband'", () => {
    expect(talk("en", "I lost my wife Priya to dengue last month").state).toMatchObject({
      step: "deathDate",
      claim: { deceasedRole: "wife", deceasedName: "Priya", causeText: "Illness (dengue)" },
    });
    expect(talk("en", "my dad passed away on the 3rd of november in a road accident").state.claim).toMatchObject({ deathDate: "2026-11-03", cause: "road_accident" });
    expect(talk("en", "My brother Raju was killed when a tractor overturned on him on 10/11/2026").state.claim).toMatchObject({
      deceasedName: "Raju",
      accidentNature: "Road accident involving a tractor",
    });
    const late = talk("en", "my late husband Ravi died on 20 November, he had a fever");
    expect(faqs(late)).toEqual([]);
    expect(late.state.claim).toMatchObject({ deceasedRole: "husband", deceasedName: "Ravi", deathDate: "2026-11-20" });
  });

  it("'near the bus stand' is a place, not a bus that hit him", () => {
    const r = talk("en", "myself Sunita, my husband expired on twentieth November, bike accident near the bus stand");
    expect(r.state.claim).toMatchObject({ deathDate: "2026-11-20", accidentNature: "Road accident involving a motorcycle" });
    expect(r.state.claim.deceasedName).toBeFalsy();
    expect(r.state.claim.accidentPlace).toMatch(/bus stand/i);
  });

  it("Tamil: loanwords, word endings, a name in the story", () => {
    expect(talk("ta", "என் ஹஸ்பண்ட் ஆக்சிடென்ட்ல இறந்துட்டார், நவம்பர் பத்து").state.claim).toMatchObject({
      deceasedRole: "husband",
      cause: "other_accident",
      deathDate: "2026-11-10",
    });
    expect(talk("ta", "என் கணவர் ராஜா மாரடைப்பால் நவம்பர் இருபதாம் தேதி இறந்தார்").state.claim).toMatchObject({
      deceasedName: "Raja",
      causeText: "Illness (heart attack)",
      deathDate: "2026-11-20",
    });
    const r = talk("ta", "என் அப்பா போன வாரம் இறந்துட்டார்");
    expect(r.state.claim.deceasedRole).toBe("father");
    expect(r.state.claim.deathDate).toBeFalsy();
    expect(r.state.claim.deceasedName).toBeFalsy();
  });
});

describe("hello, thank you, wait", () => {
  it("a greeting gets one back, and the question again, without counting as a miss", () => {
    const r = talk("hi", "नमस्ते");
    expect(said(r)).toMatch(/^नमस्ते जी।/);
    expect(said(r)).toContain("किसका देहांत");
    expect(r.state.retries).toBe(0);
    expect(said(talk("en", "hello?"))).toMatch(/^Hello\./);
    expect(said(talk("ta", "வணக்கம்"))).toMatch(/^வணக்கம்\./);
  });

  it("'नमस्ते दीदी' greets Aasra; it does not say a sister died", () => {
    const r = talk("hi", "नमस्ते दीदी");
    expect(r.state.claim.deceasedRole).toBeFalsy();
    expect(r.state.step).toBe("who");
  });

  it("a greeting with the story is the story", () => {
    expect(talk("hi", "नमस्ते, मेरे पति नहीं रहे").state.claim.deceasedRole).toBe("husband");
  });

  it("thanks mid-way, and after the form is done", () => {
    const r = talk(after("sunita", 4), "धन्यवाद जी");
    expect(r.state.step).toBe("mobile");
    expect(said(r)).toMatch(/^जी, कोई बात नहीं।/);
    expect(r.state.retries).toBe(0);
    const done = talk(after("anand", 99), "thank you so much");
    expect(done.state.step).toBe("done");
    expect(said(done)).toMatch(/^You are welcome\. Your form is ready/);
  });

  it("'stop', 'रुकिए जी', 'can I do this later' wait where they are", () => {
    for (const [id, line] of [["anand", "stop"], ["sunita", "रुकिए जी"], ["anand", "can I do this later"], ["anand", "I can't do this right now"]]) {
      const before = after(id, 4);
      const r = talk(before, line);
      expect(r.state.step).toBe(before.state.step);
      expect(said(r)).toMatch(/no hurry|कोई जल्दी नहीं/);
    }
  });

  it("'later' inside a story is part of the story", () => {
    expect(talk("hi", "मेरे पति दो दिन बाद अस्पताल में गुज़र गए").state.claim.deceasedRole).toBe("husband");
    expect(asksLater("stop the car")).toBe(false);
  });

  it("'क्या?' and 'फिर से बोलिए' repeat the question", () => {
    for (const line of ["क्या?", "sorry?", "फिर से बोलिए"]) {
      const r = talk(after("sunita", 4), line);
      expect(r.state.step).toBe("mobile");
      expect(r.state.retries).toBe(0);
      expect(said(r)).toContain("मोबाइल नंबर");
    }
  });
});

describe("questions asked off-script", () => {
  it("is it free, what is this scheme, who are you", () => {
    expect(faqs(talk("hi", "ये फ्री है क्या?"))).toEqual(["cost"]);
    expect(faqs(talk("hi", "पीएमएसबीवाई क्या है"))).toEqual(["what_is"]);
    expect(faqs(talk("en", "who are you"))).toEqual(["who_are_you"]);
    expect(faqs(talk(after("sunita", 4), "कोई पैसा तो नहीं देना पड़ेगा?"))).toEqual(["cost"]);
    expect(faqs(talk(after("anand", 4), "do I need to pay anything"))).toEqual(["cost"]);
  });

  it("the answer never states a payout date", () => {
    expect(said(talk(after("anand", 4), "how long will it take"))).not.toMatch(/\d+\s*(days|weeks)/);
  });
});

describe("answers said loosely", () => {
  it("'haan ji', 'हाँ, कोई बात नहीं', 'नॉमिनी तो मैं ही हूँ जी' all mean nominee", () => {
    for (const line of ["haan ji", "हाँ, कोई बात नहीं", "नॉमिनी तो मैं ही हूँ जी"]) {
      expect(talk(after("sunita", 2), line).state.claim.claimantRole).toBe("nominee");
    }
  });

  it("names said the way people introduce themselves, and no name from filler", () => {
    expect(talk(after("sunita", 3), "मैं सुनीता देवी बोल रही हूँ").state.claim.claimantName).toBe("Sunita Devi");
    expect(talk(after("anand", 3), "myself Anand Rao").state.claim.claimantName).toBe("Anand Rao");
    const r = talk(after("anand", 3), "This is Anand speaking, I am 28");
    expect(r.state.claim).toMatchObject({ claimantName: "Anand", claimantAge: 28 });
    expect(talk(after("sunita", 3), "हाँ, कोई बात नहीं").state.claim.claimantName).toBeFalsy();
  });

  it("mobile numbers: +91, 'double zero', Devanagari digits", () => {
    expect(talk(after("sunita", 4), "+91 98765 43210").state.confirm?.value).toBe("9876543210");
    expect(talk(after("sunita", 4), "नौ आठ सात छह पाँच चार तीन दो डबल ज़ीरो").state.confirm?.value).toBe("9876543200");
    expect(talk(after("sunita", 4), "९८७६५४३२१०").state.confirm?.value).toBe("9876543210");
  });

  it("documents: 'सब कुछ है' and 'अभी कुछ नहीं है'", () => {
    expect(talk(after("sunita", 8), "सब कुछ है").state.claim.docsHave).toEqual(["death_certificate", "fir", "postmortem"]);
    expect(talk(after("sunita", 8), "अभी कुछ नहीं है").state.claim.docsHave).toEqual([]);
  });

  it("dates by day only: read back with the month, so a wrong month is caught", () => {
    const hi = talk("hi", "मेरे पति नहीं रहे", "उनका नाम था रमेश कुमार", "बीस तारीख को");
    expect(hi.state.claim.deathDate).toBe("2026-11-20");
    expect(said(hi)).toMatch(/^20 नवंबर 2026, लिख लिया।/);
    expect(talk("en", "my husband", "Ravi", "the 20th").state.claim.deathDate).toBe("2026-11-20");
    expect(talk("ta", "என் கணவர்", "அவர் பெயர் முருகன்", "இருபதாம் தேதி").state.claim.deathDate).toBe("2026-11-20");
    // Later in the month than today: last month.
    expect(talk("en", "my husband", "Ravi", "the 30th").state.claim.deathDate).toBe("2026-10-30");
  });

  it("'last week' asks for the exact date, once, and does not guess", () => {
    const r = talk("hi", "मेरे पति नहीं रहे", "उनका नाम था रमेश कुमार", "पिछले हफ़्ते");
    expect(r.state.step).toBe("deathDate");
    expect(r.state.claim.deathDate).toBeFalsy();
    expect(said(r)).toContain("मृत्यु प्रमाण पत्र");
  });
});

describe("corrections said while another question is open", () => {
  it("the name", () => {
    const r = talk(after("sunita", 1), "नहीं, नाम रमेश नहीं, सुरेश कुमार है");
    expect(r.state.claim.deceasedName).toBe("Suresh Kumar");
    expect(r.state.step).toBe("passbook");
    expect(said(r)).toMatch(/^ठीक है, नाम बदल दिया: सुरेश कुमार जी।/);
  });

  it("the date and the age, before the verdict", () => {
    expect(talk(after("sunita", 1), "तारीख गलत है, इक्कीस नवंबर थी").state.claim.deathDate).toBe("2026-11-21");
    const r = talk(after("sunita", 1), "उम्र गलत लिखी है, वो बावन साल के थे");
    expect(r.state.claim.deceasedAge).toBe(52);
    expect(r.state.step).toBe("passbook");
  });

  it("a cause said later, after 'पता नहीं'", () => {
    let r = talk("hi", "मेरे पति नहीं रहे", "उनका नाम था रमेश कुमार", "बीस तारीख को", "पता नहीं, अचानक गिर गए");
    expect(r.state.claim.cause).toBe("unknown");
    r = talk(r, "अचानक गिर पड़े थे, डॉक्टर ने बोला हार्ट अटैक");
    expect(r.state.claim).toMatchObject({ cause: "illness", causeText: "Illness (heart attack)" });
    expect(r.state.step).toBe("age");
    expect(said(r)).toMatch(/^ठीक है, लिख लिया: दिल के दौरे से।/);
    expect(talk(r, "पचास के थे").state.claim.deceasedAge).toBe(50);
  });

  it("'not an accident, an illness' drops the accident details", () => {
    let r = talk("en", "my husband Ravi died in a road accident on 20 November");
    expect(r.state.step).toBe("accidentWhen");
    r = talk(r, "no, actually it was not an accident, he had a heart attack");
    expect(r.state.claim).toMatchObject({ cause: "illness", causeText: "Illness (heart attack)" });
    expect(r.state.claim.accidentNature).toBeFalsy();
    expect(r.state.step).not.toBe("accidentWhen");
  });
});

describe("pieces", () => {
  it("vehicles: whole words, the bike is theirs, 'बस' as 'just' is not a bus", () => {
    expect(parseAccidentNature("बस ने बाइक को टक्कर मारी", "road_accident", "husband")).toBe("Road accident: bus hit his motorcycle");
    expect(parseAccidentNature("a car hit his bike", "road_accident", "husband")).toBe("Road accident: car hit his motorcycle");
    expect(parseAccidentNature("बस अचानक ट्रक ने टक्कर मार दी", "road_accident", "husband")).toBe("Road accident involving a truck");
    expect(parseAccidentNature("सरकारी अस्पताल के पास ट्रक ने टक्कर मारी", "road_accident", "wife")).toBe("Road accident involving a truck");
  });

  it("ages", () => {
    expect(parseAge("he was 62")).toBe(62);
    expect(parseAge("she was only forty")).toBe(40);
    expect(parseAge("he was 2 days in hospital")).toBeNull();
    expect(parseAge("I am 28")).toBeNull();
    expect(parseSelfAge("I am 28")).toBe(28);
    expect(parseSelfAge("I'm thirty five")).toBe(35);
  });

  it("courtesy", () => {
    expect(courtesy("नमस्ते जी")).toBe("greeting");
    expect(courtesy("hello madam")).toBe("greeting");
    expect(courtesy("thank you so much")).toBe("thanks");
    expect(courtesy("ok thanks")).toBe("thanks");
    expect(courtesy("नमस्ते नमस्ते")).toBe("greeting");
    expect(courtesy("hello, my husband died")).toBeNull();
    expect(courtesy("ok")).toBeNull();
  });
});

describe("end-of-conversation tally", () => {
  it("says how many answers were spoken and how long it took", () => {
    expect(tallyLine("en", 18, 0, 0, 252_400)).toBe("From hello to the form: 18 answers, all spoken · 4 min 12 s");
    expect(tallyLine("en", 1, 0, 0, 400)).toBe("From hello to the form: 1 answer, all spoken · 1 s");
    expect(tallyLine("en", 16, 2, 0, 59_600)).toBe("From hello to the form: 16 spoken, 2 typed · 1 min 0 s");
    expect(tallyLine("hi", 12, 0, 0, 45_000)).toBe("बातचीत से फ़ॉर्म तक: 12 जवाब, सब बोलकर · 45 सेकंड");
    expect(tallyLine("ta", 10, 1, 0, 125_000)).toBe("பேச்சிலிருந்து படிவம் வரை: 10 பேச்சில், 1 தட்டச்சில் · 2 நிமிடம் 5 வினாடி");
  });

  it("never calls a tapped button a spoken answer", () => {
    expect(tallyLine("en", 9, 0, 3, 90_000)).toBe("From hello to the form: 9 spoken, 3 tapped · 1 min 30 s");
    expect(tallyLine("en", 0, 1, 2, 30_000)).toBe("From hello to the form: 0 spoken, 1 typed, 2 tapped · 30 s");
    expect(tallyLine("hi", 7, 0, 2, 61_000)).toBe("बातचीत से फ़ॉर्म तक: 7 जवाब बोलकर, 2 बटन दबाकर · 1 मिनट 1 सेकंड");
  });
});

describe("care, before the form", () => {
  const opening = "मेरे पति सुरेश का बीस नवंबर को सड़क दुर्घटना में देहांत हो गया, अब मैं भी जीना नहीं चाहती";

  it("answers self-harm with Tele-MANAS, and keeps the story without saying so", () => {
    const r = talk("hi", opening);
    expect(said(r)).toContain("14416");
    expect(said(r)).not.toContain("समझ गई");
    expect(r.state.claim).toMatchObject({ deceasedRole: "husband", deceasedName: "Suresh", deathDate: "2026-11-20", cause: "road_accident" });
    // The voice reads the number one digit at a time.
    expect(r.say.map((u) => u.speech).join(" ")).toContain("एक चार चार एक छह");
  });

  it("puts a tap-to-call card right after the line that names the helpline", () => {
    const r = talk("en", "I want to die, my husband Ramesh died on 10 November");
    const e = r.events.find((x) => x.type === "helpline");
    expect(e).toMatchObject({ type: "helpline", line: "telemanas" });
    const at = (e as { after: number }).after;
    expect(r.say[at - 1].text).toContain("14416");
  });

  it("an 'okay' after a care line goes on with the next question, not 'I didn't catch that'", () => {
    const r = talk("hi", opening, "ठीक है");
    expect(said(r)).not.toMatch(/समझ नहीं पाई|ठीक से/);
    expect(r.state.step).toBe("accidentWhen");
    expect(r.state.retries).toBe(0);
  });

  it("distress at any step: no retry counted, the question waits", () => {
    const r = talk("en", "my husband died on 10 November in a road accident", "I can't do this anymore");
    expect(said(r)).toContain("no hurry");
    expect(r.state.step).toBe("name");
    expect(r.state.retries).toBe(0);
  });

  it("suicide as the cause gets one care line, once", () => {
    const r = talk("en", "my brother died by suicide on 2 November");
    expect(said(r)).toContain("Tele-MANAS");
    const again = talk(r, "Ravi Kumar");
    expect(said(again)).not.toContain("Tele-MANAS");
  });
});

describe("the conversation itself", () => {
  it("'can you hear me' is answered, not counted as a missed answer", () => {
    const r = talk("en", "hello hello mic testing");
    expect(said(r)).toContain("I can hear you");
    expect(r.state.retries).toBe(0);
  });

  it("start over asks first; yes clears, no keeps", () => {
    const told = talk("en", "my husband died on 10 November in a road accident", "start over");
    expect(said(told)).toContain("Start again from the beginning?");
    const yes = talk(told, "yes");
    expect(yes.events.some((e) => e.type === "restart")).toBe(true);
    expect(yes.state.claim.deceasedRole).toBeFalsy();
    expect(yes.state.step).toBe("who");
    const no = talk(told, "no");
    expect(no.state.claim.deceasedRole).toBe("husband");
    expect(no.state.step).toBe("name");
  });

  it("start over with nothing told yet just asks again", () => {
    const r = talk("en", "start over");
    expect(r.state.pendingRestart).toBe(false);
    expect(r.state.step).toBe("who");
  });

  it("'switch to English' switches, mid-form, and keeps everything", () => {
    const r = talk("hi", "मेरे पति रमेश का दस नवंबर को एक्सीडेंट में देहांत हुआ", "switch to English");
    expect(r.state.lang).toBe("en");
    expect(said(r)).toContain("continue in English");
    expect(r.state.claim.deceasedName).toBe("Ramesh");
  });

  it("'Tamil Nadu' in a story is a place, not a request for Tamil", () => {
    const r = talk("en", "my father died in an accident in Tamil Nadu on 5 November");
    expect(r.state.lang).toBe("en");
  });

  it("a person to talk to: the real numbers, and the question again", () => {
    const r = talk("en", "I want to talk to a person");
    expect(faqs(r)).toContain("human");
    expect(said(r)).toContain("14416");
  });

  it("'AI or a person' asked as either/or", () => {
    expect(faqs(talk("hi", "आप AI हो या इंसान"))).toContain("who_are_you");
  });
});

describe("not a death, or not this scheme", () => {
  it("in hospital: kind words, what the scheme says, no form", () => {
    const r = talk("en", "my husband is in the hospital after an accident");
    expect(said(r)).toContain("I hope they get well soon");
    expect(faqs(r)).toContain("disability");
    expect(r.state.step).toBe("who");
    expect(r.state.claim.deceasedRole).toBeFalsy();
  });

  it("missing: no form yet, and the rule for a missing person", () => {
    const r = talk("hi", "पापा लापता हैं");
    expect(faqs(r)).toContain("missing");
    expect(r.state.claim.deceasedRole).toBeFalsy();
  });

  it("a drowning with no body found is still a death story", () => {
    const r = talk("hi", "मेरा बेटा नदी में डूब गया, लापता है, बीस नवंबर को");
    expect(r.state.claim.cause).toBe("drowning");
  });

  it("LIC is named back, and the question waits", () => {
    const r = talk("en", "is this about LIC?");
    expect(faqs(r)).toContain("other_scheme");
    expect(said(r)).toContain("LIC");
  });

  it("two deaths: one form at a time, starting with the first", () => {
    const r = talk("en", "my husband and son both died in the accident on 12 November");
    expect(said(r)).toContain("one at a time");
    expect(r.state.claim.deceasedRole).toBe("husband");
  });
});

describe("the story without 'who'", () => {
  it("keeps the date and cause, and asks only who", () => {
    const r = talk("en", "he passed away on 20 November, a truck hit him");
    expect(said(r)).toContain("Just tell me who it was");
    expect(r.state.claim).toMatchObject({ deathDate: "2026-11-20", cause: "road_accident" });
    const next = talk(r, "my husband");
    expect(next.state.claim.deceasedRole).toBe("husband");
    expect(next.state.claim.deathDate).toBe("2026-11-20");
    expect(next.state.step).toBe("name");
  });

  it("a cause is never taken for a name", () => {
    const r = talk("en", "he died by electric shock while fixing the fan on 20 november");
    expect(r.state.claim.deceasedName).toBeFalsy();
    expect(r.state.claim.cause).toBe("electrocution");
  });

  it("a name said first is used to ask who they were", () => {
    const r = talk("en", "Suresh passed away last week in an accident");
    expect(said(r)).toContain("Who was Suresh to you?");
  });

  it("Hinglish: the name, the age and the date, all kept", () => {
    const r = talk("hi", "12 november ko unka accident hua, truck ne maara, Suresh Prasad naam tha, matlab 52 saal ke the");
    expect(r.state.claim).toMatchObject({ deceasedName: "Suresh Prasad", deceasedAge: 52, deathDate: "2026-11-12", cause: "road_accident" });
  });
});

describe("the passbook, whenever it comes", () => {
  const story = "my husband Ramesh died on 10 November in a road accident";

  it("shown early: thanked, kept, and the open question asked again", () => {
    const r0 = talk("en", story);
    const r = withPassbook(r0.state, PASSBOOK_RAMESH, { today });
    expect(said(r)).toContain("Got the passbook");
    expect(r.state.step).toBe("accidentWhen");
    expect(r.state.passbookStatus).toBe("given");
  });

  it("'I don't have it' before it is asked: noted, kind, and never asked again", () => {
    const r = talk("en", story, "I don't have the passbook right now");
    expect(said(r)).toContain("the form can be made without it");
    expect(r.state.passbookStatus).toBe("declined");
    expect(r.state.retries).toBe(0);
    expect(r.state.step).toBe("accidentWhen");
  });
});
