/**
 * What a family says that is not an answer to the open question: "can you hear me?", "I can't do this",
 * "switch to English", "start again", "I want to talk to a person", "my husband is in hospital".
 *
 * Each gets a real reply. "Sorry, I didn't catch that" to someone who has just said they cannot go on
 * sounds like not being listened to, so these are checked before the slot parsers.
 */
import { has, matchesAny } from "./nlu";
import { norm, tokens } from "./numbers";
import type { Lang } from "./types";

export type Meta =
  | { kind: "self_harm" }
  | { kind: "distress" }
  | { kind: "frustrated" }
  | { kind: "hearing" }
  | { kind: "restart" }
  | { kind: "human" }
  | { kind: "language"; lang: Lang };

export function parseMeta(text: string): Meta | null {
  if (saysSelfHarm(text)) return { kind: "self_harm" };
  const lang = asksLanguage(text);
  if (lang) return { kind: "language", lang };
  if (asksRestart(text)) return { kind: "restart" };
  if (asksHuman(text)) return { kind: "human" };
  if (checksHearing(text)) return { kind: "hearing" };
  if (saysDistress(text)) return { kind: "distress" };
  if (saysFrustrated(text)) return { kind: "frustrated" };
  return null;
}

// ---------------------------------------------------------------------------------------------
// Care
// ---------------------------------------------------------------------------------------------

/**
 * The speaker's own thoughts of dying, in the first person. Not "आत्महत्या" alone: that is how a family
 * says the person who died took their own life, which is the cause question, not a crisis line.
 */
const SELF_HARM = [
  "want to die", "wanna die", "kill myself", "end my life", "end it all", "take my own life", "hurt myself",
  "don't want to live", "do not want to live", "dont want to live", "no reason to live", "better off dead",
  "i will commit suicide", "i'll commit suicide", "i want to commit suicide", "i might commit suicide",
  "मर जाना चाहती", "मर जाना चाहता", "मरना चाहती", "मरना चाहता", "मैं भी मर जाऊं", "मैं भी मर जाऊँ", "मर जाऊंगी", "मर जाऊँगी", "मर जाऊंगा", "मर जाऊँगा",
  "जीना नहीं चाहती", "जीना नहीं चाहता", "जीने का मन नहीं", "जीने की इच्छा नहीं", "खुद को खत्म", "ख़ुद को ख़त्म", "अपनी जान दे", "जान दे दूंगी", "जान दे दूँगी",
  "आत्महत्या कर लूं", "आत्महत्या कर लूँ", "आत्महत्या कर लूंगी", "आत्महत्या कर लूँगी", "सुसाइड कर लूं", "सुसाइड कर लूँ",
  "mar jana chahti", "mar jana chahta", "marna chahti", "mar jaungi", "mar jaunga", "jeena nahi chahti", "jeena nahi chahta", "jeene ka man nahi",
  "khud ko khatam", "suicide kar lu", "suicide kar lungi", "jaan de dungi",
  "சாகணும்", "சாக வேண்டும்", "சாகப் போறேன்", "செத்துடலாம்", "செத்துப் போகணும்", "வாழ விருப்பமில்லை", "வாழ பிடிக்கல", "வாழப் பிடிக்கவில்லை",
  "தற்கொலை பண்ணிக்க", "தற்கொலை செய்துகொள்ள", "தற்கொலை செஞ்சுக்க",
];
const NOT_SELF_HARM = ["don't want to die", "do not want to die", "dont want to die", "मरना नहीं चाहती", "मरना नहीं चाहता"];

export function saysSelfHarm(text: string): boolean {
  return has(text, SELF_HARM) && !has(text, NOT_SELF_HARM);
}

/** Overwhelm said in the first person. Story words ("बच्चे रो रहे थे") are not on the list. */
const DISTRESS = [
  "i can't do this", "i cannot do this", "i can't take it", "i can't take this", "i can't bear", "i cannot bear", "i can't handle",
  "too much for me", "i can't stop crying", "cannot stop crying", "i'm not okay", "i am not okay", "i feel so alone", "i am all alone",
  "what will i do now", "what do i do now", "how will i live", "how will we live", "how will we survive", "my world is gone", "everything is gone",
  "मुझसे नहीं होगा", "मुझसे नहीं हो पाएगा", "मुझसे नहीं हो रहा", "मैं नहीं कर पाऊंगी", "मैं नहीं कर पाऊँगी", "मैं नहीं कर पाऊंगा", "मैं नहीं कर पाऊँगा",
  "सहन नहीं हो", "बर्दाश्त नहीं", "हिम्मत नहीं", "रोना आ रहा", "रोना नहीं रुक", "अकेली रह गई", "अकेली हो गई", "अकेला रह गया",
  "अब क्या करूं", "अब क्या करूँ", "मैं क्या करूं", "मैं क्या करूँ", "कैसे जिऊंगी", "कैसे जिऊँगी", "कैसे जियूंगी", "कैसे जियूँगी", "कैसे जिएंगे", "कैसे जीएंगे",
  "सब खत्म हो गया", "सब ख़त्म हो गया", "टूट गई हूं", "टूट गई हूँ",
  "mujhse nahi hoga", "mujhse nahi ho payega", "himmat nahi", "sahan nahi", "bardasht nahi", "ab kya karun", "kaise jiyungi", "kaise jiyenge", "sab khatam ho gaya",
  "என்னால முடியல", "என்னால் முடியவில்லை", "தாங்க முடியல", "தாங்க முடியவில்லை", "அழுகை நிக்கல", "அழுகை நிற்கவில்லை", "இனி என்ன செய்வேன்",
  "எப்படி வாழ்வேன்", "எப்படி வாழப் போறோம்", "தனியா ஆயிட்டேன்", "தனியாக ஆகிவிட்டேன்",
];

export function saysDistress(text: string): boolean {
  return has(text, DISTRESS);
}

/**
 * Anger at Aasra, or a curse. Answered with an apology and an easier way to answer, never a lecture.
 * Short utterances only: in a long story the same words are usually about something else.
 */
const FRUSTRATED_PHRASES = [
  "waste of time", "you don't understand", "you do not understand", "you are not understanding", "you're not listening", "you are not listening",
  "not listening to me", "this is not working", "this isn't working", "this doesn't work", "is this even working", "damn it",
  "बकवास", "समय बर्बाद", "टाइम खराब", "टाइम ख़राब", "टाइम वेस्ट", "कुछ समझ नहीं आता", "समझ में नहीं आता तुम्हें", "सुनती ही नहीं", "सुनते ही नहीं", "काम नहीं कर रहा",
  "bakwas", "time waste", "time kharab", "kuch samajh nahi aata", "kaam nahi kar raha",
  "நேரம் வீண்", "டைம் வேஸ்ட்", "உனக்கு புரியல", "சரியா கேக்கல", "வேலை செய்யல",
];
/**
 * Whole words only: "shit" must not fire on "Shital". Left out on purpose, because they are ordinary words
 * in a death claim: "saala" (brother-in-law), "BC" (Backward Class, on a caste certificate), "MC" (as in
 * "MC road"), and "பைத்தியம்" ("I'm going mad" is grief, not anger at the app).
 */
const FRUSTRATED_WORDS = new Set(
  [
    "useless", "stupid", "rubbish", "nonsense", "idiot", "idiots", "fuck", "fucking", "fucked", "shit", "shitty", "bullshit",
    "बेकार", "बेवकूफ", "बेवकूफ़", "bekar", "bekaar", "bewakoof", "bakwaas", "chutiya", "chutiye",
    "வேஸ்ட்", "முட்டாள்",
  ].map(norm),
);

export function saysFrustrated(text: string): boolean {
  const toks = tokens(text);
  if (toks.length > 14) return false;
  return has(text, FRUSTRATED_PHRASES) || toks.some((t) => FRUSTRATED_WORDS.has(t));
}

// ---------------------------------------------------------------------------------------------
// Conversation control
// ---------------------------------------------------------------------------------------------

/** "Can you hear me?", "mic testing", "आवाज़ आ रही है?", "கேட்குதா?". */
const HEARING = [
  "can you hear", "do you hear", "are you able to hear", "you hear me", "hear me", "mic test", "mike test", "mic check", "testing testing", "sound check",
  "सुनाई दे", "आवाज आ रही", "आवाज़ आ रही", "सुन पा रही", "सुन पा रहे", "सुन रही हो", "सुन रहे हो", "सुन रही हैं", "सुन रहे हैं", "माइक टेस्ट", "माइक चेक", "टेस्टिंग",
  "sunai de", "awaaz aa rahi", "awaz aa rahi", "aawaz aa rahi", "sun rahe ho", "sun rahi ho", "sun pa rahe", "sun pa rahi",
  "கேட்குதா", "கேக்குதா", "கேட்கிறதா", "கேக்கிறதா", "மைக் டெஸ்ட்", "டெஸ்டிங்",
];

export function checksHearing(text: string): boolean {
  if (tokens(text).length > 10) return false;
  const toks = tokens(text);
  const test = (t: string) => t === "testing" || t === "test" || t === "mic" || t === "mike";
  return has(text, HEARING) || (toks.some(test) && toks.every((t) => test(t) || t === "hello" || t === "hi" || /^\d$/.test(t)));
}

/**
 * "Start again from the beginning". Not "शुरू से बताती हूँ" (let me tell you from the start), which begins
 * a story: the phrases need a word for doing it over. Aasra still asks before clearing anything.
 */
const RESTART = [
  "start over", "start again", "start from the beginning", "start from beginning", "begin again", "restart", "start afresh", "new claim",
  "फिर से शुरू कर", "दोबारा शुरू कर", "शुरू से शुरू", "शुरू से करते", "शुरू से करो", "शुरू से कीजिए", "शुरू से करिए", "नए सिरे से शुरू", "नया दावा",
  "phir se shuru kar", "dobara shuru kar", "shuru se karte", "shuru se karo", "naye sire se",
  "முதலிலிருந்து தொடங்க", "முதல்ல இருந்து ஆரம்பி", "மறுபடியும் ஆரம்பி", "மீண்டும் தொடங்க", "புதிதாகத் தொடங்க",
];

export function asksRestart(text: string): boolean {
  if (tokens(text).length > 12) return false;
  return has(text, RESTART);
}

/** "I want to talk to a person", "customer care", "किसी इंसान से बात करनी है". */
const HUMAN = [
  "talk to a person", "speak to a person", "talk to a human", "speak to a human", "talk to someone", "speak to someone", "real person",
  "talk to an agent", "customer care", "customer service", "a human please", "human being",
  "इंसान से बात", "किसी से बात करनी", "किसी से बात करना", "किसी आदमी से बात", "असली आदमी", "कस्टमर केयर", "किसी व्यक्ति से बात",
  "insaan se baat", "insan se baat", "kisi se baat karni", "kisi aadmi se baat",
  "மனிதரிடம் பேச", "யாரிடமாவது பேச", "ஆளிடம் பேச", "கஸ்டமர் கேர்",
];

export function asksHuman(text: string): boolean {
  if (tokens(text).length > 14) return false;
  return has(text, HUMAN);
}

const LANG_NAMES: Array<[Lang, string[]]> = [
  ["en", ["english", "इंग्लिश", "अंग्रेजी", "अंग्रेज़ी", "angrezi", "angreji", "ஆங்கிலம்", "ஆங்கிலத்தில்", "ஆங்கிலத்துல", "இங்கிலீஷ்", "இங்கிலீஷ்ல"]],
  ["hi", ["hindi", "हिंदी", "हिन्दी", "ஹிந்தி", "இந்தி", "ஹிந்தியில்", "இந்தியில்", "ஹிந்தில"]],
  ["ta", ["tamil", "तमिल", "தமிழ்", "தமிழில்", "தமிழ்ல"]],
];
const LANG_CUES = [
  "speak", "talk", "switch", "change", "in", "please", "language", "can", "do", "continue",
  "बोलो", "बोलिए", "बोलिये", "बोलें", "बात", "में", "करो", "कीजिए", "भाषा", "bolo", "boliye", "baat", "mein", "me", "karo", "bhasha",
  "பேசு", "பேசுங்க", "பேசுங்கள்", "பேசலாமா", "மொழி", "சொல்லுங்க",
];
/** "मुझे हिंदी नहीं आती", "I don't speak Tamil": the opposite of a request for that language. */
const LANG_NEG = ["नहीं", "नही", "nahi", "not", "don't", "dont", "can't", "cannot", "இல்லை", "தெரியாது", "வராது"];

/** "Switch to English", "हिंदी में बोलिए", "தமிழ்ல பேசுங்க": a request to change the conversation's language. */
export function asksLanguage(text: string): Lang | null {
  const toks = tokens(text);
  if (!toks.length || toks.length > 8) return null;
  // "Tamil Nadu" is a state, said at the address question.
  if (toks.some((t) => /^(nadu|नाडु|நாடு|நாட்டில்|நாட்டை)$/.test(t))) return null;
  if (matchesAny(text, LANG_NEG)) return null;
  const hits = LANG_NAMES.filter(([, ws]) => matchesAny(text, ws)).map(([l]) => l);
  if (hits.length !== 1) return null;
  // The name alone ("English"), but not two words: "தமிழ் செல்வி" is a name.
  const onlyName = toks.length === 1;
  return onlyName || matchesAny(text, LANG_CUES) ? hits[0] : null;
}

// ---------------------------------------------------------------------------------------------
// Commands: for someone who cannot see the screen, everything on it has to be askable by voice
// ---------------------------------------------------------------------------------------------

export type Command =
  /** "What have you written?": every fact on the form so far, said back. */
  | { kind: "read_back" }
  /** "How many more questions?" */
  | { kind: "progress" }
  /** "What can I say?" */
  | { kind: "help" }
  | { kind: "pace"; pace: "slower" | "faster" }
  /** "What do I say at the bank?": the bank brief, read aloud. */
  | { kind: "brief" }
  /** "Save the form": the filled PDF, downloaded. */
  | { kind: "save" };

// Each list is phrases, matched inside short utterances only. A long line is an answer, whatever it contains.
const READ_BACK = [
  "read it back", "read back", "read the form", "read out the form", "read me the form", "read the form to me", "read it to me", "read it out",
  "what have you written", "what did you write", "what have you noted", "what is written", "what's written", "what is on the form", "what's on the form",
  "पढ़कर सुनाइए", "पढ़कर सुनाओ", "पढ़कर सुना दीजिए", "पढ़कर सुना दो", "पढ़ के सुनाइए", "पढ़ के सुनाओ", "पढ़ कर सुनाइए", "पढ़ कर सुनाओ",
  "क्या लिखा है", "क्या लिख लिया", "क्या लिखा गया", "फ़ॉर्म पढ़", "फॉर्म पढ़", "फ़ॉर्म में क्या", "फॉर्म में क्या",
  "padhkar sunao", "padhkar sunaiye", "padh ke sunao", "padh kar sunao", "kya likha hai", "kya likh liya", "form padh",
  "படித்துக் காட்டுங்க", "படித்துக் காட்டுங்கள்", "படிச்சு காட்டுங்க", "படிச்சுக் காட்டுங்க", "படித்துச் சொல்லுங்க", "படிச்சு சொல்லுங்க",
  "என்ன எழுதினீங்க", "என்ன எழுதியிருக்கீங்க", "என்ன எழுதியிருக்கிறீர்கள்", "படிவத்தைப் படி", "ஃபார்மைப் படி",
];

/** Not "how long", "how many more" or "कब तक": "how many more days" asks when the money comes, which has its own answer. */
const PROGRESS = [
  "how many more questions", "how many questions", "questions left", "questions are left", "what's left", "what is left", "almost done", "nearly done",
  "कितने सवाल", "कितने प्रश्न", "और कितने सवाल", "कितना बाकी", "कितना बाक़ी", "कितना बचा", "कितने बाकी", "kitne sawal", "kitna baki", "kitna bacha",
  "எத்தனை கேள்வி", "இன்னும் எவ்வளவு கேள்வி",
];

const HELP = [
  "what can i say", "what should i say", "what do i say", "how does this work", "how do i use this",
  "क्या बोलूं", "क्या बोलूँ", "क्या बोलना है", "क्या कहूं", "क्या कहूँ", "क्या कहना है", "कैसे बोलूं", "कैसे बोलूँ", "कैसे इस्तेमाल",
  "kya bolun", "kya bolna hai", "kya kahun", "kya kehna hai",
  "என்ன சொல்லணும்", "என்ன சொல்லலாம்", "என்ன சொல்ல வேண்டும்", "எப்படிப் பயன்படுத்த", "எப்படி பயன்படுத்த",
];
/** "Help", alone or with "please": the one word anyone tries first. */
const HELP_WORDS = new Set(["help", "मदद", "madad", "உதவி"].map(norm));
const POLITE = new Set(["please", "me", "कीजिए", "करो", "करिए", "चाहिए", "दीजिए", "kijiye", "karo", "chahiye", "pls", "செய்யுங்க", "வேண்டும்", "வேணும்"].map(norm));

const SLOWER = [
  "speak slowly", "speak slower", "speak more slowly", "talk slowly", "talk slower", "slow down", "slower please", "more slowly", "too fast",
  "धीरे बोल", "धीरे-धीरे बोल", "धीरे धीरे बोल", "धीरे से बोल", "आराम से बोल", "थोड़ा धीरे", "dheere bol", "dhire bol", "dheere dheere", "aaram se bol",
  "மெதுவா பேசு", "மெதுவாகப் பேசு", "மெதுவா சொல்லு", "மெதுவாகச் சொல்லு", "கொஞ்சம் மெதுவா",
];
/** No "तेज़ बोलिए" here: in Hindi it means "speak louder" as often as "speak faster", so it is left out. */
const FASTER = [
  "speak faster", "talk faster", "a bit faster", "faster please", "speak quickly", "speak more quickly",
  "जल्दी बोल", "जल्दी-जल्दी बोल", "जल्दी जल्दी बोल", "थोड़ा जल्दी", "jaldi bol", "jaldi jaldi",
  "வேகமா பேசு", "வேகமாகப் பேசு", "கொஞ்சம் வேகமா",
];

const BRIEF = [
  "what do i say at the bank", "what should i say at the bank", "what to say at the bank", "what do i tell the bank", "what should i tell the bank", "read the brief", "bank brief",
  "बैंक में क्या बोल", "बैंक में क्या कह", "बैंक में क्या बता", "बैंक पर क्या बोल", "बैंक वालों से क्या", "bank mein kya bol", "bank me kya bol", "bank mein kya kah", "bank me kya kah",
  "வங்கியில என்ன சொல்ல", "வங்கியில் என்ன சொல்ல", "பேங்க்ல என்ன சொல்ல", "வங்கியில் என்ன பேச",
];

const SAVE = [
  "save the form", "save form", "save it", "save the pdf", "download",
  "डाउनलोड", "सेव कर", "सेव कीजिए", "सेव करो", "सेव करिए", "फ़ॉर्म सेव", "फॉर्म सेव", "save kar", "save kijiye",
  "டவுன்லோட்", "சேமியுங்கள்", "சேமியுங்க", "சேமிக்கவும்", "சேவ் பண்ணு", "சேவ் செய்",
];

/** A voice command, said on its own. Checked only in short lines: in a story the same words mean other things. */
export function parseCommand(text: string): Command | null {
  const toks = tokens(text);
  if (!toks.length || toks.length > 8) return null;
  // Before help: "बैंक में क्या बोलूँ" has "क्या बोलूँ" in it.
  if (has(text, BRIEF)) return { kind: "brief" };
  if (has(text, READ_BACK)) return { kind: "read_back" };
  if (has(text, PROGRESS)) return { kind: "progress" };
  if (has(text, SLOWER)) return { kind: "pace", pace: "slower" };
  if (has(text, FASTER)) return { kind: "pace", pace: "faster" };
  if (has(text, SAVE)) return { kind: "save" };
  if (has(text, HELP)) return { kind: "help" };
  if (toks.length <= 3 && toks.some((t) => HELP_WORDS.has(t)) && toks.every((t) => HELP_WORDS.has(t) || POLITE.has(t))) return { kind: "help" };
  return null;
}

// ---------------------------------------------------------------------------------------------
// Is this a death claim at all?
// ---------------------------------------------------------------------------------------------

/** Words that say someone has died. Checked before deciding a story is about someone still alive. */
const DEATH_WORDS = [
  "died", "dead", "death", "passed away", "passed on", "expired", "no more", "killed", "demise", "lost my", "lost him", "lost her", "drowned",
  "मृत्यु", "मौत", "देहांत", "निधन", "गुजर", "गुज़र", "नहीं रहे", "नहीं रही", "चल बसे", "चल बसी", "मर गए", "मर गई", "मर गया", "मारे गए", "स्वर्गवास", "स्वर्गीय", "शांत हो गए",
  "mrityu", "maut", "dehant", "guzar", "nahi rahe", "nahi rahi", "mar gaye", "mar gayi", "mar gaya", "mar gai", "chal base", "swargwas", "expire ho",
  "இறந்", "இறப்பு", "காலமான", "காலமா", "தவறிட்டா", "தவறிவிட்டா", "செத்து", "செத்துட்டா", "உயிரிழந்", "மரணம்", "மரணமடைந்",
];

/**
 * Soft ways to say it: "वो चले गए", "they left us". Also how people say someone went somewhere, so they
 * count as a death only inside a story, never to overrule "in hospital" or "missing".
 */
const SOFT_DEATH = [
  "चले गए", "चली गई", "चले गये", "छोड़ गए", "छोड़कर चले", "छोड गए", "हमें छोड़", "chale gaye", "chali gayi", "chhod gaye", "chhod ke chale",
  "left us", "gone forever", "is gone", "was gone", "போயிட்டாரு", "போய்ட்டாரு", "போயிட்டாங்க", "விட்டுப் போனார்",
];

export function saysDeath(text: string): boolean {
  return has(text, DEATH_WORDS) || has(text, SOFT_DEATH);
}

const ALIVE_HURT = [
  "in hospital", "in the hospital", "admitted", "icu", "injured", "is critical", "in a coma", "coma", "paralysed", "paralyzed", "disabled",
  "lost his leg", "lost her leg", "lost his hand", "lost her hand", "lost his eye", "lost her eye", "can't walk", "cannot walk", "still alive", "recovering",
  "अस्पताल में भर्ती", "भर्ती है", "भर्ती हैं", "आईसीयू", "घायल", "जख्मी", "ज़ख़्मी", "कोमा", "लकवा", "विकलांग", "अपाहिज", "हाथ कट गया", "पैर कट गया", "चल नहीं पा", "जिंदा है", "ज़िंदा है", "जिंदा हैं", "ज़िंदा हैं",
  "bharti hai", "bharti hain", "ghayal", "zakhmi", "viklang", "lakwa",
  "மருத்துவமனையில் இருக்கிறார்", "ஆஸ்பத்திரியில இருக்காரு", "அட்மிட்", "ஐசியு", "காயமடைந்", "காயம் பட்ட", "கோமா", "பக்கவாதம்", "ஊனம்", "மாற்றுத்திறனாளி", "உயிரோடு",
];
const MISSING = [
  "missing", "disappeared", "can't find", "cannot find", "untraced", "never came back", "hasn't come back", "has not come back", "not come home", "body not found", "body was not found", "body was never found",
  "लापता", "गायब", "गुम हो", "मिल नहीं रहे", "मिल नहीं रही", "लौटे नहीं", "वापस नहीं आए", "वापस नहीं आई", "शव नहीं मिला", "लाश नहीं मिली",
  "lapata", "gayab", "gum ho", "mil nahi rahe", "wapas nahi aaye",
  "காணவில்லை", "காணாமல் போன", "காணாம போ", "திரும்பி வரல", "திரும்பி வரவில்லை", "உடல் கிடைக்கவில்லை",
];

/**
 * "My husband is in the ICU after an accident", "पापा लापता हैं": not a death claim, yet. A wrong guess
 * here would tell a bereaved family there is nothing to claim, so any word for a death wins.
 */
export function notADeath(text: string): "alive" | "missing" | null {
  if (has(text, DEATH_WORDS)) return null;
  if (has(text, MISSING)) return "missing";
  if (has(text, ALIVE_HURT)) return "alive";
  return null;
}

// ---------------------------------------------------------------------------------------------
// Other schemes
// ---------------------------------------------------------------------------------------------

export type OtherScheme = "lic" | "ayushman" | "pm_kisan" | "pension" | "pf" | "crop";

const OTHER_SCHEMES: Array<[OtherScheme, string[]]> = [
  ["lic", ["lic", "एलआईसी", "एल आई सी", "जीवन बीमा निगम", "எல்ஐசி", "எல் ஐ சி"]],
  ["ayushman", ["ayushman", "आयुष्मान", "pmjay", "ஆயுஷ்மான்"]],
  ["pm_kisan", ["pm kisan", "pm-kisan", "kisan samman", "किसान सम्मान", "पीएम किसान", "பிஎம் கிசான்"]],
  ["pension", ["pension", "पेंशन", "पेन्शन", "ஓய்வூதியம்", "பென்ஷன்"]],
  ["pf", ["provident fund", "epf", "पीएफ", "प्रोविडेंट", "பிஎஃப்", "வருங்கால வைப்பு நிதி"]],
  ["crop", ["crop insurance", "fasal bima", "फसल बीमा", "फ़सल बीमा", "பயிர் காப்பீடு"]],
];

export function mentionsOtherScheme(text: string): OtherScheme | null {
  for (const [k, ws] of OTHER_SCHEMES) if (has(text, ws.filter((w) => w.includes(" ") || w.length > 3)) || matchesAny(text, ws)) return k;
  return null;
}

export const OTHER_SCHEME_NAMES: Record<OtherScheme, Record<Lang, string>> = {
  lic: { hi: "एलआईसी", en: "LIC", ta: "எல்ஐசி" },
  ayushman: { hi: "आयुष्मान भारत", en: "Ayushman Bharat", ta: "ஆயுஷ்மான் பாரத்" },
  pm_kisan: { hi: "पीएम किसान", en: "PM-Kisan", ta: "பிஎம் கிசான்" },
  pension: { hi: "पेंशन", en: "a pension", ta: "ஓய்வூதியம்" },
  pf: { hi: "पीएफ", en: "the PF", ta: "பிஎஃப்" },
  crop: { hi: "फ़सल बीमा", en: "crop insurance", ta: "பயிர் காப்பீடு" },
};
