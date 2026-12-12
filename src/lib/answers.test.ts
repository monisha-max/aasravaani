/**
 * The later answers, said the way people say them: times, dates, ages, the nominee, the phone and the
 * account. Each case here was found by playing the conversation past the story and saying what a family
 * would say. Kept as tests so they stay fixed.
 */
import { describe, expect, it } from "vitest";
import { PASSBOOK_RAMESH } from "./demo";
import { start, turn, withPassbook, type TurnResult } from "./dialogue";
import { formValues } from "./fill";
import { parseAge, parseBank, parseDate, parseDaysBefore, parseDeceasedAge, parseDocs, parseNomineeRelative, parseSelfAge, parseTime, parseYesNo, saysNomineePredeceased, saysSkip, saysVagueTime } from "./nlu";
import { spokenIfsc } from "./numbers";
import type { Lang } from "./types";

const today = "2026-11-28"; // a Saturday

function talk(from: Lang | TurnResult, ...lines: string[]): TurnResult {
  let r = typeof from === "string" ? start(from) : from;
  for (const line of lines) r = line === "<passbook>" ? withPassbook(r.state, PASSBOOK_RAMESH, { today }) : turn(r.state, line, { today });
  return r;
}

const said = (r: TurnResult) => r.say.map((u) => u.text).join(" ");
const STORY = "my husband Ramesh Kumar died on 20 November in a road accident. It happened the same day at 7 in the evening near Barauni chowk. He was 38.";
/** The full story, then the passbook: the next question is the nominee. */
const atRole = () => talk("en", STORY, "<passbook>");
/** Nominee, name and age given: the next question is the mobile number. */
const atMobile = () => talk(atRole(), "yes I am the nominee", "Sunita Devi", "35");
/** The mobile number confirmed: the next question is the account. */
const atAccount = () => talk(atMobile(), "9876543210", "yes");

describe("times", () => {
  it("12 am is midnight, not noon", () => {
    expect(parseTime("around 12 am")).toBe("00:00");
    expect(parseTime("12 a.m.")).toBe("00:00");
    expect(parseTime("12 pm")).toBe("12:00");
    expect(parseTime("7 p.m.")).toBe("19:00");
  });

  it("midnight and noon, in words", () => {
    expect(parseTime("at midnight")).toBe("00:00");
    expect(parseTime("आधी रात को")).toBe("00:00");
    expect(parseTime("around noon")).toBe("12:00");
  });

  it("half past and quarter to keep their minutes", () => {
    expect(parseTime("half past seven in the evening")).toBe("19:30");
    expect(parseTime("quarter to eight in the morning")).toBe("07:45");
    expect(parseTime("quarter past nine at night")).toBe("21:15");
  });

  it("in the conversation: 'same day, around 12 am'", () => {
    const r = talk("en", "my husband Ramesh died on 20 November in a road accident", "same day, around 12 am");
    expect(r.state.claim).toMatchObject({ accidentSameDay: true, accidentDate: "2026-11-20", accidentTime: "00:00" });
  });
});

describe("dates", () => {
  it("a weekday is the most recent one before today", () => {
    expect(parseDate("last Monday", today)).toBe("2026-11-23");
    expect(parseDate("पिछले सोमवार को", today)).toBe("2026-11-23");
    expect(parseDate("somvar ko", today)).toBe("2026-11-23");
    expect(parseDate("திங்கட்கிழமை", today)).toBe("2026-11-23");
    // Today is a Saturday: "Saturday" is last week's, not today.
    expect(parseDate("on Saturday", today)).toBe("2026-11-21");
  });

  it("weeks ago, with 'a' and 'one' as one", () => {
    expect(parseDate("a week ago", today)).toBe("2026-11-21");
    expect(parseDate("एक हफ्ता पहले", today)).toBe("2026-11-21");
    expect(parseDate("two weeks ago", today)).toBe("2026-11-14");
    expect(parseDate("5 din pehle", today)).toBe("2026-11-23");
  });

  it("'last week' and 'last month' are not dates", () => {
    expect(parseDate("last week", today)).toBeNull();
    expect(saysVagueTime("last month")).toBe(true);
    expect(saysVagueTime("पिछले महीने")).toBe(true);
  });

  it("a weekday is said back in full, so 'the Monday before that' can be caught", () => {
    const r = talk("en", "my husband Ramesh died in a road accident", "last Monday");
    expect(r.state.claim.deathDate).toBe("2026-11-23");
    expect(said(r)).toContain("23 November 2026");
  });

  it("a date that has not come yet is said back and asked again, not silently dropped", () => {
    const r = talk("en", "my husband Ramesh died in a road accident", "5 January 2027");
    expect(r.state.claim.deathDate).toBeFalsy();
    expect(r.state.step).toBe("deathDate");
    expect(said(r)).toContain("5 January 2027");
    expect(said(r)).toContain("has not come yet");
  });
});

describe("the accident, counted back from the death", () => {
  it("parses the day before, and N days or weeks before", () => {
    expect(parseDaysBefore("the day before, at night")).toBe(1);
    expect(parseDaysBefore("एक दिन पहले")).toBe(1);
    expect(parseDaysBefore("முந்தைய நாள்")).toBe(1);
    expect(parseDaysBefore("दो दिन पहले")).toBe(2);
    expect(parseDaysBefore("a week before, he was in hospital")).toBe(7);
  });

  it("leaves 'day before yesterday' and 'ago' to the date parser, which counts from today", () => {
    expect(parseDaysBefore("day before yesterday")).toBeNull();
    expect(parseDaysBefore("3 days ago")).toBeNull();
  });

  it("in the conversation: the date is worked out and said back", () => {
    const r = talk("en", "my husband Ramesh died on 20 November in a road accident", "the day before, at night");
    expect(r.state.claim).toMatchObject({ accidentDate: "2026-11-19", accidentSameDay: false });
    expect(said(r)).toContain("19 November 2026");
    expect(r.state.step).toBe("accidentTime");
  });

  it("'I don't know' leaves the form's accident date blank, and never prints the death date there", () => {
    const r = talk("en", "my husband Ramesh died on 20 November in a road accident", "I don't know");
    expect(r.state.claim.accidentDate).toBeFalsy();
    expect(r.state.claim.accidentSameDay).toBe(false);
    expect(r.state.skipped).toContain("accidentWhen");
    expect(r.state.retries).toBe(0);
    expect(said(r)).toContain("blank");
    expect(formValues("PMSBY", r.state.claim, null, null, today).accidentWhen).toBeUndefined();
  });
});

describe("ages", () => {
  it("a birth year, counted to the year of the death", () => {
    expect(parseAge("born in 1980", 2026)).toBe(46);
    expect(parseAge("1975 में पैदा हुए थे", 2026)).toBe(51);
    expect(parseSelfAge("I was born in 1990", 2026)).toBe(36);
    // No year to count to: no guess.
    expect(parseAge("born in 1980")).toBeNull();
  });

  it("'he was 20 November' is a date, not an age", () => {
    expect(parseAge("he was 20 November")).toBeNull();
    expect(parseAge("he was 38")).toBe(38);
  });

  it("in the conversation", () => {
    const r = talk("en", "my husband Ramesh died on 20 November in a road accident", "same day at 7 pm", "born in 1980");
    expect(r.state.claim.deceasedAge).toBe(46);
  });
});

describe("corrections at the passbook question", () => {
  it("'no wait, it was 21 November' changes the date, and is not a no to the passbook", () => {
    const r = talk("en", STORY, "no wait, it was 21 November");
    expect(r.state.claim).toMatchObject({ deathDate: "2026-11-21", accidentDate: "2026-11-21" });
    expect(r.state.passbookStatus).not.toBe("declined");
    expect(r.state.step).toBe("passbook");
    expect(said(r)).toContain("changed the date to 21 November 2026");
  });

  it("'actually he was 39' changes the age, with no word for age in it", () => {
    const r = talk("en", STORY, "actually he was 39");
    expect(r.state.claim.deceasedAge).toBe(39);
    expect(r.state.step).toBe("passbook");
  });

  it("a passbook lost in an accident does not turn an illness into an accident", () => {
    const r = talk("en", "my husband Ramesh died on 20 November of a heart attack", "45", "no, the passbook was lost in an accident");
    expect(r.state.claim.cause).toBe("illness");
  });
});

describe("who the nominee is", () => {
  it("reads a relative named as the nominee, and whose relative it is", () => {
    expect(parseNomineeRelative("no, my son is the nominee")).toEqual({ role: "son", whose: "mine" });
    expect(parseNomineeRelative("मेरा बेटा नॉमिनी है")).toEqual({ role: "son", whose: "mine" });
    expect(parseNomineeRelative("the nominee is his brother")).toEqual({ role: "brother", whose: "theirs" });
    // The speaker saying who they are is not someone else.
    expect(parseNomineeRelative("I'm his wife")).toBeNull();
  });

  it("a child with an age: the speaker claims as guardian", () => {
    const r = talk(atRole(), "my son, he is 12");
    expect(r.state.claim).toMatchObject({ claimantRole: "appointee", minorNomineeAge: 12 });
    expect(r.state.step).toBe("minorNominee");
  });

  it("a child with no age: asks if under 18, then follows the answer", () => {
    const asked = talk(atRole(), "no, my son is the nominee");
    expect(said(asked)).toContain("under 18");
    expect(talk(asked, "yes").state.claim.claimantRole).toBe("appointee");

    const adult = talk(asked, "no");
    expect(adult.state.claim).toMatchObject({ claimantRole: "nominee", relation: "son" });
    expect(adult.state.nomineeOther).toBe(true);
    expect(said(adult)).toContain("nominee's full name");
  });

  it("another adult: the questions after are about them, and the form gets no guessed relation", () => {
    const r = talk(atRole(), "not me, my brother-in-law");
    expect(r.state.claim.claimantRole).toBe("nominee");
    expect(r.state.claim.relation).toBeNull();
    expect(said(r)).toContain("they sign the form at the bank");
    const next = talk(r, "Anil Kumar", "42");
    expect(next.state.claim).toMatchObject({ claimantName: "Anil Kumar", claimantAge: 42 });
    expect(said(next)).toContain("nominee's mobile number");
  });

  it("a nominee who died before: legal heir, with their death proof on the list", () => {
    expect(saysNomineePredeceased("the nominee died last year")).toBe(true);
    const r = talk(atRole(), "the nominee was my mother-in-law, she died last year");
    expect(r.state.claim).toMatchObject({ claimantRole: "legal_heir", nomineePredeceased: true });
  });
});

describe("the mobile number", () => {
  it("too few digits: says how many were heard", () => {
    const r = talk(atMobile(), "9876543");
    expect(said(r)).toContain("I heard 7 digits");
    expect(r.state.step).toBe("mobile");
  });

  it("no phone: left blank, kindly, and moves on", () => {
    const r = talk(atMobile(), "I don't have a phone");
    expect(r.state.skipped).toContain("mobile");
    expect(r.state.step).toBe("payeeAccount");
  });
});

describe("the account the money goes to", () => {
  it("knows the private banks, and a longer name before the shorter one inside it", () => {
    expect(parseBank("HDFC bank")).toBe("HDFC Bank");
    expect(parseBank("ICICI")).toBe("ICICI Bank");
    expect(parseBank("south indian bank")).toBe("South Indian Bank");
    expect(parseBank("indian bank")).toBe("Indian Bank");
    expect(parseBank("city union bank")).toBe("City Union Bank");
    expect(parseBank("union bank")).toBe("Union Bank of India");
  });

  it("a bank said before the number is kept, and the number is asked for", () => {
    const r = talk(atAccount(), "HDFC bank");
    expect(r.state.claim.payeeBank).toBe("HDFC Bank");
    expect(said(r)).toContain("say the account number");
  });

  it("a bank said with the number is kept too", () => {
    expect(talk(atAccount(), "my account is in SBI, number 12345678901").state.claim.payeeBank).toBe("State Bank of India");
  });

  it("a bank said while the number is read back is taken, and the number asked about again", () => {
    const r = talk(atAccount(), "my account number is 6 2 2 0 1 9 8 3 7 4 5", "HDFC");
    expect(r.state.claim.payeeBank).toBe("HDFC Bank");
    expect(r.state.confirm).not.toBeNull();
    expect(said(r)).toContain("Is that correct?");
  });

  it("no account: what is true about Jan Dhan, and the account lines left blank", () => {
    const r = talk(atAccount(), "I don't have an account");
    expect(said(r)).toContain("no minimum balance");
    for (const st of ["payeeAccount", "payeeBank", "payeeIfsc"]) expect(r.state.skipped).toContain(st);
  });
});

describe("poison", () => {
  it("is never guessed: asked once, gently", () => {
    const r = talk("en", "my husband Ramesh died on 20 November", "they say it was poison");
    expect(r.state.claim.cause).toBeFalsy();
    expect(said(r)).toContain("how the poison was taken");
    expect(said(r)).not.toContain("didn't quite catch");
  });

  it("an accident only when the family says so", () => {
    const asked = talk("en", "my husband Ramesh died on 20 November", "they say it was poison");
    expect(talk(asked, "by mistake, while spraying in the field").state.claim).toMatchObject({ cause: "other_accident", accidentNature: "Accidental poisoning" });
    expect(talk(asked, "I don't know").state.claim.cause).toBe("unknown");
  });
});

describe("the speaker is not someone else", () => {
  it("'I'm his wife' at the nominee question keeps the questions about the speaker", () => {
    const r = talk(atRole(), "I'm his wife");
    expect(r.state.nomineeOther).toBe(false);
    expect(parseNomineeRelative("मैं उनकी पत्नी हूँ")).toBeNull();
  });
});

describe("asking again", () => {
  it("the first miss asks again; the second shows an answer's shape and that typing works", () => {
    const first = talk("en", "my husband Ramesh died in a road accident", "hmm");
    expect(said(first)).toContain("didn't quite catch");
    expect(said(first)).not.toContain("For example");
    const second = talk(first, "hmm");
    expect(said(second)).toContain("For example, you could say: 20 November");
    expect(said(second)).toContain("type it below");
  });
});

/** Account confirmed: the next question is the bank, then the IFSC, then the papers. */
const atBank = () => talk(atAccount(), "384710293847", "yes");
/** The form is ready. */
const atDone = () => talk(atBank(), "skip", "skip", "I have everything", "Aadhaar");

describe("the speaker's own age is not the deceased's", () => {
  it("in the story", () => {
    expect(parseDeceasedAge("my father Ramesh died on 20 November in a road accident. I am 16 years old.")).toBeNull();
    expect(parseDeceasedAge("I am 16 years old, my father was 45 years old")).toBe(45);
    expect(parseDeceasedAge("पापा 45 साल के थे, मैं 16 साल का हूँ")).toBe(45);
    expect(parseDeceasedAge("मेरी उम्र 35 है, पति की उम्र 40 थी")).toBe(40);
    expect(parseDeceasedAge("my father was born in 1980, I was born in 2008", 2026)).toBe(46);
    const r = talk("en", "my father Ramesh died on 20 November in a road accident. I am 16 years old.");
    expect(r.state.claim.deceasedAge ?? null).toBeNull();
  });

  it("the speaker's own, in each language", () => {
    expect(parseSelfAge("मैं सोलह साल की हूँ")).toBe(16);
    expect(parseSelfAge("meri umar 35 hai")).toBe(35);
    expect(parseSelfAge("எனக்கு 16 வயசு")).toBe(16);
    expect(parseSelfAge("I was born in 2008", 2026)).toBe(18);
    expect(parseSelfAge("he was 45")).toBeNull();
  });

  it("any age, where any age is the answer", () => {
    expect(parseAge("मेरी उम्र बत्तीस साल है")).toBe(32);
  });
});

describe("a nominee under 18", () => {
  it("the speaker: an adult signs as guardian, and the speaker stays the nominee", () => {
    const r = talk(atRole(), "yes I am the nominee", "Priya", "I am 16");
    expect(r.state.claim).toMatchObject({ claimantRole: "appointee", minorNomineeName: "Priya", minorNomineeAge: 16 });
    expect(r.state.claim.claimantName).toBeFalsy();
    expect(said(r)).toContain("You are under 18");
    expect(said(r)).toContain("adult who will sign for you");
    const g = talk(r, "Sunita Devi", "40");
    expect(g.state.claim).toMatchObject({ claimantName: "Sunita Devi", claimantAge: 40 });
    expect(g.state.step).toBe("mobile");
    const f = formValues("PMSBY", g.state.claim, g.state.passbook, { decisions: [], headline: "go_to_bank", totalLikely: 0 } as never, today);
    expect(f).toMatchObject({ nomineeName: "Priya", nomineeAge: "16 years (minor)", appointeeName: "Sunita Devi" });
  });

  it("in Hindi, from 'सोलह साल की हूँ'", () => {
    const r = talk("hi", "मेरे पति रमेश कुमार की 20 नवंबर को सड़क दुर्घटना में मौत हो गई। उसी दिन शाम सात बजे बरौनी चौक के पास हुआ। वो 38 साल के थे।", "<passbook>", "हाँ मैं ही नॉमिनी हूँ", "प्रिया", "सोलह साल की हूँ");
    expect(r.state.claim).toMatchObject({ claimantRole: "appointee", minorNomineeAge: 16 });
  });

  it("someone else: the speaker becomes the guardian, and is asked about themselves", () => {
    const r = talk(atRole(), "not me, my brother-in-law", "Mahesh Kumar", "16");
    expect(r.state.claim).toMatchObject({ claimantRole: "appointee", minorNomineeName: "Mahesh Kumar", minorNomineeAge: 16 });
    expect(said(r)).toContain("Now about you");
  });

  it("a number that is not an age does not make anyone a minor", () => {
    const r = talk(atRole(), "yes I am the nominee", "मेरा नाम सुनीता है, शादी को 12 साल हुए");
    expect(r.state.claim.claimantRole).toBe("nominee");
  });
});

describe("skip", () => {
  it("is heard only as a request, never as an answer", () => {
    expect(saysSkip("skip")).toBe(true);
    expect(saysSkip("छोड़ो")).toBe(true);
    expect(saysSkip("next to the school")).toBe(false);
    expect(saysSkip("he pass away")).toBe(false);
    expect(saysSkip("उसने नौकरी छोड़ दी थी, फिर बीमार पड़े")).toBe(false);
  });

  it("skips a line the form can do without", () => {
    const r = talk(atBank(), "skip");
    expect(r.state.step).toBe("payeeIfsc");
    expect(r.state.skipped).toContain("payeeBank");
  });

  it("is not taken as a name, and a needed line says it is needed", () => {
    const r = talk(atRole(), "yes I am the nominee", "skip");
    expect(r.state.claim.claimantName).toBeFalsy();
    expect(said(r)).toContain("needed on the form");
  });

  it("at the passbook means going on without one", () => {
    const r = talk("en", STORY, "skip");
    expect(r.state.passbookStatus).toBe("declined");
  });
});

describe("the papers and the ID", () => {
  it("romanized Hindi 'nahi' says a paper is missing", () => {
    expect(parseDocs("death certificate hai, FIR nahi hai")).toMatchObject({ have: ["death_certificate"], missing: ["fir"] });
    expect(parseDocs("post-mortem baaki hai")).toMatchObject({ have: [], missing: ["postmortem"] });
  });

  it("the ID alone is kept, and the papers asked for again without the ID line", () => {
    const r = talk(atBank(), "skip", "skip", "Aadhaar");
    expect(r.state.claim.kycDoc).toBe("aadhaar");
    expect(r.state.step).toBe("docs");
    expect(said(r)).toContain("Which of these do you have?");
    expect(said(r)).not.toContain("which ID card");
  });
});

describe("the IFSC, spelled the way people spell on the phone", () => {
  it("'S for Sugar' gives the S, and no letters from the words", () => {
    expect(spokenIfsc("s for sugar b i n 0 0 0 1 2 3 4")).toBe("SBIN0001234");
    expect(spokenIfsc("S for Sugar, B for Bombay, I for India, N for Nagpur, zero zero zero one two three four")).toBe("SBIN0001234");
    expect(spokenIfsc("एस फॉर शुगर बी आई एन ज़ीरो ज़ीरो ज़ीरो वन टू थ्री फ़ोर")).toBe("SBIN0001234");
    expect(spokenIfsc("my code is UBGB0000417")).toBe("UBGB0000417");
  });
});

describe("a correction after the verdict", () => {
  it("after the form is ready: taken, and the form follows", () => {
    const r = talk(atDone(), "no, the date was 21 November");
    expect(r.state.claim).toMatchObject({ deathDate: "2026-11-21", accidentDate: "2026-11-21" });
    expect(said(r)).toContain("The form now shows this");
    expect(r.events.some((e) => e.type === "updated")).toBe(true);
    const a = talk(atDone(), "wait, his age was 39");
    expect(a.state.claim.deceasedAge).toBe(39);
  });

  it("mid-way: taken, and the open question asked again", () => {
    const r = talk(atBank(), "skip", "no, the date was 21 November");
    expect(r.state.claim.deathDate).toBe("2026-11-21");
    expect(r.state.step).toBe("payeeIfsc");
  });

  it("a change that changes the verdict gives the verdict again", () => {
    const r = talk(atDone(), "no, the date was 20 November 2024");
    expect(r.state.claim.deathDate).toBe("2024-11-20");
    expect(said(r)).toContain("That changes what I told you earlier");
    expect(r.state.step).toBe("continueAnyway");
  });

  it("another date, about something else, changes nothing", () => {
    const r = talk(atBank(), "skip", "skip", "post-mortem not done, cremation was on 21 November");
    expect(r.state.claim.deathDate).toBe("2026-11-20");
  });

  it("an age at the nominee's questions is theirs", () => {
    const r = talk(atRole(), "yes I am the nominee", "Sunita Devi", "no, she is 35");
    expect(r.state.claim.deceasedAge).toBe(38);
  });
});

describe("'no no, it's right'", () => {
  it("a doubled no that waves the doubt away is a yes; a no after it is still a no", () => {
    expect(parseYesNo("अरे नहीं नहीं सही है")).toBe(true);
    expect(parseYesNo("nahi nahi sahi hai")).toBe(true);
    expect(parseYesNo("இல்ல இல்ல சரிதான்")).toBe(true);
    expect(parseYesNo("नहीं नहीं, सही नहीं है")).toBe(false);
    expect(parseYesNo("no no, not right")).toBe(false);
    expect(parseYesNo("no no no")).toBe(false);
  });

  it("at a read-back, the number is kept", () => {
    const r = talk(atAccount(), "384710293847", "no no, that's correct");
    expect(r.state.claim.payeeAccount).toBe("384710293847");
  });
});
