import { describe, expect, it } from "vitest";
import {
  parseAccidentNature, parseAccount, parseAddress, parseAge, parseCause, parseClaimantRole, parseDate,
  parseDeceasedRole, parseDocs, parseFaq, parseIfsc, parseKyc, parseMobile, parseName, parsePlace, parseStoryPlace, parseTime, parseYesNo,
} from "./nlu";
import { readBackDigits, spokenDigits } from "./numbers";

const TODAY = "2026-11-28";

describe("digits", () => {
  it("reads Hindi digit-by-digit, pairs, double, and mixed", () => {
    expect(spokenDigits("तीन आठ चार सात")).toBe("3847");
    expect(spokenDigits("अड़तीस सैंतालीस")).toBe("3847");
    expect(spokenDigits("डबल पाँच शून्य")).toBe("550");
    expect(spokenDigits("nine eight 7 6")).toBe("9876");
    expect(spokenDigits("மூன்று எட்டு நான்கு ஏழு")).toBe("3847");
  });
  it("account and mobile validation", () => {
    expect(parseAccount("तीन आठ चार सात दो शून्य एक नौ पाँच छह एक")).toBe("38472019561");
    expect(parseAccount("तीन आठ")).toBeNull();
    expect(parseMobile("नौ आठ सात छह पाँच चार तीन दो एक शून्य")).toBe("9876543210");
    expect(parseMobile("+91 98765 43210")).toBe("9876543210");
    expect(parseMobile("1234567890")).toBeNull();
  });
  it("reads back in groups", () => {
    expect(readBackDigits("38472019", "hi")).toBe("तीन आठ चार सात ... दो शून्य एक नौ");
  });
  it("parses spelled IFSC and fixes O/0", () => {
    expect(parseIfsc("एस बी आई एन ज़ीरो ज़ीरो शून्य एक दो तीन चार")).toBe("SBIN0001234");
    expect(parseIfsc("s b i n o 0 0 1 2 3 4")).toBe("SBIN0001234");
    expect(parseIfsc("SBIN0001234")).toBe("SBIN0001234");
    expect(parseIfsc("hello")).toBeNull();
  });
});

describe("who died, names, ages", () => {
  it("roles", () => {
    expect(parseDeceasedRole("मेरे पति का देहांत हो गया")?.role).toBe("husband");
    expect(parseDeceasedRole("मेरे पति का देहांत हो गया")?.relation).toBe("wife");
    expect(parseDeceasedRole("my son passed away")?.relation).toBe("parent");
    expect(parseDeceasedRole("என் கணவர் இறந்துவிட்டார்")?.role).toBe("husband");
    expect(parseDeceasedRole("सासाराम में")).toBeNull();
  });
  it("a relation that is ruled out is not taken", () => {
    expect(parseDeceasedRole("पति नहीं")).toBeNull();
    expect(parseDeceasedRole("पति नहीं, मेरे बेटे का देहांत हुआ")?.role).toBe("son");
    expect(parseDeceasedRole("not my husband, my father died")?.role).toBe("father");
    expect(parseDeceasedRole("கணவர் இல்லை")).toBeNull();
    // "नहीं रहे" (is no more) after the relation says he died; it does not rule him out.
    expect(parseDeceasedRole("मेरे पति नहीं रहे")?.role).toBe("husband");
  });
  it("names", () => {
    expect(parseName("उनका नाम रमेश कुमार था")).toBe("Ramesh Kumar");
    expect(parseName("मेरा नाम सुनीता देवी है")).toBe("Sunita Devi");
    expect(parseName("His name was Ramesh Kumar")).toBe("Ramesh Kumar");
    expect(parseName("அவர் பெயர் முருகன்")).toBe("Murugan");
    expect(parseName("रमेश कुमार")).toBe("Ramesh Kumar");
  });
  it("ages", () => {
    expect(parseAge("बयालीस साल")).toBe(42);
    expect(parseAge("मेरी उम्र अड़तीस साल है")).toBe(38);
    expect(parseAge("38 years")).toBe(38);
    expect(parseAge("முப்பத்தெட்டு வயது")).toBe(38);
  });
});

describe("dates and times", () => {
  it("day + month without year picks the most recent past date", () => {
    expect(parseDate("तीन नवंबर को", TODAY)).toBe("2026-11-03");
    expect(parseDate("बारह दिसंबर", TODAY)).toBe("2025-12-12");
    expect(parseDate("November 3rd 2026", TODAY)).toBe("2026-11-03");
    expect(parseDate("3/11/2026", TODAY)).toBe("2026-11-03");
    expect(parseDate("நவம்பர் மூன்று", TODAY)).toBe("2026-11-03");
    expect(parseDate("பன்னிரண்டாம் தேதி நவம்பர்", TODAY)).toBe("2026-11-12");
    expect(parseDate("कल", TODAY)).toBe("2026-11-27");
    expect(parseDate("पाँच दिन पहले", TODAY)).toBe("2026-11-23");
    expect(parseDate("31 फरवरी", TODAY)).toBeNull();
  });
  it("times with Hindi day-part words", () => {
    expect(parseTime("शाम साढ़े सात बजे")).toBe("19:30");
    expect(parseTime("सुबह दस बजे")).toBe("10:00");
    expect(parseTime("रात नौ बजे")).toBe("21:00");
    expect(parseTime("7:30 pm")).toBe("19:30");
    // "same" contains "am": it must not stop "evening" from making this 19:30.
    expect(parseTime("same day, 7:30 in the evening")).toBe("19:30");
    expect(parseTime("7:30 am, same day")).toBe("07:30");
    expect(parseTime("12:15 ambulance came late")).toBe("12:15");
    expect(parseTime("சாயங்காலம் ஏழு மணி")).toBe("19:00");
    expect(parseTime("दोपहर ढाई बजे")).toBe("14:30");
    expect(parseTime("शाम सात")).toBe("19:00");
  });
  it("ages and dates inside a story are not read as clock times", () => {
    expect(parseTime("She was fifty one years old")).toBeNull();
    expect(parseTime("passed away on 3 November after a heart attack")).toBeNull();
    expect(parseTime("अड़तीस साल के थे")).toBeNull();
  });
});

describe("cause, nature, place", () => {
  it("causes", () => {
    expect(parseCause("सड़क दुर्घटना में, ट्रक ने टक्कर मार दी")).toBe("road_accident");
    expect(parseCause("खेत में सांप ने काट लिया")).toBe("snakebite");
    expect(parseCause("पेड़ से गिर गए")).toBe("fall_from_tree");
    expect(parseCause("बीमारी से, बुखार था")).toBe("illness");
    expect(parseCause("दिल का दौरा पड़ा")).toBe("illness");
    expect(parseCause("பாம்பு கடித்து")).toBe("snakebite");
    expect(parseCause("ठनका गिरा")).toBe("lightning");
  });
  it("nature of accident", () => {
    expect(parseAccidentNature("ट्रक ने उनकी बाइक को टक्कर मार दी", "road_accident", "husband")).toBe("Road accident: truck hit his motorcycle");
  });
  it("place", () => {
    expect(parsePlace("बरौनी चौक के पास, हाईवे पर")).toBe("Near Barauni Chowk, Highway");
    expect(parsePlace("near Barauni Chowk on NH 31")).toBe("Near Barauni Chowk on NH-31");
  });
  it("place inside a whole spoken story", () => {
    expect(parseStoryPlace("मेरे पति रमेश कुमार का 20 नवंबर को देहांत हो गया। उस शाम साढ़े सात बजे, बरौनी चौक के पास, नेशनल हाईवे इकतीस पर, एक ट्रक ने उनकी मोटरसाइकिल को टक्कर मार दी।")).toBe("Near Barauni Chowk, NH-31");
    expect(parseStoryPlace("என் கணவர் முருகன் அக்டோபர் இரண்டாம் தேதி காலை பத்து மணிக்கு, கண்டியூர் வயல் அருகே பாம்பு கடித்து, அதே நாள் இறந்துவிட்டார்.")).toBe("Near Kandiyur Field");
    expect(parseStoryPlace("मेरे पिताजी हरि प्रसाद यादव का 5 नवंबर को देहांत हो गया। उसी दिन दोपहर दो बजे, खेत में मोटर चलाते समय करंट लग गया था।")).toBeNull();
  });
  it("address", () => {
    const a = parseAddress("गाँव मोहनपुर, ज़िला समस्तीपुर, बिहार, पिन आठ चार आठ एक शून्य एक");
    expect(a).toMatchObject({ village: "Mohanpur", district: "Samastipur", state: "Bihar", pin: "848101" });
    const b = parseAddress("Vill Mohanpur, Dist Samastipur, Bihar 848101");
    expect(b).toMatchObject({ village: "Mohanpur", district: "Samastipur", state: "Bihar", pin: "848101" });
  });
});

describe("claimant, kyc, docs, yes/no, faq", () => {
  it("claimant role", () => {
    expect(parseClaimantRole("हाँ, मैं ही नॉमिनी हूँ")).toBe("nominee");
    expect(parseClaimantRole("नॉमिनी हमारा बेटा है, वो नाबालिग है")).toBe("appointee");
    expect(parseClaimantRole("कोई नॉमिनी नहीं था")).toBe("legal_heir");
    expect(parseClaimantRole("पता नहीं")).toBe("unknown");
  });
  it("kyc", () => {
    expect(parseKyc("आधार कार्ड है")).toBe("aadhaar");
    expect(parseKyc("वोटर कार्ड")).toBe("epic");
    expect(parseKyc("जॉब कार्ड")).toBe("mgnrega");
  });
  it("docs with negation", () => {
    const d = parseDocs("एफआईआर और मृत्यु प्रमाण पत्र है, पोस्टमार्टम रिपोर्ट नहीं मिली");
    expect(d.have.sort()).toEqual(["death_certificate", "fir"]);
    expect(d.missing).toEqual(["postmortem"]);
    expect(parseDocs("अस्पताल का पर्चा है").have).toEqual(["hospital_record"]);
  });
  it("yes/no", () => {
    expect(parseYesNo("हाँ सही है")).toBe(true);
    expect(parseYesNo("नहीं, गलत है")).toBe(false);
    expect(parseYesNo("ஆமாம் சரி")).toBe(true);
    expect(parseYesNo("இல்லை")).toBe(false);
  });
  it("faq", () => {
    expect(parseFaq("कितना पैसा मिलेगा?")).toBe("how_much");
    expect(parseFaq("क्या अब देर हो गई?")).toBe("late");
    expect(parseFaq("सांप ने काटा")).toBeNull();
  });
});
