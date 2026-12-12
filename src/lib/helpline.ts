/**
 * Jan Suraksha toll-free numbers, one per state, copied from the official list at
 * jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf (checked 12 Dec 2026). Each line is run by that
 * state's SLBC convenor bank. The list names no single national number, so Aasra never says one:
 * it gives the number for the family's state, or shows the whole list when the state is not known.
 */
import type { Lang } from "./types";

export const TOLLFREE_SOURCE = "jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf";

/**
 * Tele-MANAS, the government's tele-mental-health line: 14416, also 1-800-891-4416. The site calls it
 * "24X7 tele-mental health services" and "free mental health counselling" (telemanas.mohfw.gov.in,
 * checked 12 Dec 2026). Said when someone is overwhelmed, or speaks of not wanting to live.
 */
export const TELE_MANAS = "14416";
export const TELE_MANAS_LONG = "1-800-891-4416";
export const TELE_MANAS_SOURCE = "telemanas.mohfw.gov.in";

export interface TollFree {
  /** The state name as nlu.parseState returns it. */
  state: string;
  bank: string;
  /** As printed in the list. Uttar Pradesh has two. */
  numbers: string[];
}

/** In the order of the official list. Jammu & Kashmir and Ladakh are not in it. */
export const TOLLFREE: TollFree[] = [
  { state: "Andhra Pradesh", bank: "Union Bank of India", numbers: ["1800-425-8525"] },
  { state: "Andaman and Nicobar Islands", bank: "State Bank of India", numbers: ["1800-345-4545"] },
  { state: "Arunachal Pradesh", bank: "State Bank of India", numbers: ["1800-345-3616"] },
  { state: "Assam", bank: "State Bank of India", numbers: ["1800-345-3756"] },
  { state: "Bihar", bank: "State Bank of India", numbers: ["1800-345-6195"] },
  { state: "Chandigarh", bank: "Punjab National Bank", numbers: ["1800-180-1111"] },
  { state: "Chhattisgarh", bank: "State Bank of India", numbers: ["1800-233-4358"] },
  { state: "Dadra and Nagar Haveli", bank: "Bank of Baroda", numbers: ["1800-225-885"] },
  { state: "Daman and Diu", bank: "Bank of Baroda", numbers: ["1800-225-885"] },
  { state: "Delhi", bank: "Punjab National Bank", numbers: ["1800-1800-124"] },
  { state: "Goa", bank: "State Bank of India", numbers: ["1800-2333-202"] },
  { state: "Gujarat", bank: "Bank of Baroda", numbers: ["1800-225-885"] },
  { state: "Haryana", bank: "Punjab National Bank", numbers: ["1800-180-1111"] },
  { state: "Himachal Pradesh", bank: "UCO Bank", numbers: ["1800-180-8053"] },
  { state: "Jharkhand", bank: "Bank of India", numbers: ["1800-345-6576"] },
  { state: "Karnataka", bank: "Canara Bank", numbers: ["1800-4259-7777"] },
  { state: "Kerala", bank: "Canara Bank", numbers: ["1800-425-11222"] },
  { state: "Lakshadweep", bank: "Canara Bank", numbers: ["1800-4259-7777"] },
  { state: "Madhya Pradesh", bank: "Central Bank of India", numbers: ["1800-233-4035"] },
  { state: "Maharashtra", bank: "Bank of Maharashtra", numbers: ["1800-102-2636"] },
  { state: "Manipur", bank: "State Bank of India", numbers: ["1800-345-3858"] },
  { state: "Meghalaya", bank: "State Bank of India", numbers: ["1800-345-3658"] },
  { state: "Mizoram", bank: "State Bank of India", numbers: ["1800-345-3660"] },
  { state: "Nagaland", bank: "State Bank of India", numbers: ["1800-345-3708"] },
  { state: "Odisha", bank: "UCO Bank", numbers: ["1800-345-6551"] },
  { state: "Puducherry", bank: "Indian Bank", numbers: ["1800-4250-0000"] },
  { state: "Punjab", bank: "Punjab National Bank", numbers: ["1800-180-1111"] },
  { state: "Rajasthan", bank: "Bank of Baroda", numbers: ["1800-180-6546"] },
  { state: "Sikkim", bank: "State Bank of India", numbers: ["1800-345-3256"] },
  { state: "Telangana", bank: "State Bank of India", numbers: ["1800-425-8933"] },
  { state: "Tamil Nadu", bank: "Indian Overseas Bank", numbers: ["1800-425-4415"] },
  { state: "Uttar Pradesh", bank: "Bank of Baroda", numbers: ["1800-102-4455", "1800-223-344"] },
  { state: "Uttarakhand", bank: "State Bank of India", numbers: ["1800-180-4167"] },
  { state: "West Bengal", bank: "Punjab National Bank", numbers: ["1800-345-3343"] },
  { state: "Tripura", bank: "Punjab National Bank", numbers: ["1800-345-3343"] },
];

/** State names as the voice says them. Tamil names need native review, like the rest of the Tamil copy. */
const STATE_SPOKEN: Record<string, { hi: string; ta: string }> = {
  "Andhra Pradesh": { hi: "आंध्र प्रदेश", ta: "ஆந்திரப் பிரதேசம்" },
  "Andaman and Nicobar Islands": { hi: "अंडमान और निकोबार", ta: "அந்தமான் நிக்கோபார்" },
  "Arunachal Pradesh": { hi: "अरुणाचल प्रदेश", ta: "அருணாச்சலப் பிரதேசம்" },
  Assam: { hi: "असम", ta: "அசாம்" },
  Bihar: { hi: "बिहार", ta: "பீகார்" },
  Chandigarh: { hi: "चंडीगढ़", ta: "சண்டிகர்" },
  Chhattisgarh: { hi: "छत्तीसगढ़", ta: "சத்தீஸ்கர்" },
  "Dadra and Nagar Haveli": { hi: "दादरा और नगर हवेली", ta: "தாத்ரா நகர் ஹவேலி" },
  "Daman and Diu": { hi: "दमन और दीव", ta: "டாமன் டியூ" },
  Delhi: { hi: "दिल्ली", ta: "டெல்லி" },
  Goa: { hi: "गोवा", ta: "கோவா" },
  Gujarat: { hi: "गुजरात", ta: "குஜராத்" },
  Haryana: { hi: "हरियाणा", ta: "ஹரியானா" },
  "Himachal Pradesh": { hi: "हिमाचल प्रदेश", ta: "இமாச்சலப் பிரதேசம்" },
  "Jammu and Kashmir": { hi: "जम्मू और कश्मीर", ta: "ஜம்மு காஷ்மீர்" },
  Jharkhand: { hi: "झारखंड", ta: "ஜார்க்கண்ட்" },
  Karnataka: { hi: "कर्नाटक", ta: "கர்நாடகா" },
  Kerala: { hi: "केरल", ta: "கேரளா" },
  Ladakh: { hi: "लद्दाख", ta: "லடாக்" },
  Lakshadweep: { hi: "लक्षद्वीप", ta: "லட்சத்தீவு" },
  "Madhya Pradesh": { hi: "मध्य प्रदेश", ta: "மத்தியப் பிரதேசம்" },
  Maharashtra: { hi: "महाराष्ट्र", ta: "மகாராஷ்டிரா" },
  Manipur: { hi: "मणिपुर", ta: "மணிப்பூர்" },
  Meghalaya: { hi: "मेघालय", ta: "மேகாலயா" },
  Mizoram: { hi: "मिज़ोरम", ta: "மிசோரம்" },
  Nagaland: { hi: "नगालैंड", ta: "நாகாலாந்து" },
  Odisha: { hi: "ओडिशा", ta: "ஒடிசா" },
  Puducherry: { hi: "पुडुचेरी", ta: "புதுச்சேரி" },
  Punjab: { hi: "पंजाब", ta: "பஞ்சாப்" },
  Rajasthan: { hi: "राजस्थान", ta: "ராஜஸ்தான்" },
  Sikkim: { hi: "सिक्किम", ta: "சிக்கிம்" },
  "Tamil Nadu": { hi: "तमिलनाडु", ta: "தமிழ்நாடு" },
  Telangana: { hi: "तेलंगाना", ta: "தெலங்கானா" },
  Tripura: { hi: "त्रिपुरा", ta: "திரிபுரா" },
  "Uttar Pradesh": { hi: "उत्तर प्रदेश", ta: "உத்தரப் பிரதேசம்" },
  Uttarakhand: { hi: "उत्तराखंड", ta: "உத்தராகண்ட்" },
  "West Bengal": { hi: "पश्चिम बंगाल", ta: "மேற்கு வங்காளம்" },
};

export function stateSpoken(state: string, lang: Lang): string {
  if (lang === "en") return state;
  return STATE_SPOKEN[state]?.[lang] ?? state;
}

export function tollFreeFor(state: string | null | undefined): TollFree | null {
  if (!state) return null;
  return TOLLFREE.find((t) => t.state === state) ?? null;
}

/** "1800-425-4415" → "1800 425 4415": spaces let speechText read it in groups, one digit at a time. */
export function numberSpoken(n: string): string {
  return n.replace(/\s*-\s*/g, " ");
}

/**
 * One sentence that gives the right number, ready to drop after "call the Jan Suraksha toll-free
 * line". With no state yet, it points at the list on screen rather than guessing a number.
 */
export function tollFreeSentence(lang: Lang, state: string | null | undefined): string {
  const t = tollFreeFor(state);
  if (t) {
    const s = stateSpoken(t.state, lang);
    const n = numberSpoken(t.numbers[0]);
    return {
      hi: `${s} का नंबर है ${n}।`,
      en: `The number for ${s} is ${n}.`,
      ta: `${s} எண்: ${n}.`,
    }[lang];
  }
  if (state) {
    const s = stateSpoken(state, lang);
    return {
      hi: `सरकारी सूची में ${s} का नंबर नहीं दिया गया है, इसलिए अपनी बैंक शाखा से पूछिए।`,
      en: `The official list gives no number for ${s}, so please ask at your bank branch.`,
      ta: `அதிகாரப்பூர்வ பட்டியலில் ${s}-க்கு எண் இல்லை, எனவே உங்கள் வங்கிக் கிளையில் கேளுங்கள்.`,
    }[lang];
  }
  return {
    hi: "हर राज्य का अलग नंबर है। अपने राज्य का नंबर स्क्रीन पर चुन लीजिए।",
    en: "Each state has its own number. Pick your state on the screen to see it.",
    ta: "ஒவ்வொரு மாநிலத்துக்கும் தனி எண் உள்ளது. திரையில் உங்கள் மாநிலத்தைத் தேர்ந்தெடுத்தால் எண் தெரியும்.",
  }[lang];
}

/** For the printed pages: the state's number if known, then where the full list is. One string per line. */
export function tollFreePrinted(state: string | null | undefined): string[] {
  const t = tollFreeFor(state);
  if (t) return [`Jan Suraksha toll-free for ${t.state}: ${t.numbers.join(" / ")}`, `Every state's number: ${TOLLFREE_SOURCE}`];
  return [`Jan Suraksha toll-free numbers, state by state: ${TOLLFREE_SOURCE}`];
}
