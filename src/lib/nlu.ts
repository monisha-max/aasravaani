/**
 * Local, deterministic understanding of short spoken answers in Hindi, English and Tamil.
 *
 * This runs with no network and no API key. When a language model is configured it runs first and this
 * module is the fallback, so a flaky connection never stalls a grieving family mid-form. Every value
 * from either path goes through the same validators before it reaches the form.
 */
import { addDays, iso, isISODate, cmp, type ISODate } from "./dates";
import { joinTens, norm, spokenDigits, spokenIfsc, tokens, wordValue } from "./numbers";
import { titleCase, toLatin } from "./translit";
import { mentionsOtherScheme } from "./intents";
import type { CauseKind, ClaimantRole, DeceasedRole, DocKey, KycDoc, Relation } from "./types";

export const has = (text: string, words: string[]) => {
  const n = norm(text);
  return words.some((w) => n.includes(norm(w)));
};

/** Whole words only, phrases included: "ai ho" in "आप AI हो?" but not in "Sai hospital". */
export function hasWords(text: string, words: string[]): boolean {
  const n = ` ${tokens(text).join(" ")} `;
  return words.some((w) => {
    const nw = tokens(w).join(" ");
    return !!nw && n.includes(` ${nw} `);
  });
}

/**
 * Word-aware matching. Phrases (with a space) match as substrings. Single words match whole tokens,
 * and words of 4+ characters may also match as a token prefix ("drown" -> "drowned"). This stops
 * short words firing inside longer ones: "आग" (fire) inside "आगे" (ahead), "ill" inside "killed",
 * "ok" inside "passbook".
 */
export function matchesAny(text: string, words: string[]): boolean {
  const n = norm(text);
  const toks = tokens(text);
  return words.some((w) => {
    const nw = norm(w).trim();
    if (!nw) return false;
    if (nw.includes(" ")) return n.includes(nw);
    // Tamil inflects by suffix and changes the stem's final "u": விபத்து -> விபத்தில்.
    const stem = /[஀-௿]/.test(nw) ? nw.replace(/ு$/, "") : nw;
    const minPrefix = /[ऀ-ॿ஀-௿]/.test(nw) ? 3 : 4;
    return toks.some((t) => t === nw || (stem.length >= minPrefix && t.startsWith(stem)));
  });
}

// ---------------------------------------------------------------------------------------------
// Yes / no
// ---------------------------------------------------------------------------------------------

const NO = [
  "नहीं", "नही", "ना ", "मत", "गलत", "ग़लत", "no", "nope", "wrong", "not ", "இல்லை", "இல்ல", "வேண்டாம்", "தவறு",
  // Hindi typed or transcribed in Latin letters. Not "na": "wahi hai na?" asks for agreement.
  "nahi", "nahin", "nai", "galat",
];
const YES = [
  "हाँ", "हां", "हा ", "जी", "सही", "बिल्कुल", "ठीक", "ओके", "yes", "yeah", "yep", "correct", "right", "ok", "okay", "sure", "fine",
  "alright", "absolutely", "definitely", "of course", "ஆமாம்", "ஆம்", "சரி", "ஆமா", "ஓகே", "ஓக்கே",
  "haan", "haa", "han", "haanji", "ji", "jee", "theek", "thik", "sahi", "bilkul",
];
/** "कोई बात नहीं", "no problem", "why not" carry a "no" word but mean "that's fine". */
const FINE = /(कोई\s*(बात|दिक्कत|परेशानी|प्रॉब्लम|प्रोब्लम|समस्या)\s*नहीं|koi\s*(baat|dikkat|problem)\s*nahi?n?|no\s*problem|no\s*worries|not\s*a\s*problem|why\s*not|பரவாயில்லை)/g;

/**
 * "अरे नहीं नहीं, सही है", "no no, that's right", "இல்ல இல்ல சரிதான்": the doubled no waves the doubt
 * away, and the answer is yes. Only if no other "no" is between or after: "नहीं नहीं, सही नहीं है" is no.
 */
const NO_WORD = "(?:नहीं|नही|nahi|nahin|\\bno\\b|இல்லை|இல்ல)";
const WAVED_OFF = new RegExp(`${NO_WORD}[\\s,!.]+${NO_WORD}[\\s,!.]+(.*?)(सही|ठीक|बिल्कुल|sahi|theek|thik|bilkul|correct|right|சரி)`);

export function parseYesNo(text: string): boolean | null {
  const n = norm(text);
  const fine = n.replace(FINE, " ") !== n;
  const rest = n.replace(FINE, " ");
  const w = rest.match(WAVED_OFF);
  if (w && !matchesAny(w[1], NO) && !matchesAny(rest.slice(w.index! + w[0].length), NO)) return true;
  if (matchesAny(rest, NO)) return false;
  if (fine || matchesAny(rest, YES)) return true;
  return null;
}

export function saysDontKnow(text: string): boolean {
  return has(text, [
    "पता नहीं", "मालूम नहीं", "याद नहीं", "नहीं पता", "नहीं मालूम", "don't know", "dont know", "not sure", "no idea", "no clue",
    "pata nahi", "maloom nahi", "malum nahi", "yaad nahi", "nahi pata", "தெரியாது", "தெரியலை", "நினைவில்லை",
  ]);
}

/**
 * "skip", "छोड़ो", "aage badho": move past this question. "skip" counts anywhere; the others only in a
 * short reply, since "उसने नौकरी छोड़ दी" is an answer. Not "next" or "pass" alone: "next to the
 * school" and "he pass away" are answers too.
 */
export function saysSkip(text: string): boolean {
  if (hasWords(text, ["skip"])) return true;
  return tokens(text).length <= 4 && hasWords(text, [
    "next question", "leave it", "leave this",
    "छोड़ो", "छोड़ दो", "छोड़िए", "छोड़ दीजिए", "आगे बढ़ो", "आगे बढ़िए", "अगला सवाल",
    "chhodo", "chodo", "chhod do", "chod do", "aage badho", "agla sawal",
    "அடுத்த கேள்வி", "விட்டுடுங்க",
  ]);
}

/** Words that, said on their own, ask to hear the question again. Inside a sentence they mean other things. */
const LONE_REPEAT = new Set(["क्या", "what", "sorry", "huh", "pardon", "kya", "என்ன"].map(norm));

export function asksRepeat(text: string): boolean {
  if (
    has(text, [
      "दोबारा", "फिर से", "दोहरा", "समझ नहीं", "समझा नहीं", "समझी नहीं", "क्या कहा", "क्या बोला", "क्या बोली", "क्या बोले", "एक बार और",
      "repeat", "again", "come again", "what did you say", "pardon", "dobara", "phir se", "kya kaha", "samjha nahi", "samjhi nahi",
      "மீண்டும்", "திரும்ப", "புரியவில்லை", "மறுபடி", "என்ன சொன்னீங்க", "என்ன சொன்னீர்கள்",
    ])
  )
    return true;
  const toks = tokens(text);
  return toks.length > 0 && toks.length <= 2 && toks.every((t) => LONE_REPEAT.has(t));
}

/** Polite words around a short utterance: "रुकिए जी", "hello madam", "வணக்கம் அம்மா". */
const FILLERS = new Set(
  [
    "जी", "ji", "please", "plz", "pls", "कृपया", "ज़रा", "sir", "सर", "madam", "मैडम", "ma'am", "मैम", "aasra", "आसरा", "ஆசரா",
    "दीदी", "didi", "बहन", "बहनजी", "behenji", "அக்கா", "அம்மா", "akka", "amma", "bahut", "बहुत", "so", "much", "very", "a", "lot",
    "ரொம்ப", "மிக்க", "there", "everyone", "ok", "okay", "ओके", "ஓகே",
  ].map(norm),
);

function withoutFillers(text: string): string {
  return tokens(text).filter((t) => !FILLERS.has(t)).join(" ");
}

// Stored the way an utterance is compared: without its fillers ("wait a minute" -> "wait minute").
const phraseSet = (ps: string[]) => new Set(ps.map(withoutFillers));

/** Said on their own, these ask Aasra to wait: "stop", "रुकिए", "एक मिनट", "ஒரு நிமிஷம்". */
const PAUSE = phraseSet([
  "stop", "wait", "hold on", "one minute", "one second", "just a minute", "just a second", "give me a minute", "wait a minute",
  "रुको", "रुकिए", "रुकिये", "रुक जाओ", "रुक जाइए", "एक मिनट", "एक सेकंड", "दो मिनट", "ruko", "rukiye", "ruk jao", "ek minute", "ek minat", "ek second", "do minute",
  "ஒரு நிமிஷம்", "ஒரு நிமிடம்", "இருங்க", "கொஞ்சம் இருங்க", "நில்லுங்க",
  // "रहने दो", "never mind": not now, said on its own. The claim is not refused; Aasra waits.
  "cancel", "never mind", "forget it", "leave it", "रहने दो", "रहने दीजिए", "छोड़ो", "छोड़िए", "छोड़ दो", "बस करो", "बंद करो", "बंद कीजिए",
  "rehne do", "chhodo", "chodo", "chhod do", "bas karo", "band karo", "வேண்டாம் விடுங்க", "விடுங்க", "நிறுத்துங்க",
]);

/** "रुकिए एक मिनट", "wait wait", "hold on, one second": every word belongs to a pause phrase. */
function onlyPause(text: string): boolean {
  let rest = ` ${withoutFillers(text)} `;
  if (!rest.trim()) return false;
  for (const p of [...PAUSE].sort((a, b) => b.length - a.length)) while (rest.includes(` ${p} `)) rest = rest.replace(` ${p} `, " ");
  return !rest.trim();
}

const GREETINGS = phraseSet([
  "नमस्ते", "नमस्कार", "प्रणाम", "हेलो", "हैलो", "हलो", "hello", "hi", "hey", "namaste", "namaskar", "pranam",
  "good morning", "good afternoon", "good evening", "vanakkam", "வணக்கம்", "ஹலோ",
]);

const THANKS = phraseSet([
  "धन्यवाद", "शुक्रिया", "थैंक यू", "थैंक्यू", "थैंक्स", "dhanyavaad", "dhanyavad", "shukriya",
  "thank you", "thanks", "thank you so much", "thanks a lot", "நன்றி", "தேங்க்ஸ்", "தேங்க் யூ",
]);

/**
 * "नमस्ते", "hello madam", "धन्यवाद जी", "நன்றி": a greeting or a thank-you with nothing else in it, so
 * it gets one back instead of "I did not understand". "नमस्ते दीदी" is a greeting, not "my sister died".
 */
export function courtesy(text: string): "greeting" | "thanks" | null {
  let rest = ` ${withoutFillers(text)} `;
  let kind: "greeting" | "thanks" | null = null;
  // Longest first, so "thank you so much" goes before "thank you".
  const all: Array<[string, "greeting" | "thanks"]> = [
    ...[...GREETINGS].map((g) => [g, "greeting"] as [string, "greeting"]),
    ...[...THANKS].map((g) => [g, "thanks"] as [string, "thanks"]),
  ].sort((a, b) => b[0].length - a[0].length);
  for (const [p, k] of all) {
    if (!rest.includes(` ${p} `)) continue;
    // One at a time: "नमस्ते नमस्ते" shares the space between the two.
    while (rest.includes(` ${p} `)) rest = rest.replace(` ${p} `, " ");
    if (kind !== "thanks") kind = k;
  }
  return kind && !rest.trim() ? kind : null;
}

/**
 * "Can I do this later?", "बाद में करते हैं", "இப்போ முடியாது": not an answer, and not a refusal of the claim.
 * Phrases, not bare words: "दो दिन बाद में", "two days later" and "இரண்டு நாள் பிறகு" are parts of a story.
 */
export function asksLater(text: string): boolean {
  if (tokens(text).length > 10) return false;
  if (tokens(text).join(" ") === "later") return true;
  if (onlyPause(text)) return true;
  return has(text, [
    "बाद में करें", "बाद में करते", "बाद में करूं", "बाद में करूँ", "बाद में करेंगे", "बाद में भर", "बाद में बात", "थोड़ी देर बाद",
    "अभी नहीं कर", "अभी नहीं हो पाएगा", "अभी टाइम नहीं", "अभी समय नहीं", "अभी मन नहीं",
    "baad mein kar", "baad me kar", "abhi nahi kar", "abhi time nahi",
    "do this later", "do it later", "finish later", "continue later", "come back later", "talk later", "later please", "maybe later",
    "not now", "not right now", "can't do this now", "cannot do this now", "can't do this right now", "cannot do this right now",
    "can't right now", "another time", "some other time",
    "பிறகு பண்ணலாம்", "அப்புறம் பண்ணலாம்", "பிறகு செய்யலாம்", "அப்புறம் செய்யலாம்", "இப்போ முடியாது", "இப்போது முடியாது", "இப்போ வேண்டாம்",
  ]);
}

// ---------------------------------------------------------------------------------------------
// Who died
// ---------------------------------------------------------------------------------------------

// Each list: the native words, then English words as Hindi and Tamil speech recognisers write them
// ("हस्बैंड", "ஹஸ்பண்ட்"), then Hindi typed in Latin letters ("pati", "papa").
const ROLE_WORDS: Array<[DeceasedRole, Relation, string[]]> = [
  ["husband", "wife", ["पति", "पतिदेव", "घरवाले", "husband", "hubby", "கணவர்", "கணவன்", "வீட்டுக்காரர்", "हस्बैंड", "हसबैंड", "हज़्बैंड", "ஹஸ்பண்ட்", "ஹஸ்பெண்ட்", "pati", "patidev", "gharwale"]],
  ["wife", "husband", ["पत्नी", "घरवाली", "बीवी", "wife", "மனைவி", "वाइफ", "वाईफ", "வைஃப்", "ஒய்ஃப்", "patni", "biwi", "gharwali"]],
  ["father_in_law", "daughter_in_law", ["ससुर", "father-in-law", "father in law", "மாமனார்", "sasur"]],
  ["mother_in_law", "daughter_in_law", ["सास", "mother-in-law", "mother in law", "மாமியார்", "saas", "saasu"]],
  ["son", "parent", ["बेटा", "बेटे", "पुत्र", "लड़का", "son", "மகன்", "பையன்", "beta", "bete", "ladka"]],
  ["daughter", "parent", ["बेटी", "पुत्री", "लड़की", "daughter", "மகள்", "डॉटर", "beti", "ladki"]],
  ["father", "child", ["पिता", "पिताजी", "पापा", "बाबूजी", "father", "dad", "daddy", "அப்பா", "தந்தை", "फादर", "डैडी", "டாடி", "papa", "pitaji", "babuji", "appa"]],
  ["mother", "child", ["माँ", "मां", "माता", "अम्मा", "mother", "mom", "mum", "mummy", "அம்மா", "தாய்", "मम्मी", "मदर", "மம்மி", "maa", "mataji", "amma"]],
  ["brother", "sibling", ["भाई", "भैया", "brother", "அண்ணன்", "தம்பி", "சகோதரர்", "ब्रदर", "bhai", "bhaiya"]],
  ["sister", "sibling", ["बहन", "दीदी", "sister", "அக்கா", "தங்கை", "சகோதரி", "सिस्टर", "behen", "bahan", "didi"]],
  // Further family, and friends. The form takes any relation; the claim itself is the nominee's to make.
  [
    "other",
    "other",
    [
      "दादा", "दादी", "नाना", "नानी", "चाचा", "चाची", "ताऊ", "ताई", "मामा", "मामी", "मौसा", "मौसी", "फूफा", "बुआ", "भतीजा", "भतीजी", "भांजा", "भांजी",
      "पोता", "पोती", "नाती", "नातिन", "देवर", "जेठ", "ननद", "भाभी", "जीजा", "दामाद", "बहू", "दोस्त", "पड़ोसी", "साला", "साले", "साली", "सलहज", "देवरानी", "जेठानी",
      "grandfather", "grandmother", "grandpa", "grandma", "uncle", "aunt", "aunty", "auntie", "nephew", "niece", "grandson", "granddaughter", "cousin",
      "son-in-law", "son in law", "daughter-in-law", "daughter in law", "brother-in-law", "brother in law", "sister-in-law", "sister in law", "friend", "neighbour", "neighbor",
      "dada", "dadi", "nana", "nani", "chacha", "chachi", "tauji", "mama", "mami", "mausi", "bua", "bhatija", "bhatiji", "pota", "poti", "jija", "devar", "bhabhi", "dost",
      "saala", "sala", "saali", "jiju", "jeth", "nanad", "damaad", "damad", "bahu", "bhanja", "bhanji", "mausa", "fufa", "phupha", "padosi",
      "தாத்தா", "பாட்டி", "மாமா", "அத்தை", "சித்தப்பா", "பெரியப்பா", "சித்தி", "பெரியம்மா", "மருமகன்", "மருமகள்", "பேரன்", "பேத்தி", "நண்பர்", "நண்பன்",
      "மைத்துனர்", "மைத்துனன்", "மச்சான்", "அண்ணி", "நாத்தனார்",
      "thatha", "paati", "athai", "chithappa", "periyappa",
    ],
  ],
];

/** Longer words that start with a relation word: "सालाना" (yearly, as in the premium) is not "साला". */
const NOT_ROLE = new Set(["सालाना"].map(norm));

type RoleHit = { role: DeceasedRole; relation: Relation; matched: string; at: number; end: number };

/** Every relation word in the utterance, in the order spoken. */
function roleHits(text: string): RoleHit[] {
  const toks = tokens(text);
  const joined = toks.join(" ");
  const hits: RoleHit[] = [];
  for (const [role, relation, words] of ROLE_WORDS) {
    for (const w of words) {
      const nw = norm(w);
      if (nw.includes(" ")) {
        const atChar = joined.indexOf(nw);
        if (atChar < 0) continue;
        const before = joined.slice(0, atChar).split(" ").filter(Boolean);
        const after = joined.slice(atChar + nw.length).split(" ").filter(Boolean);
        if (ruledOut(before, after)) continue;
        hits.push({ role, relation, matched: nw, at: before.length, end: before.length + nw.split(" ").length });
        continue;
      }
      // Whole-token match for short words, so "सास" does not fire inside "सासाराम". Short Latin words
      // match whole tokens only: "pati" is inside "patient", "appa" inside "apparently".
      const prefixOk = /^[a-z]/.test(nw) ? nw.length >= 6 : nw.length >= 4;
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (t.replace(/['’]s$/, "") !== nw && !(prefixOk && t.startsWith(nw) && !NOT_ROLE.has(t))) continue;
        if (ruledOut(toks.slice(0, i), toks.slice(i + 1))) continue;
        hits.push({ role, relation, matched: nw, at: i, end: i + 1 });
      }
    }
  }
  // "father-in-law" also contains "father": keep the longer word where two cover the same place.
  return hits
    .filter((h) => !hits.some((o) => o !== h && o.at <= h.at && o.end >= h.end && o.end - o.at > h.end - h.at))
    .sort((a, b) => a.at - b.at);
}

const POSSESSIVE = new Set(["के", "की", "का", "ke", "ki", "ka"].map(norm));
const AND_WORDS = new Set(["और", "aur", "and", "மற்றும்", "दोनों", "both", "dono", "இருவரும்"].map(norm));

/**
 * Who died, from the speaker's side: "मेरे पति", "my father". Two relation words are read the way
 * they are said: "my husband's father" is a father-in-law; "मेरे दोस्त के पिता" is someone else's
 * father; "my husband and my son" is two deaths, and `others` says so.
 */
export function parseDeceasedRole(
  text: string,
): { role: DeceasedRole; relation: Relation; matched: string; others?: DeceasedRole[] } | null {
  const hits = roleHits(text);
  if (!hits.length) return null;
  const toks = tokens(text);
  let i = 0;
  // "X's Y" / "X के Y" / "X-ஓட Y": the person who died is Y.
  while (i + 1 < hits.length) {
    const h = hits[i];
    const next = hits[i + 1];
    const possessive = /['’]s$/.test(toks[h.end - 1] ?? "") || (next.at === h.end + 1 && POSSESSIVE.has(toks[h.end]));
    if (!possessive || next.at > h.end + 1) break;
    const spouse = h.role === "husband" || h.role === "wife";
    if (spouse && (next.role === "father" || next.role === "mother")) {
      return { role: next.role === "father" ? "father_in_law" : "mother_in_law", relation: h.role === "husband" ? "daughter_in_law" : "other", matched: next.matched };
    }
    return { role: "other", relation: "other", matched: next.matched };
  }
  const first = hits[0];
  // "मेरे पति और बेटे दोनों", "my husband and my son": every relation joined by "and" died.
  const others: DeceasedRole[] = [];
  for (let j = 1; j < hits.length; j++) {
    const between = toks.slice(hits[j - 1].end, hits[j].at);
    if (between.length <= 2 && between.some((t) => AND_WORDS.has(t)) && hits[j].role !== first.role) others.push(hits[j].role);
    else break;
  }
  const { role, relation, matched } = first;
  return others.length ? { role, relation, matched, others } : { role, relation, matched };
}

const NEG_AFTER = new Set(["नहीं", "नही", "ना", "not", "இல்லை", "இல்ல", "அல்ல", "அல்லர்"]);
const NEG_BEFORE = new Set(["not", "no", "न"]);
const LINKING = new Set(["है", "हैं", "थे", "था", "थी", "is", "was"]);

/**
 * "पति नहीं, बेटा", "not my husband", "கணவர் இல்லை": the relation is being ruled out, not named.
 * "पति नहीं रहे" (he is no more) is how many people say he died, so "नहीं रहे/रही" is not a negation.
 */
function ruledOut(before: string[], after: string[]): boolean {
  const prev = before[before.length - 1] === "my" ? before[before.length - 2] : before[before.length - 1];
  if (prev && NEG_BEFORE.has(prev)) return true;
  const neg = NEG_AFTER.has(after[0] ?? "") ? 0 : LINKING.has(after[0] ?? "") && NEG_AFTER.has(after[1] ?? "") ? 1 : -1;
  if (neg < 0) return false;
  return !/^रह/.test(after[neg + 1] ?? "");
}

// ---------------------------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------------------------

const NAME_STOP = new Set(
  [
    // Hindi function words and verbs
    "का", "की", "के", "को", "ने", "से", "में", "पर", "है", "हैं", "था", "थे", "थी", "हो", "गए", "गये", "गया", "गई", "रहे", "रहा", "रही",
    "नहीं", "जी", "श्री", "श्रीमती", "स्वर्गीय", "स्व", "उनका", "उनकी", "उनके", "मेरा", "मेरी", "मेरे", "नाम", "और", "तो", "वो", "वह",
    "हाँ", "हां", "मैं", "हूँ", "हूं", "अब", "इस", "दुनिया", "देहांत", "निधन", "मौत", "मृत्यु", "चल", "बसे", "बस", "साल", "उम्र", "वर्ष",
    "पूरा", "उन्हें", "उन्होंने", "हम", "हमारे", "हमारा", "आज", "कल", "को", "तारीख", "तारीख़", "दिन", "जब", "कि", "भी", "सिर्फ",
    "रात", "सुबह", "शाम", "दोपहर", "अचानक", "पिछले", "महीने", "हफ्ते", "हफ़्ते", "हुआ", "हुई", "हुए", "गुज़र", "गुजर", "स्वर्गवास", "चले",
    "लिया", "दिया", "काट", "ने", "बहुत", "दुख", "हादसे", "बताइए", "बताऊं", "ये", "यह", "उस", "उनको", "मेरी", "मेरे", "उम्र",
    // English
    "my", "his", "her", "name", "is", "was", "the", "of", "he", "she", "late", "mr", "mrs", "shri", "smt", "and", "passed", "away", "died",
    "on", "in", "a", "an", "i", "am", "me", "it", "years", "year", "old", "age", "full", "last", "night", "morning", "evening", "yesterday",
    "today", "suddenly", "after", "from", "by", "at", "with", "who", "has", "had", "been", "got", "killed", "lost", "our", "we", "this",
    // Tamil
    "என்", "என்னுடைய", "பெயர்", "அவர்", "அவரது", "அவருடைய", "இறந்துவிட்டார்", "இறந்தார்", "காலமானார்", "நான்", "வயது", "அன்று", "தேதி", "திரு", "திருமதி",
    "நேற்று", "இன்று", "இரவு", "காலை", "மாலை", "திடீரென்று", "எங்கள்",

    // Off-script speech: words that came out as "names" when people told the story their own way
    // ("मेरे पति रोज़ की तरह काम पर गए थे", "I lost my wife Priya to dengue", "मैं सुनीता देवी बोल रही हूँ").
    // Hindi
    "रोज", "हमेशा", "तरह", "काम", "घर", "खेत", "दुकान", "बाजार", "अस्पताल", "हॉस्पिटल", "नदी", "तालाब", "नहर", "कुआं", "कुएं", "पुल",
    "खबर", "आई", "आया", "बोल", "बोला", "बोली", "बोले", "बोलती", "बोलता", "बोलते", "बात", "कर", "करती", "करता", "करते", "रहती", "रहता",
    "फेल", "डेथ", "बुढापे", "बुढापा", "वजह", "कारण", "ले", "लेकर", "बचा", "पाए", "सके", "अपने", "अपनी", "अपना", "वाले", "वाली",
    "पहले", "बाद", "लगभग", "करीब", "थोडा", "मुझे", "हमें", "हमारी", "जो", "जिस", "वहां", "यहां", "गलत", "सही", "असल", "दरअसल",
    "लेकिन", "मगर", "सब", "कुछ", "डॉक्टर", "पुलिस", "थाना", "थाने", "बैंक", "बीमा", "पैसा", "पैसे", "फॉर्म", "लास्ट", "वीक", "मंथ",
    "एक्सपायर", "खत्म", "सिधार", "सिधारे", "छोड", "छोडकर", "कहा", "बताया", "मर", "मरे", "मारा", "मार", "हुआ", "रहीं", "गईं",
    "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "बृहस्पतिवार", "शुक्रवार", "शनिवार", "रविवार",
    // "हाँ, कोई बात नहीं" said where a name was asked
    "कोई", "दिक्कत", "परेशानी", "समस्या", "प्रॉब्लम", "ठीक", "बिल्कुल", "बिलकुल", "ही", "नॉमिनी", "नामिनी",
    // Hindi in Latin letters
    "mere", "meri", "mera", "ka", "ki", "ke", "ko", "ne", "se", "mein", "me", "hai", "hain", "tha", "thi", "ho", "gaya", "gayi", "gai",
    "gaye", "nahi", "nahin", "rahe", "raha", "rahi", "ji", "aur", "unka", "unki", "unke", "naam", "maut", "dehant", "kal", "aaj", "raat",
    "subah", "shaam", "bhi", "toh", "par", "pe", "hua", "hui", "hue", "tarikh", "tareekh", "saal", "umar", "umr", "ek",
    "haan", "haa", "han", "haanji", "theek", "thik", "sahi", "bilkul", "koi", "baat", "dikkat",
    // Romanized verbs and nouns of the story: "truck ne maara, Suresh Prasad naam tha" is not "Maara Suresh Prasad".
    "maara", "mara", "maar", "mar", "chale", "chal", "base", "guzar", "gujar", "khatam", "khatm", "kar", "karke", "diya", "liya", "laga",
    "lagi", "lage", "aaya", "aayi", "aaye", "aya", "ayi", "unko", "unhe", "unhone", "uska", "uski", "uske", "hamare", "hamara", "humare",
    "sadak", "ghar", "khet", "nadi", "talab", "kuan", "pul", "aspatal", "dukaan", "kaam", "roz", "achanak", "pichhle", "pichle", "hafte",
    "mahine", "din", "baje", "baad", "pehle", "bataya", "bola", "boli", "bole", "rahe", "wale", "wali", "accident", "hadsa", "hadse",
    // English
    "to", "for", "due", "because", "when", "while", "before", "then", "so", "but", "that", "there", "here", "speaking", "calling",
    "myself", "expired", "death", "dead", "die", "dies", "him", "them", "they", "their", "us", "dear", "sir", "madam", "hello", "hi",
    "please", "sorry", "just", "only", "also", "very", "really", "recently", "week", "month", "ago", "back", "home", "house", "work",
    "working", "hospital", "field", "river", "pond", "well", "farm", "shop", "market", "were", "be", "being", "named", "called", "known",
    "as", "it's", "its", "that's", "he's", "she's", "i'm", "wrong", "right", "correct", "actually", "not", "no", "yes", "okay", "ok",
    "around", "about", "near", "into", "under", "over", "like", "said", "told", "doctor", "police", "bank", "insurance", "money",
    "form", "some", "all", "any", "both", "took", "taken", "went", "came", "come", "go", "gone", "fell", "hit", "ran", "attack",
    "failure", "where", "what", "how", "which", "whose", "do", "does", "did", "can", "could", "will", "would", "should", "must",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "written", "printed", "spelled", "spelt",
    "problem", "worries", "fine", "sure", "nominee", "thanks", "thank", "you",
    // Hedges: "I think Ramesh", "शायद रमेश", "maybe Ramesh Kumar".
    "think", "guess", "maybe", "probably", "perhaps", "believe", "shayad", "lagta", "शायद", "लगता", "लगती",
    "लिखा", "लिखी", "लिखे", "लिखवाया",
    // Tamil
    "போன", "வாரம்", "மாதம்", "அவருக்கு", "எனக்கு", "ஆனா", "அப்போ", "அன்னைக்கு", "வீட்டில்", "வயலில்", "என்னோட", "எங்க",
    "எங்களுடைய", "அவங்க", "அவள்", "அவன்", "இவர்", "தான்", "இல்லை", "இல்ல", "ஆமாம்", "சரி",
    "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "ஞாயிறு",

    // Fillers, and words about the story rather than the person, that the stress test caught as names:
    // "Matlab", "Rahul Drowned", "Disabled Now", "Lic Policy", "Don't Know", "Swargiya Ramesh".
    "matlab", "yaani", "yani", "umm", "um", "uh", "hmm", "accha", "achha", "acha", "arey", "arre", "oh", "er", "erm", "woh", "voh", "wo",
    "yeh", "ye", "phir", "fir", "basically", "means", "mean", "honestly", "pata", "maloom", "malum", "yaad", "abhi", "bechare", "bechara",
    "मतलब", "यानी", "यानि", "अरे", "वैसे", "हम्म", "उम्म", "फिर", "ओह", "बेचारे", "बेचारा", "बेचारी", "पता", "मालूम", "याद", "अभी",
    "पॉलिसी", "एलआईसी", "घायल", "भर्ती", "लापता", "गायब", "विकलांग",
    "drowned", "drowning", "electrocuted", "burned", "burnt", "burning", "crashed", "collapsed", "fainted", "murdered", "stabbed", "shot",
    "hanged", "hung", "suffered", "struck", "bitten", "poisoned", "injured", "hurt", "missing", "disabled", "paralysed", "paralyzed",
    "admitted", "hospitalised", "hospitalized", "sick", "ill", "unwell", "now", "still", "policy", "lic", "know", "knows", "don't", "dont",
    "unknown", "idea", "swargiya", "swargiye", "sri", "shree", "shrimati", "late", "accident",
    "அதாவது", "அப்புறம்", "ம்ம்", "தெரியாது", "தெரியலை", "இப்போ", "இப்போது", "பாலிசி",
  ].map(norm),
);

/**
 * Tamil adds endings to a word ("இறந்துட்டார்", "மாரடைப்பால்", "ஆக்சிடென்ட்ல"), so a stop list of whole
 * words misses most of them. These stems, and the stems of the cause words, are never the start of a name.
 */
const TA_STOP_STEMS = ["இறந்", "இறப்", "காலமா", "தவறி", "போயி", "போய்", "செத்", "மரண", "வயசு", "வயது", "தேதி", "நேத்", "நேற்", "ஆஸ்பத்திரி", "மருத்துவ"];

/** English ordinals, which say the day of a date: "the twenty first of November". */
const ORDINALS: Record<string, string> = {
  first: "one", second: "two", third: "three", fourth: "four", fifth: "five", sixth: "six", seventh: "seven", eighth: "eight",
  ninth: "nine", tenth: "ten", eleventh: "eleven", twelfth: "twelve", thirteenth: "thirteen", fourteenth: "fourteen",
  fifteenth: "fifteen", sixteenth: "sixteen", seventeenth: "seventeen", eighteenth: "eighteen", nineteenth: "nineteen",
  twentieth: "twenty", thirtieth: "thirty",
};

/** Honorifics that may sit between the relation word and the name: "मेरे पति स्वर्गीय रमेश", "my father, late Mr Rao". */
const HONORIFIC = new Set(
  ["जी", "श्री", "श्रीमती", "स्वर्गीय", "स्वर्गीया", "स्व", "स्वर्गवासी", "late", "mr", "mrs", "shri", "shree", "sri", "smt", "shrimati", "swargiya", "swargiye", "திரு", "திருமதி", "அமரர்"].map(norm),
);

const MONTH_WORDS: Array<[number, string[]]> = [
  [1, ["जनवरी", "january", "jan", "ஜனவரி"]],
  [2, ["फरवरी", "फ़रवरी", "february", "feb", "பிப்ரவரி"]],
  [3, ["मार्च", "march", "mar", "மார்ச்"]],
  [4, ["अप्रैल", "april", "apr", "ஏப்ரல்"]],
  [5, ["मई", "may", "மே"]],
  [6, ["जून", "june", "jun", "ஜூன்"]],
  [7, ["जुलाई", "july", "jul", "ஜூலை"]],
  [8, ["अगस्त", "august", "aug", "ஆகஸ்ட்", "ஆகஸ்டு"]],
  [9, ["सितंबर", "सितम्बर", "september", "sept", "sep", "செப்டம்பர்"]],
  [10, ["अक्टूबर", "अक्तूबर", "october", "oct", "அக்டோபர்"]],
  [11, ["नवंबर", "नवम्बर", "november", "nov", "நவம்பர்"]],
  [12, ["दिसंबर", "दिसम्बर", "december", "dec", "டிசம்பர்"]],
];
const MONTH_LOOKUP = new Map<string, number>();
for (const [m, ws] of MONTH_WORDS) for (const w of ws) MONTH_LOOKUP.set(norm(w), m);

export function mentionsMonth(text: string): boolean {
  return tokens(text).some((t) => MONTH_LOOKUP.has(t));
}

function isNameToken(t: string): boolean {
  if (NAME_STOP.has(t)) return false;
  if (MONTH_LOOKUP.has(t)) return false;
  if (wordValue(t) != null) return false;
  if (t in ORDINALS) return false;
  if (/\d/.test(t)) return false;
  if (CAUSE_TOKENS.has(t)) return false;
  if (ROLE_TOKENS.has(t)) return false;
  if (t.length < 2) return false;
  if (/[஀-௿]/.test(t) && (TA_STOP_STEMS.some((s) => t.startsWith(s)) || taCauseStems().some((s) => t.startsWith(s)))) return false;
  return true;
}

let taStems: string[] | null = null;
/** "மாரடைப்பு" -> "மாரடைப்ப", which starts "மாரடைப்பால்" (of a heart attack). */
function taCauseStems(): string[] {
  taStems ??= [...CAUSE_TOKENS].filter((w) => /[஀-௿]/.test(w)).map((w) => w.replace(/ு$/, "")).filter((w) => w.length >= 4);
  return taStems;
}

/** Reads a person's name from speech, in Latin script for the English form. */
export function parseName(text: string, opts: { after?: string | null } = {}): string | null {
  return parseNameParts(text, opts)?.latin ?? null;
}

/** Name in Latin (for the form) and as spoken (so the voice can say it naturally in Hindi or Tamil). */
const NAME_WORDS = new Set([norm("नाम"), "name", norm("பெயர்"), "naam"]);
const FIRST_PERSON = new Set(["my", "mera", "meri", "mere", "मेरा", "मेरी", "मेरे", "என்", "என்னுடைய", "என்னோட", "i", "मैं"].map(norm));

/** "K Ramesh", "S K Verma": one Latin letter, then a name or another initial. Not "a" or "i". */
function isInitial(toks: string[], i: number): boolean {
  const t = toks[i];
  if (!t || !/^[b-hj-z]$/.test(t)) return false;
  const next = toks[i + 1];
  return !!next && (isNameToken(next) || isInitial(toks, i + 1));
}

/**
 * tokens(), with a "|" where a clause ends (comma, full stop, danda), so a name never runs across one:
 * "truck ne maara, Suresh Prasad naam tha". The full stop after a Latin initial ("K. Ramesh") is kept.
 */
function nameTokens(text: string): string[] {
  return norm(text)
    .replace(/(?<=^|[\s.])([a-z])\.(?=\s*[a-z])/g, "$1 ")
    .replace(/[,.;:!?।]+/g, " | ")
    .replace(/[()\-–—/]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Right after a name at the start, these mean it is the one who died: "Suresh passed away", "सुरेश जी का देहांत". */
const DIED_NEXT = new Set(["passed", "died", "expired", "expire"].map(norm));
const DEATH_NOUN = new Set(["देहांत", "मौत", "मृत्यु", "निधन", "स्वर्गवास", "dehant", "maut", "death", "nidhan"].map(norm));
function diesNext(toks: string[], j: number): boolean {
  const a = toks[j] ?? "";
  const b = toks[j + 1] ?? "";
  if (DIED_NEXT.has(a)) return true;
  if (POSSESSIVE.has(a) && DEATH_NOUN.has(b)) return true;
  // "Suresh is no more", "Suresh is dead", "सुरेश नहीं रहे", "सुरेश चल बसे", "Suresh guzar gaye".
  if ((a === "is" || a === "was") && (b === "no" || b === "dead")) return true;
  if ((a === norm("नहीं") && b === norm("रहे")) || (a === "nahi" && b === "rahe")) return true;
  if ([norm("चल"), "chal"].includes(a) && [norm("बसे"), "base"].includes(b)) return true;
  if ([norm("गुज़र"), norm("गुजर"), "guzar", "gujar"].includes(a)) return true;
  return /^(இறந்|காலமா|மரண)/.test(a);
}

export function parseNameParts(
  text: string,
  opts: { after?: string | null; self?: boolean; lead?: boolean } = {},
): { latin: string; spoken: string } | null {
  const toks = nameTokens(text);
  let start = -1;
  // "My name is Priya and his name is Ramesh": the deceased's name is the one not said as "my", unless
  // the speaker's own name was asked for.
  const nameIdxs = toks.map((t, i) => (NAME_WORDS.has(t) ? i : -1)).filter((i) => i >= 0);
  const mine = (i: number) => toks.slice(Math.max(0, i - 2), i).some((t) => FIRST_PERSON.has(t));
  const nameIdx = nameIdxs.length > 1 ? (nameIdxs.find((i) => mine(i) === !!opts.self) ?? nameIdxs[0]) : (nameIdxs[0] ?? -1);
  if (nameIdx >= 0) {
    // "नाम रमेश कुमार था" / "name is Ramesh" / "பெயர் முருகன்"
    start = nameIdx + 1;
    while (start < toks.length && (toks[start] === "|" || NAME_STOP.has(toks[start]) || HONORIFIC.has(toks[start]))) start++;
    if (start >= toks.length || !(isNameToken(toks[start]) || isInitial(toks, start))) {
      // Hindi and Tamil also put the name first: "सुरेश प्रसाद नाम था", "Suresh Prasad naam tha", "செல்வி என் பெயர்".
      let end = nameIdx;
      while (end > 0 && FIRST_PERSON.has(toks[end - 1])) end--;
      let b = end;
      while (b > 0 && isNameToken(toks[b - 1]) && end - b < 5) b--;
      if (b === end) return null;
      start = b;
    }
  } else if (opts.after) {
    // The name follows the relation word directly ("मेरे पति रमेश कुमार", "my brother Raju"), with at most
    // an honorific between. Anything else there ("मेरे पति रोज़ की तरह...", "my husband expired") means the
    // story did not name them, and the name is asked for next.
    const after = opts.after;
    const i = toks.findIndex((t) => t.replace(/['’]s$/, "") === after || (!/^[a-z]/.test(after) || after.length >= 6 ? t.startsWith(after) : false));
    if (i < 0) return null;
    start = i + 1;
    // "my husband, Ramesh, died": the comma after the relation word is not the end of the name.
    while (start < toks.length && (toks[start] === "|" || HONORIFIC.has(toks[start]))) start++;
    if (start >= toks.length || !(isNameToken(toks[start]) || isInitial(toks, start))) return null;
  } else if (opts.lead) {
    // Inside a story, with no "name" said: only a name that opens it and is followed by the death
    // ("Suresh passed away last week"). Anywhere else the first unknown word is as likely the cause
    // ("electric shock") or a place.
    let i = 0;
    while (i < toks.length && HONORIFIC.has(toks[i])) i++;
    let j = i;
    while (j < toks.length && j - i < 5 && (isNameToken(toks[j]) || isInitial(toks, j))) j++;
    let k = j;
    while (k < toks.length && HONORIFIC.has(toks[k])) k++;
    if (j === i || !diesNext(toks, k)) return null;
    start = i;
  }
  if (start < 0) {
    // A bare answer to "what was the name": the first word that can be one.
    start = toks.findIndex((t, i) => isNameToken(t) || isInitial(toks, i));
  }
  if (start < 0 || start >= toks.length) return null;
  const words: string[] = [];
  // Five words: "Venkata Satya Sai Ramana Murthy". The name ends at the first word that is not one.
  for (let i = start; i < toks.length && words.length < 5; i++) {
    if (isNameToken(toks[i]) || isInitial(toks, i)) words.push(toks[i]);
    else if (words.length) break;
  }
  if (!words.length) return null;
  const original = words.map((w) => recoverCase(text, w));
  const spoken = original.join(" ");
  const latin = titleCase(toLatin(spoken))
    .split(" ")
    .map((w) => (/^[A-Z]$/.test(w) ? `${w}.` : w))
    .join(" ");
  return { latin, spoken };
}

function recoverCase(text: string, normTok: string): string {
  const parts = text.normalize("NFC").split(/[\s,.;:!?।]+/);
  return parts.find((p) => norm(p) === normTok) ?? normTok;
}

// ---------------------------------------------------------------------------------------------
// Dates and times
// ---------------------------------------------------------------------------------------------

const TAMIL_TEENS: Record<string, number> = {
  "பதினொன்று": 11, "பதினொரு": 11, "பன்னிரண்டு": 12, "பன்னிரெண்டு": 12, "பதிமூன்று": 13, "பதினான்கு": 14, "பதினைந்து": 15,
  "பதினாறு": 16, "பதினேழு": 17, "பதினெட்டு": 18, "பத்தொன்பது": 19,
};

function dayValue(tok: string): number | null {
  let t = tok.replace(/(st|nd|rd|th)$/, "");
  // Tamil ordinals: "பன்னிரண்டாம்" -> "பன்னிரண்டு"
  t = t.replace(/ாம்$/, "ு").replace(/ஆம்$/, "");
  const teen = TAMIL_TEENS[t] ?? TAMIL_TEENS[t.replace(/ு$/, "") + "ு"];
  if (teen) return teen;
  const v = wordValue(t);
  if (v != null && v >= 1 && v <= 31) return v;
  return null;
}

/** Hindi ordinals people use for the first days of a month: "पहली तारीख". */
const HI_ORDINAL_DAYS: Record<string, number> = { [norm("पहली")]: 1, [norm("दूसरी")]: 2, [norm("तीसरी")]: 3, [norm("चौथी")]: 4 };

/** Words that mark a bare number as a day of the month: "बीस तारीख", "இருபதாம் தேதி", "the 20th". */
const DAY_MARKERS = new Set(["तारीख", "तारीख़", "tarikh", "tareekh", "date", "தேதி"].map(norm));
const LAST_MONTH = ["पिछले महीने", "पिछले मंथ", "पिछला महीना", "last month", "pichle mahine", "போன மாதம்", "போன மாசம்", "கடந்த மாதம்"];

/** "twenty first" -> "21", "the twentieth" -> "20": ordinals as plain numbers, then joined like cardinals. */
function dateTokens(text: string): string[] {
  return joinTens(tokens(text).map((t) => ORDINALS[t] ?? t));
}

/**
 * A day said with no month: "बीस तारीख को", "the 20th", "இருபதாம் தேதி", "पिछले महीने की पंद्रह तारीख".
 * The month is the current one (or the last, if that day has not come yet this month, or the speaker
 * said "last month"). Returns null when no day-of-month marker is there, so "पचास साल" is not a date.
 */
function dayOnlyDate(text: string, today: ISODate): ISODate | null {
  const raw = tokens(text);
  const toks = dateTokens(text);
  let day: number | null = null;
  for (let i = 0; i < toks.length && day == null; i++) {
    const t = toks[i];
    if (DAY_MARKERS.has(t) && i > 0) day = HI_ORDINAL_DAYS[toks[i - 1]] ?? dayValue(toks[i - 1]);
    // "the 20th" / "20th": an ordinal suffix is itself the marker. So is a spoken ordinal ("the twentieth").
    else if (/^\d{1,2}(st|nd|rd|th)$/.test(t)) day = dayValue(t);
    // Tamil fuses the ordinal: "இருபதாம்" (twentieth).
    else if (/ாம்$/.test(t) && dayValue(t) != null) day = dayValue(t);
  }
  // A spoken ordinal after "the": "on the twentieth", "the twenty first". Not "first he had a fever".
  const ord = raw.findIndex((t, i) => t in ORDINALS && (raw[i - 1] === "the" || (/^(twenty|thirty)$/.test(raw[i - 1] ?? "") && raw[i - 2] === "the")));
  if (day == null && ord >= 0) {
    const joined = dateTokens(raw.slice(Math.max(0, ord - 1), ord + 1).join(" "));
    day = dayValue(joined[joined.length - 1]);
  }
  if (day == null || day < 1 || day > 31) return null;
  let y = +today.slice(0, 4);
  let m = +today.slice(5, 7);
  const back = () => {
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  };
  if (has(text, LAST_MONTH)) back();
  else if (day > +today.slice(8, 10)) back();
  const s = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isISODate(s) && cmp(s, today) <= 0 ? s : null;
}

/** Said without naming the month ("बीस तारीख", "कल", "three days ago"), so the voice reads the date back. */
export function dateNeedsReadback(text: string, today: ISODate): boolean {
  if (!parseDate(text, today)) return false;
  return !tokens(text).some((t) => MONTH_LOOKUP.has(t)) && !/\d{1,2}[\/.\-]\d{1,2}/.test(norm(text));
}

/** "पिछले हफ़्ते", "last week", "a few days ago": a time, but not a date the form can take. */
export function saysVagueTime(text: string): boolean {
  return has(text, [
    "पिछले हफ्ते", "पिछले हफ़्ते", "पिछले सप्ताह", "कुछ दिन पहले", "कुछ दिनों पहले", "थोड़े दिन पहले", "last week", "few days ago", "some days ago",
    "a while ago", "recently", "pichle hafte", "kuch din pehle", "போன வாரம்", "கடந்த வாரம்", "சில நாட்களுக்கு முன்",
    "last month", "पिछले महीने", "पिछले माह", "pichle mahine", "போன மாதம்", "கடந்த மாதம்", "few weeks ago", "कुछ हफ्ते पहले",
  ]);
}

/** Parses a date said aloud. Without a year, picks the most recent such date not after today. */
export function parseDate(text: string, today: ISODate): ISODate | null {
  const raw = norm(text);
  // Numeric: 3/11/2026, 03-11-26, 3.11.2026
  const num = raw.match(/\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b/);
  if (num) {
    const d = +num[1], m = +num[2];
    let y = num[3] ? +num[3] : NaN;
    if (y < 100) y += 2000;
    const out = pickYear(d, m, Number.isNaN(y) ? null : y, today);
    if (out) return out;
  }
  // Relative words
  // Whole words only: "कल" must not fire inside "निकल" (left) or "कलकत्ता".
  if (matchesAny(text, ["परसों", "day before yesterday", "நேற்று முன்தினம்"])) return addDays(today, -2);
  if (matchesAny(text, ["कल", "yesterday", "நேற்று"])) return addDays(today, -1);
  const ago = raw.match(/(\S+)\s+(दिन|din|days?|நாட்கள்|நாள்)\s+(पहले|pehle|pahle|ago|முன்பு|முன்)/);
  if (ago) {
    const n = countValue(ago[1]);
    if (n != null) return addDays(today, -n);
  }
  // "एक हफ़्ता पहले", "two weeks ago". Not "पिछले हफ़्ते" (last week), which is no date at all.
  const weeks = raw.match(/(\S+)\s+(हफ्ते|हफ्ता|सप्ताह|hafte|hafta|weeks?|வாரம்|வாரங்கள்|வாரத்துக்கு)\s+(पहले|pehle|pahle|ago|முன்பு|முன்)/);
  if (weeks) {
    const n = countValue(weeks[1]);
    if (n != null) return addDays(today, -7 * n);
  }
  if (matchesAny(text, ["आज", "today", "இன்று"])) return today;

  // Day + month name (either order), optional year
  const toks = dateTokens(text);
  for (let i = 0; i < toks.length; i++) {
    const m = MONTH_LOOKUP.get(toks[i]);
    if (!m) continue;
    let day: number | null = null;
    // Prefer the token before the month ("3 नवंबर"), then after ("November 3").
    for (const j of [i - 1, i + 1, i - 2, i + 2]) {
      if (j < 0 || j >= toks.length) continue;
      day = dayValue(toks[j]);
      if (day) break;
    }
    if (!day) continue;
    let year: number | null = null;
    for (const j of [i + 1, i + 2, i + 3]) {
      if (j < toks.length && /^(19|20)\d{2}$/.test(toks[j])) year = +toks[j];
    }
    const out = pickYear(day, m, year, today);
    if (out) return out;
  }
  return dayOnlyDate(text, today) ?? weekdayDate(text, today);
}

/** "a", "one", "एक", "ek", or a number word: how many days or weeks. */
function countValue(tok: string): number | null {
  if (["a", "an", "one", "ek", norm("एक"), norm("ஒரு")].includes(tok)) return 1;
  const v = wordValue(tok);
  return v != null && v >= 1 && v <= 60 ? v : null;
}

const WEEKDAYS: string[][] = [
  ["sunday", "रविवार", "इतवार", "ravivar", "itwar", "itvaar", "ஞாயிறு", "ஞாயிற்றுக்கிழமை"],
  ["monday", "सोमवार", "somvar", "somwar", "திங்கள்", "திங்கட்கிழமை"],
  ["tuesday", "मंगलवार", "mangalvar", "mangalwar", "செவ்வாய்", "செவ்வாய்க்கிழமை"],
  ["wednesday", "बुधवार", "budhvar", "budhwar", "புதன்", "புதன்கிழமை"],
  ["thursday", "गुरुवार", "बृहस्पतिवार", "guruvar", "guruwar", "வியாழன்", "வியாழக்கிழமை"],
  ["friday", "शुक्रवार", "shukravar", "shukrawar", "வெள்ளிக்கிழமை"],
  ["saturday", "शनिवार", "shanivar", "shaniwar", "சனிக்கிழமை"],
];

/**
 * "last Monday", "सोमवार को": the most recent one before today. Read back in full afterwards
 * (dateNeedsReadback), because "last Monday" can also mean the Monday of last week.
 */
function weekdayDate(text: string, today: ISODate): ISODate | null {
  const w = WEEKDAYS.findIndex((ws) => matchesAny(text, ws));
  if (w < 0) return null;
  const t = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, -(((t - w + 7) % 7) || 7));
}

/**
 * The accident, counted back from the death: "the day before", "दो दिन पहले", "a week before".
 * English "ago" counts from today instead, and parseDate has it.
 */
export function parseDaysBefore(text: string): number | null {
  if (has(text, ["day before yesterday", "परसों", "நேற்று முன்தினம்"])) return null;
  if (
    has(text, [
      "the day before", "a day before", "one day before", "previous day", "the night before", "night before", "day earlier",
      "एक दिन पहले", "पिछले दिन", "पिछली रात", "एक रात पहले", "ek din pehle", "ek din pahle", "pichle din",
      "முந்தைய நாள்", "முந்தின நாள்", "ஒரு நாள் முன்பு", "ஒரு நாள் முன்னாடி",
    ])
  )
    return 1;
  const raw = norm(text);
  const m = raw.match(/(\S+)\s+(days?|दिन|din|நாள்|நாட்கள்|weeks?|हफ्ते|हफ्ता|सप्ताह|hafte|hafta|வாரம்)\s+(before|earlier|prior|पहले|pehle|pahle|முன்பு|முன்னாடி|முன்)/);
  if (!m) return null;
  const n = countValue(m[1]);
  if (n == null) return null;
  return /^(weeks?|हफ्ते|हफ्ता|सप्ताह|hafte|hafta|வாரம்)$/.test(m[2]) ? 7 * n : n;
}

function pickYear(d: number, m: number, y: number | null, today: ISODate): ISODate | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  if (y) {
    const s = iso(y, m, d);
    return isISODate(s) && s === `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` ? s : null;
  }
  const ty = +today.slice(0, 4);
  for (const yy of [ty, ty - 1]) {
    const s = `${yy}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (isISODate(s) && cmp(s, today) <= 0) return s;
  }
  return null;
}

/** "शाम साढ़े सात बजे" -> "19:30", "7:30 pm" -> "19:30", "சாயங்காலம் ஏழு மணி" -> "19:00". */
/** Tamil "ஏழரை" is ஏழு + அரை (seven and a half): the hour, if the word is one. */
function taHalf(tok: string): number | null {
  if (!/[஀-௿]ரை$/.test(tok)) return null;
  const v = wordValue(tok.replace(/ரை$/, "") + "ு");
  return v != null && v >= 1 && v <= 12 ? v : null;
}

export function parseTime(text: string): string | null {
  // "7 p.m." and "7 P.M." read as "7 pm".
  const raw = norm(text).replace(/\b([ap])\.\s?m\b\.?/g, "$1m");
  const toks = tokens(raw);
  // A number said with the clock: "12 midnight" is still midnight.
  if (has(raw, ["midnight", "आधी रात", "आधीरात", "aadhi raat", "adhi raat", "நள்ளிரவு", "நடு ராத்திரி", "நடுராத்திரி"])) return "00:00";
  if (matchesAny(raw, ["noon", "midday"])) return "12:00";
  let h: number | null = null;
  let min = 0;
  const hm = raw.match(/\b(\d{1,2})[:.](\d{2})(?:\s*(am|pm)\b)?/);
  if (hm) {
    h = +hm[1];
    min = +hm[2];
    if (hm[3] === "pm" && h < 12) h += 12;
    if (hm[3] === "am" && h === 12) h = 0;
  } else {
    const bajeIdx = toks.findIndex((t) => t.startsWith(norm("बजे")) || t === norm("बजकर") || t === "o'clock" || t === "oclock" || t.startsWith(norm("மணி")) || t === "pm" || t === "am");
    // Without "बजे / மணி / o'clock / am / pm", a bare number is only a time next to a day-part word
    // ("शाम सात"): "fifty one years old" and "on 3 November" are not times.
    const dayPart = has(text, ["शाम", "रात", "दोपहर", "सुबह", "सवेरे", "evening", "morning", "afternoon", "night", "சாயங்காலம்", "மாலை", "இரவு", "மதியம்", "காலை"]);
    // "half past seven", "quarter to eight": the clock words are the cue.
    const past = toks.findIndex((t, i) => (t === "past" || t === "to") && (toks[i - 1] === "half" || toks[i - 1] === "quarter"));
    if (past > 0) {
      const v = wordValue(toks[past + 1] ?? "");
      if (v != null && v >= 1 && v <= 12) {
        if (toks[past - 1] === "half") { h = v; min = 30; }
        else if (toks[past] === "past") { h = v; min = 15; }
        else { h = v === 1 ? 12 : v - 1; min = 45; }
      }
    }
    const taH = toks.map(taHalf).find((v) => v != null) ?? null;
    if (h == null && taH != null) { h = taH; min = 30; }
    if (h == null && bajeIdx < 0 && !dayPart) return null;
    const notClock = (i: number) => {
      const next = toks[i + 1];
      return !!next && (MONTH_LOOKUP.has(next) || /^(साल|वर्ष|बरस|years?|yrs?|old|வயது|வயசு|तारीख|date|தேதி)/.test(next));
    };
    const searchEnd = bajeIdx >= 0 ? bajeIdx : toks.length;
    for (let i = searchEnd - 1; h == null && i >= 0; i--) {
      const t = toks[i];
      const v = wordValue(t);
      if (v != null && v >= 1 && v <= 12 && !notClock(i)) {
        h = v;
        const prev = toks[i - 1];
        if (prev === norm("साढ़े") || prev === norm("साढे")) min = 30;
        else if (prev === norm("सवा")) min = 15;
        else if (prev === norm("पौने")) { h = v - 1; min = 45; }
        break;
      }
      if (t === norm("डेढ़") || t === norm("डेढ")) { h = 1; min = 30; break; }
      if (t === norm("ढाई")) { h = 2; min = 30; break; }
    }
    if (h == null && bajeIdx < 0) return null;
    if (/\bpm\b/.test(raw) && h != null && h < 12) h += 12;
    // "12 am" is just after midnight, not noon.
    if (/\bam\b/.test(raw) && h === 12) h = 0;
  }
  if (h == null) return null;
  const evening = has(text, ["शाम", "evening", "சாயங்காலம்", "மாலை"]);
  const night = has(text, ["रात", "night", "இரவு", "ராத்திரி"]);
  const afternoon = has(text, ["दोपहर", "afternoon", "மதியம்"]);
  const morning = has(text, ["सुबह", "सवेरे", "morning", "காலை"]);
  // Word boundaries matter: "same day" contains "am".
  if (!/\b(am|pm)\b/.test(raw)) {
    if ((evening || afternoon) && h < 12) h += 12;
    else if (night && h >= 6 && h < 12) h += 12;
    else if (night && h === 12) h = 0;
    else if (morning && h === 12) h = 0;
  }
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function saysSameDay(text: string): boolean {
  return has(text, ["उसी दिन", "उसी रोज़", "उसी रोज", "same day", "that day", "அதே நாள்", "அன்றே", "அதே நாளில்"]);
}

// ---------------------------------------------------------------------------------------------
// Cause of death
// ---------------------------------------------------------------------------------------------

/** Old age and "natural death": no accident, so for the schemes the same as an illness. */
const NATURAL_WORDS = ["बुढ़ापा", "बुढ़ापे", "वृद्धावस्था", "स्वाभाविक मृत्यु", "प्राकृतिक मृत्यु", "old age", "natural death", "natural causes", "முதுமை", "வயது முதிர்வு", "இயற்கை மரணம்"];

/** What the form says when the family said old age or a natural death; null otherwise. */
export function naturalDeathText(text: string): string | null {
  if (!matchesAny(text, NATURAL_WORDS)) return null;
  return matchesAny(text, ["बुढ़ापा", "बुढ़ापे", "वृद्धावस्था", "old age", "முதுமை", "வயது முதிர்வு"]) ? "Natural death (old age)" : "Natural death";
}

// Suicide comes first so "hanged himself" or "फांसी लगा ली" is never read as a fall or an accident.
// Its words are only the unambiguous ones: "poison" alone could be an accident, and Tamil "தூக்கம்"
// (sleep) shares a prefix with "தூக்கு", so only the hanging forms are listed.
const SUICIDE_WORDS = [
  "आत्महत्या", "ख़ुदकुशी", "खुदकुशी", "फांसी", "फाँसी", "फंदा", "फंदे",
  "suicide", "hanged", "hanged himself", "hanged herself", "killed himself", "killed herself", "took his own life", "took her own life",
  "khudkushi", "atmahatya", "aatmahatya", "fansi", "faansi",
  "தற்கொலை", "தூக்கில்", "தூக்கிட்டு", "தூக்குப்போட்டு", "தூக்குப் போட்டு", "தூக்கு போட்டு",
];

const CAUSES: Array<[CauseKind, string[]]> = [
  ["suicide", SUICIDE_WORDS],
  ["snakebite", ["सांप", "साँप", "सर्प", "साप", "snake", "saanp", "sanp", "saap", "பாம்பு"]],
  ["fall_from_tree", ["पेड़ से", "पेड से", "पेड़ पर से", "fell from a tree", "fall from tree", "fell from tree", "மரத்திலிருந்து", "மரத்தில் இருந்து"]],
  ["lightning", ["बिजली गिर", "ठनका", "वज्रपात", "आकाशीय बिजली", "lightning", "மின்னல்"]],
  ["electrocution", ["करंट", "करेंट", "बिजली का झटका", "बिजली के तार", "शॉक लग", "electric shock", "electrocut", "current lag", "current laga", "shock lag", "மின்சாரம்", "கரண்ட்"]],
  ["drowning", ["डूब", "डूबने", "डूबकर", "डूबे", "drown", "doob", "doobne", "dub gaye", "dub gaya", "நீரில் மூழ்கி", "மூழ்கி"]],
  ["natural_calamity", [
    "बाढ़", "बाढ", "भूकंप", "भूकम्प", "भूस्खलन", "चक्रवात", "तूफ़ान", "तूफान", "सुनामी", "बादल फटा", "बादल फटने", "प्राकृतिक आपदा",
    "flood", "floods", "earthquake", "landslide", "cyclone", "tsunami", "cloudburst", "storm", "natural disaster", "natural calamity", "baadh", "bhukamp",
    // Tamil inflects these by changing the ending (புயல் → புயலில், வெள்ளம் → வெள்ளத்தில்), and the
    // matcher only strips a final "u", so the inflected forms are listed.
    "வெள்ளம்", "வெள்ளத்தில்", "வெள்ளத்தால்", "வெள்ளப்பெருக்கு", "நிலநடுக்கம்", "நிலநடுக்கத்தில்", "நிலநடுக்கத்தால்", "நிலச்சரிவு",
    "புயல்", "புயலில்", "புயலால்", "சுனாமி", "இயற்கைப் பேரிடர்", "பேரிடர்", "பேரிடரில்", "பேரிடரால்",
  ]],
  ["fire_burns", ["आग", "जल गए", "जलने", "fire", "burn", "தீ விபத்து", "தீயில்"]],
  ["animal_attack", ["हाथी", "बाघ", "तेंदुआ", "भालू", "सांड", "जानवर", "elephant", "tiger", "leopard", "bull", "animal", "யானை", "புலி"]],
  ["fall", ["छत से", "ऊंचाई से", "सीढ़ी से", "fell from", "roof", "மாடியிலிருந்து", "கீழே விழுந்து"]],
  ["road_accident", ["सड़क", "सडक", "रोड", "ट्रक", "गाड़ी", "गाडी", "बाइक", "मोटरसाइकिल", "टक्कर", "ट्रैक्टर", "हाईवे", "road", "truck", "bike", "motorcycle", "car", "tractor", "highway", "hit by", "sadak", "gaadi", "gadi", "takkar", "சாலை", "லாரி", "பைக்", "வண்டி", "பேருந்து"]],
  // After road and animal causes: "ट्रक ने मार दिया" is a road accident. Only words that mean murder
  // and nothing else, since PMSBY needs an FIR for it ("death involving any crime", FAQ Q22).
  ["murder", ["हत्या", "क़त्ल", "कत्ल", "मर्डर", "murder", "murdered", "stabbed", "shot dead", "beaten to death", "hatya", "qatl", "katl", "கொலை", "கொலைசெய்", "கொலை செய்யப்பட்டார்"]],
  ["illness", [
    "बीमार", "बीमारी", "बुखार", "कैंसर", "हार्ट", "दिल का दौरा", "दिल की बीमारी", "टीबी", "शुगर", "किडनी", "लीवर", "पीलिया", "कोरोना",
    "डेंगू", "मलेरिया", "कोविड", "लकवा", "स्ट्रोक", "बीपी", "ब्लड प्रेशर", "दमा", "निमोनिया",
    "illness", "ill", "sick", "fever", "heart", "cancer", "disease", "tb", "kidney", "stroke", "dengue", "malaria", "covid", "corona",
    "paralysis", "bp", "blood pressure", "asthma", "pneumonia", "bimari", "bimaar", "bukhar",
    "காய்ச்சல்", "நோய்", "மாரடைப்பு", "புற்றுநோய்", "உடல்நலம்", "டெங்கு", "மலேரியா", "கொரோனா", "கோவிட்", "ஹார்ட்", "பக்கவாதம்", "சுகர்",
    // Not an illness, but the same for the schemes: a death that was not an accident.
    ...NATURAL_WORDS,
  ]],
  ["other_accident", ["दुर्घटना", "हादसा", "एक्सीडेंट", "एक्सिडेंट", "ऐक्सिडेंट", "accident", "durghatna", "hadsa", "விபத்து", "ஆக்சிடென்ட்", "ஆக்ஸிடென்ட்", "ஆக்சிடெண்ட்", "ஆக்ஸிடெண்ட்"]],
];

const CAUSE_TOKENS = new Set(CAUSES.flatMap(([, ws]) => ws.filter((w) => !w.includes(" ")).map(norm)));
const ROLE_TOKENS = new Set(ROLE_WORDS.flatMap(([, , ws]) => ws.filter((w) => !w.includes(" ")).map(norm)));

export function parseCause(text: string): CauseKind | null {
  for (const [kind, words] of CAUSES) {
    if (matchesAny(text, words)) return kind;
  }
  return null;
}

// Hindi and English words are matched whole ("कार" is not in "सरकार", "car" is not in "card"); Tamil
// adds endings ("லாரியில்"), so its words are matched inside the text. Hindi "बस" also means "just"
// ("बस अचानक"), so it counts only with a case word after it: "बस ने", "बस से".
const VEHICLES: Array<[string, Array<string | RegExp>]> = [
  ["truck", ["ट्रक", "truck", "trucks", "lorry", "லாரி"]],
  ["bus", [/बस\s+(ने|से|की|का|के|में|पर|वाले)(\s|$)/, "bus", "buses", "பேருந்து", "பஸ்"]],
  ["tractor", ["ट्रैक्टर", "tractor", "டிராக்டர்"]],
  ["car", ["कार", "car", "cars", "கார்"]],
  ["motorcycle", ["बाइक", "मोटरसाइकिल", "motorcycle", "motorbike", "bike", "பைக்", "மோட்டார் சைக்கிள்"]],
  ["auto-rickshaw", ["ऑटो", "auto", "ஆட்டோ"]],
  ["train", ["ट्रेन", "रेल", "train", "ரயில்"]],
];

/** Places named after a vehicle: "near the bus stand" is where it happened, not what hit him. */
const VEHICLE_PLACES =
  /(bus\s*(stand|stop|adda|depot|station)|बस\s*(स्टैंड|स्टेंड|स्टॉप|अड्डा|अड्डे|डिपो)|(பஸ்|பேருந்து)\s*(ஸ்டாண்ட்|ஸ்டாப்|நிலைய\S*)|(railway|train)\s*station|रेलवे\s*स्टेशन|auto\s*stand|ऑटो\s*स्टैंड|car\s*park)/g;

function vehiclesIn(text: string): string[] {
  const t = norm(text).replace(VEHICLE_PLACES, " ");
  const toks = new Set(tokens(t));
  const hit = (w: string | RegExp) => {
    if (w instanceof RegExp) return w.test(t);
    const n = norm(w);
    return /[஀-௿]/.test(n) || n.includes(" ") ? t.includes(n) : toks.has(n);
  };
  return VEHICLES.filter(([, ws]) => ws.some(hit)).map(([v]) => v);
}

/** A short English description for "(8) Nature of accident", e.g. "Road accident: truck hit his motorcycle". */
export function parseAccidentNature(text: string, cause: CauseKind | null, deceasedRole: DeceasedRole | null): string | null {
  const found = vehiclesIn(text);
  const pron = deceasedRole && ["wife", "daughter", "mother", "sister", "mother_in_law"].includes(deceasedRole) ? "her" : "his";
  if (cause === "road_accident" || (!cause && found.length)) {
    if (found.length >= 2) {
      // The family's own vehicle: the bike if there is one ("car ne bike ko maara"), else the car.
      const own = found.includes("motorcycle") ? "motorcycle" : found.includes("car") ? "car" : found[1];
      const other = found.find((v) => v !== own) ?? found[0];
      return `Road accident: ${other} hit ${pron} ${own}`;
    }
    if (found.length === 1) return `Road accident involving a ${found[0]}`;
    return "Road accident";
  }
  if (cause === "snakebite") return has(text, ["खेत", "field", "வயல்"]) ? "Snakebite while working in the field" : "Snakebite";
  if (cause === "fall_from_tree") return "Fall from a tree";
  if (cause === "drowning") return "Drowning";
  if (cause === "electrocution") return "Electric shock";
  if (cause === "lightning") return "Lightning strike";
  if (cause === "fire_burns") return "Burn injuries in a fire";
  if (cause === "animal_attack") return "Attack by an animal";
  if (cause === "fall") return "Fall from a height";
  if (cause === "murder") return "Murder";
  if (cause === "natural_calamity") {
    const kind = (
      [
        ["flood", ["बाढ़", "बाढ", "flood", "floods", "baadh", "வெள்ளம்", "வெள்ளத்தில்", "வெள்ளத்தால்", "வெள்ளப்பெருக்கு"]],
        ["earthquake", ["भूकंप", "भूकम्प", "earthquake", "bhukamp", "நிலநடுக்கம்", "நிலநடுக்கத்தில்", "நிலநடுக்கத்தால்"]],
        ["landslide", ["भूस्खलन", "landslide", "நிலச்சரிவு"]],
        ["cyclone", ["चक्रवात", "तूफ़ान", "तूफान", "cyclone", "storm", "புயல்", "புயலில்", "புயலால்"]],
        ["cloudburst", ["बादल फटा", "बादल फटने", "cloudburst"]],
        ["tsunami", ["सुनामी", "tsunami", "சுனாமி"]],
      ] as Array<[string, string[]]>
    ).find(([, ws]) => matchesAny(text, ws));
    return kind ? `Natural calamity (${kind[0]})` : "Natural calamity";
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Places and addresses
// ---------------------------------------------------------------------------------------------

const PLACE_TAIL = /(पर|में|के\s*पास|के\s*नज़दीक|के\s*नजदीक|हुआ\s*था|हुई\s*थी|हुआ|हुई|था|थी|है|ही|जी|வில்|இல்|அருகே|அருகில்|நடந்தது)\s*$/;

/** Turns "बरौनी चौक के पास, हाईवे पर" into "Near Barauni Chowk, Highway". */
export function parsePlace(text: string): string | null {
  const clauses = text
    .normalize("NFC")
    .split(/[,।.;]|\s+और\s+|\s+and\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (let c of clauses) {
    // Drop clauses that describe what happened rather than where.
    if (/(टक्कर|मार\s*दी|मारी|ट्रक\s*ने|hit|மோதி)/.test(c) && out.length) continue;
    const near = /(के\s*पास|के\s*नज़दीक|के\s*नजदीक|near|அருகே|அருகில்)/i.test(c);
    c = c.replace(/^(वो|वह|जी|हाँ|हां|दुर्घटना|हादसा|यह|ये|the accident happened|it happened|accident was)\s+/i, "");
    let prev = "";
    while (prev !== c) {
      prev = c;
      c = c.replace(PLACE_TAIL, "").trim();
    }
    c = c.replace(/(के\s*पास|के\s*नज़दीक|के\s*नजदीक|\bnear\b|அருகே|அருகில்)/gi, "").trim();
    c = c.replace(/नेशनल\s*हाईवे|नेशनल\s*हाइवे|एनएच|national highway/gi, "NH");
    c = c.replace(/NH\s*(\S+)/, (_, n) => `NH-${spokenDigits(n) || n}`);
    if (!c) continue;
    const latin = titleCase(toLatin(c))
      .replace(/^Nh-/, "NH-")
      .replace(/ Nh-/g, " NH-")
      .replace(/(^|\s)(On|At|In|Of|The|By)(?=\s)/g, (m, sp, w, i) => (i === 0 ? m : sp + w.toLowerCase()));
    out.push(near ? `Near ${latin}` : latin);
  }
  return out.length ? out.join(", ") : null;
}

/**
 * The place, from a whole spoken story rather than an answer to "where?". Only a clause that names a
 * landmark ("बरौनी चौक के पास", "near the canal", "வயல் அருகே") counts, plus a road named right after it;
 * otherwise the place is asked for later. Returns the words as spoken, for the voice to say back.
 */
export function storyPlaceClause(text: string): string | null {
  const NEAR = /(के\s*पास|के\s*नज़दीक|के\s*नजदीक|\bnear\b|அருகே|அருகில்)/i;
  const ROAD = /(नेशनल\s*हाईवे|नेशनल\s*हाइवे|हाईवे|हाइवे|एनएच|national highway|\bNH\s*-?\s*\S+|highway)/i;
  const clauses = text.normalize("NFC").split(/[,।.;]/).map((s) => s.trim()).filter(Boolean);
  const picked: string[] = [];
  for (const c of clauses) {
    const en = c.match(/\bnear\s+((?:the\s+)?[^,.;]+?)(?=\s+(?:on|at|in|when|while|and|by)\b|$)/i);
    if (en) {
      // English puts the landmark after "near": "hit by a bus near the Hosur Road signal on NH 44".
      picked.push(`near ${en[1].split(/\s+/).slice(0, 5).join(" ")}`);
      const road = c.slice(en.index! + en[0].length).match(ROAD);
      if (road) picked.push(c.slice(en.index! + en[0].length + road.index!).split(/\s+/).slice(0, 2).join(" "));
    } else if (NEAR.test(c)) {
      // Hindi and Tamil put the marker after the landmark: "उस शाम बरौनी चौक के पास" -> "बरौनी चौक के पास".
      const words = c.split(/\s+/);
      const at = words.findIndex((w, i) => NEAR.test(words.slice(i, i + 2).join(" ")));
      const markerLen = NEAR.test(words[at] ?? "") ? 1 : 2;
      const from = Math.max(0, at - 2);
      picked.push(words.slice(from, at + markerLen).join(" ").replace(/^(उस|उसी|that|the)\s+/i, ""));
    } else if (ROAD.test(c) && picked.length) {
      const m = c.match(ROAD)!;
      picked.push(c.slice(m.index).split(/\s+/).slice(0, 3).join(" ").replace(/\s+(पर|में|on|at)$/i, ""));
    }
  }
  return picked.length ? picked.join(", ") : null;
}

export function parseStoryPlace(text: string): string | null {
  const clause = storyPlaceClause(text);
  return clause ? parsePlace(clause) : null;
}

const STATES: Array<[string, string[]]> = [
  ["Bihar", ["बिहार", "bihar", "பீகார்"]],
  ["Uttar Pradesh", ["उत्तर प्रदेश", "यूपी", "uttar pradesh", "உத்தரப் பிரதேசம்"]],
  ["Jharkhand", ["झारखंड", "झारखण्ड", "jharkhand"]],
  ["West Bengal", ["पश्चिम बंगाल", "west bengal", "மேற்கு வங்காளம்"]],
  ["Odisha", ["ओडिशा", "उड़ीसा", "odisha", "orissa", "ஒடிசா"]],
  ["Madhya Pradesh", ["मध्य प्रदेश", "एमपी", "madhya pradesh"]],
  ["Chhattisgarh", ["छत्तीसगढ़", "chhattisgarh"]],
  ["Rajasthan", ["राजस्थान", "rajasthan"]],
  ["Maharashtra", ["महाराष्ट्र", "maharashtra", "மகாராஷ்டிரா"]],
  ["Gujarat", ["गुजरात", "gujarat", "குஜராத்"]],
  ["Haryana", ["हरियाणा", "haryana"]],
  ["Punjab", ["पंजाब", "punjab"]],
  ["Uttarakhand", ["उत्तराखंड", "uttarakhand"]],
  ["Himachal Pradesh", ["हिमाचल", "himachal"]],
  ["Delhi", ["दिल्ली", "delhi", "டெல்லி", "தில்லி"]],
  ["Assam", ["असम", "assam", "அசாம்"]],
  ["Tamil Nadu", ["तमिलनाडु", "tamil nadu", "தமிழ்நாடு", "தமிழ் நாடு"]],
  ["Karnataka", ["कर्नाटक", "karnataka", "கர்நாடகா"]],
  ["Kerala", ["केरल", "kerala", "கேரளா"]],
  ["Andhra Pradesh", ["आंध्र प्रदेश", "andhra pradesh", "ஆந்திரா"]],
  ["Telangana", ["तेलंगाना", "telangana", "தெலுங்கானா"]],
  ["Puducherry", ["पुडुचेरी", "puducherry", "pondicherry", "புதுச்சேரி"]],
  ["Goa", ["गोवा", "goa", "கோவா"]],
  ["Sikkim", ["सिक्किम", "sikkim", "சிக்கிம்"]],
  ["Arunachal Pradesh", ["अरुणाचल", "arunachal", "அருணாச்சல்"]],
  ["Manipur", ["मणिपुर", "manipur", "மணிப்பூர்"]],
  ["Meghalaya", ["मेघालय", "meghalaya", "மேகாலயா"]],
  ["Mizoram", ["मिज़ोरम", "मिजोरम", "mizoram", "மிசோரம்"]],
  ["Nagaland", ["नगालैंड", "नागालैंड", "nagaland", "நாகாலாந்து"]],
  ["Tripura", ["त्रिपुरा", "tripura", "திரிபுரா"]],
  ["Chandigarh", ["चंडीगढ़", "chandigarh", "சண்டிகர்"]],
  ["Jammu and Kashmir", ["जम्मू", "कश्मीर", "jammu", "kashmir", "ஜம்மு", "காஷ்மீர்"]],
  ["Ladakh", ["लद्दाख", "ladakh", "லடாக்"]],
  ["Lakshadweep", ["लक्षद्वीप", "lakshadweep", "லட்சத்தீவு"]],
  ["Andaman and Nicobar Islands", ["अंडमान", "andaman", "nicobar", "அந்தமான்"]],
  ["Dadra and Nagar Haveli", ["दादरा", "dadra", "nagar haveli"]],
  ["Daman and Diu", ["दमन", "daman", "diu"]],
];

export function parseState(text: string): string | null {
  // Whole words: "Bengaluru" must not read as Bengal, "UP" must not fire inside "pickup".
  for (const [name, ws] of STATES) if (matchesAny(text, ws)) return name;
  return null;
}

export interface AddressParts {
  village?: string;
  district?: string;
  state?: string;
  pin?: string;
  line?: string;
}

/**
 * "गाँव मोहनपुर, ज़िला समस्तीपुर, बिहार, पिन 848101" or a passbook address
 * "Vill Mohanpur, PO Mohanpur, Dist Samastipur, Bihar 848101".
 */
export function parseAddress(text: string): AddressParts {
  const out: AddressParts = {};
  const src = text.normalize("NFC");
  const after = (labels: RegExp): string | undefined => {
    const m = src.match(labels);
    if (!m) return undefined;
    const rest = src.slice((m.index ?? 0) + m[0].length).replace(/^[\s:.\-]+/, "");
    const w = rest.split(/[,।;\n]|\s+(?:ज़िला|जिला|district|dist|पिन|pin|पोस्ट|post|po|थाना|ps|மாவட்டம்|அஞ்சல்)\b/i)[0].trim();
    const words = w.split(/\s+/).filter((x) => !/^(है|हैं|था|में|का|की|के|जी)$/.test(x)).slice(0, 3);
    return words.length ? titleCase(toLatin(words.join(" "))) : undefined;
  };
  out.village = after(/(?:गाँव|गांव|ग्राम|village|vill\.?|vil\.?|கிராமம்|ஊர்)/i);
  out.district = after(/(?:ज़िला|जिला|district|dist\.?|மாவட்டம்)/i);
  // Tamil puts the district name before "மாவட்டம்".
  if (!out.district) {
    const m = src.match(/(\S+)\s+மாவட்டம்/);
    if (m) out.district = titleCase(toLatin(m[1]));
  }
  if (!out.village) {
    const m = src.match(/(\S+)\s+(?:கிராமம்|ஊர்)/);
    if (m) out.village = titleCase(toLatin(m[1]));
  }
  out.state = parseState(src) ?? undefined;
  // City addresses rarely say "village": take the comma part just before the state as the town.
  if (!out.village && out.state) {
    const parts = src.split(",").map((x) => x.trim()).filter(Boolean);
    const si = parts.findIndex((x) => parseState(x) === out.state);
    const town = si > 0 ? parts[si - 1].replace(/\d+/g, "").trim() : "";
    if (town && !/(road|nagar|street|lane|colony|marg|sector|block)\b|^(dist|district|po|ps|post|ज़िला|जिला)\b/i.test(town) && town.split(/\s+/).length <= 3) out.village = titleCase(toLatin(town));
    // "..., Thiruvidaimarudur, Dist Thanjavur, Tamil Nadu": the town is the part before the district.
    else if (si > 1 && /^(dist|district|ज़िला|जिला)\b/i.test(parts[si - 1])) {
      const t2 = parts[si - 2].replace(/\d+/g, "").trim();
      if (t2 && !/(road|nagar|street|lane|colony|marg|sector|block)\b/i.test(t2) && t2.split(/\s+/).length <= 3) out.village = titleCase(toLatin(t2));
    }
  }
  const pinPart = src.match(/(?:पिन|pin|पिनकोड|pincode|அஞ்சல் குறியீடு|பின்)\s*(?:कोड|code)?\s*[:\-]?\s*(.+)$/i);
  const pinDigits = pinPart ? spokenDigits(pinPart[1]) : "";
  const pin = pinDigits.slice(0, 6).length === 6 ? pinDigits.slice(0, 6) : (src.match(/\b(\d{6})\b/)?.[1] ?? spokenDigits(src).match(/\d{6}$/)?.[0]);
  if (pin && /^[1-9]\d{5}$/.test(pin)) out.pin = pin;
  return out;
}

// ---------------------------------------------------------------------------------------------
// Nominee / claimant
// ---------------------------------------------------------------------------------------------

export function parseClaimantRole(text: string): ClaimantRole | null {
  if (has(text, ["नाबालिग", "बच्चा", "बच्ची", "छोटा", "minor", "child", "underage", "மைனர்", "குழந்தை", "சிறுவன்", "சிறுமி"])) return "appointee";
  if (has(text, ["कोई नॉमिनी नहीं", "नॉमिनी नहीं था", "नॉमिनी नहीं है", "नामांकन नहीं", "no nominee", "nobody", "not anyone", "யாரும் இல்லை"])) return "legal_heir";
  if (has(text, ["गुज़र गए", "गुजर गए", "पहले ही", "already died", "died earlier", "predeceased", "ஏற்கனவே இறந்து"])) return "legal_heir";
  if (saysDontKnow(text)) return "unknown";
  // "मैं नॉमिनी नहीं हूँ" starts like "मैं नॉमिनी": the caller asks who the nominee is instead.
  if (saysNotNominee(text)) return null;
  // Tamil "நாமினி இல்லை" is "no nominee" on its own, and also the end of "நான் நாமினி இல்லை": so only here.
  if (has(text, ["நாமினி இல்லை", "நாமினி யாரும்"])) return "legal_heir";
  const yn = parseYesNo(text);
  if (has(text, ["मैं नॉमिनी", "मैं ही", "मेरा नाम", "i am the nominee", "i'm the nominee", "it's me", "it is me", "that's me", "नॉमिनी मैं", "नॉमिनी मैं हूँ", "main hi", "mai hi", "main nominee", "நான் தான்", "நான்தான்", "நான் நாமினி"])) return "nominee";
  if (matchesAny(text, ["me", "myself", "मैं", "मैंने", "naan", "நான்"]) && tokens(text).length <= 3) return "nominee";
  if (yn === true) return "nominee";
  if (yn === false) return null; // "no" alone: ask who the nominee is
  return null;
}

/** "मैं नॉमिनी नहीं हूँ", "I'm not the nominee", "நான் நாமினி இல்லை": someone else was named. */
export function saysNotNominee(text: string): boolean {
  return has(text, [
    "मैं नॉमिनी नहीं", "मैं नहीं हूँ", "मैं नहीं हूं", "मैं नहीं", "नॉमिनी मैं नहीं", "मेरा नाम नहीं",
    "main nominee nahi", "mai nominee nahi", "main nahi", "mai nahi", "mera naam nahi",
    "i am not", "i'm not", "im not", "not me", "not the nominee", "isn't me", "is not me",
    "நான் நாமினி இல்லை", "நான் இல்லை", "நான் இல்ல", "என் பெயர் இல்லை",
  ]);
}

/** "नॉमिनी पहले ही गुज़र गए" / "the nominee died earlier". */
export function saysNomineePredeceased(text: string): boolean {
  return has(text, [
    "गुज़र गए", "गुजर गए", "गुज़र गई", "गुजर गई", "पहले ही", "already died", "died earlier", "died before", "predeceased", "ஏற்கனவே இறந்து",
    "nominee died", "nominee is dead", "nominee has died", "nominee passed", "nominee is no more", "nominee also died",
    "नॉमिनी की मौत", "नॉमिनी का देहांत", "नॉमिनी नहीं रहे", "नॉमिनी भी नहीं रहे", "நாமினி இறந்து", "நாமினியும் இறந்து",
  ]);
}

/** Said with a death at the nominee question, these put it before this one: "she died last year". */
export const BEFORE_THIS_DEATH = [
  "last year", "years ago", "year ago", "before him", "before her", "before he", "before she", "earlier",
  "पिछले साल", "साल पहले", "उनसे पहले", "pichle saal", "saal pehle", "கடந்த ஆண்டு", "போன வருஷம்", "போன வருடம்", "முன்பே", "முன்னாடியே",
];

const MINE = new Set(["my", "mera", "meri", "mere", "hamara", "hamari", "hamare", "मेरा", "मेरी", "मेरे", "हमारा", "हमारी", "हमारे", "என்", "என்னோட", "என்னுடைய", "எங்க", "எங்கள்"].map(norm));
const SELF_IS = new Set(["i'm", "im", "मैं", "main", "mai", "நான்"].map(norm));
const THEIRS = new Set(["his", "her", "their", "unka", "unki", "unke", "उनका", "उनकी", "उनके", "उसका", "उसकी", "उसके", "அவர்", "அவரோட", "அவருடைய", "அவங்க"].map(norm));

/**
 * At the nominee question, a relative named as the nominee: "not me, my brother-in-law", "my son, he is
 * 12", "the nominee is his brother". Only with "my" or "his" in front, so "I'm his wife" (the speaker) and
 * a bare "son" are not read as someone else. `whose` says whose relative it is: the speaker's or the deceased's.
 */
export function parseNomineeRelative(text: string): { role: DeceasedRole; whose: "mine" | "theirs" } | null {
  // Clause by clause, so the "no" of "no, my son is the nominee" answers the question, not "my son".
  for (const clause of text.split(/[,.;!?।]+/)) {
    const toks = tokens(clause);
    for (const h of roleHits(clause)) {
      // "I'm his wife", "मैं उनकी पत्नी हूँ", "நான் அவர் மனைவி": the speaker, saying who they are.
      if (SELF_IS.has(toks[h.at - 2] ?? "") || (toks[h.at - 2] === "am" && toks[h.at - 3] === "i")) continue;
      const before = toks[h.at - 1] ?? "";
      if (MINE.has(before)) return { role: h.role, whose: "mine" };
      if (THEIRS.has(before)) return { role: h.role, whose: "theirs" };
    }
  }
  return null;
}

/** "born in 1980", "1980 में पैदा हुए", "जन्म 1975", "1980-ல் பிறந்தார்": the year, when a birth is said. */
function bornYear(text: string): number | null {
  if (!matchesAny(text, ["born", "birth", "पैदा", "जन्म", "janam", "janm", "paida", "பிறந்த", "பிறப்பு", "பிறந்தார்"])) return null;
  const y = norm(text).match(/\b(19[2-9]\d|20[0-2]\d)\b/);
  return y ? +y[1] : null;
}

/** A birth year as an age in `refYear`. Completed years may be one less; the rules treat told ages as estimates. */
function ageFromBirthYear(text: string, refYear?: number): number | null {
  const y = bornYear(text);
  if (y == null || !refYear) return null;
  const a = refYear - y;
  return a >= 1 && a <= 110 ? a : null;
}

/** "I was born in 2008", "मेरा जन्म 2008 में": the speaker's own birth, not the deceased's. */
const SELF_BORN = /\b(i was born|i am born|i'm born|my birth|my date of birth)\b|मैं .*पैदा|मेरा जन्म|मेरी जन्म|\bmain .*paida|mera janam|meri janam|நான் .*பிறந்த|என் பிறந்த/;

/** The birth year in the clauses about the deceased (`self` false) or about the speaker (`self` true). */
function birthYearAge(text: string, refYear: number | undefined, self: boolean): number | null {
  for (const clause of norm(text).split(/[,.;!?।]+/)) {
    if (SELF_BORN.test(clause) !== self) continue;
    const a = ageFromBirthYear(clause, refYear);
    if (a != null) return a;
  }
  return null;
}

const AGE_WORDS = [norm("उम्र"), norm("आयु"), "age", "aged", "umar", "umr", "umra", "umer", norm("வயது"), norm("வயசு")];
const YEAR_WORDS = [norm("साल"), norm("वर्ष"), norm("बरस"), "saal", "sal", "baras", "varsh", "years", "year", "yrs", norm("வயது"), norm("வயசு")];
/** "हूँ" is only ever "I am": "सोलह साल की हूँ" needs no "मैं" to be the speaker's own age. */
const HOON = new Set([norm("हूँ"), norm("हूं"), "hoon", "hun", "hu", "hoo"]);
const GENDER_OF = new Set([norm("की"), norm("का"), norm("के"), "ki", "ka", "ke"]);
const MY = new Set(["my", norm("मेरी"), norm("मेरा"), "meri", "mera", norm("என்")]);
const TA_SELF = new Set([norm("எனக்கு"), norm("நான்")]);

/**
 * Where in the tokens the speaker gives their own age: "I am 16", "I'm 16 years old", "सोलह साल की हूँ",
 * "my age is 16", "मेरी उम्र सोलह है", "எனக்கு 16 வயசு". Returns the number's index, or -1.
 * parseDeceasedAge skips it, so "my father died, I am 16 years old" does not make the father sixteen.
 */
function selfAgeAt(toks: string[]): number {
  const num = (j: number) => {
    const v = j >= 0 && j < toks.length ? wordValue(toks[j]) : null;
    return v != null && v >= 1 && v <= 110 && !NOT_AGE_UNITS.has(toks[j + 1] ?? "");
  };
  const skip = (j: number, words: string[]) => (words.includes(toks[j]) ? j + 1 : j);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if ((t === "am" && toks[i - 1] === "i") || t === "i'm" || t === "im") {
      const j = skip(i + 1, ["only", "just", "about", "around", "nearly", "almost"]);
      if (num(j)) return j;
    }
    if (HOON.has(t)) {
      let j = i - 1;
      if (GENDER_OF.has(toks[j])) j--;
      if (YEAR_WORDS.includes(toks[j])) j--;
      if (num(j)) return j;
    }
    if (MY.has(t) && AGE_WORDS.includes(toks[i + 1])) {
      const j = skip(i + 2, ["is", norm("है"), "hai", norm("की"), "ki"]);
      if (num(j)) return j;
    }
    if (TA_SELF.has(t)) {
      const j = skip(i + 1, AGE_WORDS);
      if (num(j)) return j;
    }
  }
  return -1;
}

/** An age, anyone's: the answer to "how old is the nominee", "your age" in the joining form. */
export function parseAge(text: string, refYear?: number): number | null {
  return ageIn(text, refYear, false);
}

/**
 * The deceased's age, from words that may also hold the speaker's: "my father died, I am 16 years old"
 * gives none, "I am 16, he was 45" gives 45.
 */
export function parseDeceasedAge(text: string, refYear?: number): number | null {
  return ageIn(text, refYear, true);
}

function ageIn(text: string, refYear: number | undefined, notSelf: boolean): number | null {
  const toks = joinTens(tokens(text));
  const self = notSelf ? selfAgeAt(toks) : -1;
  // Romanized Hindi too, as Hinglish speakers type it: "umar 52", "52 saal ke the". Every age word, not
  // just the first, so "I am 16 years old, he was 45 years old" still finds his.
  const at = (words: string[]) => toks.flatMap((t, i) => (words.includes(t) ? [i] : []));
  const ages = at(AGE_WORDS);
  const yrs = at(YEAR_WORDS);
  const near = [...yrs.map((i) => i - 1), ...ages.map((i) => i + 1), ...ages.map((i) => i + 2), ...yrs.map((i) => i - 2)];
  for (const i of near) {
    if (i < 0 || i >= toks.length || i === self) continue;
    const v = wordValue(toks[i]);
    if (v != null && v >= 1 && v <= 110) return v;
  }
  // No age word: "he was 62", "she was only forty", "पचास के थे".
  return (
    ageAfter(toks, ["he", "she"], ["was", "is"]) ??
    ageBefore(toks, [norm("के"), norm("की"), "ke", "ki"], [norm("थे"), norm("थी"), norm("थीं"), "the", "thi", "thin"]) ??
    (notSelf ? birthYearAge(text, refYear, false) : ageFromBirthYear(text, refYear))
  );
}

/** "I am 28", "सोलह साल की हूँ", "my age is 28": only the person speaking, never "he was 45". */
export function parseSelfAge(text: string, refYear?: number): number | null {
  const toks = joinTens(tokens(text));
  const i = selfAgeAt(toks);
  return (i >= 0 ? wordValue(toks[i]) : null) ?? birthYearAge(text, refYear, true);
}

/** Words after a number that make it something other than an age: "he was 2 days in hospital". */
// Months too: "he was 20 November" is a date. Not "may", which is also "maybe" ("he was 38, may be 39").
const NOT_AGE_UNITS = new Set([
  "day", "days", "week", "weeks", "month", "months", "hour", "hours", "minute", "minutes", "pm", "am", "o'clock", "km", "kilometres", "kilometers", "times", "th", "st", "nd", "rd",
  "january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "rupees", "rs", "baje",
]);

function ageAfter(toks: string[], subjects: string[], verbs: string[]): number | null {
  for (let i = 0; i < toks.length; i++) {
    if (!verbs.includes(toks[i]) || (subjects.length && !subjects.includes(toks[i - 1]))) continue;
    let j = i + 1;
    if (["only", "just", "about", "around", "nearly", "almost"].includes(toks[j])) j++;
    const v = wordValue(toks[j] ?? "");
    if (v != null && v >= 1 && v <= 110 && !NOT_AGE_UNITS.has(toks[j + 1] ?? "")) return v;
  }
  return null;
}

function ageBefore(toks: string[], markers: string[], ends: string[]): number | null {
  for (let i = 1; i + 1 < toks.length; i++) {
    if (!markers.includes(toks[i]) || !ends.includes(toks[i + 1])) continue;
    const v = wordValue(toks[i - 1]);
    if (v != null && v >= 1 && v <= 110) return v;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Numbers: account, mobile, IFSC
// ---------------------------------------------------------------------------------------------

export function parseAccount(text: string): string | null {
  const d = spokenDigits(text);
  return d.length >= 9 && d.length <= 18 ? d : null;
}

export function parseMobile(text: string): string | null {
  let d = spokenDigits(text);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export { spokenIfsc as parseIfsc };

// The first match wins, so a longer name comes before the shorter one inside it ("South Indian Bank"
// before "Indian Bank", "City Union Bank" before "Union Bank").
const BANKS: Array<[string, string[]]> = [
  ["South Indian Bank", ["south indian bank"]],
  ["City Union Bank", ["city union", "சிட்டி யூனியன்"]],
  ["HDFC Bank", ["hdfc", "h d f c", "एचडीएफसी"]],
  ["ICICI Bank", ["icici", "i c i c i", "आईसीआईसीआई"]],
  ["Axis Bank", ["axis bank", "axis", "एक्सिस"]],
  ["Kotak Mahindra Bank", ["kotak", "कोटक"]],
  ["IDBI Bank", ["idbi", "आईडीबीआई"]],
  ["Yes Bank", ["yes bank", "यस बैंक"]],
  ["Federal Bank", ["federal bank"]],
  ["IndusInd Bank", ["indusind", "induslnd"]],
  ["Bank of Maharashtra", ["bank of maharashtra", "बैंक ऑफ महाराष्ट्र", "बैंक ऑफ़ महाराष्ट्र"]],
  ["Punjab & Sind Bank", ["punjab and sind", "punjab & sind", "पंजाब एंड सिंध"]],
  ["Karur Vysya Bank", ["karur vysya", "கரூர் வைஸ்யா"]],
  ["Tamilnad Mercantile Bank", ["tamilnad mercantile", "tamil nadu mercantile", "tmb"]],
  ["Airtel Payments Bank", ["airtel payment", "एयरटेल पेमेंट"]],
  ["Fino Payments Bank", ["fino payment", "फिनो"]],
  ["State Bank of India", ["स्टेट बैंक", "एसबीआई", "state bank", "sbi", "ஸ்டேட் பேங்க்", "எஸ்பிஐ"]],
  ["Punjab National Bank", ["पंजाब नेशनल", "पीएनबी", "punjab national", "pnb"]],
  ["Bank of Baroda", ["बड़ौदा", "बड़ौदा", "baroda", "bob"]],
  ["Canara Bank", ["केनरा", "canara", "கனரா"]],
  ["Union Bank of India", ["यूनियन बैंक", "union bank"]],
  ["Bank of India", ["बैंक ऑफ इंडिया", "बैंक ऑफ़ इंडिया", "bank of india"]],
  ["Central Bank of India", ["सेंट्रल बैंक", "central bank"]],
  ["Indian Overseas Bank", ["इंडियन ओवरसीज", "indian overseas", "iob", "இந்தியன் ஓவர்சீஸ்"]],
  ["Indian Bank", ["इंडियन बैंक", "indian bank", "இந்தியன் பேங்க்", "இந்தியன் வங்கி"]],
  ["UCO Bank", ["यूको", "uco"]],
  ["Uttar Bihar Gramin Bank", ["उत्तर बिहार ग्रामीण", "uttar bihar gramin"]],
  ["Dakshin Bihar Gramin Bank", ["दक्षिण बिहार ग्रामीण", "dakshin bihar gramin"]],
  ["Tamil Nadu Grama Bank", ["tamil nadu grama", "தமிழ்நாடு கிராம வங்கி"]],
  ["India Post Payments Bank", ["पोस्ट ऑफिस", "डाकघर", "इंडिया पोस्ट", "post office", "india post", "ippb", "தபால்"]],
];

export function parseBank(text: string): string | null {
  const t = " " + norm(text) + " ";
  for (const [name, ws] of BANKS) if (ws.some((w) => t.includes(norm(w)))) return name;
  // "Bank of India" is a prefix of others; checked after the longer names above.
  return null;
}

// ---------------------------------------------------------------------------------------------
// KYC and documents held
// ---------------------------------------------------------------------------------------------

const KYC_WORDS: Array<[KycDoc, string[]]> = [
  ["aadhaar", ["आधार", "aadhaar", "aadhar", "adhar", "ஆதார்"]],
  ["epic", ["वोटर", "मतदाता", "चुनाव", "voter", "epic", "election", "வாக்காளர்", "ஓட்டர்"]],
  ["mgnrega", ["मनरेगा", "नरेगा", "जॉब कार्ड", "जॉबकार्ड", "mgnrega", "nrega", "job card", "நூறு நாள்", "வேலை அட்டை"]],
  ["driving_licence", ["ड्राइविंग", "लाइसेंस", "driving", "licence", "license", "ஓட்டுநர்", "லைசென்ஸ்"]],
  ["pan", ["पैन", "pan card", " pan ", "பான்"]],
  ["passport", ["पासपोर्ट", "passport", "பாஸ்போர்ட்"]],
];

export function parseKyc(text: string): KycDoc | null {
  const t = " " + norm(text) + " ";
  for (const [k, ws] of KYC_WORDS) if (ws.some((w) => t.includes(norm(w)))) return k;
  return null;
}

const DOC_WORDS: Array<[DocKey, string[]]> = [
  ["death_certificate", ["मृत्यु प्रमाण", "मृत्यु प्रमाणपत्र", "मृत्यु का प्रमाण", "डेथ सर्टिफिकेट", "मृत्यु सर्टिफिकेट", "death certificate", "இறப்பு சான்றிதழ்", "இறப்புச் சான்றிதழ்"]],
  ["fir", ["एफआईआर", "एफ आई आर", "fir", "f.i.r", "पुलिस रिपोर्ट", "थाने", "पंचनामा", "police report", "panchnama", "எஃப்ஐஆர்", "போலீஸ் புகார்"]],
  ["postmortem", ["पोस्टमार्टम", "पोस्ट मार्टम", "पोस्टमॉर्टम", "post mortem", "postmortem", "post-mortem", "autopsy", "பிரேத பரிசோதனை", "போஸ்ட்மார்ட்டம்"]],
  ["hospital_record", ["अस्पताल का पर्चा", "अस्पताल का कागज", "अस्पताल का काग़ज़", "अस्पताल का रिकॉर्ड", "hospital record", "hospital paper", "மருத்துவமனை பதிவு", "ஆஸ்பத்திரி சீட்டு", "மருத்துவமனை சீட்டு"]],
  ["hospital_discharge", ["डिस्चार्ज", "discharge", "டிஸ்சார்ஜ்"]],
  ["doctor_certificate", ["डॉक्टर का", "डाक्टर का", "doctor's certificate", "doctor certificate", "டாக்டர் சான்றிதழ்"]],
  ["magistrate_certificate", ["तहसीलदार", "एसडीएम", "मजिस्ट्रेट", "बीडीओ", "tehsildar", "sdm", "magistrate", "தாசில்தார்", "வட்டாட்சியர்"]],
  ["claimant_passbook", ["मेरी पासबुक", "अपनी पासबुक", "मेरा पासबुक", "my passbook", "cancelled cheque", "चेक", "என் பாஸ்புக்", "என்னுடைய பாஸ்புக்"]],
  ["legal_heir_certificate", ["उत्तराधिकार", "वारिस", "succession", "legal heir", "வாரிசு சான்றிதழ்"]],
];

// Romanized too ("FIR nahi hai", "post-mortem baaki hai"). Not "nai", which is also "new".
const NEGATION = /(नहीं|नही|ना\b|बाकी|बनवाना|मिला नहीं|नहीं मिला|\bnahi\b|\bnahin\b|\bnhi\b|\bbaa?ki\b|\bbanwana\b|\bbanvana\b|\bno\b|not|don't|dont|yet to|haven't|இல்லை|இல்ல|வாங்கணும்|வாங்கவில்லை)/i;

/** Splits "FIR है, पोस्टमार्टम रिपोर्ट नहीं मिली" into have / missing. */
export function parseDocs(text: string): { have: DocKey[]; missing: DocKey[]; all: boolean } {
  const have = new Set<DocKey>();
  const missing = new Set<DocKey>();
  const all =
    has(text, ["सब है", "सब हैं", "सब कुछ", "सारे", "सभी", "sab hai", "sab kuch", "sab kuchh", "all of them", "all the papers", "all papers", "all the documents", "everything", "எல்லாம் இருக்கு", "எல்லாமே"]) &&
    !NEGATION.test(text);
  const clauses = text.split(/[,।.;]|\s+(?:और|लेकिन|पर|मगर|but|and|ஆனால்|மற்றும்)\s+/i);
  for (const c of clauses) {
    const neg = NEGATION.test(c);
    for (const [k, ws] of DOC_WORDS) {
      if (ws.some((w) => norm(c).includes(norm(w)))) (neg ? missing : have).add(k);
    }
  }
  for (const k of missing) have.delete(k);
  return { have: [...have], missing: [...missing], all };
}

// ---------------------------------------------------------------------------------------------
// Free questions the family may ask mid-form
// ---------------------------------------------------------------------------------------------

export type FaqId =
  | "how_much"
  | "how_long"
  | "late"
  | "where_fir"
  | "where_pm"
  | "cost"
  | "who_decides"
  | "aadhaar"
  | "what_is"
  | "who_are_you"
  | "who_made"
  | "scam"
  | "privacy"
  | "call_bank"
  | "human"
  | "what_nominee"
  | "what_passbook"
  | "disability"
  | "missing"
  | "post_office"
  | "other_scheme";

/**
 * A question, even when the speech recogniser drops the "?": a question word, an English question opening
 * ("do I", "is this"), or the Hindi future of obligation ("देना पड़ेगा?", "लगेगा?").
 */
const QUESTION =
  /[?？]|क्या|कितना|कितने|कब|कहां|कैसे|कौन|पडेगा|पडेगी|पडेंगे|लगेगा|लगेगी|लगेंगे|\b(how|what|when|where|who|which|kya|kitna|kab|kaun)\b|^\s*(do|does|is|are|will|can|should|could|would|did|am)\b|எவ்வளவு|எப்போது|எங்கே|எப்படி|என்ன|யார்|இலவசமா/;

/** Asked as a request as often as a question: "बैंक से बात कर लीजिए", "call the bank for me". */
const CALL_BANK = [
  "call the bank", "phone the bank", "contact the bank", "talk to the bank for me", "speak to the bank for me",
  "बैंक को फोन", "बैंक को फ़ोन", "बैंक से बात कर", "बैंक वालों से बात", "बैंक वालो से बात", "bank ko phone", "bank ko call", "bank se baat kar",
  "வங்கியை அழை", "வங்கிக்கு போன்", "வங்கியிடம் பேச", "பேங்க்கு போன்",
];

/** "Who am I talking to". Whole words: "robot" and "ai ho" are short enough to sit inside other words. */
const WHO_ARE_YOU = [
  "who are you", "are you a person", "are you human", "are you a robot", "are you the bank", "are you from the bank", "are you ai", "are you an ai",
  "is this ai", "are you real", "are you a bot", "are you a machine", "robot", "रोबोट", "इंसान हो", "इंसान हैं", "इंसान है", "मशीन हो", "मशीन है",
  "एआई हो", "एआई है", "ai ho", "ai hai", "ai हो", "ai है", "insaan ho", "insan ho", "machine ho", "तुम कौन", "आप कौन", "कौन बोल रहा", "कौन बोल रही", "aap kaun",
  "நீங்க யார்", "நீங்கள் யார்", "ரோபோ", "மனிதரா", "மனுஷனா", "இயந்திரமா",
];

export function parseFaq(text: string): FaqId | null {
  const n = tokens(text).length;
  if (n <= 12 && has(text, CALL_BANK)) return "call_bank";
  // "आप AI हो या इंसान", "you a robot or what": asked as either/or, often with no question word.
  if (n <= 8 && hasWords(text, WHO_ARE_YOU)) return "who_are_you";
  // norm(): no nukta or chandrabindu, lower case. Recognisers differ on both.
  if (!QUESTION.test(norm(text))) return null;
  if (has(text, ["who made you", "who built you", "who created you", "who developed you", "who made this", "who built this", "who is behind", "किसने बनाया", "किसने बनाई", "kisne banaya", "யார் உருவாக்கினார்கள்", "யார் உருவாக்கியது", "யார் உருவாக்கினது"])) return "who_made";
  // Before "how much" and the rest: "who are you" and "what is PMSBY" share their question words.
  if (hasWords(text, WHO_ARE_YOU)) return "who_are_you";
  // Before "scam": "is my data safe?" is about privacy, "is this safe?" about trust.
  if (
    has(text, [
      "my data", "my information", "my details", "information safe", "data safe", "privacy", "recording", "record kar", "रिकॉर्ड कर", "store my", "save my",
      "share my", "who will see", "who can see", "मेरा डेटा", "मेरा डाटा", "मेरी जानकारी", "जानकारी कहां", "जानकारी कहाँ", "जानकारी सुरक्षित", "कौन देखेगा",
      "प्राइवेसी", "mera data", "meri jankari", "kaun dekhega", "என் தகவல்", "தரவு", "டேட்டா", "யார் பார்ப்பார்கள்", "யார் பார்ப்பாங்க",
    ]) ||
    matchesAny(text, ["data", "डेटा", "डाटा"])
  )
    return "privacy";
  if (
    has(text, [
      "scam", "fraud", "fake", "genuine", "trust you", "is this real", "is this safe", "is it safe", "safe hai", "धोखा", "फ्रॉड", "फर्जी", "फ़र्ज़ी", "नकली",
      "ठगी", "भरोसा", "असली है", "सुरक्षित है", "dhokha", "farzi", "thagi", "bharosa", "asli hai", "மோசடி", "ஏமாற்று", "போலி", "நம்பலாமா", "பாதுகாப்பானதா",
    ]) ||
    matchesAny(text, ["otp", "ओटीपी", "ஓடிபி"])
  )
    return "scam";
  if (has(text, ["nominee kya", "nominee matlab", "what is a nominee", "what's a nominee", "what is nominee", "who is a nominee", "meaning of nominee", "nominee means", "नॉमिनी क्या", "नॉमिनी मतलब", "नॉमिनी किसे", "नामिनी क्या", "நாமினி என்றால்", "நாமினின்னா"])) return "what_nominee";
  if (has(text, ["what is a passbook", "what is passbook", "what is the passbook", "how do i show the passbook", "how do i send the passbook", "how to send the passbook", "which page", "पासबुक क्या", "पासबुक कैसे", "कौन सा पन्ना", "कौनसा पन्ना", "कौन सा पेज", "passbook kya", "passbook kaise", "பாஸ்புக் என்றால்", "பாஸ்புக் எப்படி", "எந்த பக்கம்"])) return "what_passbook";
  if (has(text, ["post office", "पोस्ट ऑफिस", "पोस्ट ऑफ़िस", "डाकघर", "डाक घर", "தபால் நிலைய", "அஞ்சல் அலுவலக", "அஞ்சலக", "போஸ்ட் ஆபீஸ்"])) return "post_office";
  if (has(text, ["pmsby", "pmjjby", "पीएमएसबीवाई", "पीएमजेजेबीवाई", "सुरक्षा बीमा क्या", "जीवन ज्योति क्या", "कौन सा बीमा", "कौन सी योजना", "ये बीमा क्या", "यह बीमा क्या", "which insurance", "what insurance", "what scheme", "which scheme", "what is this scheme", "என்ன காப்பீடு", "என்ன திட்டம்", "எந்த காப்பீடு"])) return "what_is";
  if (has(text, ["फ्री", "मुफ्त", "मुफ़्त", "पैसा देना", "पैसे देने", "पैसा तो नहीं", "पैसे तो नहीं", "free", "pay anything", "have to pay", "need to pay", "paise dene", "இலவசம", "காசு கொடுக்க", "பணம் கட்ட"])) return "cost";
  if (has(text, ["कितना पैसा", "कितने पैसे", "कितनी रकम", "how much", "எவ்வளவு பணம்", "எவ்வளவு கிடைக்கும்"])) return "how_much";
  // Not bare "late": "my late husband" is how many people say he has died.
  if (has(text, ["देर", "लेट", "30 दिन", "तीस दिन", "too late", "is it late", "am i late", "late now", "deadline", "தாமதம்", "30 நாள்"])) return "late";
  if (has(text, ["कितने दिन", "कब तक", "कब मिलेगा", "how long", "when will", "எப்போது கிடைக்கும்", "எத்தனை நாள்"])) return "how_long";
  if (has(text, ["एफआईआर कहाँ", "एफआईआर कहां", "fir कहाँ", "where fir", "get the fir", "எஃப்ஐஆர் எங்கே"])) return "where_fir";
  if (has(text, ["पोस्टमार्टम कहाँ", "पोस्टमार्टम कहां", "post mortem where", "where post", "பிரேத பரிசோதனை எங்கே"])) return "where_pm";
  if (has(text, ["फीस", "पैसे लगेंगे", "खर्च", "रिश्वत", "fee", "charge", "cost", "bribe", "கட்டணம்", "செலவு"])) return "cost";
  if (has(text, ["कौन तय", "who decides", "யார் முடிவு"])) return "who_decides";
  if (has(text, ["आधार नंबर", "aadhaar number", "ஆதார் எண்"])) return "aadhaar";
  if (has(text, ["disability", "disabled", "injury", "injured", "विकलांग", "अपंग", "चोट", "घायल", "viklang", "ghayal", "ஊனம்", "காயம்", "மாற்றுத்திறன்"])) return "disability";
  if (has(text, ["missing", "लापता", "गायब", "lapata", "gayab", "காணாமல்", "காணவில்லை"])) return "missing";
  if (mentionsOtherScheme(text)) return "other_scheme";
  return null;
}
