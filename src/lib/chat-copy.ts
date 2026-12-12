/**
 * What Aasra says in the chat: the menu, the cover check and the joining form, in Hindi, English and
 * Tamil. Same tone rules as copy.ts: one question at a time, short spoken sentences, no promise the
 * scheme rules do not back. Tamil copy needs review by a native speaker before production use.
 *
 * Amounts arrive as {amt}-style variables so the caption can show "₹20" while the voice says "20 रुपये".
 */
import type { DeceasedRole, KycDoc, Lang, Scheme } from "./types";

type Vars = Record<string, string | number>;
type Entry = Record<Lang, string>;

export const CHAT = {
  // -------------------------------------------------------------------------------------------
  // Menu
  // -------------------------------------------------------------------------------------------
  hello: {
    hi: "नमस्ते, मैं आसरा हूँ। सरकार के दो सस्ते बीमा हैं: साल के {a} वाला दुर्घटना बीमा और साल के {b} वाला जीवन बीमा, दोनों में 2 लाख रुपये का कवर। मैं आपका बीमा जाँच सकती हूँ, आपको जोड़ सकती हूँ, या परिवार में किसी के जाने पर दावा भरवा सकती हूँ। बोलकर बताइए, क्या करना है।",
    en: "Namaste, I'm Aasra. The government has two low-cost insurance schemes: accident cover for {a} a year and life cover for {b} a year, each worth 2 lakh rupees. I can check yours, help you join, or help your family claim after a death. Just tell me what you need.",
    ta: "வணக்கம், நான் ஆஸ்ரா. அரசின் இரண்டு குறைந்த செலவுக் காப்பீடுகள் உள்ளன: ஆண்டுக்கு {a} விபத்துக் காப்பீடு, ஆண்டுக்கு {b} ஆயுள் காப்பீடு, இரண்டிலும் 2 லட்சம் ரூபாய். உங்கள் காப்பீட்டைச் சரிபார்க்கலாம், சேரலாம், அல்லது குடும்பத்தில் ஒருவர் இறந்தால் கோரிக்கை செய்யலாம். என்ன வேண்டும் என்று சொல்லுங்கள்.",
  },
  menu_again: {
    hi: "बताइए, क्या करना है? बीमा जाँचना, बीमा से जुड़ना, या किसी के जाने के बाद दावा?",
    en: "What would you like to do? Check your insurance, join, or claim after a death in the family?",
    ta: "என்ன செய்ய வேண்டும்? காப்பீட்டைச் சரிபார்க்கவா, சேரவா, அல்லது ஒருவர் இறந்த பின் கோரிக்கையா?",
  },
  not_caught: {
    hi: "माफ़ कीजिए, मैं ठीक से समझ नहीं पाई।",
    en: "Sorry, I didn't catch that.",
    ta: "மன்னிக்கவும், எனக்குச் சரியாகப் புரியவில்லை.",
  },
  type_hint: {
    hi: "आप नीचे लिखकर भी बता सकते हैं।",
    en: "You can also type it below.",
    ta: "கீழே தட்டச்சு செய்தும் சொல்லலாம்.",
  },
  skip_ok: {
    hi: "ठीक है, यह बैंक में भर लेंगे।",
    en: "Okay, that can be filled in at the bank.",
    ta: "சரி, இதை வங்கியில் நிரப்பிக்கொள்ளலாம்.",
  },
  lang_switched: {
    hi: "ठीक है, अब हिंदी में बात करते हैं।",
    en: "Okay, let's continue in English.",
    ta: "சரி, இனி தமிழில் பேசலாம்.",
  },

  // -------------------------------------------------------------------------------------------
  // Check: is my cover on?
  // -------------------------------------------------------------------------------------------
  check_ask: {
    hi: "अपनी पासबुक का वह पन्ना भेजिए जिसमें मई और जून की एंट्री हों। प्रीमियम मई के आख़िर में कटता है, इसलिए वही पन्ना सब बता देगा।",
    en: "Send a photo of the passbook page with May and June entries. The premium is cut at the end of May, so that page tells me everything.",
    ta: "மே, ஜூன் பதிவுகள் உள்ள பாஸ்புக் பக்கத்தின் புகைப்படத்தை அனுப்புங்கள். பிரீமியம் மே இறுதியில் கழிக்கப்படும், அதனால் அந்தப் பக்கமே எல்லாம் சொல்லும்.",
  },
  check_ask_again: {
    hi: "पासबुक की फ़ोटो भेजिए, या नीचे उदाहरण पासबुक चुनिए।",
    en: "Send the passbook photo, or pick the example passbook below.",
    ta: "பாஸ்புக் புகைப்படத்தை அனுப்புங்கள், அல்லது கீழே மாதிரி பாஸ்புக்கைத் தேர்ந்தெடுங்கள்.",
  },
  check_no_pb: {
    hi: "कोई बात नहीं। बैंक या बैंक मित्र से पासबुक में एंट्री करवा लीजिए, या मई-जून का स्टेटमेंट माँग लीजिए। अगर आप कभी जुड़े ही नहीं, तो मैं अभी जुड़ने का फ़ॉर्म भर सकती हूँ।",
    en: "No problem. Ask your branch or Bank Mitra to update the passbook, or for a statement covering May and June. If you have never joined, I can fill the joining form right now.",
    ta: "பரவாயில்லை. வங்கியிலோ வங்கி மித்ராவிடமோ பாஸ்புக்கைப் பதிவு செய்யுங்கள், அல்லது மே, ஜூன் மாத அறிக்கையைக் கேளுங்கள். நீங்கள் இதுவரை சேரவில்லை என்றால், இப்போதே சேரும் படிவத்தை நிரப்பலாம்.",
  },
  read_intro: {
    hi: "मैंने आपकी पासबुक की {n} एंट्री पढ़ीं।",
    en: "I read {n} entries in your passbook.",
    ta: "உங்கள் பாஸ்புக்கில் {n} பதிவுகளைப் படித்தேன்.",
  },
  read_premium: {
    hi: "{date} को बैंक ने {items} काटे।",
    en: "On {date}, the bank cut {items}.",
    ta: "{date} அன்று {items} கழிக்கப்பட்டது.",
  },
  item_premium: {
    hi: "{kind} के {amt}",
    en: "{amt} for {kind}",
    ta: "{kind} பிரீமியம் {amt}",
  },
  // The bank's reason, when the line gives one, comes in {reason}; whether the balance was really short
  // is a separate line, from the balance the passbook prints.
  read_bounce: {
    hi: "{date} को बैंक ने {kinds} का प्रीमियम{reason} लौटा दिया।",
    en: "On {date}, the bank sent back the {kinds} premium{reason}.",
    ta: "{date} அன்று {kinds} பிரீமியம்{reason} வங்கியால் திருப்பி அனுப்பப்பட்டது.",
  },
  read_none: {
    hi: "इन पन्नों में मुझे बीमा का कोई प्रीमियम नहीं दिखा।",
    en: "I don't see any insurance premium on these pages.",
    ta: "இந்தப் பக்கங்களில் காப்பீட்டு பிரீமியம் எதுவும் தெரியவில்லை.",
  },
  st_active: {
    hi: "आपका {kind} {until} तक चालू है। इसमें 2 लाख रुपये का कवर है।",
    en: "Your {kind} is on until {until}. It covers 2 lakh rupees.",
    ta: "உங்கள் {kind} {until} வரை செயலில் உள்ளது. இதில் 2 லட்சம் ரூபாய் காப்பீடு உள்ளது.",
  },
  st_active_both: {
    hi: "आपके दोनों बीमा, दुर्घटना और जीवन, {until} तक चालू हैं। हर एक में 2 लाख रुपये का कवर है।",
    en: "Both your accident and life insurance are on until {until}. Each covers 2 lakh rupees.",
    ta: "உங்கள் விபத்து, ஆயுள் இரண்டு காப்பீடுகளும் {until} வரை செயலில் உள்ளன. ஒவ்வொன்றிலும் 2 லட்சம் ரூபாய் காப்பீடு.",
  },
  st_likely: {
    hi: "{date} की {amt} वाली एंट्री शायद {kind} का प्रीमियम है, पर पासबुक में योजना का नाम नहीं लिखा। बैंक से पक्का कर लीजिए।",
    en: "The {amt} entry on {date} may be your {kind} premium, but the passbook doesn't name the scheme. Ask the bank to confirm.",
    ta: "{date} அன்றைய {amt} பதிவு உங்கள் {kind} பிரீமியமாக இருக்கலாம், ஆனால் பாஸ்புக்கில் திட்டத்தின் பெயர் இல்லை. வங்கியில் உறுதி செய்யுங்கள்.",
  },
  st_lapsed: {
    hi: "आपका {kinds} {ended} के बाद से बंद है।",
    en: "Your {kinds} stopped after {ended}.",
    ta: "உங்கள் {kinds} {ended} க்குப் பிறகு நின்றுவிட்டது.",
  },
  lapsed_enough: {
    hi: "पर पासबुक के हिसाब से उस दिन खाते में {bal} थे, {kinds} के प्रीमियम के लिए काफ़ी। बैंक से लिखकर पूछिए कि प्रीमियम क्यों नहीं कटा।",
    en: "But the passbook shows {bal} in the account that day, enough for the {kinds} premium. Ask the bank in writing why it was not taken.",
    ta: "ஆனால் பாஸ்புக்கின்படி அன்று கணக்கில் {bal} இருந்தது, {kinds} பிரீமியத்துக்குப் போதுமானது. ஏன் கழிக்கப்படவில்லை என்று வங்கியிடம் எழுத்துமூலம் கேளுங்கள்.",
  },
  lapsed_short: {
    hi: "उस दिन पासबुक में {bal} थे, {kinds} के प्रीमियम के लिए कम।",
    en: "The passbook shows {bal} that day, not enough for the {kinds} premium.",
    ta: "அன்று பாஸ்புக்கில் {bal} இருந்தது, {kinds} பிரீமியத்துக்குப் போதாது.",
  },
  lapsed_window_enough: {
    hi: "नवीकरण वाले हफ़्ते में {kinds} का प्रीमियम कटा ही नहीं, जबकि खाते में कम से कम {bal} थे। बैंक से लिखकर पूछिए कि क्यों।",
    en: "The {kinds} premium was not taken in the renewal week at all, though the passbook shows at least {bal} in the account. Ask the bank in writing why.",
    ta: "புதுப்பிக்கும் வாரத்தில் {kinds} பிரீமியம் கழிக்கப்படவே இல்லை, ஆனால் கணக்கில் குறைந்தது {bal} இருந்தது. ஏன் என்று வங்கியிடம் எழுத்துமூலம் கேளுங்கள்.",
  },
  lapsed_window_short: {
    hi: "नवीकरण वाले हफ़्ते में खाते में ज़्यादा से ज़्यादा {bal} थे, {kinds} के प्रीमियम के लिए कम।",
    en: "In the renewal week the passbook shows at most {bal}, not enough for the {kinds} premium.",
    ta: "புதுப்பிக்கும் வாரத்தில் கணக்கில் அதிகபட்சம் {bal} இருந்தது, {kinds} பிரீமியத்துக்குப் போதாது.",
  },
  lapsed_why_none: {
    hi: "उसके बाद का प्रीमियम मुझे नहीं दिखा।",
    en: "I can't see a premium after that.",
    ta: "அதன் பிறகு பிரீமியம் எதுவும் தெரியவில்லை.",
  },
  st_not_found: {
    hi: "{kinds} का प्रीमियम इन पन्नों में नहीं है। लगता है आप इस खाते से नहीं जुड़े।",
    en: "There is no {kinds} premium on these pages. You may not have joined through this account.",
    ta: "இந்தப் பக்கங்களில் {kinds} பிரீமியம் இல்லை. இந்தக் கணக்கின் மூலம் நீங்கள் சேரவில்லை போலிருக்கிறது.",
  },
  st_no_evidence: {
    hi: "इन पन्नों में इस साल की मई-जून की एंट्री नहीं है, इसलिए {kinds} के बारे में मैं पक्का नहीं बता सकती। ताज़ा एंट्री वाला पन्ना भेजिए।",
    en: "These pages don't reach this year's May and June, so I can't tell about {kinds}. Send the latest page.",
    ta: "இந்தப் பக்கங்களில் இந்த ஆண்டு மே, ஜூன் பதிவுகள் இல்லை, அதனால் {kinds} பற்றி உறுதியாகச் சொல்ல முடியாது. சமீபத்திய பக்கத்தை அனுப்புங்கள்.",
  },
  restart_PMSBY: {
    hi: "दुर्घटना बीमा फिर से चालू करने के लिए पूरे {amt} फिर देने होते हैं।",
    en: "To restart accident insurance, the full {amt} has to be paid again.",
    ta: "விபத்துக் காப்பீட்டை மீண்டும் தொடங்க, முழு {amt} மீண்டும் செலுத்த வேண்டும்.",
  },
  restart_PMJJBY: {
    hi: "जीवन बीमा नए सिरे से शुरू होता है: अभी {amt}, और पहले 30 दिन सिर्फ़ दुर्घटना से मौत कवर होती है।",
    en: "Life insurance starts afresh: {amt} now, and for the first 30 days only death by accident is covered.",
    ta: "ஆயுள் காப்பீடு புதிதாகத் தொடங்கும்: இப்போது {amt}, முதல் 30 நாட்களில் விபத்து மரணம் மட்டுமே காப்பீட்டில் வரும்.",
  },
  renew: {
    hi: "अगला प्रीमियम {year} में 25 मई से 1 जून के बीच कटेगा। उस हफ़्ते खाते में कम से कम {amt} रखिए।",
    en: "The next premium will be cut between 25 May and 1 June {year}. Keep at least {amt} in the account that week.",
    ta: "அடுத்த பிரீமியம் {year} மே 25 முதல் ஜூன் 1 வரை கழிக்கப்படும். அந்த வாரம் கணக்கில் குறைந்தது {amt} வைத்திருங்கள்.",
  },
  renew_now: {
    hi: "प्रीमियम इसी हफ़्ते कटता है, 25 मई से 1 जून के बीच। आज ही खाते में कम से कम {amt} रखिए।",
    en: "The premium is cut this week, between 25 May and 1 June. Keep at least {amt} in the account today.",
    ta: "பிரீமியம் இந்த வாரம், மே 25 முதல் ஜூன் 1 வரை கழிக்கப்படும். இன்றே கணக்கில் குறைந்தது {amt} வைத்திருங்கள்.",
  },
  chk_nominee: {
    hi: "एक बात और। क्या आपको पता है आपका नॉमिनी कौन है?",
    en: "One more thing. Do you know who your nominee is?",
    ta: "இன்னொன்று. உங்கள் நாமினி யார் என்று தெரியுமா?",
  },
  nominee_yes: {
    hi: "अच्छा है। उन्हें बता दीजिए कि यह बीमा है, ताकि कुछ होने पर वे दावा कर सकें।",
    en: "Good. Tell them this cover exists, so they know to claim if something happens.",
    ta: "நல்லது. இந்தக் காப்பீடு இருப்பதை அவரிடம் சொல்லுங்கள், ஏதாவது நடந்தால் அவர் கோரிக்கை செய்யலாம்.",
  },
  nominee_no: {
    hi: "बैंक में नॉमिनी पूछ लीजिए। अगर नॉमिनी दर्ज नहीं है, तो दावे के लिए परिवार को वारिस प्रमाण पत्र बनवाना पड़ेगा।",
    en: "Ask your branch to check the nominee. If none is registered, your family would need a legal heir certificate to claim.",
    ta: "வங்கியில் நாமினியைச் சரிபாருங்கள். நாமினி பதிவு இல்லை என்றால், கோரிக்கைக்கு குடும்பத்தினர் வாரிசுச் சான்றிதழ் பெற வேண்டும்.",
  },
  offer_join: {
    hi: "अभी आपके पास {kinds} नहीं है। मैं बोलकर कुछ ही मिनट में जुड़ने का फ़ॉर्म भर सकती हूँ। भरें?",
    en: "You don't have {kinds} right now. I can fill the joining form with you by voice in a few minutes. Shall we?",
    ta: "இப்போது உங்களிடம் {kinds} இல்லை. சில நிமிடங்களில் பேசியே சேரும் படிவத்தை நிரப்பலாம். நிரப்பலாமா?",
  },
  offer_restart: {
    hi: "बैंक से इसे फिर चालू करने को कहिए। अगर बैंक नया फ़ॉर्म माँगे, तो क्या मैं अभी भर दूँ?",
    en: "Ask the bank to restart it. If they ask for a fresh form, shall I fill it now?",
    ta: "வங்கியில் மீண்டும் தொடங்கச் சொல்லுங்கள். புதிய படிவம் கேட்டால், இப்போதே நிரப்பட்டுமா?",
  },
  share_check: {
    hi: "आपके घरवाले भी ऐसे ही अपना बीमा जाँच सकते हैं। उन्हें यह भेज दीजिए।",
    en: "Your family can check their cover the same way. Send this to them.",
    ta: "உங்கள் குடும்பத்தினரும் இப்படியே தங்கள் காப்பீட்டைச் சரிபார்க்கலாம். இதை அவர்களுக்கு அனுப்புங்கள்.",
  },

  // -------------------------------------------------------------------------------------------
  // Join: the consent-cum-declaration form
  // -------------------------------------------------------------------------------------------
  join_intro: {
    hi: "चलिए, जुड़ने का फ़ॉर्म भरते हैं। मैं एक-एक बात पूछूँगी, आप बस बोलिए।",
    en: "Let's fill your joining form. I'll ask one thing at a time; just speak.",
    ta: "சேரும் படிவத்தை நிரப்புவோம். ஒவ்வொன்றாகக் கேட்பேன், நீங்கள் பேசினால் போதும்.",
  },
  join_intro_pb: {
    hi: "नाम, खाता और पता मैं पासबुक से ले लूँगी।",
    en: "I'll take your name, account and address from the passbook.",
    ta: "பெயர், கணக்கு, முகவரியை பாஸ்புக்கிலிருந்து எடுத்துக்கொள்கிறேன்.",
  },
  ask_dob: {
    hi: "पहले, आपकी जन्म तिथि क्या है? दिन, महीना और साल बताइए।",
    en: "First, what is your date of birth? Say the day, month and year.",
    ta: "முதலில், உங்கள் பிறந்த தேதி என்ன? நாள், மாதம், ஆண்டு சொல்லுங்கள்.",
  },
  dob_need_year: {
    hi: "साल भी बताइए, जैसे 14 मार्च 1992।",
    en: "Please say the year too, like 14 March 1992.",
    ta: "ஆண்டையும் சொல்லுங்கள், உதாரணமாக 14 மார்ச் 1992.",
  },
  dob_said: {
    hi: "{date}। यानी आपकी उम्र {age} साल है।",
    en: "{date}. So you are {age}.",
    ta: "{date}. அப்படியென்றால் உங்களுக்கு {age} வயது.",
  },
  age_said: {
    hi: "ठीक है, {age} साल। जन्म तिथि बैंक में भर दीजिएगा।",
    en: "Okay, {age}. You can write the date of birth at the bank.",
    ta: "சரி, {age} வயது. பிறந்த தேதியை வங்கியில் எழுதிக்கொள்ளலாம்.",
  },
  too_young: {
    hi: "जुड़ने के लिए 18 साल का होना ज़रूरी है। 18 के होते ही आइए, मैं फ़ॉर्म भर दूँगी।",
    en: "You need to be 18 to join. Come back when you turn 18 and I'll fill it.",
    ta: "சேர 18 வயது ஆக வேண்டும். 18 வயது ஆனதும் வாருங்கள், நான் நிரப்புகிறேன்.",
  },
  too_old: {
    hi: "नए सदस्य दुर्घटना बीमा में 70 साल से पहले और जीवन बीमा में 50 साल तक ही जुड़ सकते हैं। आपके घर के बाकी लोग जुड़ सकते हैं।",
    en: "New members can join accident insurance only before 70, and life insurance up to 50. Others in your family can still join.",
    ta: "புதிய உறுப்பினர்கள் விபத்துக் காப்பீட்டில் 70 வயதுக்கு முன்பும், ஆயுள் காப்பீட்டில் 50 வயது வரையும் மட்டுமே சேரலாம். உங்கள் குடும்பத்தின் மற்றவர்கள் சேரலாம்.",
  },
  only_pmsby: {
    hi: "{age} साल पर आप दुर्घटना बीमा से जुड़ सकते हैं, साल का {a}। जीवन बीमा में नए सदस्य 50 साल तक ही जुड़ते हैं।",
    en: "At {age}, you can join accident insurance, {a} a year. Life insurance takes new members only up to age 50.",
    ta: "{age} வயதில் விபத்துக் காப்பீட்டில் சேரலாம், ஆண்டுக்கு {a}. ஆயுள் காப்பீட்டில் 50 வயது வரை மட்டுமே சேர முடியும்.",
  },
  life_too_old: {
    hi: "जीवन बीमा में नए सदस्य 50 साल तक ही जुड़ते हैं, और आपका दुर्घटना बीमा पहले से चालू है। तो अभी जोड़ने को कुछ नहीं बचा।",
    en: "Life insurance takes new members only up to age 50, and your accident insurance is already on. So there is nothing more to join.",
    ta: "ஆயுள் காப்பீட்டில் 50 வயது வரை மட்டுமே சேர முடியும், உங்கள் விபத்துக் காப்பீடு ஏற்கனவே செயலில் உள்ளது. எனவே இப்போது சேர வேறு எதுவும் இல்லை.",
  },
  choose: {
    hi: "आप दोनों ले सकते हैं। दुर्घटना बीमा साल का {a} है। जीवन बीमा अभी जुड़ने पर {b}, फिर हर साल 436 रुपये। दोनों लें, या एक?",
    en: "You can take both. Accident insurance is {a} a year. Life insurance is {b} if you join now, then 436 rupees a year. Both, or one?",
    ta: "இரண்டையும் எடுக்கலாம். விபத்துக் காப்பீடு ஆண்டுக்கு {a}. ஆயுள் காப்பீடு இப்போது சேர்ந்தால் {b}, பிறகு ஆண்டுக்கு 436 ரூபாய். இரண்டுமா, ஒன்றா?",
  },
  choose_full: {
    hi: "आप दोनों ले सकते हैं। दुर्घटना बीमा साल का {a} है, जीवन बीमा साल का {b}। दोनों लें, या एक?",
    en: "You can take both. Accident insurance is {a} a year, life insurance {b} a year. Both, or one?",
    ta: "இரண்டையும் எடுக்கலாம். விபத்துக் காப்பீடு ஆண்டுக்கு {a}, ஆயுள் காப்பீடு ஆண்டுக்கு {b}. இரண்டுமா, ஒன்றா?",
  },
  chose: {
    hi: "{kinds}। ठीक है।",
    en: "{kinds}. Good.",
    ta: "{kinds}. சரி.",
  },
  name_pb: {
    hi: "पासबुक में नाम {name} लिखा है। खाते में आपका यही नाम है?",
    en: "The passbook says {name}. Is that your name on the account?",
    ta: "பாஸ்புக்கில் {name} என்று உள்ளது. கணக்கில் உங்கள் பெயர் இதுதானா?",
  },
  ask_name: {
    hi: "आपका पूरा नाम क्या है, जैसा बैंक खाते में है?",
    en: "What is your full name, as on your bank account?",
    ta: "உங்கள் முழுப் பெயர் என்ன, வங்கிக் கணக்கில் உள்ளபடி?",
  },
  ask_relative: {
    hi: "आपके पिता या पति का नाम?",
    en: "Your father's or husband's name?",
    ta: "உங்கள் தந்தை அல்லது கணவர் பெயர்?",
  },
  addr_pb: {
    hi: "पता पासबुक वाला ही लिखूँ? {addr}",
    en: "Shall I use the passbook address? {addr}",
    ta: "பாஸ்புக் முகவரியையே எழுதட்டுமா? {addr}",
  },
  ask_address: {
    hi: "आप कहाँ रहते हैं? गाँव या शहर, ज़िला और राज्य बताइए।",
    en: "Where do you live? Say your village or town, district and state.",
    ta: "நீங்கள் எங்கே வசிக்கிறீர்கள்? ஊர், மாவட்டம், மாநிலம் சொல்லுங்கள்.",
  },
  ask_addr_more: {
    hi: "ज़िला और राज्य भी बताइए।",
    en: "Please also say the district and state.",
    ta: "மாவட்டத்தையும் மாநிலத்தையும் சொல்லுங்கள்.",
  },
  ask_pin: {
    hi: "पिन कोड क्या है? छह अंक।",
    en: "What is the PIN code? Six digits.",
    ta: "பின் கோடு என்ன? ஆறு இலக்கங்கள்.",
  },
  ask_mobile: {
    hi: "आपका मोबाइल नंबर?",
    en: "Your mobile number?",
    ta: "உங்கள் கைபேசி எண்?",
  },
  readback: {
    hi: "मैंने सुना: {digits}। सही है?",
    en: "I heard {digits}. Is that right?",
    ta: "நான் கேட்டது: {digits}. சரியா?",
  },
  digits_again: {
    hi: "ठीक है, धीरे-धीरे एक बार फिर बोलिए।",
    en: "Okay, please say it again, slowly.",
    ta: "சரி, மெதுவாக மீண்டும் சொல்லுங்கள்.",
  },
  acct_pb: {
    hi: "प्रीमियम इसी पासबुक वाले खाते से कटेगा, जिसके आख़िरी चार अंक {last4} हैं। ठीक है?",
    en: "The premium will be cut from this passbook's account, ending in {last4}. Is that right?",
    ta: "இந்த பாஸ்புக் கணக்கிலிருந்து பிரீமியம் கழிக்கப்படும், கடைசி நான்கு இலக்கங்கள் {last4}. சரியா?",
  },
  ask_account: {
    hi: "आपका बैंक खाता नंबर? प्रीमियम इसी से कटेगा।",
    en: "Your bank account number? The premium will be cut from it.",
    ta: "உங்கள் வங்கிக் கணக்கு எண்? பிரீமியம் இதிலிருந்து கழிக்கப்படும்.",
  },
  ask_kyc: {
    hi: "बैंक में कौन सा पहचान पत्र दिखाएँगे? आधार, वोटर कार्ड, मनरेगा जॉब कार्ड, ड्राइविंग लाइसेंस, पैन या पासपोर्ट।",
    en: "Which ID will you show at the bank? Aadhaar, voter ID, MGNREGA job card, driving licence, PAN or passport.",
    ta: "வங்கியில் எந்த அடையாள அட்டையைக் காட்டுவீர்கள்? ஆதார், வாக்காளர் அட்டை, நூறு நாள் வேலை அட்டை, ஓட்டுநர் உரிமம், பான் அல்லது பாஸ்போர்ட்.",
  },
  kyc_ok: {
    hi: "{doc}। नंबर मुझे नहीं चाहिए, बैंक में कार्ड दिखा दीजिएगा।",
    en: "{doc}. I don't need the number. You'll show the card at the bank.",
    ta: "{doc}. எண் எனக்கு வேண்டாம். வங்கியில் அட்டையைக் காட்டுங்கள்.",
  },
  ask_disability: {
    hi: "दुर्घटना बीमा का फ़ॉर्म पूछता है: क्या आपको कोई विकलांगता है?",
    en: "The accident insurance form asks: do you have any disability?",
    ta: "விபத்துக் காப்பீட்டுப் படிவம் கேட்கிறது: உங்களுக்கு ஏதாவது மாற்றுத்திறன் உள்ளதா?",
  },
  ask_disability_detail: {
    hi: "किस तरह की? दो-चार शब्दों में बता दीजिए।",
    en: "What kind? A few words is enough.",
    ta: "எந்த வகை? சில வார்த்தைகள் போதும்.",
  },
  ask_nominee: {
    hi: "अगर आपको कुछ हो जाए, तो पैसा किसे मिले? रिश्ता और नाम बताइए, जैसे 'मेरे पति महेश'।",
    en: "If something happens to you, who should get the money? Say the relation and name, like 'my wife Sunita'.",
    ta: "உங்களுக்கு ஏதாவது நடந்தால், பணம் யாருக்குச் செல்ல வேண்டும்? உறவையும் பெயரையும் சொல்லுங்கள், உதாரணமாக 'என் மனைவி செல்வி'.",
  },
  ask_nominee_name: {
    hi: "और उनका नाम?",
    en: "And their name?",
    ta: "அவர் பெயர் என்ன?",
  },
  ask_nominee_role: {
    hi: "{n} आपके क्या लगते हैं?",
    en: "How is {n} related to you?",
    ta: "{n} உங்களுக்கு என்ன உறவு?",
  },
  ask_nominee_age: {
    hi: "{n} की उम्र कितनी है? या जन्म तिथि बताइए।",
    en: "How old is {n}? Or say the date of birth.",
    ta: "{n} அவர்களுக்கு என்ன வயது? அல்லது பிறந்த தேதியைச் சொல்லுங்கள்.",
  },
  ask_nominee_lives: {
    hi: "क्या {n} आपके साथ ही रहते हैं?",
    en: "Does {n} live with you?",
    ta: "{n} உங்களுடன் வசிக்கிறாரா?",
  },
  ask_nominee_addr: {
    hi: "{n} का पता क्या है?",
    en: "What is {n}'s address?",
    ta: "{n} அவர்களின் முகவரி என்ன?",
  },
  ask_appointee: {
    hi: "{n} 18 साल से छोटे हैं, इसलिए फ़ॉर्म में एक अभिभावक चाहिए, जो उनकी तरफ़ से पैसा लेगा। वह कौन होगा? रिश्ता और नाम बताइए।",
    en: "{n} is under 18, so the form needs a guardian who would receive the money for them. Who should that be? Say the relation and name.",
    ta: "{n} 18 வயதுக்குக் குறைவானவர், அதனால் படிவத்தில் ஒரு பாதுகாவலர் தேவை, அவர் சார்பாகப் பணம் பெறுபவர். அது யார்? உறவையும் பெயரையும் சொல்லுங்கள்.",
  },
  review: {
    hi: "फ़ॉर्म तैयार है, एक बार सुन लीजिए। {who}। नॉमिनी: {nom}। {kinds}: कुल {total}, {acct} से कटेंगे। फ़ॉर्म बना दूँ?",
    en: "Here is your form. {who}. Nominee: {nom}. {kinds}: {total} in all, cut from {acct}. Shall I make the form?",
    ta: "உங்கள் படிவம் இதோ. {who}. நாமினி: {nom}. {kinds}: மொத்தம் {total}, {acct} கழிக்கப்படும். படிவத்தைத் தயார் செய்யட்டுமா?",
  },
  review_who: {
    hi: "{name}, जन्म {dob}",
    en: "{name}, born {dob}",
    ta: "{name}, பிறந்தது {dob}",
  },
  review_acct: {
    hi: "आख़िरी अंक {last4} वाले खाते",
    en: "the account ending {last4}",
    ta: "கடைசி இலக்கங்கள் {last4} உள்ள கணக்கிலிருந்து",
  },
  review_acct_none: {
    hi: "आपके खाते",
    en: "your account",
    ta: "உங்கள் கணக்கிலிருந்து",
  },
  ask_change: {
    hi: "क्या बदलना है?",
    en: "What should I change?",
    ta: "எதை மாற்ற வேண்டும்?",
  },
  join_done: {
    hi: "आपका फ़ॉर्म तैयार है, सरकारी फ़ॉर्म पर ही भरा हुआ। इसे अपनी शाखा या बैंक मित्र के पास ले जाइए और वहीं दस्तख़त कीजिए। अपना {kyc} साथ ले जाइए, और खाते में कम से कम {total} रखिए। जिस दिन बैंक प्रीमियम काटेगा, उसी दिन से बीमा शुरू होगा।",
    en: "Your form is ready, filled on the official form. Take it to your branch or Bank Mitra and sign it there. Carry your {kyc}, and keep at least {total} in the account. Your cover starts the day the bank cuts the premium.",
    ta: "உங்கள் படிவம் தயார், அதிகாரப்பூர்வ படிவத்திலேயே நிரப்பப்பட்டது. இதை உங்கள் கிளைக்கோ வங்கி மித்ராவிடமோ கொண்டு சென்று அங்கேயே கையெழுத்திடுங்கள். உங்கள் {kyc} எடுத்துச் செல்லுங்கள், கணக்கில் குறைந்தது {total} வைத்திருங்கள். வங்கி பிரீமியத்தைக் கழிக்கும் நாளிலிருந்து காப்பீடு தொடங்கும்.",
  },
  join_done_lien: {
    hi: "जीवन बीमा में पहले 30 दिन सिर्फ़ दुर्घटना से मौत कवर होती है।",
    en: "For life insurance, the first 30 days cover only death by accident.",
    ta: "ஆயுள் காப்பீட்டில் முதல் 30 நாட்கள் விபத்து மரணம் மட்டுமே காப்பீட்டில் வரும்.",
  },
  share_join: {
    hi: "घर में और किसी की उम्र 18 से 70 के बीच है? उन्हें भी यह भेजिए, वे भी बोलकर जुड़ सकते हैं।",
    en: "Anyone else at home between 18 and 70? Send this to them. They can join by voice too.",
    ta: "வீட்டில் 18 முதல் 70 வயதுக்குள் வேறு யாராவது இருக்கிறார்களா? இதை அவர்களுக்கும் அனுப்புங்கள், அவர்களும் பேசியே சேரலாம்.",
  },
  join_after: {
    hi: "आपका फ़ॉर्म ऊपर है। कुछ और करना हो तो बताइए।",
    en: "Your form is above. Tell me if there's anything else.",
    ta: "உங்கள் படிவம் மேலே உள்ளது. வேறு ஏதாவது வேண்டுமா என்று சொல்லுங்கள்.",
  },

  // -------------------------------------------------------------------------------------------
  // What gets forwarded (no personal details; the link is added by the app)
  // -------------------------------------------------------------------------------------------
  share_msg_check: {
    hi: "मैंने आसरा पर बोलकर अपना सरकारी बीमा जाँचा: ₹20 वाला दुर्घटना बीमा और ₹436 वाला जीवन बीमा। आप भी अपनी पासबुक से जाँचिए:",
    en: "I checked my government insurance by voice with Aasra: the ₹20 accident cover and the ₹436 life cover. Check yours from your passbook:",
    ta: "ஆஸ்ராவிடம் பேசியே என் அரசுக் காப்பீட்டைச் சரிபார்த்தேன்: ₹20 விபத்துக் காப்பீடு, ₹436 ஆயுள் காப்பீடு. உங்கள் பாஸ்புக்கை வைத்து நீங்களும் சரிபாருங்கள்:",
  },
  share_msg_claim: {
    hi: "बैंक खाते पर ₹20 और ₹436 वाले सरकारी बीमा, किसी के जाने पर परिवार को ₹2-2 लाख दे सकते हैं। दावे के लिए कौन से काग़ज़ चाहिए, आसरा बोलकर बताती है:",
    en: "The ₹20 and ₹436 government insurance on a bank account can each pay the family ₹2 lakh after a death. Aasra tells you, by voice, which papers the claim needs:",
    ta: "வங்கிக் கணக்கில் உள்ள ₹20, ₹436 அரசுக் காப்பீடுகள், ஒருவர் இறந்த பின் குடும்பத்துக்குத் தலா ₹2 லட்சம் தரலாம். கோரிக்கைக்கு என்ன ஆவணங்கள் வேண்டும் என்று ஆஸ்ரா பேசியே சொல்லும்:",
  },
  share_msg_join: {
    hi: "मैंने आसरा पर बोलकर ₹20 वाले दुर्घटना बीमा और ₹436 वाले जीवन बीमा का फ़ॉर्म भरा। आप भी भर सकते हैं:",
    en: "I filled the joining form for the ₹20 accident cover and ₹436 life cover by voice with Aasra. You can too:",
    ta: "ஆஸ்ராவிடம் பேசியே ₹20 விபத்துக் காப்பீடு, ₹436 ஆயுள் காப்பீடு சேரும் படிவத்தை நிரப்பினேன். நீங்களும் நிரப்பலாம்:",
  },

  // -------------------------------------------------------------------------------------------
  // Passbook margin notes (short; written beside each line)
  // -------------------------------------------------------------------------------------------
  g_premium: {
    hi: "{kind} का प्रीमियम। {from} से {to} तक का कवर।",
    en: "{kind} premium. Covers {from} to {to}.",
    ta: "{kind} பிரீமியம். {from} முதல் {to} வரை காப்பீடு.",
  },
  g_maybe: {
    hi: "शायद बीमा प्रीमियम। बैंक से पूछें।",
    en: "Maybe an insurance premium. Ask the bank.",
    ta: "காப்பீட்டு பிரீமியமாக இருக்கலாம். வங்கியில் கேளுங்கள்.",
  },
  g_bounce: {
    hi: "बैंक ने प्रीमियम लौटाया",
    en: "Premium sent back by the bank",
    ta: "பிரீமியம் வங்கியால் திருப்பப்பட்டது",
  },
  g_bounce_insuff: {
    hi: "प्रीमियम लौटा: 'पैसे कम' लिखा है",
    en: "Premium sent back: 'insufficient balance'",
    ta: "பிரீமியம் திருப்பப்பட்டது: 'போதிய இருப்பு இல்லை'",
  },
  g_kisan: { hi: "पीएम-किसान की किस्त", en: "PM-KISAN instalment", ta: "பிஎம்-கிசான் தவணை" },
  g_nrega: { hi: "मनरेगा मज़दूरी", en: "MGNREGA wages", ta: "நூறு நாள் வேலை கூலி" },
  g_dbt: { hi: "सरकारी भुगतान (DBT)", en: "Government payment (DBT)", ta: "அரசு நேரடிப் பணம் (DBT)" },
  g_pension: { hi: "पेंशन", en: "Pension", ta: "ஓய்வூதியம்" },
  g_interest: { hi: "बैंक का ब्याज", en: "Interest from the bank", ta: "வங்கி வட்டி" },
  g_atm: { hi: "एटीएम से निकाले", en: "ATM withdrawal", ta: "ஏடிஎம்-இல் எடுத்தது" },
  g_cash_out: { hi: "नकद निकाले", en: "Cash withdrawn", ta: "பணம் எடுத்தது" },
  g_cash_in: { hi: "नकद जमा", en: "Cash deposited", ta: "பணம் செலுத்தியது" },
  g_charges: { hi: "बैंक शुल्क", en: "Bank charges", ta: "வங்கிக் கட்டணம்" },
  g_in_from: { hi: "पैसा आया: {who}", en: "Money in: {who}", ta: "பணம் வந்தது: {who}" },
  g_out_to: { hi: "पैसा गया: {who}", en: "Money out: {who}", ta: "பணம் சென்றது: {who}" },
  g_in: { hi: "पैसा आया", en: "Money in", ta: "பணம் வந்தது" },
  g_out: { hi: "पैसा गया", en: "Money out", ta: "பணம் சென்றது" },
  g_unknown: { hi: "पक्का नहीं, बैंक से पूछें", en: "Not sure. Ask the bank.", ta: "உறுதியாகத் தெரியவில்லை, வங்கியில் கேளுங்கள்" },
} satisfies Record<string, Entry>;

export type ChatKey = keyof typeof CHAT;

export function chatSay(lang: Lang, key: ChatKey, vars: Vars = {}): string {
  const tpl = CHAT[key][lang] ?? CHAT[key].en;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

/** Quick-reply chip labels. Written, not spoken, so they can carry the ₹ sign. */
export const CHIP = {
  check: { hi: "मेरा बीमा चालू है?", en: "Is my insurance on?", ta: "என் காப்பீடு செயலில் உள்ளதா?" },
  join: { hi: "बीमा से जुड़ना है", en: "I want to join", ta: "நான் சேர வேண்டும்" },
  claim: { hi: "परिवार में किसी का देहांत हुआ", en: "Someone in my family died", ta: "குடும்பத்தில் ஒருவர் இறந்துவிட்டார்" },
  photo: { hi: "पासबुक की फ़ोटो भेजें", en: "Send passbook photo", ta: "பாஸ்புக் புகைப்படம் அனுப்பு" },
  example: { hi: "उदाहरण पासबुक", en: "Use an example passbook", ta: "மாதிரி பாஸ்புக்" },
  nopb: { hi: "पासबुक अभी पास नहीं", en: "I don't have it now", ta: "இப்போது என்னிடம் இல்லை" },
  yes: { hi: "हाँ", en: "Yes", ta: "ஆம்" },
  no: { hi: "नहीं", en: "No", ta: "இல்லை" },
  dontknow: { hi: "पता नहीं", en: "Don't know", ta: "தெரியாது" },
  join_now: { hi: "जुड़ने का फ़ॉर्म भरें", en: "Fill the joining form", ta: "சேரும் படிவம் நிரப்பு" },
  share: { hi: "परिवार को भेजें", en: "Forward to family", ta: "குடும்பத்துக்கு அனுப்பு" },
  menu: { hi: "कुछ और", en: "Something else", ta: "வேறு ஏதாவது" },
  both: { hi: "दोनों, ₹{sum}", en: "Both, ₹{sum}", ta: "இரண்டும், ₹{sum}" },
  pmsby: { hi: "सिर्फ़ दुर्घटना, ₹20", en: "Accident only, ₹20", ta: "விபத்து மட்டும், ₹20" },
  pmjjby: { hi: "सिर्फ़ जीवन, ₹{b}", en: "Life only, ₹{b}", ta: "ஆயுள் மட்டும், ₹{b}" },
  make: { hi: "फ़ॉर्म बनाइए", en: "Make the form", ta: "படிவம் தயார் செய்" },
  change: { hi: "कुछ बदलना है", en: "Change something", ta: "ஏதாவது மாற்ற வேண்டும்" },
  skip: { hi: "छोड़ दें", en: "Skip", ta: "தவிர்" },
  f_name: { hi: "नाम", en: "Name", ta: "பெயர்" },
  f_dob: { hi: "जन्म तिथि", en: "Date of birth", ta: "பிறந்த தேதி" },
  f_schemes: { hi: "कौन सा बीमा", en: "Which insurance", ta: "எந்தக் காப்பீடு" },
  f_address: { hi: "पता", en: "Address", ta: "முகவரி" },
  f_mobile: { hi: "मोबाइल", en: "Mobile", ta: "கைபேசி" },
  f_account: { hi: "खाता", en: "Account", ta: "கணக்கு" },
  f_kyc: { hi: "पहचान पत्र", en: "ID card", ta: "அடையாள அட்டை" },
  f_nominee: { hi: "नॉमिनी", en: "Nominee", ta: "நாமினி" },
} satisfies Record<string, Entry>;

export type ChipKey = keyof typeof CHIP;

export function chipLabel(lang: Lang, key: ChipKey, vars: Vars = {}): string {
  return CHIP[key][lang].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

/** The two schemes as people say them: by what they cover, not by acronym. */
export const KIND: Record<Scheme, Entry> = {
  PMSBY: { hi: "दुर्घटना बीमा", en: "accident insurance", ta: "விபத்துக் காப்பீடு" },
  PMJJBY: { hi: "जीवन बीमा", en: "life insurance", ta: "ஆயுள் காப்பீடு" },
};

export const KIND_ANY: Entry = { hi: "बीमा", en: "insurance", ta: "காப்பீடு" };

export const ROLE_SPOKEN: Record<DeceasedRole, Entry> = {
  husband: { hi: "पति", en: "husband", ta: "கணவர்" },
  wife: { hi: "पत्नी", en: "wife", ta: "மனைவி" },
  son: { hi: "बेटा", en: "son", ta: "மகன்" },
  daughter: { hi: "बेटी", en: "daughter", ta: "மகள்" },
  father: { hi: "पिता", en: "father", ta: "தந்தை" },
  mother: { hi: "माँ", en: "mother", ta: "தாய்" },
  brother: { hi: "भाई", en: "brother", ta: "சகோதரர்" },
  sister: { hi: "बहन", en: "sister", ta: "சகோதரி" },
  father_in_law: { hi: "ससुर", en: "father-in-law", ta: "மாமனார்" },
  mother_in_law: { hi: "सास", en: "mother-in-law", ta: "மாமியார்" },
  other: { hi: "रिश्तेदार", en: "relative", ta: "உறவினர்" },
};

export const KYC_SPOKEN: Record<KycDoc, Entry> = {
  aadhaar: { hi: "आधार कार्ड", en: "Aadhaar card", ta: "ஆதார் அட்டை" },
  epic: { hi: "वोटर कार्ड", en: "voter ID", ta: "வாக்காளர் அட்டை" },
  mgnrega: { hi: "मनरेगा जॉब कार्ड", en: "MGNREGA job card", ta: "நூறு நாள் வேலை அட்டை" },
  driving_licence: { hi: "ड्राइविंग लाइसेंस", en: "driving licence", ta: "ஓட்டுநர் உரிமம்" },
  pan: { hi: "पैन कार्ड", en: "PAN card", ta: "பான் அட்டை" },
  passport: { hi: "पासपोर्ट", en: "passport", ta: "பாஸ்போர்ட்" },
};

export const ID_CARD: Entry = { hi: "पहचान पत्र", en: "ID card", ta: "அடையாள அட்டை" };

const MONTH_SHORT: Record<Lang, string[]> = {
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ta: ["ஜன", "பிப்", "மார்", "ஏப்", "மே", "ஜூன்", "ஜூலை", "ஆக", "செப்", "அக்", "நவ", "டிச"],
};

/** "जून 2026" / "Jun 2026": for margin notes, where a full date is too long. */
export function monthYear(date: string, lang: Lang): string {
  return `${MONTH_SHORT[lang][Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

// ---------------------------------------------------------------------------------------------
// The chat screen's own labels (buttons, card headings, the preview notice)
// ---------------------------------------------------------------------------------------------

export const CHAT_UI = {
  name: { hi: "आसरा", en: "Aasra", ta: "ஆஸ்ரா" },
  online: { hi: "हिंदी, தமிழ், English में बात करती है", en: "talks in हिंदी, தமிழ், English", ta: "हिंदी, தமிழ், English இல் பேசும்" },
  typing: { hi: "लिख रही है…", en: "typing…", ta: "எழுதுகிறார்…" },
  speaking: { hi: "बोल रही है…", en: "speaking…", ta: "பேசுகிறார்…" },
  listening: { hi: "सुन रही है… बोलिए", en: "listening… speak now", ta: "கேட்கிறார்… பேசுங்கள்" },
  thinking: { hi: "समझ रही है…", en: "understanding…", ta: "புரிந்துகொள்கிறார்…" },
  reading: { hi: "पासबुक पढ़ रही है…", en: "reading the passbook…", ta: "பாஸ்புக்கைப் படிக்கிறார்…" },
  preview: {
    hi: "प्रीव्यू: यह WhatsApp से जुड़ा नहीं है। WhatsApp पर यही बातचीत कुछ ऐसी हो सकती है।",
    en: "Preview: not connected to WhatsApp. This is how the same chat would work there.",
    ta: "முன்னோட்டம்: இது WhatsApp உடன் இணைக்கப்படவில்லை. அங்கே இதே உரையாடல் இப்படி இருக்கலாம்.",
  },
  typeHere: { hi: "लिखिए, या माइक दबाकर बोलिए", en: "Type, or tap the mic and speak", ta: "எழுதுங்கள், அல்லது மைக்கை அழுத்திப் பேசுங்கள்" },
  send: { hi: "भेजिए", en: "Send", ta: "அனுப்பு" },
  mic: { hi: "बोलिए", en: "Speak", ta: "பேசுங்கள்" },
  micStop: { hi: "बस, भेज दो", en: "Done, send it", ta: "முடிந்தது, அனுப்பு" },
  photo: { hi: "पासबुक की फ़ोटो भेजिए", en: "Send a passbook photo", ta: "பாஸ்புக் புகைப்படம் அனுப்பு" },
  play: { hi: "सुनिए", en: "Listen", ta: "கேளுங்கள்" },
  stop: { hi: "रोकिए", en: "Stop", ta: "நிறுத்து" },
  voiceOn: { hi: "आवाज़ चालू", en: "Voice on", ta: "குரல் இயக்கத்தில்" },
  voiceOff: { hi: "आवाज़ बंद", en: "Voice off", ta: "குரல் அணைப்பில்" },
  voiceNote: { hi: "बोलकर भेजा", en: "voice note", ta: "குரல் செய்தி" },
  transcript: { hi: "जो सुना गया", en: "what Aasra heard", ta: "ஆஸ்ரா கேட்டது" },
  pbPhoto: { hi: "पासबुक का पन्ना", en: "Passbook page", ta: "பாஸ்புக் பக்கம்" },
  ledgerTitle: { hi: "आपकी पासबुक, लाइन-दर-लाइन", en: "Your passbook, line by line", ta: "உங்கள் பாஸ்புக், வரிவரியாக" },
  coverTitle: { hi: "आज आपका बीमा", en: "Your cover today", ta: "இன்று உங்கள் காப்பீடு" },
  st_active: { hi: "चालू", en: "ON", ta: "செயலில்" },
  st_likely_active: { hi: "शायद चालू", en: "PROBABLY ON", ta: "இருக்கலாம்" },
  st_lapsed: { hi: "बंद", en: "STOPPED", ta: "நின்றது" },
  st_not_found: { hi: "जुड़े नहीं", en: "NOT JOINED", ta: "சேரவில்லை" },
  st_unknown: { hi: "पता नहीं", en: "CAN'T TELL", ta: "தெரியவில்லை" },
  until: { hi: "{d} तक", en: "till {d}", ta: "{d} வரை" },
  ended: { hi: "{d} के बाद बंद", en: "stopped after {d}", ta: "{d} க்குப் பிறகு நின்றது" },
  bounced: { hi: "{d} को प्रीमियम लौटा", en: "premium sent back {d}", ta: "{d} அன்று பிரீமியம் திரும்பியது" },
  heldEnough: { hi: "उस दिन खाते में {amt} थे, काफ़ी थे", en: "the account held {amt} that day, enough", ta: "அன்று கணக்கில் {amt} இருந்தது, போதுமானது" },
  cover2l: { hi: "2 लाख का कवर", en: "₹2 lakh cover", ta: "₹2 லட்சம் காப்பீடு" },
  renewLine: { hi: "अगला प्रीमियम {from} से {to} के बीच। खाते में {amt} रखिए।", en: "Next premium between {from} and {to}. Keep {amt} in the account.", ta: "அடுத்த பிரீமியம் {from} முதல் {to} வரை. கணக்கில் {amt} வையுங்கள்." },
  remind: { hi: "कैलेंडर में याद दिलाएँ", en: "Add a calendar reminder", ta: "நாட்காட்டியில் நினைவூட்டு" },
  remindTitle: { hi: "बीमा: खाते में {amt} रखिए", en: "Insurance: keep {amt} in the account", ta: "காப்பீடு: கணக்கில் {amt} வையுங்கள்" },
  remindBody: {
    hi: "PMSBY/PMJJBY का प्रीमियम 25 मई से 1 जून के बीच अपने-आप कटता है। पैसे कम हों तो बीमा बंद हो जाता है।",
    en: "The PMSBY/PMJJBY premium is cut automatically between 25 May and 1 June. If the balance is short, the cover stops.",
    ta: "PMSBY/PMJJBY பிரீமியம் மே 25 முதல் ஜூன் 1 வரை தானாகக் கழிக்கப்படும். இருப்பு குறைந்தால் காப்பீடு நின்றுவிடும்.",
  },
  reviewTitle: { hi: "जुड़ने का फ़ॉर्म", en: "Joining form", ta: "சேரும் படிவம்" },
  rv_name: { hi: "नाम", en: "Name", ta: "பெயர்" },
  rv_relative: { hi: "पिता / पति", en: "Father / husband", ta: "தந்தை / கணவர்" },
  rv_dob: { hi: "जन्म तिथि", en: "Date of birth", ta: "பிறந்த தேதி" },
  rv_address: { hi: "पता", en: "Address", ta: "முகவரி" },
  rv_mobile: { hi: "मोबाइल", en: "Mobile", ta: "கைபேசி" },
  rv_account: { hi: "खाता", en: "Account", ta: "கணக்கு" },
  rv_kyc: { hi: "बैंक में दिखाएँगे", en: "ID to show at the bank", ta: "வங்கியில் காட்டுவது" },
  rv_disability: { hi: "विकलांगता", en: "Disability", ta: "மாற்றுத்திறன்" },
  rv_nominee: { hi: "नॉमिनी", en: "Nominee", ta: "நாமினி" },
  rv_guardian: { hi: "अभिभावक", en: "Guardian", ta: "பாதுகாவலர்" },
  rv_premium: { hi: "प्रीमियम", en: "Premium", ta: "பிரீமியம்" },
  rv_total: { hi: "कुल", en: "Total", ta: "மொத்தம்" },
  rv_blank: { hi: "बैंक में भरेंगे", en: "to fill at the bank", ta: "வங்கியில் நிரப்பலாம்" },
  rv_yes: { hi: "हाँ", en: "Yes", ta: "ஆம்" },
  rv_no: { hi: "नहीं", en: "No", ta: "இல்லை" },
  rv_age: { hi: "{n} साल", en: "{n} years", ta: "{n} வயது" },
  rv_left: { hi: "आधार नंबर, पैन और दस्तख़त फ़ॉर्म पर खाली छोड़े हैं। ये बैंक में भरिए।", en: "Aadhaar number, PAN and signature are left blank on purpose. Fill them at the bank.", ta: "ஆதார் எண், பான், கையொப்பம் வேண்டுமென்றே காலியாக உள்ளன. வங்கியில் நிரப்புங்கள்." },
  formDoc: { hi: "{scheme} जुड़ने का फ़ॉर्म", en: "{scheme} joining form", ta: "{scheme} சேரும் படிவம்" },
  formMeta: { hi: "सरकारी फ़ॉर्म पर भरा · PDF", en: "Filled on the official form · PDF", ta: "அதிகாரப்பூர்வ படிவத்தில் நிரப்பியது · PDF" },
  download: { hi: "डाउनलोड", en: "Download", ta: "பதிவிறக்கு" },
  downloading: { hi: "बन रहा है…", en: "Making it…", ta: "தயாராகிறது…" },
  coverStarts: { hi: "प्रीमियम कटने के दिन से {d} तक कवर", en: "Cover from the day the premium is cut, to {d}", ta: "பிரீமியம் கழிக்கும் நாளிலிருந்து {d} வரை காப்பீடு" },
  forward: { hi: "परिवार को WhatsApp पर भेजिए", en: "Forward on WhatsApp", ta: "WhatsApp இல் அனுப்புங்கள்" },
  forwardNote: { hi: "WhatsApp खुलेगा, किसे भेजना है आप चुनेंगे।", en: "Opens WhatsApp. You choose who gets it.", ta: "WhatsApp திறக்கும். யாருக்கு என்று நீங்களே தேர்வு செய்யுங்கள்." },
  shareOther: { hi: "और तरीके से भेजिए", en: "Share another way", ta: "வேறு வழியில் பகிர்" },
  copied: { hi: "लिंक कॉपी हो गया", en: "Link copied", ta: "இணைப்பு நகலெடுக்கப்பட்டது" },
  examples: { hi: "उदाहरण", en: "Examples", ta: "உதாரணங்கள்" },
  examplesTitle: { hi: "एक पूरी बातचीत देखिए", en: "Watch a whole chat", ta: "முழு உரையாடலைப் பாருங்கள்" },
  examplesNote: { hi: "सब लोग, खाते और नंबर काल्पनिक हैं।", en: "All people, accounts and numbers are fictional.", ta: "எல்லா நபர்களும் கணக்குகளும் எண்களும் கற்பனையானவை." },
  demoStop: { hi: "उदाहरण रोकिए", en: "Stop example", ta: "உதாரணத்தை நிறுத்து" },
  demoFast: { hi: "तेज़", en: "Faster", ta: "வேகமாக" },
  demoOver: { hi: "उदाहरण पूरा हुआ। अब आप खुद बोलकर देखिए।", en: "That's the whole example. Now try it yourself.", ta: "உதாரணம் முடிந்தது. இப்போது நீங்களே பேசிப் பாருங்கள்." },
  restart: { hi: "नई बातचीत", en: "New chat", ta: "புதிய உரையாடல்" },
  close: { hi: "बंद करें", en: "Close", ta: "மூடு" },
  backToApp: { hi: "दावे वाला पूरा ऐप", en: "The full claim app", ta: "முழு கோரிக்கை ஆப்" },
  sideTitle: { hi: "एक बातचीत। तीन काम।", en: "One chat. Three jobs.", ta: "ஒரு உரையாடல். மூன்று வேலைகள்." },
  sideBody: {
    hi: "साल के ₹20 में दुर्घटना बीमा, ₹436 में जीवन बीमा, किसी भी बचत खाते से। पासबुक साफ़ नहीं बताती कि आपका बीमा चालू है या नहीं, या दावा कैसे करें। आसरा से अपनी भाषा में पूछिए।",
    en: "₹20 a year for accident cover, ₹436 for life cover, through any savings account. A passbook doesn't say plainly whether yours is on, or how to claim. Ask Aasra in your own language.",
    ta: "ஆண்டுக்கு ₹20 இல் விபத்துக் காப்பீடு, ₹436 இல் ஆயுள் காப்பீடு, எந்தச் சேமிப்புக் கணக்கின் மூலமும். உங்களுடையது செயலில் உள்ளதா, கோரிக்கை எப்படி என்று பாஸ்புக் தெளிவாகச் சொல்வதில்லை. உங்கள் மொழியில் ஆஸ்ராவிடம் கேளுங்கள்.",
  },
  job_check: { hi: "जाँच: पासबुक की फ़ोटो से बताती है कि बीमा चालू है या बंद, और क्यों।", en: "Check: reads a passbook photo and says if each cover is on or stopped, and why.", ta: "சரிபார்: பாஸ்புக் புகைப்படத்தைப் படித்து, காப்பீடு உள்ளதா நின்றதா, ஏன் என்று சொல்லும்." },
  job_join: { hi: "जुड़ना: सरकारी फ़ॉर्म बोलकर भरती है, एक-एक सवाल पूछकर।", en: "Join: fills the official form by voice, one question at a time.", ta: "சேர்: அதிகாரப்பூர்வ படிவத்தை ஒவ்வொரு கேள்வியாகக் கேட்டு, பேசியே நிரப்பும்." },
  job_claim: { hi: "दावा: किसी के जाने पर, दोनों दावा फ़ॉर्म और काग़ज़ों की सूची।", en: "Claim: after a death, both claim forms and the list of papers.", ta: "கோரிக்கை: ஒருவர் இறந்த பின், இரண்டு கோரிக்கைப் படிவங்களும் ஆவணப் பட்டியலும்." },
} satisfies Record<string, Entry>;

export type ChatUiKey = keyof typeof CHAT_UI;

export function chatUi(lang: Lang, key: ChatUiKey, vars: Vars = {}): string {
  return CHAT_UI[key][lang].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

/** The message a family forwards: what they did, plus the link. */
export function shareText(lang: Lang, topic: "check" | "join" | "claim", url: string): string {
  return `${chatSay(lang, `share_msg_${topic}`)} ${url}`;
}
