/**
 * The off-script intents, with the lines that must NOT fire them. Most negatives here were real misfires:
 * a story told with "आत्महत्या", a state called "Tamil Nadu", a wife called Shital, a road called "MC road".
 */
import { describe, expect, it } from "vitest";
import {
  asksHuman,
  asksLanguage,
  asksRestart,
  checksHearing,
  mentionsOtherScheme,
  notADeath,
  parseMeta,
  saysDeath,
  saysDistress,
  saysFrustrated,
  saysSelfHarm,
} from "./intents";
import { parseAge, parseClaimantRole, parseDeceasedRole, parseFaq, parseNameParts, saysNotNominee } from "./nlu";

describe("self-harm: the speaker's own thoughts, not the cause of the death", () => {
  it.each([
    "अब मैं भी जीना नहीं चाहती",
    "I don't want to live anymore",
    "i want to die",
    "jeena nahi chahti ab",
    "வாழ பிடிக்கல",
  ])("%s", (t) => expect(saysSelfHarm(t)).toBe(true));

  it.each([
    "उन्होंने आत्महत्या कर ली",
    "my brother died by suicide on 2 November",
    "I don't want to die, I want to finish this form",
    "फांसी लगा ली थी",
  ])("not: %s", (t) => expect(saysSelfHarm(t)).toBe(false));

  it("comes first, before anything else in the same line", () => {
    expect(parseMeta("मैं मर जाना चाहती हूँ, अंग्रेज़ी में बात करो")).toEqual({ kind: "self_harm" });
  });
});

describe("distress", () => {
  it.each(["I can't do this anymore", "मुझसे नहीं होगा ये सब"])("%s", (t) => expect(saysDistress(t)).toBe(true));
  it.each(["बच्चे रो रहे थे", "he could not breathe"])("not: %s", (t) => expect(saysDistress(t)).toBe(false));
});

describe("frustration, as whole words only", () => {
  it.each(["this is useless", "बकवास है ये", "shit", "you are not listening", "बेकार है"])("%s", (t) => expect(saysFrustrated(t)).toBe(true));
  it.each([
    "my wife Shital died",
    "Shital",
    "mera saala accident mein mar gaya",
    "BC certificate hai",
    "near MC road",
    "என்னை பைத்தியம் ஆக்குது",
  ])("not: %s", (t) => expect(saysFrustrated(t)).toBe(false));
});

describe("hearing checks", () => {
  it.each(["hello hello mic testing", "क्या आपको सुनाई दे रहा है", "can you hear me?", "கேக்குதா"])("%s", (t) => expect(checksHearing(t)).toBe(true));
  it("not a story that mentions hearing", () => expect(checksHearing("my husband died on 10 November in a road accident")).toBe(false));
});

describe("restart", () => {
  it.each(["start over", "फिर से शुरू करो"])("%s", (t) => expect(asksRestart(t)).toBe(true));
  it.each(["शुरू से बताती हूँ", "it started at night"])("not: %s", (t) => expect(asksRestart(t)).toBe(false));
});

describe("a person to talk to", () => {
  it.each(["I want to talk to a person", "किसी इंसान से बात करनी है"])("%s", (t) => expect(asksHuman(t)).toBe(true));
});

describe("switching language", () => {
  it.each([
    ["switch to English", "en"],
    ["तमिल में बात करो", "ta"],
    ["தமிழ்ல பேசுங்க", "ta"],
    ["हिंदी में बोलिए", "hi"],
  ] as const)("%s", (t, l) => expect(asksLanguage(t)).toBe(l));

  it.each(["my father died in an accident in Tamil Nadu", "मेरी बहू तमिल है", "he spoke English at work"])("not: %s", (t) =>
    expect(asksLanguage(t)).toBeNull(),
  );
});

describe("a death, or not yet one", () => {
  it.each(["he passed away on 20 November", "वो चले गए", "mar gaya"])("death: %s", (t) => expect(saysDeath(t)).toBe(true));
  it.each([
    ["my husband is in the hospital after an accident", "alive"],
    ["पापा लापता हैं", "missing"],
  ] as const)("%s", (t, k) => expect(notADeath(t)).toBe(k));
  it("not 'alive' for a death in hospital", () => expect(notADeath("my husband died in the hospital after an accident")).toBeNull());
  it("a soft 'चले गए' does not overrule 'admitted'", () => expect(notADeath("पापा अस्पताल चले गए, भर्ती हैं")).toBe("alive"));
});

describe("other schemes", () => {
  it("LIC is not PMJJBY", () => expect(mentionsOtherScheme("is this about LIC?")).toBe("lic"));
  it("not a word that only contains the letters", () => expect(mentionsOtherScheme("my uncle Licchavi died")).toBeNull());
});

describe("who am I talking to", () => {
  it.each(["आप AI हो या इंसान", "you a robot or what", "are you human?", "आप कौन बोल रही हैं"])("%s", (t) => expect(parseFaq(t)).toBe("who_are_you"));
  it.each(["is sai hospital okay for the postmortem?", "वो बहुत अच्छे इंसान थे"])("not: %s", (t) => expect(parseFaq(t)).not.toBe("who_are_you"));
});

describe("names inside a story", () => {
  it("not a cause read as a name", () => {
    expect(parseNameParts("he died by electric shock while fixing the fan", { lead: true })).toBeNull();
  });
  it("a name that opens the story and dies in the next words", () => {
    expect(parseNameParts("Suresh passed away last week", { lead: true })?.latin).toBe("Suresh");
    expect(parseNameParts("सुरेश जी का देहांत हो गया", { lead: true })?.latin).toBe("Suresh");
    expect(parseNameParts("Suresh is no more", { lead: true })?.latin).toBe("Suresh");
  });
  it("the said name wins over the lead one", () => {
    expect(parseNameParts("Suresh passed away, name was Suresh Kumar", { lead: true })?.latin).toBe("Suresh Kumar");
  });
  it("never runs across a comma", () => {
    expect(parseNameParts("truck ne maara, Suresh Prasad naam tha")?.latin).toBe("Suresh Prasad");
    expect(parseNameParts("my husband, Ramesh, died", { after: "husband" })?.latin).toBe("Ramesh");
  });
  it.each([
    ["S.K. Verma", "S. K. Verma"],
    ["K Ramesh", "K. Ramesh"],
    ["I think Ramesh", "Ramesh"],
  ])("a bare answer: %s", (t, want) => expect(parseNameParts(t)?.latin).toBe(want));
});

describe("relations", () => {
  it("in-laws are family too", () => {
    expect(parseDeceasedRole("mera saala accident mein mar gaya")?.role).toBe("other");
    expect(parseDeceasedRole("मेरी साली नहीं रहीं")?.role).toBe("other");
  });
  it("'yearly' is not 'brother-in-law'", () => {
    expect(parseDeceasedRole("सालाना प्रीमियम कटता था")).toBeNull();
  });
});

describe("the age, in romanized Hindi", () => {
  it.each([
    ["matlab 52 saal ke the", 52],
    ["meri patni ki umar 52 thi", 52],
  ] as const)("%s", (t, want) => expect(parseAge(t)).toBe(want));
});

describe("nominee, said with a no", () => {
  it.each(["मैं नॉमिनी नहीं हूँ", "I'm not the nominee", "not me", "நான் நாமினி இல்லை"])("%s", (t) => {
    expect(saysNotNominee(t)).toBe(true);
    expect(parseClaimantRole(t)).toBeNull();
  });
  it.each(["me", "it's me", "हाँ, मैं ही हूँ"])("%s", (t) => expect(parseClaimantRole(t)).toBe("nominee"));
});
