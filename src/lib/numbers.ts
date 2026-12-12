/**
 * Spoken-number handling for Hindi, English and Tamil.
 * People read account numbers digit by digit ("teen aath chaar"), in pairs ("adtees saintalees"),
 * with "double"/"triple", or as digits that a speech recogniser already wrote out. All of these
 * must become the same digit string.
 */

/** Normalises Devanagari spelling variants so "पाँच" / "पांच" and "ज़ीरो" / "जीरो" match. */
export function norm(s: string): string {
  return s
    .normalize("NFC")
    .replace(/़/g, "") // nukta
    .replace(/ँ/g, "ं") // chandrabindu -> anusvara
    .replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)))
    .replace(/[௦-௯]/g, (d) => String("௦௧௨௩௪௫௬௭௮௯".indexOf(d)))
    .toLowerCase();
}

const HINDI_0_100 = [
  "शून्य", "एक", "दो", "तीन", "चार", "पांच", "छह", "सात", "आठ", "नौ", "दस",
  "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस", "बीस",
  "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस", "तीस",
  "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस", "चालीस",
  "इकतालीस", "बयालीस", "तैंतालीस", "चवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास", "पचास",
  "इक्यावन", "बावन", "तिरपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ", "साठ",
  "इकसठ", "बासठ", "तिरसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर", "सत्तर",
  "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उन्यासी", "अस्सी",
  "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी", "नब्बे",
  "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे", "सौ",
];

const EXTRA: Record<string, number> = {
  // Hindi spelling variants
  "छः": 6, "छे": 6, "छ": 6, "पन्द्रह": 15, "सत्रा": 17, "उन्तीस": 29, "इकत्तीस": 31, "बियालीस": 42, "चौवालीस": 44,
  "सुन्ना": 0, "सून्य": 0, "शुन्य": 0, "जीरो": 0, "ज़ीरो": 0,
  // English number words as Hindi speech recognisers often write them
  "वन": 1, "टू": 2, "थ्री": 3, "फोर": 4, "फ़ोर": 4, "फाइव": 5, "फ़ाइव": 5, "सिक्स": 6, "सेवन": 7, "एट": 8, "नाइन": 9, "टेन": 10,
  // English
  zero: 0, oh: 0, o: 0, nil: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Tamil
  "பூஜ்யம்": 0, "சுழியம்": 0, "சைபர்": 0, "ஜீரோ": 0, "ஒன்று": 1, "ஒண்ணு": 1, "இரண்டு": 2, "ரெண்டு": 2, "மூன்று": 3, "மூணு": 3,
  "நான்கு": 4, "நாலு": 4, "ஐந்து": 5, "அஞ்சு": 5, "ஆறு": 6, "ஏழு": 7, "எட்டு": 8, "ஒன்பது": 9, "பத்து": 10,
  "இருபது": 20, "முப்பது": 30, "நாற்பது": 40, "ஐம்பது": 50, "அறுபது": 60, "எழுபது": 70, "எண்பது": 80, "தொண்ணூறு": 90,
};

const TAMIL_TENS_PREFIX: Record<string, number> = {
  "இருபத்தி": 20, "இருபத்து": 20, "முப்பத்தி": 30, "முப்பத்து": 30, "நாற்பத்தி": 40, "நாற்பத்து": 40,
  "ஐம்பத்தி": 50, "ஐம்பத்து": 50, "அறுபத்தி": 60, "அறுபத்து": 60, "எழுபத்தி": 70, "எழுபத்து": 70,
  "எண்பத்தி": 80, "எண்பத்து": 80, "தொண்ணூற்றி": 90, "தொண்ணூற்று": 90,
};
const TAMIL_UNITS: Record<string, number> = {
  "ஒன்று": 1, "ஒரு": 1, "இரண்டு": 2, "மூன்று": 3, "நான்கு": 4, "ஐந்து": 5, "ஆறு": 6, "ஏழு": 7, "எட்டு": 8, "ஒன்பது": 9,
};

const WORD_VALUE = new Map<string, number>();
HINDI_0_100.forEach((w, i) => WORD_VALUE.set(norm(w), i));
for (const [w, v] of Object.entries(EXTRA)) WORD_VALUE.set(norm(w), v);

/** Value of a single spoken number token, or null. Handles fused Tamil compounds like "நாற்பத்திரண்டு". */
export function wordValue(token: string): number | null {
  const t = norm(token).replace(/[.,!?।]/g, "");
  if (/^\d+$/.test(t)) return Number(t);
  const v = WORD_VALUE.get(t);
  if (v != null) return v;
  for (const [pre, tens] of Object.entries(TAMIL_TENS_PREFIX)) {
    if (t.startsWith(pre)) {
      const rest = t.slice(pre.length);
      if (!rest) return tens;
      for (const [u, uv] of Object.entries(TAMIL_UNITS)) if (rest === u || ("ி" + rest).endsWith(u.slice(1))) return tens + uv;
    }
  }
  // Fused Tamil compounds drop the leading vowel of the unit, e.g. நாற்பத் + (இ)ரண்டு
  for (const [pre, tens] of Object.entries(TAMIL_TENS_PREFIX)) {
    const stem = pre.slice(0, -1);
    if (t.startsWith(stem) && t.length > stem.length) {
      const rest = t.slice(stem.length);
      for (const [u, uv] of Object.entries(TAMIL_UNITS)) if (rest.endsWith(u.slice(1)) && rest.length <= u.length + 1) return tens + uv;
    }
  }
  return null;
}

const DOUBLE = new Set(["double", "डबल", "டபுள்"].map(norm));
const TRIPLE = new Set(["triple", "ट्रिपल", "ட்ரிபிள்"].map(norm));

export { joinTens };

export function tokens(s: string): string[] {
  return norm(s)
    .replace(/[,.;:!?।()\-–—/]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Extracts a digit string from speech: "तीन आठ चार सात", "38 47", "double five", "nine eight 7".
 * Number words above 9 contribute their digits ("अड़तीस" -> "38"), which is how people read pairs.
 */
/** "twenty" + "eight" -> 28. Hindi and Tamil fuse these into one word, English does not. */
function joinTens(toks: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i];
    const b = toks[i + 1];
    const va = /^[a-z]+$/.test(a) ? wordValue(a) : null;
    const vb = b && /^[a-z]+$/.test(b) ? wordValue(b) : null;
    if (va != null && va >= 20 && va <= 90 && va % 10 === 0 && vb != null && vb >= 1 && vb <= 9) {
      out.push(String(va + vb));
      i++;
    } else out.push(a);
  }
  return out;
}

export function spokenDigits(s: string): string {
  const toks = joinTens(tokens(s));
  let out = "";
  let repeat = 1;
  for (const t of toks) {
    if (DOUBLE.has(t)) { repeat = 2; continue; }
    if (TRIPLE.has(t)) { repeat = 3; continue; }
    if (/^\d+$/.test(t)) { out += t.repeat(repeat); repeat = 1; continue; }
    const v = wordValue(t);
    if (v != null && v < 100) { out += String(v).repeat(repeat); repeat = 1; continue; }
    repeat = 1;
  }
  return out;
}

/** Finds the first number in a phrase, as a value (for ages, days of the month). */
export function firstNumber(s: string, min = 0, max = 200): number | null {
  for (const t of joinTens(tokens(s))) {
    const v = wordValue(t);
    if (v != null && v >= min && v <= max) return v;
  }
  return null;
}

const LETTER_NAMES: Record<string, string> = {
  "ए": "A", "बी": "B", "सी": "C", "डी": "D", "ई": "E", "एफ": "F", "जी": "G", "एच": "H", "आई": "I", "जे": "J",
  "के": "K", "एल": "L", "एम": "M", "एन": "N", "ओ": "O", "पी": "P", "क्यू": "Q", "आर": "R", "एस": "S", "टी": "T",
  "यू": "U", "वी": "V", "डब्ल्यू": "W", "डबल्यू": "W", "एक्स": "X", "वाई": "Y", "जेड": "Z", "ज़ेड": "Z",
  "ஏ": "A", "பி": "B", "சி": "C", "டி": "D", "இ": "E", "எஃப்": "F", "ஜி": "G", "எச்": "H", "ஐ": "I", "ஜே": "J",
  "கே": "K", "எல்": "L", "எம்": "M", "என்": "N", "ஓ": "O", "க்யூ": "Q", "ஆர்": "R", "எஸ்": "S", "யு": "U",
  "வி": "V", "டபிள்யூ": "W", "எக்ஸ்": "X", "ஒய்": "Y", "இசட்": "Z",
};
const LETTERS = new Map(Object.entries(LETTER_NAMES).map(([k, v]) => [norm(k), v]));
const FOR_WORD = new Set(["for", "फॉर", "फ़ॉर", "फोर", "ஃபார்"].map(norm));
const isLetter = (t: string) => /^[a-z]$/.test(t) || LETTERS.has(t);

/**
 * Parses a spelled-out IFSC: four letters, a zero, then six letters or digits.
 * "एन वी जी बी ज़ीरो ज़ीरो ज़ीरो वन टू थ्री फ़ोर" -> "NVGB0001234". Returns null if it does not fit the format.
 */
export function spokenIfsc(s: string): string | null {
  // Typed whole ("SBIN0001234", "SBIN 0001234"). Bounded, so the letters of other words never join in:
  // "s for sugar b i n 0001234" squeezed together contains "RBIN0001234".
  const direct = s.toUpperCase().match(/(?<![A-Z0-9])([A-Z]{4})\s?(0[A-Z0-9]{6})(?![A-Z0-9])/);
  if (direct) return direct[1] + direct[2];
  let out = "";
  let repeat = 1;
  const toks = tokens(s);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    // "S for Sugar", "B as in Bombay": the letter counts, the word that spells it does not.
    if (FOR_WORD.has(toks[i - 1] ?? "") && i >= 2 && isLetter(toks[i - 2])) continue;
    if (toks[i - 1] === "as" && t === "in") continue;
    if (toks[i - 2] === "as" && toks[i - 1] === "in" && i >= 3 && isLetter(toks[i - 3])) continue;
    if (FOR_WORD.has(t) && isLetter(toks[i - 1] ?? "") && toks[i + 1] != null) continue;
    if (t === "as" && toks[i + 1] === "in" && isLetter(toks[i - 1] ?? "")) continue;
    if (DOUBLE.has(t)) { repeat = 2; continue; }
    if (TRIPLE.has(t)) { repeat = 3; continue; }
    let piece: string | null = null;
    const v = /^[a-z]$/.test(t) ? null : wordValue(t);
    if (/^[a-z]$/.test(t)) piece = t.toUpperCase();
    else if (LETTERS.has(t)) piece = LETTERS.get(t)!;
    else if (v != null && v < 10 && !/^\d+$/.test(t)) piece = String(v); // "zero", "ज़ीरो" before the alnum branch
    else if (/^[a-z0-9]+$/.test(t)) piece = t.toUpperCase();
    if (piece) { out += piece.repeat(repeat); }
    repeat = 1;
  }
  // The fifth character of every IFSC is zero; recognisers often hear it as the letter O.
  if (out.length === 11 && out[4] === "O") out = out.slice(0, 4) + "0" + out.slice(5);
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(out) ? out : null;
}

const SPEAK_DIGIT: Record<"hi" | "en" | "ta", string[]> = {
  hi: ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"],
  ta: ["பூஜ்யம்", "ஒன்று", "இரண்டு", "மூன்று", "நான்கு", "ஐந்து", "ஆறு", "ஏழு", "எட்டு", "ஒன்பது"],
};

/**
 * Reads digits back one at a time, in groups, so the listener can check each one.
 * Groups of 4 for account numbers, 5+5 for mobiles.
 */
export function readBackDigits(digits: string, lang: "hi" | "en" | "ta", group = 4): string {
  const words = [...digits].map((d) => SPEAK_DIGIT[lang][Number(d)] ?? d);
  const groups: string[] = [];
  for (let i = 0; i < words.length; i += group) groups.push(words.slice(i, i + group).join(" "));
  return groups.join(" ... ");
}

export function readBackLetters(code: string, lang: "hi" | "en" | "ta"): string {
  return [...code].map((c) => (/\d/.test(c) ? SPEAK_DIGIT[lang][Number(c)] : c)).join(" ");
}
