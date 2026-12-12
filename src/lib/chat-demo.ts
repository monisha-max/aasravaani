/**
 * Demo conversations for the chat. Each one is a whole chat a real family might have, and doubles as
 * an end-to-end test of chat.ts. All people, accounts, numbers and addresses are fictional; mobiles use
 * the 98765 test range and account numbers belong to no real bank.
 */
import type { ChatState } from "./chat";
import { PASSBOOK_RAMESH, PERSONAS } from "./demo";
import type { Lang, Passbook } from "./types";

/** Bihar. PMSBY renewed in May 2026; never joined PMJJBY. The check finds the gap and fills the form. */
export const PASSBOOK_GEETA: Passbook = {
  holderName: "GEETA DEVI",
  accountNumber: "41029387561",
  bankName: "Dakshin Bihar Gramin Bank",
  branch: "Belaganj",
  ifsc: "DBGB0000512",
  address: "Vill Belaganj, PO Belaganj, Dist Gaya, Bihar 804403",
  txns: [
    { date: "2026-04-11", narration: "CASH DEP", credit: 1500, balance: 2310 },
    { date: "2026-05-06", narration: "PM KISAN DBT", credit: 2000, balance: 4310 },
    { date: "2026-05-28", narration: "PMSBY PREM ATD 2026-27", debit: 20, balance: 4290 },
    { date: "2026-06-30", narration: "INT CREDIT", credit: 18, balance: 4308 },
    { date: "2026-07-14", narration: "MGNREGA WAGES", credit: 3120, balance: 7428 },
    { date: "2026-08-20", narration: "ATM WDL GAYA", debit: 2500, balance: 4928 },
    { date: "2026-10-05", narration: "UPI/RAHUL KIRANA", debit: 640, balance: 4288 },
    { date: "2026-11-18", narration: "SMS CHRG", debit: 15, balance: 4273 },
  ],
};

/** Tamil Nadu. Both covers paid in 2025; the bank sent back the May 2026 auto-debits with Rs 12 in the account, short of either premium. */
export const PASSBOOK_SELVI: Passbook = {
  holderName: "SELVI K",
  accountNumber: "5038291746",
  bankName: "Indian Bank",
  branch: "Kumbakonam",
  ifsc: "IDIB000K118",
  address: "No 12, Mettu Street, Thiruvidaimarudur, Dist Thanjavur, Tamil Nadu 612104",
  txns: [
    { date: "2025-04-20", narration: "BY CLG MILK SOCIETY", credit: 3900, balance: 4620 },
    { date: "2025-05-27", narration: "PMSBY RENEWAL", debit: 20, balance: 4600 },
    { date: "2025-05-27", narration: "PMJJBY RENEWAL", debit: 436, balance: 4164 },
    { date: "2025-09-02", narration: "ATM WDL", debit: 2500, balance: 1664 },
    { date: "2026-03-15", narration: "UPI/MEDICAL", debit: 1652, balance: 12 },
    { date: "2026-05-27", narration: "ATD RETURN INSUFF BAL PMSBY", balance: 12 },
    { date: "2026-05-27", narration: "ATD RETURN INSUFF BAL PMJJBY", balance: 12 },
    { date: "2026-07-03", narration: "BY CLG MILK SOCIETY", credit: 4100, balance: 4112 },
    { date: "2026-10-10", narration: "CASH WDL", debit: 2000, balance: 2112 },
  ],
};

export interface ChatDemo {
  id: string;
  lang: Lang;
  title: Record<Lang, string>;
  blurb: Record<Lang, string>;
  passbook: Passbook | null;
  /** Messages in order. "<passbook>" means "photograph the passbook now". */
  lines: string[];
}

const sunita = PERSONAS.find((p) => p.id === "sunita")!;

export const CHAT_DEMOS: ChatDemo[] = [
  {
    id: "geeta",
    lang: "hi",
    title: { hi: "गीता देवी, गया", en: "Geeta Devi, Gaya", ta: "கீதா தேவி, கயா" },
    blurb: {
      hi: "₹20 वाला बीमा चालू, जीवन बीमा कभी लिया ही नहीं। जाँच, फिर फ़ॉर्म।",
      en: "Accident cover on, life cover never taken. A check, then the form.",
      ta: "விபத்துக் காப்பீடு உள்ளது, ஆயுள் காப்பீடு எடுக்கவே இல்லை. சரிபார்ப்பு, பிறகு படிவம்.",
    },
    passbook: PASSBOOK_GEETA,
    lines: [
      "मेरा बीमा चालू है क्या? पता करना है",
      "<passbook>",
      "हाँ",
      "हाँ, भर दीजिए",
      "चौदह मार्च उन्नीस सौ बानवे",
      "हाँ",
      "पति का नाम महेश पासवान",
      "हाँ",
      "नौ आठ सात छह पाँच शून्य एक दो तीन चार",
      "हाँ",
      "हाँ",
      "आधार कार्ड",
      "मेरे पति महेश पासवान",
      "अड़तीस साल",
      "हाँ",
      "हाँ",
    ],
  },
  {
    id: "selvi",
    lang: "ta",
    title: { hi: "सेल्वी, तंजावुर", en: "Selvi, Thanjavur", ta: "செல்வி, தஞ்சாவூர்" },
    blurb: {
      hi: "मई में बैलेंस कम था, दोनों बीमा बंद हो गए। उसे पता नहीं था।",
      en: "Balance was short in May; both covers stopped. She did not know.",
      ta: "மே மாதம் இருப்பு குறைவு; இரண்டு காப்பீடும் நின்றுவிட்டன. அவருக்குத் தெரியவில்லை.",
    },
    passbook: PASSBOOK_SELVI,
    lines: [
      "என் காப்பீடு செயலில் இருக்கா?",
      "<passbook>",
      "ஆம்",
      "5 ஆகஸ்ட் 1981",
      "ஆம்",
      "என் கணவர் பெயர் குமார்",
      "ஆம்",
      "98765 43210",
      "ஆம்",
      "ஆம்",
      "வாக்காளர் அட்டை",
      "இல்லை",
      "என் மகள் பிரியா",
      "16 வயது",
      "ஆம்",
      "என் கணவர் குமார்",
      "ஆம்",
    ],
  },
  {
    id: "arjun",
    lang: "en",
    title: { hi: "अर्जुन मेहता, पुणे", en: "Arjun Mehta, Pune", ta: "அர்ஜுன் மேத்தா, புனே" },
    blurb: {
      hi: "पहली नौकरी, कोई बीमा नहीं। बिना पासबुक, सिर्फ़ बोलकर।",
      en: "First job, no insurance. No passbook, just talking.",
      ta: "முதல் வேலை, காப்பீடு இல்லை. பாஸ்புக் இல்லாமல், பேசியே.",
    },
    passbook: null,
    lines: [
      "I want to join the 20 rupee insurance",
      "12 August 1998",
      "both",
      "My name is Arjun Mehta",
      "Father's name is Suresh Mehta",
      "Flat 4, Shivaji Nagar, Pune, Maharashtra",
      "District Pune, PIN four one one zero zero five",
      "yes",
      "nine eight seven six five zero one one two two",
      "yes",
      "three nine one two zero four four eight five five six one",
      "yes",
      "Aadhaar",
      "no",
      "my mother Kavita Mehta",
      "she is 54 years old",
      "yes",
      "yes",
    ],
  },
  {
    id: "sunita",
    lang: "hi",
    title: sunita.title,
    blurb: sunita.blurb,
    passbook: sunita.passbook,
    lines: sunita.lines,
  },
];

export function chatDemoById(id: string): ChatDemo | undefined {
  return CHAT_DEMOS.find((d) => d.id === id);
}

/** The example passbook behind the "use an example" chip: a check example, or the claim example. */
export function examplePassbook(state: Pick<ChatState, "lang" | "flow">): Passbook {
  if (state.flow === "claim") return PASSBOOK_RAMESH;
  return state.lang === "ta" ? PASSBOOK_SELVI : PASSBOOK_GEETA;
}
