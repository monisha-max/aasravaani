/**
 * Screen text (buttons, labels, notices) in Hindi, English and Tamil. What Aasra *says* lives in copy.ts;
 * this file is only what the family reads and taps. Tamil should be reviewed by a native speaker.
 */
import { COPY } from "./copy";
import type { Lang, Scheme } from "./types";
import type { DocRoute, Headline, Verdict } from "./rules";

type T = Record<Lang, string>;

export const UI = {
  brandSub: { hi: "बोलकर बीमा दावा", en: "Insurance claims, by voice", ta: "பேசி காப்பீட்டு கோரிக்கை" },
  heroTitle: { hi: "यह फ़ॉर्म आपको लिखना नहीं है।", en: "You don't have to write this form.", ta: "இந்தப் படிவத்தை நீங்கள் எழுத வேண்டாம்." },
  heroBody: {
    hi: "बताइए क्या हुआ। आसरा सरकारी बीमा का दावा फ़ॉर्म भरेगी, और पहले ही बता देगी कि बैंक जाना ज़रूरी है या नहीं।",
    en: "Tell Aasra what happened. She fills the government insurance claim form, and first tells you whether the trip to the bank is worth it.",
    ta: "என்ன நடந்தது என்று சொல்லுங்கள். ஆஸ்ரா அரசு காப்பீட்டு கோரிக்கை படிவத்தை நிரப்புவார், வங்கிக்குப் போவது பயனுள்ளதா என்று முதலிலேயே சொல்லுவார்.",
  },
  schemesLine: {
    hi: "सुरक्षा बीमा (PMSBY): ₹20 सालाना, दुर्घटना से मृत्यु पर ₹2 लाख। जीवन ज्योति (PMJJBY): ₹436 सालाना, किसी भी कारण से मृत्यु पर ₹2 लाख।",
    en: "Suraksha Bima (PMSBY): ₹20 a year, ₹2 lakh on accidental death. Jeevan Jyoti (PMJJBY): ₹436 a year, ₹2 lakh on death from any cause.",
    ta: "சுரக்ஷா பீமா (PMSBY): ஆண்டுக்கு ₹20, விபத்து மரணத்துக்கு ₹2 லட்சம். ஜீவன் ஜோதி (PMJJBY): ஆண்டுக்கு ₹436, எந்தக் காரணத்தால் இறந்தாலும் ₹2 லட்சம்.",
  },
  startTalking: { hi: "बोलकर शुरू करें", en: "Start speaking", ta: "பேசத் தொடங்குங்கள்" },
  phoneTitle: { hi: "फ़ोन पर आज़माइए", en: "Try it on your phone", ta: "உங்கள் ஃபோனில் முயற்சி செய்யுங்கள்" },
  phoneHint: { hi: "फ़ोन के कैमरे से यह कोड स्कैन करें", en: "Scan this code with your phone camera", ta: "ஃபோன் கேமராவால் இந்தக் குறியீட்டை ஸ்கேன் செய்யுங்கள்" },
  phoneQrAlt: {
    hi: "QR कोड, जो monisha-max.github.io/aasravaani खोलता है",
    en: "QR code that opens monisha-max.github.io/aasravaani",
    ta: "monisha-max.github.io/aasravaani திறக்கும் QR குறியீடு",
  },
  watchTitle: { hi: "पहले देखिए, इन परिवारों का दावा कैसे भरा गया", en: "Or first watch how these families' claims were filled", ta: "அல்லது முதலில், இந்தக் குடும்பங்களின் கோரிக்கை எப்படி நிரப்பப்பட்டது என்று பாருங்கள்" },
  watch: { hi: "देखें", en: "Watch", ta: "பாருங்கள்" },
  demoNote: { hi: "उदाहरण के परिवार काल्पनिक हैं।", en: "The example families are fictional.", ta: "உதாரணக் குடும்பங்கள் கற்பனையானவை." },
  chatLinkTitle: { hi: "बीमा चालू है या नहीं? अभी जुड़ना है?", en: "Is your cover on? Want to join?", ta: "உங்கள் காப்பீடு செயலில் உள்ளதா? சேர வேண்டுமா?" },
  chatLinkBody: {
    hi: "वही आसरा, चैट में: पासबुक की फ़ोटो से बीमा की जाँच, और जुड़ने का सरकारी फ़ॉर्म बोलकर। (प्रीव्यू)",
    en: "The same Aasra, as a chat: check your cover from a passbook photo, or fill the official joining form by voice. (Preview)",
    ta: "அதே ஆஸ்ரா, உரையாடலாக: பாஸ்புக் புகைப்படத்தில் காப்பீட்டைச் சரிபாருங்கள், அல்லது அதிகாரப்பூர்வ சேரும் படிவத்தைப் பேசியே நிரப்புங்கள். (முன்னோட்டம்)",
  },
  chatLinkGo: { hi: "चैट खोलें", en: "Open the chat", ta: "உரையாடலைத் திற" },

  stages: {
    hi: ["क्या हुआ", "पासबुक", "जाँच", "फ़ॉर्म", "कागज़"],
    en: ["What happened", "Passbook", "Check", "Form", "Papers"],
    ta: ["என்ன நடந்தது", "பாஸ்புக்", "சரிபார்ப்பு", "படிவம்", "ஆவணங்கள்"],
  } as Record<Lang, string[]>,
  stagesLabel: { hi: "दावे के चरण", en: "Claim steps", ta: "கோரிக்கை படிகள்" },

  micIdle: { hi: "बोलिए", en: "Speak", ta: "பேசுங்கள்" },
  micListening: { hi: "सुन रही हूँ… रोकने के लिए दबाएँ", en: "Listening… tap to stop", ta: "கேட்கிறேன்… நிறுத்த அழுத்துங்கள்" },
  micThinking: { hi: "समझ रही हूँ…", en: "Understanding…", ta: "புரிந்துகொள்கிறேன்…" },
  micSpeaking: { hi: "आसरा बोल रही है। बीच में बोलने के लिए दबाएँ", en: "Aasra is speaking. Tap to answer now", ta: "ஆஸ்ரா பேசுகிறார். இப்போதே பதில் சொல்ல அழுத்துங்கள்" },
  hearAgain: { hi: "फिर से सुनें", en: "Hear again", ta: "மீண்டும் கேளுங்கள்" },
  voiceOn: { hi: "आवाज़ चालू", en: "Voice on", ta: "குரல் இயக்கத்தில்" },
  voiceOff: { hi: "आवाज़ बंद", en: "Voice off", ta: "குரல் அணைப்பில்" },
  handsFree: { hi: "आसरा के बोलने के बाद अपने आप सुनें", en: "Listen automatically after Aasra speaks", ta: "ஆஸ்ரா பேசிய பின் தானாகக் கேட்கவும்" },
  typeHere: { hi: "या यहाँ लिखकर बताइए", en: "Or type your answer here", ta: "அல்லது இங்கே எழுதுங்கள்" },
  send: { hi: "भेजें", en: "Send", ta: "அனுப்பு" },
  yes: { hi: "हाँ", en: "Yes", ta: "ஆம்" },
  no: { hi: "नहीं", en: "No", ta: "இல்லை" },
  dontKnow: { hi: "पता नहीं", en: "Don't know", ta: "தெரியாது" },
  you: { hi: "आप", en: "You", ta: "நீங்கள்" },
  aasra: { hi: "आसरा", en: "Aasra", ta: "ஆஸ்ரா" },

  forget: { hi: "सब मिटाएँ", en: "Erase everything", ta: "அனைத்தையும் அழி" },
  forgetDone: { hi: "इस स्क्रीन से सब मिटा दिया। आसरा आपके जवाब अपने सर्वर पर कभी सेव नहीं करती।", en: "Erased from this screen. Aasra never saves your answers on its server.", ta: "இந்தத் திரையிலிருந்து அழிக்கப்பட்டது. ஆஸ்ரா உங்கள் பதில்களை சர்வரில் ஒருபோதும் சேமிப்பதில்லை." },

  takePhoto: { hi: "पासबुक की फ़ोटो लें", en: "Photograph the passbook", ta: "பாஸ்புக்கைப் புகைப்படம் எடுங்கள்" },
  noPassbook: { hi: "पासबुक नहीं है", en: "No passbook", ta: "பாஸ்புக் இல்லை" },
  demoPassbook: { hi: "उदाहरण वाली पासबुक लगाएँ", en: "Use the example passbook", ta: "உதாரண பாஸ்புக்கைப் பயன்படுத்து" },
  readingPassbook: { hi: "पासबुक पढ़ रही हूँ…", en: "Reading the passbook…", ta: "பாஸ்புக்கைப் படிக்கிறேன்…" },
  passbookTitle: { hi: "पासबुक में जो मिला", en: "What the passbook shows", ta: "பாஸ்புக்கில் கண்டது" },
  pbDate: { hi: "तारीख़", en: "Date", ta: "தேதி" },
  pbParticulars: { hi: "विवरण", en: "Particulars", ta: "விவரம்" },
  pbWithdrawal: { hi: "निकासी", en: "Withdrawal", ta: "எடுப்பு" },
  pbDeposit: { hi: "जमा", en: "Deposit", ta: "வைப்பு" },
  pbBalance: { hi: "शेष", en: "Balance", ta: "இருப்பு" },
  pbPremium: { hi: "बीमा प्रीमियम कटा", en: "Insurance premium paid", ta: "காப்பீட்டு பிரீமியம் கட்டப்பட்டது" },
  pbFailed: { hi: "प्रीमियम नहीं कट पाया", en: "Premium debit failed", ta: "பிரீமியம் கழிக்க முடியவில்லை" },
  pbAccount: { hi: "खाता", en: "Account", ta: "கணக்கு" },

  verdictTitle: { hi: "आसरा की जाँच", en: "Aasra's check", ta: "ஆஸ்ராவின் சரிபார்ப்பு" },
  canReceive: { hi: "मिलने की पूरी उम्मीद", en: "Likely payable", ta: "கிடைக்க வாய்ப்புள்ளது" },
  askBankUpTo: { hi: "बैंक से पूछें, इतना तक", en: "Ask the bank, up to", ta: "வங்கியில் கேளுங்கள், இவ்வளவு வரை" },
  nothingDue: { hi: "इस बार बीमा से पैसा मिलता नहीं दिखता", en: "No insurance payout looks likely this time", ta: "இந்த முறை காப்பீட்டுத் தொகை கிடைப்பதாகத் தெரியவில்லை" },
  // True whether or not the balance covered the premium: "the bank should explain" is said only when it did.
  missedPremium: {
    hi: "इस साल का प्रीमियम नहीं कटा। फ़ैसला बैंक के रिकॉर्ड से होगा।",
    en: "This year's premium was not taken. The bank's records decide.",
    ta: "இந்த ஆண்டு பிரீமியம் கழிக்கப்படவில்லை. வங்கியின் பதிவுகளே முடிவு செய்யும்.",
  },
  /** The same words Aasra says before a verdict in voice only, so the card and her voice never differ. */
  notBankDecision: COPY.not_bank_decision,
  forTheBank: { hi: "बैंक के लिए", en: "For the bank", ta: "வங்கிக்காக" },

  doneTitle: { hi: "फ़ॉर्म तैयार है", en: "Your form is ready", ta: "படிவம் தயார்" },
  doneTitleBoth: { hi: "दोनों फ़ॉर्म तैयार हैं", en: "Both forms are ready", ta: "இரண்டு படிவங்களும் தயார்" },
  download: { hi: "भरा हुआ फ़ॉर्म डाउनलोड करें", en: "Download the filled form", ta: "நிரப்பிய படிவத்தைப் பதிவிறக்கு" },
  downloading: { hi: "तैयार कर रही हूँ…", en: "Preparing…", ta: "தயார் செய்கிறேன்…" },
  downloadNote: {
    hi: "पहले पन्ने पर कागज़ों की सूची और बैंक में क्या कहना है, लिखा है। बाकी पन्ने असली सरकारी फ़ॉर्म हैं, नीली स्याही में भरे हुए। दस्तख़त बैंक में ही करें।",
    en: "Page one lists the papers to carry and what to tell the bank. The rest is the official government form, filled in blue. Sign only at the bank.",
    ta: "முதல் பக்கத்தில் கொண்டு செல்ல வேண்டிய ஆவணங்களும் வங்கியில் சொல்ல வேண்டியதும் உள்ளன. மற்றவை நீல மையில் நிரப்பிய அரசுப் படிவம். வங்கியில் மட்டுமே கையெழுத்திடுங்கள்.",
  },
  docsTitle: { hi: "बैंक ले जाने वाले कागज़", en: "Papers to take to the bank", ta: "வங்கிக்குக் கொண்டு செல்ல வேண்டிய ஆவணங்கள்" },
  haveIt: { hi: "आपके पास है", en: "You have this", ta: "உங்களிடம் உள்ளது" },
  needIt: { hi: "लाना है", en: "To get", ta: "பெற வேண்டும்" },
  anyOne: { hi: "इनमें से कोई एक", en: "Any one of these", ta: "இவற்றில் ஏதேனும் ஒன்று" },
  optional: { hi: "ज़रूरी नहीं", en: "optional", ta: "கட்டாயம் இல்லை" },
  tollFreeTitle: { hi: "जन सुरक्षा टोल-फ़्री", en: "Jan Suraksha toll-free", ta: "ஜன் சுரக்ஷா இலவச எண்" },
  pickState: { hi: "अपना राज्य चुनिए", en: "Choose your state", ta: "உங்கள் மாநிலத்தைத் தேர்ந்தெடுங்கள்" },
  tollFreeNone: { hi: "इस राज्य का नंबर सूची में नहीं है। बैंक शाखा से पूछिए।", en: "No number for this state in the list. Ask at the bank branch.", ta: "இந்த மாநிலத்துக்கு பட்டியலில் எண் இல்லை. வங்கிக் கிளையில் கேளுங்கள்." },
  officialList: { hi: "सरकारी सूची", en: "Official list", ta: "அதிகாரப்பூர்வ பட்டியல்" },
  teleManasTitle: { hi: "टेली-मानस", en: "Tele-MANAS", ta: "டெலி-மனஸ்" },
  teleManasNote: { hi: "मुफ़्त, दिन-रात, सरकार की मानसिक स्वास्थ्य हेल्पलाइन", en: "Free, day and night. The government's mental health helpline", ta: "இலவசம், இரவும் பகலும். அரசின் மனநல உதவி எண்" },
  officialSite: { hi: "सरकारी साइट", en: "Official site", ta: "அதிகாரப்பூர்வ தளம்" },

  formLabel: { hi: "सरकारी दावा फ़ॉर्म", en: "Official claim form", ta: "அரசு கோரிக்கை படிவம்" },
  page: { hi: "पन्ना", en: "Page", ta: "பக்கம்" },
  listView: { hi: "सूची में पढ़ें", en: "Read as a list", ta: "பட்டியலாகப் படி" },
  formView: { hi: "फ़ॉर्म देखें", en: "See the form", ta: "படிவத்தைப் பார்" },
  nowAsking: { hi: "अभी यह", en: "Now", ta: "இப்போது" },
  notFiling: { hi: "यह फ़ॉर्म नहीं भरा जा रहा", en: "Not filing this one", ta: "இந்தப் படிவம் நிரப்பப்படவில்லை" },
  inkNote: { hi: "नीली स्याही में वही है जो आसरा ने सुना। दस्तख़त से पहले हर बात जाँच लें।", en: "Blue ink is what Aasra heard. Check every entry before you sign.", ta: "நீல மையில் இருப்பது ஆஸ்ரா கேட்டது. கையெழுத்திடும் முன் ஒவ்வொன்றையும் சரிபாருங்கள்." },
  filledCount: { hi: "भरे गए", en: "filled", ta: "நிரப்பப்பட்டது" },
  largeText: { hi: "बड़े अक्षर", en: "Larger text", ta: "பெரிய எழுத்து" },
  language: { hi: "भाषा", en: "Language", ta: "மொழி" },
  emptyList: { hi: "अभी कुछ नहीं लिखा। जैसे-जैसे आप बोलेंगे, यहाँ भरता जाएगा।", en: "Nothing written yet. It fills in as you speak.", ta: "இன்னும் எதுவும் எழுதவில்லை. நீங்கள் பேசப் பேச இங்கே நிரம்பும்." },
  leftBlank: { hi: "जान-बूझकर खाली", en: "Left blank on purpose", ta: "வேண்டுமென்றே காலியாக" },
  stampTag: { hi: "आसरा की जाँच", en: "AASRA CHECK", ta: "ஆஸ்ரா சரிபார்ப்பு" },

  consentTitle: { hi: "शुरू करने से पहले", en: "Before we start", ta: "தொடங்கும் முன்" },
  consentKeep: {
    hi: "आसरा आपके जवाब अपने सर्वर पर कभी सेव नहीं करती। आपकी आवाज़ और पासबुक की फ़ोटो सिर्फ़ पढ़ने के लिए एक बार आवाज़ सेवा को जाती है। ऊपर 'सब मिटाएँ' दबाते ही स्क्रीन साफ़ हो जाती है।",
    en: "Aasra never saves your answers on its server. Your voice and the passbook photo go once to the speech service to be read. 'Erase everything' at the top clears the screen.",
    ta: "ஆஸ்ரா உங்கள் பதில்களை சர்வரில் ஒருபோதும் சேமிப்பதில்லை. உங்கள் குரலும் பாஸ்புக் புகைப்படமும் படிக்க மட்டும் ஒரு முறை பேச்சு சேவைக்குச் செல்லும். மேலே 'அனைத்தையும் அழி' அழுத்தினால் திரை சுத்தமாகும்.",
  },
  consentNoAadhaar: {
    hi: "आसरा आधार नंबर कभी नहीं पूछेगी। फ़ॉर्म पर वह वैकल्पिक है।",
    en: "Aasra never asks for an Aadhaar number. It is optional on the form.",
    ta: "ஆஸ்ரா ஆதார் எண்ணை ஒருபோதும் கேட்காது. படிவத்தில் அது விருப்பத்தேர்வு.",
  },
  consentOk: { hi: "ठीक है, शुरू करें", en: "Okay, start", ta: "சரி, தொடங்கு" },
  consentCancel: { hi: "अभी नहीं", en: "Not now", ta: "இப்போது வேண்டாம்" },

  micDenied: { hi: "माइक की इजाज़त नहीं मिली। नीचे लिखकर भी बता सकते हैं।", en: "Microphone permission was not given. You can type your answer below.", ta: "மைக் அனுமதி கிடைக்கவில்லை. கீழே எழுதியும் சொல்லலாம்." },
  noMic: { hi: "इस ब्राउज़र में बोली पहचान नहीं है। नीचे लिखकर बताइए।", en: "This browser cannot recognise speech. Please type your answer below.", ta: "இந்த உலாவியில் பேச்சு அறிதல் இல்லை. கீழே எழுதுங்கள்." },
  notHeard: { hi: "कुछ सुनाई नहीं दिया। फिर से बोलिए, या लिखकर बताइए।", en: "I didn't hear anything. Please speak again, or type.", ta: "எதுவும் கேட்கவில்லை. மீண்டும் பேசுங்கள், அல்லது எழுதுங்கள்." },
  serviceDown: { hi: "आवाज़ सेवा ने जवाब नहीं दिया। फिर से बोलिए, या लिखकर बताइए।", en: "The speech service did not answer. Please try again, or type.", ta: "பேச்சு சேவை பதில் தரவில்லை. மீண்டும் முயலுங்கள், அல்லது எழுதுங்கள்." },
  tooLong: { hi: "जवाब बहुत लंबा था। 30 सेकंड से छोटा बोलिए।", en: "That answer was too long. Please keep it under 30 seconds.", ta: "பதில் மிக நீளம். 30 வினாடிக்குள் சொல்லுங்கள்." },
  // The questions and the verdict run on the phone; only hearing the voice needs the internet.
  offline: {
    hi: "अभी इंटरनेट नहीं है। आप नीचे लिखकर जवाब दे सकते हैं, बातचीत रुकेगी नहीं।",
    en: "No internet right now. You can type your answer below, and we carry on.",
    ta: "இப்போது இணையம் இல்லை. கீழே எழுதிப் பதில் சொல்லலாம், உரையாடல் தொடரும்.",
  },
  photoOffline: {
    hi: "इंटरनेट नहीं है, इसलिए अभी फ़ोटो पढ़ी नहीं जा सकती। सिग्नल आने पर फिर भेजिए, या इसके बिना आगे बढ़िए।",
    en: "No internet, so the photo cannot be read right now. Send it again when there is signal, or carry on without it.",
    ta: "இணையம் இல்லை, அதனால் இப்போது புகைப்படத்தைப் படிக்க முடியாது. சிக்னல் வந்ததும் மீண்டும் அனுப்புங்கள், அல்லது அது இல்லாமலே தொடருங்கள்.",
  },
  resumed: {
    hi: "आपके जवाब यहीं हैं, कुछ नहीं खोया। पिछले सवाल से आगे बढ़ते हैं।",
    en: "Your answers are still here, nothing was lost. We carry on from the last question.",
    ta: "உங்கள் பதில்கள் இங்கேயே உள்ளன, எதுவும் போகவில்லை. கடைசிக் கேள்வியிலிருந்து தொடரலாம்.",
  },
  slowDown: { hi: "बहुत जल्दी-जल्दी कोशिश हुई। आधा मिनट रुककर बोलिए।", en: "Too many tries at once. Wait half a minute and speak again.", ta: "அதிக முயற்சிகள். அரை நிமிடம் காத்திருந்து பேசுங்கள்." },
  photoTooBig: { hi: "फ़ोटो बहुत बड़ी है। थोड़ा दूर से फिर लीजिए।", en: "The photo is too large. Take it again from a little further away.", ta: "புகைப்படம் மிகப் பெரியது. சற்றுத் தள்ளி மீண்டும் எடுங்கள்." },
  photoUnreadable: {
    hi: "यह पन्ना पढ़ा नहीं गया। सबसे नई एंट्री वाला पन्ना, अच्छी रोशनी में, सीधा रखकर लीजिए।",
    en: "I couldn't read this page. Photograph the page with the latest entries, flat, in good light.",
    ta: "இந்தப் பக்கத்தைப் படிக்க முடியவில்லை. சமீபத்திய பதிவுகள் உள்ள பக்கத்தை, நல்ல வெளிச்சத்தில், நேராக வைத்து எடுங்கள்.",
  },
  visionOff: {
    hi: "इस सर्वर पर फ़ोटो पढ़ने की सेवा चालू नहीं है। उदाहरण वाली पासबुक लगाइए, या बोलिए 'पासबुक नहीं है'।",
    en: "Photo reading is not switched on for this server. Use the example passbook, or say 'no passbook'.",
    ta: "இந்த சர்வரில் புகைப்படம் படிக்கும் சேவை இயக்கத்தில் இல்லை. உதாரண பாஸ்புக்கைப் பயன்படுத்துங்கள், அல்லது 'பாஸ்புக் இல்லை' என்று சொல்லுங்கள்.",
  },
  noVoice: {
    hi: "आवाज़ नहीं चल पाई, इसलिए आसरा की हर बात यहाँ लिखी आ रही है। आवाज़ के लिए स्पीकर और ब्राउज़र की आवाज़ जाँचिए।",
    en: "The voice could not play, so everything Aasra says is written here. Check the speaker and the browser's sound for the voice.",
    ta: "குரல் ஒலிக்கவில்லை, அதனால் ஆஸ்ரா சொல்வது எல்லாம் இங்கே எழுத்தில் வருகிறது. குரலுக்கு ஸ்பீக்கரையும் உலாவி ஒலியையும் சரிபாருங்கள்.",
  },
  noVoiceLang: {
    hi: "इस ब्राउज़र में हिंदी की आवाज़ नहीं मिली, इसलिए आसरा की हर बात यहाँ लिखी आ रही है। Chrome या Edge में आवाज़ के साथ चलेगा।",
    en: "This browser has no English voice installed, so everything Aasra says is written here. Chrome or Edge will speak it aloud.",
    ta: "இந்த உலாவியில் தமிழ்க் குரல் இல்லை, அதனால் ஆஸ்ரா சொல்வது எல்லாம் இங்கே எழுத்தில் வருகிறது. Chrome அல்லது Edge-இல் குரலுடன் ஓடும்.",
  },
  pdfFailed: { hi: "फ़ॉर्म तैयार नहीं हो पाया। फिर से दबाइए।", en: "The form could not be prepared. Please tap again.", ta: "படிவம் தயாராகவில்லை. மீண்டும் அழுத்துங்கள்." },

  demoPlaying: { hi: "उदाहरण चल रहा है", en: "Example playing", ta: "உதாரணம் ஓடுகிறது" },
  demoPause: { hi: "रोकें", en: "Pause", ta: "இடைநிறுத்து" },
  demoResume: { hi: "चलाएँ", en: "Resume", ta: "தொடர்" },
  demoFast: { hi: "तेज़ चलाएँ", en: "Fast forward", ta: "வேகமாக" },
  demoStop: { hi: "उदाहरण बंद करें", en: "Stop the example", ta: "உதாரணத்தை நிறுத்து" },
  demoOver: { hi: "उदाहरण पूरा हुआ। अब आप खुद बोलकर आज़माइए।", en: "That's the example. Now try it yourself.", ta: "உதாரணம் முடிந்தது. இப்போது நீங்களே பேசி முயலுங்கள்." },
  langLocked: { hi: "उदाहरण के दौरान भाषा नहीं बदलती", en: "Language is fixed during an example", ta: "உதாரணத்தின் போது மொழி மாறாது" },

  heroPassbookTitle: {
    hi: "बीमा पहले से पासबुक में है।",
    en: "The insurance is already in the passbook.",
    ta: "காப்பீடு ஏற்கனவே பாஸ்புக்கில் உள்ளது.",
  },
  heroPassbookNote: { hi: "= ₹4 लाख तक का बीमा", en: "= up to ₹4 lakh of cover", ta: "= ₹4 லட்சம் வரை காப்பீடு" },
  heroPassbookFine: { hi: "उदाहरण पासबुक", en: "Example passbook", ta: "உதாரண பாஸ்புக்" },

  briefEyebrow: { hi: "बैंक जाने से पहले", en: "Before you go to the bank", ta: "வங்கிக்குப் போகும் முன்" },
  briefTitle: { hi: "एक मिनट का सार", en: "Your one-minute brief", ta: "ஒரு நிமிடச் சுருக்கம்" },
  briefListen: { hi: "सुनिए", en: "Listen", ta: "கேளுங்கள்" },
  briefListenAgain: { hi: "फिर से सुनिए", en: "Listen again", ta: "மீண்டும் கேளுங்கள்" },
  briefStop: { hi: "रोकिए", en: "Stop", ta: "நிறுத்து" },
  briefWhere: { hi: "कहाँ जाना है", en: "Where to go", ta: "எங்கே போக வேண்டும்" },
  briefClaim: { hi: "किसका दावा", en: "Whose claim", ta: "யாருடைய கோரிக்கை" },
  briefPremium: { hi: "पासबुक में प्रीमियम", en: "Premium in the passbook", ta: "பாஸ்புக்கில் பிரீமியம்" },
  briefBag: { hi: "बैग में", en: "In your bag", ta: "பையில்" },
  briefNotNeeded: { hi: "यह नहीं चाहिए", en: "You don't need", ta: "இது தேவையில்லை" },
  briefMissing: { hi: "जो अभी नहीं है", en: "Not ready yet", ta: "இன்னும் இல்லாதது" },
  briefLate: { hi: "देर हो गई है?", en: "Running late?", ta: "தாமதமா?" },
  briefNominee: { hi: "नॉमिनी", en: "Nominee", ta: "நாமினி" },
  briefAlsoAsk: { hi: "यह भी पूछिए", en: "Also ask about", ta: "இதையும் கேளுங்கள்" },
  briefIfRefused: { hi: "मना करें या जवाब न दें", en: "If they say no, or don't answer", ta: "மறுத்தால், அல்லது பதில் இல்லையென்றால்" },
  briefCounter: { hi: "काउंटर पर कहिए", en: "Say at the counter", ta: "கவுண்டரில் சொல்லுங்கள்" },
  briefShowCounter: { hi: "काउंटर पर दिखाइए", en: "Show at the counter", ta: "கவுண்டரில் காட்டுங்கள்" },
  briefShowFootnote: { hi: "फ़ुटनोट दिखाइए", en: "Show the footnote", ta: "அடிக்குறிப்பைக் காட்டு" },
  briefPacked: { hi: "रखते जाइए, निशान लगाते जाइए", en: "Tick each one as you pack it", ta: "வைக்கும்போதே குறியிடுங்கள்" },
  briefCounterHint: {
    hi: "फ़ोन बैंक वाले की तरफ़ घुमाइए, या ख़ुद पढ़कर बोलिए।",
    en: "Turn the phone towards the bank officer, or read it out yourself.",
    ta: "தொலைபேசியை வங்கி அலுவலர் பக்கம் திருப்புங்கள், அல்லது நீங்களே படித்துச் சொல்லுங்கள்.",
  },
  branchWord: { hi: "शाखा", en: "branch", ta: "கிளை" },
  close: { hi: "बंद करें", en: "Close", ta: "மூடு" },
  upTo: { hi: "तक", en: "up to", ta: "வரை" },
  accountEnds: { hi: "खाता …", en: "Account …", ta: "கணக்கு …" },
  footnoteLabel: { hi: "बैंक में यह लाइन दिखाइए", en: "Show this line at the bank", ta: "வங்கியில் இந்த வரியைக் காட்டுங்கள்" },
  footnoteNote: {
    hi: "फ़ॉर्म का फ़ुटनोट {ref}: सांप काटने या पेड़ से गिरने पर अस्पताल का रिकॉर्ड, FIR और पोस्टमार्टम की जगह।",
    en: "Form footnote {ref}: for snakebite or a fall from a tree, a hospital record in place of the FIR and post-mortem.",
    ta: "படிவ அடிக்குறிப்பு {ref}: பாம்புக் கடி அல்லது மரத்திலிருந்து விழுதலுக்கு, FIR, பிரேத பரிசோதனைக்குப் பதிலாக மருத்துவமனைப் பதிவு.",
  },

  engine: { hi: "बोली पहचान", en: "Speech recognition", ta: "பேச்சு அறிதல்" },
  engineBrowser: { hi: "ब्राउज़र", en: "browser", ta: "உலாவி" },
  engineTyped: { hi: "सिर्फ़ लिखकर", en: "typing only", ta: "எழுத்து மட்டும்" },
  engineDemo: { hi: "उदाहरण (कोई माइक नहीं)", en: "example (no microphone)", ta: "உதாரணம் (மைக் இல்லை)" },

  // ---- Voice only: for someone who cannot see the screen well ----
  voOffer: { hi: "स्क्रीन ठीक से नहीं दिखती? सिर्फ़ आवाज़ से चलाइए", en: "Can't see the screen well? Use voice only", ta: "திரை சரியாகத் தெரியவில்லையா? குரல் மட்டும் பயன்படுத்துங்கள்" },
  voOfferSub: {
    hi: "एक बड़ा बटन। हर बात बोलकर बताई जाती है। बीप के बाद जवाब दीजिए।",
    en: "One big button. Everything is spoken. Answer after the beep.",
    ta: "ஒரு பெரிய பொத்தான். எல்லாம் பேசிச் சொல்லப்படும். பீப் ஒலிக்குப் பிறகு பதில் சொல்லுங்கள்.",
  },
  voStart: { hi: "आसरा से बात करने के लिए स्क्रीन पर कहीं भी छूइए", en: "Touch anywhere on the screen to talk to Aasra", ta: "ஆஸ்ராவுடன் பேச, திரையில் எங்கு வேண்டுமானாலும் தொடுங்கள்" },
  voScreen: { hi: "सामान्य स्क्रीन पर जाइए", en: "Use the normal screen", ta: "சாதாரணத் திரைக்குச் செல்லுங்கள்" },
  voSwitch: { hi: "सिर्फ़ आवाज़", en: "Voice only", ta: "குரல் மட்டும்" },
  voIntro: {
    hi: "बीप की आवाज़ के बाद बोलिए। बीच में कभी भी मदद कह सकते हैं।",
    en: "Speak after the beep. You can say help at any time.",
    ta: "பீப் ஒலிக்குப் பிறகு பேசுங்கள். எப்போது வேண்டுமானாலும் உதவி என்று சொல்லலாம்.",
  },
  voPassbook: {
    hi: "पासबुक की फ़ोटो के लिए किसी भरोसेमंद व्यक्ति की मदद ले सकते हैं। फ़ोटो वाला बटन बड़े बटन के ठीक ऊपर है। पासबुक न हो, तो बोलिए: पासबुक नहीं है।",
    en: "Someone you trust can help take the passbook photo. The photo button is just above the big button. If there is no passbook, say: no passbook.",
    ta: "பாஸ்புக் புகைப்படம் எடுக்க நம்பிக்கையான ஒருவரின் உதவியைப் பெறலாம். புகைப்படப் பொத்தான் பெரிய பொத்தானுக்குச் சற்று மேலே உள்ளது. பாஸ்புக் இல்லையென்றால், பாஸ்புக் இல்லை என்று சொல்லுங்கள்.",
  },
  voDone: {
    hi: "अब बड़ा बटन दबाकर कह सकते हैं: बैंक में क्या बोलूँ, पढ़कर सुनाइए, या फ़ॉर्म सेव कीजिए। यही बटन बड़े बटन के ऊपर भी हैं।",
    en: "Now press the big button and say: what do I say at the bank, read it back, or save the form. The same buttons are just above the big button.",
    ta: "இப்போது பெரிய பொத்தானை அழுத்திச் சொல்லலாம்: வங்கியில் என்ன சொல்ல வேண்டும், படித்துக் காட்டுங்கள், அல்லது படிவத்தைச் சேமியுங்கள். இதே பொத்தான்கள் பெரிய பொத்தானுக்கு மேலேயும் உள்ளன.",
  },
  voConsentGo: { hi: "शुरू करने के लिए नीचे वाला बड़ा बटन दबाइए।", en: "To start, press the big button at the bottom.", ta: "தொடங்க, கீழே உள்ள பெரிய பொத்தானை அழுத்துங்கள்." },
  voTapToTalk: { hi: "बोलने के लिए बड़ा बटन दबाइए।", en: "Press the big button to speak.", ta: "பேச, பெரிய பொத்தானை அழுத்துங்கள்." },
  // Nothing heard. Google conversation design ("Errors", no input): assume the user did not hear the
  // question, don't say "I didn't hear you", and stop after a few tries in a row. It suggests a shorter
  // rephrasing; Aasra says the question as it was, since there is no short form of each one yet.
  voNotHeardAgain: {
    hi: "सवाल फिर से सुनिए।",
    en: "Here is the question again.",
    ta: "கேள்வியை மீண்டும் கேளுங்கள்.",
  },
  voWaiting: {
    hi: "मैं रुकी हूँ। जब तैयार हों, बड़ा बटन दबाकर बोलिए।",
    en: "I'll wait. When you're ready, press the big button and speak.",
    ta: "நான் காத்திருக்கிறேன். தயாரானதும், பெரிய பொத்தானை அழுத்திப் பேசுங்கள்.",
  },
  // The microphone cannot be used at all: pressing the big button again would fail the same way.
  voToTyping: {
    hi: "मैंने सामान्य स्क्रीन खोल दी है, उसमें लिखने का खाना है। कोई भरोसेमंद व्यक्ति वहाँ आपके जवाब लिख सकता है, या स्क्रीन रीडर उसे पढ़कर सुना सकता है।",
    en: "I have opened the normal screen, with a box to type in. Someone you trust can type your answers there, or a screen reader can read it to you.",
    ta: "சாதாரணத் திரையைத் திறந்துள்ளேன், அதில் எழுதும் பெட்டி உள்ளது. நம்பிக்கையான ஒருவர் அங்கே உங்கள் பதில்களை எழுதலாம், அல்லது திரை வாசிப்பான் அதைப் படித்துக் காட்டும்.",
  },
  serviceDownVo: {
    hi: "आवाज़ सेवा ने जवाब नहीं दिया।",
    en: "The speech service did not answer.",
    ta: "பேச்சு சேவை பதில் தரவில்லை.",
  },
  voTalkIdle: { hi: "बोलने के लिए दबाइए", en: "Press to speak", ta: "பேச அழுத்துங்கள்" },
  voHeard: { hi: "आपने कहा", en: "You said", ta: "நீங்கள் சொன்னது" },
  voSayReadBack: { hi: "पढ़कर सुनाइए", en: "Read it back", ta: "படித்துக் காட்டுங்கள்" },
  voSayHelp: { hi: "मदद", en: "Help", ta: "உதவி" },
  voSayBrief: { hi: "बैंक में क्या बोलूँ?", en: "What do I say at the bank?", ta: "வங்கியில் என்ன சொல்ல வேண்டும்?" },
  voSaySave: { hi: "फ़ॉर्म सेव कीजिए", en: "Save the form", ta: "படிவத்தைச் சேமியுங்கள்" },
} satisfies Record<string, T | Record<Lang, string[]>>;

/** "From hello to the form: 9 answers, all spoken · 3 min 40 s", under a finished live conversation. */
export function tallyLine(lang: Lang, spoken: number, typed: number, tapped: number, ms: number): string {
  const secs = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  const n = spoken + typed + tapped;
  const time = {
    hi: m ? `${m} मिनट ${s} सेकंड` : `${s} सेकंड`,
    en: m ? `${m} min ${s} s` : `${s} s`,
    ta: m ? `${m} நிமிடம் ${s} வினாடி` : `${s} வினாடி`,
  }[lang];
  let answers: string;
  if (n === spoken) {
    answers = { hi: `${n} जवाब, सब बोलकर`, en: `${n} ${n === 1 ? "answer" : "answers"}, all spoken`, ta: `${n} பதில்கள், அனைத்தும் பேச்சில்` }[lang];
  } else {
    const parts = [
      { hi: `${spoken} जवाब बोलकर`, en: `${spoken} spoken`, ta: `${spoken} பேச்சில்` }[lang],
      typed ? { hi: `${typed} लिखकर`, en: `${typed} typed`, ta: `${typed} தட்டச்சில்` }[lang] : "",
      tapped ? { hi: `${tapped} बटन दबाकर`, en: `${tapped} tapped`, ta: `${tapped} பொத்தானில்` }[lang] : "",
    ];
    answers = parts.filter(Boolean).join(", ");
  }
  const lead = { hi: "बातचीत से फ़ॉर्म तक", en: "From hello to the form", ta: "பேச்சிலிருந்து படிவம் வரை" }[lang];
  return `${lead}: ${answers} · ${time}`;
}

export function ui(lang: Lang, key: Exclude<keyof typeof UI, "stages">): string {
  return (UI[key] as T)[lang];
}

export const LANG_NAME: Record<Lang, string> = { hi: "हिंदी", en: "English", ta: "தமிழ்" };

export const SCHEME_UI: Record<Scheme, T> = {
  PMSBY: { hi: "सुरक्षा बीमा", en: "Suraksha Bima", ta: "சுரக்ஷா பீமா" },
  PMJJBY: { hi: "जीवन ज्योति", en: "Jeevan Jyoti", ta: "ஜீவன் ஜோதி" },
};

export const SCHEME_KIND: Record<Scheme, T> = {
  PMSBY: { hi: "दुर्घटना", en: "accident", ta: "விபத்து" },
  PMJJBY: { hi: "किसी भी कारण", en: "any cause", ta: "எந்தக் காரணமும்" },
};

export const VERDICT_UI: Record<Verdict, T> = {
  eligible: { hi: "बीमा चालू मिला", en: "Cover found active", ta: "காப்பீடு செயலில் உள்ளது" },
  check_with_bank: { hi: "बैंक से पक्का करें", en: "Confirm with the bank", ta: "வங்கியில் உறுதிசெய்யுங்கள்" },
  need_info: { hi: "बैंक जाँच सकता है", en: "The bank can check", ta: "வங்கி சரிபார்க்கலாம்" },
  unlikely: { hi: "प्रीमियम नहीं मिला", en: "No premium found", ta: "பிரீமியம் காணப்படவில்லை" },
  not_payable: { hi: "इस मामले में नहीं देता", en: "Does not pay in this case", ta: "இந்த நிலையில் வழங்காது" },
  premium_missed: { hi: "प्रीमियम नहीं कटा: बैंक से पूछिए", en: "Premium not taken: ask the bank", ta: "பிரீமியம் கழிக்கப்படவில்லை: வங்கியிடம் கேளுங்கள்" },
};

/** The stamp's one-line instruction, by overall headline. */
export const STAMP_LINE: Record<Headline, T> = {
  go_to_bank: { hi: "बैंक जाइए", en: "GO TO THE BANK", ta: "வங்கிக்குச் செல்லுங்கள்" },
  ask_bank_first: { hi: "पहले बैंक से पूछिए", en: "ASK THE BANK FIRST", ta: "முதலில் வங்கியில் கேளுங்கள்" },
  ask_in_writing: { hi: "बैंक से लिखित में पूछिए", en: "ASK THE BANK IN WRITING", ta: "வங்கியிடம் எழுத்துமூலம் கேளுங்கள்" },
  do_not_travel: { hi: "चक्कर मत लगाइए", en: "DON'T MAKE THE TRIP", ta: "வீண் பயணம் வேண்டாம்" },
  keep_talking: { hi: "बैंक जाँच करेगा", en: "THE BANK WILL CHECK", ta: "வங்கி சரிபார்க்கும்" },
};

export const ROUTE_UI: Record<DocRoute["id"], T> = {
  hospital_record: {
    hi: "सांप के काटने या पेड़ से गिरने पर अस्पताल का रिकॉर्ड काफ़ी है। FIR और पोस्टमार्टम नहीं चाहिए। यह फ़ॉर्म में ही लिखा है।",
    en: "For snakebite or a fall from a tree, the hospital record is enough. No FIR or post-mortem needed. The form itself says so.",
    ta: "பாம்புக் கடி அல்லது மரத்திலிருந்து விழுந்தால் மருத்துவமனைப் பதிவு போதும். FIR, பிரேத பரிசோதனை தேவையில்லை. படிவத்திலேயே இது உள்ளது.",
  },
  proof_fir_pm: {
    hi: "दुर्घटना में: मृत्यु का एक प्रमाण, FIR और पोस्टमार्टम रिपोर्ट। या इन तीनों की जगह मजिस्ट्रेट का प्रमाण पत्र।",
    en: "For an accident: one proof of death, the FIR and the post-mortem report. Or a magistrate's certificate instead of all three.",
    ta: "விபத்தில்: இறப்புக்கு ஒரு சான்று, FIR, பிரேத பரிசோதனை அறிக்கை. அல்லது மூன்றுக்கும் பதிலாக நீதிபதி சான்றிதழ்.",
  },
  magistrate: {
    hi: "मजिस्ट्रेट का प्रमाण पत्र बाकी तीनों कागज़ों की जगह चल जाता है।",
    en: "A magistrate's certificate replaces the other three papers.",
    ta: "நீதிபதி சான்றிதழ் மற்ற மூன்று ஆவணங்களுக்கும் பதிலாகச் செல்லும்.",
  },
  proof_only: {
    hi: "जीवन ज्योति में मृत्यु का कोई एक प्रमाण काफ़ी है।",
    en: "For Jeevan Jyoti, any one proof of death is enough.",
    ta: "ஜீவன் ஜோதிக்கு இறப்புக்கான ஏதேனும் ஒரு சான்று போதும்.",
  },
};
