/**
 * Minimal Devanagari / Tamil to Latin transliteration, used only as a fallback when a name or place
 * reaches the PDF in Indic script. The official forms are English, and the standard PDF fonts cannot
 * shape Indic scripts, so stamped text must be Latin. When a language model is configured it is asked
 * for a Latin spelling first; this keeps the PDF legible when it is not. The family sees and can
 * correct every spelling on screen before downloading.
 */

const DEV_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};
const DEV_MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o",
};
const DEV_CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
  "ष": "sh", "स": "s", "ह": "h", "ळ": "l",
};
const NUKTA_CONS: Record<string, string> = { "क": "q", "ख": "kh", "ग": "g", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f" };
const DEV_DIGITS = "०१२३४५६७८९";

const TA_VOWELS: Record<string, string> = { "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo", "எ": "e", "ஏ": "e", "ஐ": "ai", "ஒ": "o", "ஓ": "o", "ஔ": "au" };
const TA_MATRAS: Record<string, string> = { "ா": "a", "ி": "i", "ீ": "i", "ு": "u", "ூ": "u", "ெ": "e", "ே": "e", "ை": "ai", "ொ": "o", "ோ": "o", "ௌ": "au" };
const TA_CONS: Record<string, string> = {
  "க": "k", "ங": "n", "ச": "s", "ஞ": "nj", "ட": "d", "ண": "n", "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y",
  "ர": "r", "ல": "l", "வ": "v", "ழ": "zh", "ள": "l", "ற": "r", "ன": "n", "ஜ": "j", "ஷ": "sh", "ஸ": "s", "ஹ": "h",
};

/** Common words whose letter-by-letter transliteration reads badly. */
const LOANWORDS: Record<string, string> = {
  "हाईवे": "Highway", "हाइवे": "Highway", "रोड": "Road", "चौक": "Chowk", "बाज़ार": "Bazaar", "बाजार": "Bazaar",
  "स्टेशन": "Station", "अस्पताल": "Hospital", "ट्रक": "Truck", "बस": "Bus", "मोटरसाइकिल": "Motorcycle",
  "गाँव": "Village", "गांव": "Village", "थाना": "Police Station", "नहर": "Canal", "नदी": "River", "खेत": "Field",
  "पुल": "Bridge", "मंदिर": "Temple", "स्कूल": "School", "कॉलोनी": "Colony", "मोहल्ला": "Mohalla",
  "देवी": "Devi", "कुमार": "Kumar", "प्रसाद": "Prasad", "सिंह": "Singh", "यादव": "Yadav", "राय": "Rai", "पासवान": "Paswan",
  "बेगूसराय": "Begusarai", "मुज़फ़्फ़रपुर": "Muzaffarpur", "गया": "Gaya", "पटना": "Patna",
  "दरभंगा": "Darbhanga", "मधुबनी": "Madhubani", "सीतामढ़ी": "Sitamarhi", "वैशाली": "Vaishali",
  // Tamil names and words whose conventional English spelling differs from the letters
  "லட்சுமி": "Lakshmi", "லக்ஷ்மி": "Lakshmi", "லஷ்மி": "Lakshmi", "முருகன்": "Murugan", "செல்வி": "Selvi",
  "கணேசன்": "Ganesan", "பிரியா": "Priya", "சுப்பிரமணியன்": "Subramanian", "கிருஷ்ணன்": "Krishnan", "வயல்": "Field", "சாலை": "Road",
  "தஞ்சாவூர்": "Thanjavur", "மதுரை": "Madurai", "சென்னை": "Chennai", "கோயம்புத்தூர்": "Coimbatore",
};

/** Place-name suffixes: transliterate the stem on its own so the stem's final schwa drops ("मोहन"+"पुर" -> "Mohanpur"). */
const SUFFIXES = ["पुर", "पुरा", "नगर", "गंज", "गढ़", "बाद", "पट्टी", "सराय", "गाँव", "गांव", "पल्ली", "புரம்", "பட்டி", "நகர்"];

function translitWord(word: string): string {
  const w = word.normalize("NFC");
  const lw = LOANWORDS[w];
  if (lw) return lw;
  for (const suf of SUFFIXES) {
    if (w.length > suf.length + 1 && w.endsWith(suf)) {
      return translitWord(w.slice(0, -suf.length)) + translitWord(suf).toLowerCase();
    }
  }
  const chars = [...w];
  let out = "";
  // Whether the last sound written was a vowel: Hindi drops a medial inherent "a" between a vowel and
  // a consonant that carries its own vowel (V C a C V: "कमला" -> Kamla, "मनरेगा" -> Manrega).
  let afterVowel = false;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    let next = chars[i + 1];
    if (c in DEV_CONS) {
      let cons = DEV_CONS[c];
      if (next === "़") {
        cons = NUKTA_CONS[c] ?? cons;
        i++;
        next = chars[i + 1];
      }
      out += cons;
      if (next && next in DEV_MATRAS) {
        out += DEV_MATRAS[next];
        i++;
        afterVowel = true;
      } else if (next === "्") {
        i++;
        afterVowel = false;
      } else if (next === "ं" || next === "ँ") {
        out += "an";
        i++;
        afterVowel = false;
      } else if (i + 1 < chars.length) {
        const after = chars[i + 2] === "़" ? chars[i + 3] : chars[i + 2];
        const drop: boolean = afterVowel && next in DEV_CONS && !!after && after in DEV_MATRAS;
        if (!drop) out += "a"; // inherent vowel; dropped at word end and in V C _ C V
        afterVowel = !drop;
      }
    } else if (c in TA_CONS) {
      out += tamilConsonant(chars, i);
      if (next && next in TA_MATRAS) {
        out += TA_MATRAS[next];
        i++;
      } else if (next === "்") {
        i++;
      } else {
        out += "a";
      }
    } else if (c in DEV_VOWELS) {
      out += DEV_VOWELS[c];
      afterVowel = true;
    }
    else if (c in TA_VOWELS) out += TA_VOWELS[c];
    else if (c === "ं" || c === "ँ") out += "n";
    else if (c === "ः") out += "h";
    else if (DEV_DIGITS.includes(c)) out += String(DEV_DIGITS.indexOf(c));
    else if (c === "।") out += ".";
    else out += c;
  }
  return capitalize(out.replace(/aa(?=$)/, "a"));
}

/**
 * Tamil writes voiced and voiceless stops with one letter: க is "k" at the start of a word or when
 * doubled, but "g" between vowels or after a nasal (முருகன் -> Murugan, சங்கர் -> Sankar/Shankar).
 */
const TA_VOICED: Record<string, string> = { "க": "g", "ச": "s", "ட": "d", "த": "dh", "ப": "b" };
const TA_NASAL = new Set(["ங", "ஞ", "ண", "ந", "ம", "ன"]);
/** Doubled stops: அப்பா -> Appa, பட்டி -> Patti, முத்து -> Muthu, பச்சை -> Pachai. */
const TA_GEMINATE_FIRST: Record<string, string> = { "க": "k", "ப": "p", "ட": "t", "த": "", "ச": "" };
const TA_GEMINATE_SECOND: Record<string, string> = { "க": "k", "ப": "p", "ட": "t", "த": "th", "ச": "ch" };
function tamilConsonant(chars: string[], i: number): string {
  const c = chars[i];
  const base = TA_CONS[c];
  if (!(c in TA_VOICED)) return base;
  if (chars[i + 1] === "்" && chars[i + 2] === c) return TA_GEMINATE_FIRST[c]; // first half of a doubled stop
  if (i === 0) return base;
  const prev = chars[i - 1];
  const prev2 = chars[i - 2];
  if (prev === "்") {
    if (prev2 === c) return TA_GEMINATE_SECOND[c];
    if (prev2 && TA_NASAL.has(prev2)) return c === "ச" ? "j" : c === "த" ? "th" : TA_VOICED[c]; // Senthil, Pandiyan, Thangam
    return base;
  }
  return TA_VOICED[c]; // between vowels: Murugan
}

const INDIC = /[ऀ-ॿ஀-௿]/;

export function hasIndic(s: string): boolean {
  return INDIC.test(s);
}

export function toLatin(s: string): string {
  if (!hasIndic(s)) return s;
  return s
    .split(/(\s+|,)/)
    .map((w) => (hasIndic(w) ? translitWord(w) : w))
    .join("");
}

function capitalize(w: string): string {
  return w ? w[0].toUpperCase() + w.slice(1) : w;
}

/** Title-cases Latin names: "RAMESH KUMAR" / "ramesh kumar" -> "Ramesh Kumar". */
export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s\-(])([a-z])/g, (_, p, c) => p + c.toUpperCase());
}

/** Converts to Latin and strips anything the standard PDF font (WinAnsi) cannot encode. */
export function pdfSafe(s: string): string {
  return toLatin(s)
    .replace(/₹/g, "Rs ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E -ÿ]/g, "");
}
