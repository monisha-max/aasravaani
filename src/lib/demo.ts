/**
 * Demo families. Each persona is a complete, realistic conversation plus the passbook page the
 * family would photograph. They drive the "watch a demo" mode (no microphone or API key needed)
 * and double as end-to-end tests of the dialogue, rules and form filling.
 *
 * All people, accounts, numbers and addresses are fictional. Mobile numbers use the 98765 test range;
 * account numbers do not belong to any real bank.
 */
import type { Lang, Passbook } from "./types";

export interface Persona {
  id: string;
  lang: Lang;
  title: Record<Lang, string>;
  blurb: Record<Lang, string>;
  /** What the demo is meant to show. */
  shows: string;
  passbook: Passbook | null;
  /** The family's answers in order. "<passbook>" means "photograph the passbook now". */
  lines: string[];
}

/** Active cover: PMSBY Rs 20 and PMJJBY Rs 436 debited at the May 2026 renewal. */
export const PASSBOOK_RAMESH: Passbook = {
  holderName: "RAMESH KUMAR",
  accountNumber: "38471029563",
  bankName: "Uttar Bihar Gramin Bank",
  branch: "Mohanpur",
  ifsc: "UBGB0000417",
  address: "Vill Mohanpur, PO Mohanpur, Dist Samastipur, Bihar 848101",
  txns: [
    { date: "2026-04-18", narration: "CASH DEP", credit: 3000, balance: 4210 },
    { date: "2026-05-04", narration: "PM KISAN DBT", credit: 2000, balance: 6210 },
    { date: "2026-05-26", narration: "PMSBY PREM ATD 2026-27", debit: 20, balance: 6190 },
    { date: "2026-05-26", narration: "PMJJBY PREM ATD 2026-27", debit: 436, balance: 5754 },
    { date: "2026-06-30", narration: "INT CREDIT", credit: 41, balance: 5795 },
    { date: "2026-08-12", narration: "CASH WDL", debit: 1500, balance: 4295 },
    { date: "2026-10-03", narration: "NEFT/WAGES/BHARAT CONST", credit: 6200, balance: 10495 },
    { date: "2026-11-02", narration: "ATM WDL MOHANPUR", debit: 2000, balance: 8495 },
  ],
};

/** Active cover, Tamil Nadu. */
export const PASSBOOK_MURUGAN: Passbook = {
  holderName: "MURUGAN S",
  accountNumber: "6029183746",
  bankName: "Indian Bank",
  branch: "Thiruvaiyaru",
  ifsc: "IDIB000T072",
  address: "Vill Kandiyur, Dist Thanjavur, Tamil Nadu 613202",
  txns: [
    { date: "2026-05-02", narration: "BY CLG MILK SOCIETY", credit: 4800, balance: 7350 },
    { date: "2026-05-22", narration: "PMSBY RENEWAL", debit: 20, balance: 7330 },
    { date: "2026-05-22", narration: "PMJJBY RENEWAL", debit: 436, balance: 6894 },
    { date: "2026-07-15", narration: "UPI/KRISHI SEVA", debit: 1250, balance: 5644 },
    { date: "2026-09-01", narration: "BY CLG MILK SOCIETY", credit: 5100, balance: 10744 },
  ],
};

/**
 * Lapsed cover: the last premiums are May 2024, and the bank sent back the 2025 and 2026 auto-debits as
 * "insufficient balance". In 2026 the passbook shows Rs 96 beside each return: short of the Rs 436
 * Jeevan Jyoti premium, but enough for the Rs 20 Suraksha one. That is the bank's to explain, in writing.
 */
export const PASSBOOK_HARI: Passbook = {
  holderName: "HARI PRASAD YADAV",
  accountNumber: "20918374650",
  bankName: "State Bank of India",
  branch: "Rosera",
  ifsc: "SBIN0003921",
  address: "Vill Bhirha, Dist Samastipur, Bihar 848210",
  txns: [
    { date: "2024-05-25", narration: "PMSBY PREMIUM", debit: 20, balance: 812 },
    { date: "2024-05-25", narration: "PMJJBY PREMIUM", debit: 436, balance: 376 },
    { date: "2025-05-27", narration: "ATD RETURN INSUFF BAL PMSBY", debit: 0, balance: 118 },
    { date: "2025-05-27", narration: "ATD RETURN INSUFF BAL PMJJBY", debit: 0, balance: 118 },
    { date: "2025-11-10", narration: "CASH DEP", credit: 500, balance: 618 },
    { date: "2026-05-26", narration: "ATD RETURN INSUFF BAL PMSBY", debit: 0, balance: 96 },
    { date: "2026-05-26", narration: "ATD RETURN INSUFF BAL PMJJBY", debit: 0, balance: 96 },
    { date: "2026-09-19", narration: "CASH DEP", credit: 300, balance: 396 },
  ],
};

/** Active cover; used for an illness death, where only PMJJBY can pay. */
export const PASSBOOK_KAMALA: Passbook = {
  holderName: "KAMALA RAO",
  accountNumber: "50100283746512",
  bankName: "Canara Bank",
  branch: "Hosur Road",
  ifsc: "CNRB0002216",
  address: "12 Anand Nagar, Hosur Road, Bengaluru, Karnataka 560068",
  txns: [
    { date: "2026-05-01", narration: "PENSION CREDIT", credit: 9000, balance: 21430 },
    { date: "2026-05-29", narration: "PMSBY ATD", debit: 20, balance: 21410 },
    { date: "2026-05-29", narration: "PMJJBY ATD", debit: 436, balance: 20974 },
    { date: "2026-06-01", narration: "PENSION CREDIT", credit: 9000, balance: 29974 },
    { date: "2026-10-01", narration: "PENSION CREDIT", credit: 9000, balance: 31220 },
  ],
};

export const PERSONAS: Persona[] = [
  {
    id: "sunita",
    lang: "hi",
    title: { hi: "सुनीता देवी, समस्तीपुर", en: "Sunita Devi, Samastipur", ta: "சுனிதா தேவி, சமஸ்திபூர்" },
    blurb: {
      hi: "पति की सड़क दुर्घटना में मृत्यु। दोनों बीमा चालू।",
      en: "Husband died in a road accident. Both schemes active.",
      ta: "கணவர் சாலை விபத்தில் இறந்தார். இரண்டு திட்டங்களும் செயலில்.",
    },
    shows: "One spoken paragraph fills most of the form; Rs 4 lakh found from a Rs 456 passbook debit; the branch named; both official forms filled; the missing post-mortem does not stop her.",
    passbook: PASSBOOK_RAMESH,
    lines: [
      "मेरे पति रमेश कुमार का 20 नवंबर को देहांत हो गया। उस शाम साढ़े सात बजे, बरौनी चौक के पास, नेशनल हाईवे इकतीस पर, एक ट्रक ने उनकी मोटरसाइकिल को टक्कर मार दी। उसी दिन वो चले गए। अड़तीस साल के थे।",
      "<passbook>",
      "हाँ, मैं ही नॉमिनी हूँ",
      "मेरा नाम सुनीता देवी है, पैंतीस साल",
      "नौ आठ सात छह पाँच चार तीन दो एक शून्य",
      "हाँ",
      "मेरा खाता भी वहीं, मोहनपुर शाखा में है। नंबर है छह दो दो शून्य एक नौ आठ तीन सात चार पाँच",
      "हाँ",
      "मृत्यु प्रमाण पत्र, एफआईआर और मेरा आधार कार्ड है। पोस्टमार्टम रिपोर्ट अभी नहीं मिली।",
    ],
  },
  {
    id: "lakshmi",
    lang: "ta",
    title: { hi: "लक्ष्मी, तंजावुर", en: "Lakshmi, Thanjavur", ta: "லட்சுமி, தஞ்சாவூர்" },
    blurb: {
      hi: "पति को खेत में सांप ने काटा। FIR की ज़रूरत नहीं।",
      en: "Husband died of snakebite in the field. No FIR needed.",
      ta: "கணவர் வயலில் பாம்பு கடித்து இறந்தார். FIR தேவையில்லை.",
    },
    shows: "Tamil end to end; the form's own snakebite footnote lets a hospital record replace FIR and post-mortem, and is highlighted to show at the bank; late filing is a note, not a rejection.",
    passbook: PASSBOOK_MURUGAN,
    lines: [
      "என் கணவர் முருகன் அக்டோபர் இரண்டாம் தேதி காலை பத்து மணிக்கு, கண்டியூர் வயல் அருகே பாம்பு கடித்து, அதே நாள் இறந்துவிட்டார். அவருக்கு நாற்பத்திநான்கு வயது.",
      "<passbook>",
      "ஆம், நான் தான் நாமினி",
      "என் பெயர் லட்சுமி, நாற்பது வயது",
      "ஒன்பது எட்டு ஏழு ஆறு ஐந்து நான்கு மூன்று இரண்டு ஒன்று ஒன்று",
      "ஆம்",
      "என் கணக்கும் அதே வங்கி, அதே கிளையில் தான். எண் ஆறு பூஜ்யம் ஏழு மூன்று ஒன்று எட்டு ஐந்து இரண்டு நான்கு ஒன்பது",
      "ஆம்",
      "ஆம், மருத்துவமனை சீட்டு இருக்கு, ஆதார் அட்டையும் இருக்கு",
    ],
  },
  {
    id: "rekha",
    lang: "hi",
    title: { hi: "रेखा यादव, रोसड़ा", en: "Rekha Yadav, Rosera", ta: "ரேகா யாதவ், ரோசேரா" },
    blurb: {
      hi: "पिता की मृत्यु। बैंक ने इस साल का प्रीमियम लौटा दिया।",
      en: "Father died. The bank sent this year's premium back.",
      ta: "தந்தை இறந்தார். இந்த ஆண்டு பிரீமியத்தை வங்கி திருப்பி அனுப்பியது.",
    },
    shows: "Honesty both ways: the passbook shows no cover this year, and says so plainly. But it also shows Rs 96 in the account the day the bank returned the Rs 20 Suraksha premium as 'insufficient balance'. Aasra says that is for the bank to explain, and prints the questions for the branch to answer in writing with the claim form.",
    passbook: PASSBOOK_HARI,
    lines: [
      "मेरे पिताजी हरि प्रसाद यादव का 5 नवंबर को देहांत हो गया। उसी दिन दोपहर दो बजे, खेत में मोटर चलाते समय करंट लग गया था। बावन साल के थे।",
      "<passbook>",
      "हाँ, तैयार कर दीजिए",
      "भिरहा गाँव में",
      "हाँ, मैं ही नॉमिनी हूँ",
      "मेरा नाम रेखा यादव है, उनतीस साल",
      "नौ आठ सात छह पाँच चार तीन दो एक तीन",
      "हाँ",
      "मेरा खाता भी वहीं, रोसड़ा शाखा में है। नंबर है दो शून्य नौ तीन एक आठ चार सात छह पाँच दो",
      "हाँ",
      "मृत्यु प्रमाण पत्र, एफआईआर, पोस्टमार्टम रिपोर्ट और मेरा आधार कार्ड है।",
    ],
  },
  {
    id: "anand",
    lang: "en",
    title: { hi: "आनंद राव, बेंगलुरु", en: "Anand Rao, Bengaluru", ta: "ஆனந்த் ராவ், பெங்களூரு" },
    blurb: {
      hi: "माँ की दिल के दौरे से मृत्यु। सिर्फ़ जीवन ज्योति।",
      en: "Mother died of a heart attack. Only PMJJBY applies.",
      ta: "தாய் மாரடைப்பால் இறந்தார். ஜீவன் ஜோதி மட்டும்.",
    },
    shows: "English; illness rules out the accident scheme but PMJJBY still pays Rs 2 lakh; any one proof of death is enough.",
    passbook: PASSBOOK_KAMALA,
    lines: [
      "My mother Kamala Rao passed away on 18 November after a heart attack. She was fifty one years old.",
      "<passbook>",
      "yes, I am the nominee",
      "My name is Anand Rao, I am twenty eight years old",
      "nine eight seven six five zero one two three four",
      "yes",
      "My account is in the same branch, number five zero one zero zero four four seven one two nine three eight",
      "yes",
      "I have the death certificate, the hospital discharge summary and my PAN card",
    ],
  },
];

export function personaById(id: string): Persona | undefined {
  return PERSONAS.find((p) => p.id === id);
}
