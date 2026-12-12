/**
 * Everything Aasra says, in Hindi, English and Tamil.
 *
 * Tone rules: one question at a time, short sentences (they are spoken aloud), respectful forms
 * ("आप", "जी"), no bureaucratic words where a plain one exists, and never a promise the rules do not
 * back. Tamil copy should be reviewed by a native speaker before production use.
 */
import type { Lang } from "./types";

type Vars = Record<string, string | number>;
type Entry = Record<Lang, string>;

export const COPY = {
  greet: {
    hi: "नमस्ते, मैं आसरा हूँ। आपके परिवार के साथ जो हुआ, उसका मुझे बहुत दुख है। मैं बीमा के दावे का फ़ॉर्म भरने में मदद करूँगी। आपको लिखना नहीं है, बस बोलना है। जो हुआ, अपने शब्दों में एक बार में बता दीजिए: किसका देहांत हुआ, उनका नाम, कब और कैसे। जो छूट जाएगा, वह मैं पूछ लूँगी।",
    en: "Hello, I am Aasra. I am so sorry for your loss. I will help you fill the insurance claim form. You don't need to write anything, just speak. Tell me what happened, in your own words, all at once: who passed away, their name, when and how. I'll ask about anything that's missing.",
    ta: "வணக்கம், நான் ஆஸ்ரா. உங்கள் குடும்பத்தில் நடந்ததற்கு மிகவும் வருந்துகிறேன். காப்பீட்டு கோரிக்கை படிவத்தை நிரப்ப நான் உதவுவேன். நீங்கள் எழுத வேண்டாம், பேசினால் போதும். என்ன நடந்தது என்று உங்கள் வார்த்தைகளில் ஒரே முறையில் சொல்லுங்கள்: யார் இறந்தார், அவர் பெயர், எப்போது, எப்படி. விடுபட்டதை நான் கேட்டுக்கொள்கிறேன்.",
  },
  greetHint: {
    hi: "आप एक साथ भी बता सकते हैं: रिश्ता, नाम, तारीख़ और क्या हुआ।",
    en: "You can say it all at once: relation, name, date and what happened.",
    ta: "எல்லாவற்றையும் ஒரே நேரத்தில் சொல்லலாம்: உறவு, பெயர், தேதி, என்ன நடந்தது.",
  },
  ask_name: {
    hi: "उनका पूरा नाम क्या था? जैसा पासबुक में लिखा है।",
    en: "What was their full name, as written in the passbook?",
    ta: "அவருடைய முழுப் பெயர் என்ன? பாஸ்புக்கில் உள்ளபடி சொல்லுங்கள்.",
  },
  ask_deathDate: {
    hi: "{n} का देहांत किस तारीख़ को हुआ?",
    en: "On what date did {n} pass away?",
    ta: "{n} எந்த தேதியில் இறந்தார்?",
  },
  ask_cause: {
    hi: "यह कैसे हुआ? कोई दुर्घटना हुई थी, या बीमारी से?",
    en: "How did it happen? Was it an accident, or an illness?",
    ta: "இது எப்படி நடந்தது? விபத்தா, அல்லது உடல்நலக் குறைவா?",
  },
  ask_age: {
    hi: "उस समय {n} की उम्र कितनी थी? अंदाज़ा भी चलेगा।",
    en: "How old was {n}? An estimate is fine.",
    ta: "அப்போது {n} அவர்களுக்கு வயது என்ன? தோராயமாகச் சொன்னாலும் போதும்.",
  },
  ask_passbook: {
    hi: "अब {n} की बैंक पासबुक का वह पन्ना दिखाइए जिसमें मई और जून की एंट्री हों। मैं देखूँगी कि बीमा का प्रीमियम कटा था या नहीं। पासबुक न हो तो बोलिए, पासबुक नहीं है।",
    en: "Now please show me the page of {n}'s bank passbook with the May and June entries. I will check whether the insurance premium was paid. If you don't have it, just say so.",
    ta: "இப்போது {n} அவர்களின் வங்கி பாஸ்புக்கில் மே, ஜூன் பதிவுகள் உள்ள பக்கத்தைக் காட்டுங்கள். காப்பீட்டு பிரீமியம் கட்டப்பட்டதா என்று பார்க்கிறேன். பாஸ்புக் இல்லையென்றால் சொல்லுங்கள்.",
  },
  ask_accidentWhen: {
    hi: "दुर्घटना किस दिन और लगभग किस समय हुई थी? अगर देहांत वाले दिन ही हुई थी, तो बोलिए उसी दिन, और समय।",
    en: "On what day, and around what time, did the accident happen? If it was the same day they passed away, say 'same day' and the time.",
    ta: "விபத்து எந்த நாளில், சுமார் எத்தனை மணிக்கு நடந்தது? இறந்த அதே நாள் என்றால், 'அதே நாள்' என்றும் நேரத்தையும் சொல்லுங்கள்.",
  },
  ask_accidentPlace: {
    hi: "दुर्घटना कहाँ हुई थी? जगह का नाम बताइए, जैसे चौक, सड़क या गाँव।",
    en: "Where did the accident happen? Name the place, like a crossing, road or village.",
    ta: "விபத்து எங்கே நடந்தது? இடத்தின் பெயரைச் சொல்லுங்கள், சந்திப்பு, சாலை அல்லது ஊர்.",
  },
  ask_address: {
    hi: "उनका पता बताइए: गाँव या शहर, ज़िला, राज्य, और पिन कोड।",
    en: "Please tell me their address: village or town, district, state, and PIN code.",
    ta: "அவருடைய முகவரியைச் சொல்லுங்கள்: ஊர், மாவட்டம், மாநிலம், பின் கோடு.",
  },
  ask_pin: {
    hi: "पिन कोड क्या है? छह अंक, एक-एक करके।",
    en: "What is the PIN code? Six digits, one at a time.",
    ta: "பின் கோடு என்ன? ஆறு எண்கள், ஒவ்வொன்றாக.",
  },
  ask_deceasedAccount: {
    hi: "{n} का बैंक खाता नंबर बोलिए, एक-एक अंक करके, धीरे-धीरे।",
    en: "Please say {n}'s bank account number, one digit at a time, slowly.",
    ta: "{n} அவர்களின் வங்கிக் கணக்கு எண்ணை ஒவ்வொரு எண்ணாக, மெதுவாகச் சொல்லுங்கள்.",
  },
  confirm_digits: {
    hi: "मैंने सुना: {spoken}। क्या यह सही है?",
    en: "I heard: {spoken}. Is that correct?",
    ta: "நான் கேட்டது: {spoken}. இது சரியா?",
  },
  ask_claimantRole: {
    hi: "क्या बैंक में आप ही उनके नॉमिनी हैं? अगर नॉमिनी कोई बच्चा है, या कोई नॉमिनी नहीं था, तो वह बताइए। पता न हो तो भी कोई बात नहीं।",
    en: "Are you the nominee on their bank account? If the nominee is a child, or there was no nominee, tell me that. It's fine if you don't know.",
    ta: "வங்கியில் நீங்கள் தான் நாமினியா? நாமினி குழந்தை என்றாலோ, நாமினி யாரும் இல்லை என்றாலோ சொல்லுங்கள். தெரியாவிட்டாலும் பரவாயில்லை.",
  },
  ask_minorNominee: {
    hi: "नाबालिग नॉमिनी का नाम और उम्र बताइए। फ़ॉर्म पर आप उनके संरक्षक के रूप में भरेंगे।",
    en: "Please tell me the minor nominee's name and age. You will sign as their guardian (appointee).",
    ta: "மைனர் நாமினியின் பெயரையும் வயதையும் சொல்லுங்கள். நீங்கள் அவர்களின் பாதுகாவலராக கையெழுத்திடுவீர்கள்.",
  },
  ask_claimantName: {
    hi: "अब आपके बारे में। आपका पूरा नाम क्या है?",
    en: "Now about you. What is your full name?",
    ta: "இப்போது உங்களைப் பற்றி. உங்கள் முழுப் பெயர் என்ன?",
  },
  ask_claimantAge: {
    hi: "आपकी उम्र कितनी है?",
    en: "How old are you?",
    ta: "உங்கள் வயது என்ன?",
  },
  ask_mobile: {
    hi: "आपका मोबाइल नंबर बोलिए, ताकि बैंक आपसे संपर्क कर सके।",
    en: "Please say your mobile number, so the bank can reach you.",
    ta: "வங்கி உங்களைத் தொடர்புகொள்ள உங்கள் மொபைல் எண்ணைச் சொல்லுங்கள்.",
  },
  ask_payeeAccount: {
    hi: "दावे का पैसा किस खाते में आए? अपना खाता नंबर एक-एक अंक करके बोलिए।",
    en: "Which account should the claim money go to? Please say your account number, one digit at a time.",
    ta: "கோரிக்கைப் பணம் எந்தக் கணக்கில் வர வேண்டும்? உங்கள் கணக்கு எண்ணை ஒவ்வொரு எண்ணாகச் சொல்லுங்கள்.",
  },
  ask_payeeAccount_same: {
    hi: "दावे का पैसा किस खाते में आए? अगर आपका खाता भी {where} में है, तो बस इतना बोलिए, और अपना खाता नंबर एक-एक अंक करके।",
    en: "Which account should the claim money go to? If yours is also at {where}, just say so, with your account number one digit at a time.",
    ta: "கோரிக்கைப் பணம் எந்தக் கணக்கில் வர வேண்டும்? உங்கள் கணக்கும் அதே கிளையில் ({where}) இருந்தால் அதைச் சொல்லி, உங்கள் கணக்கு எண்ணை ஒவ்வொரு எண்ணாகச் சொல்லுங்கள்.",
  },
  ask_payee_digits: {
    hi: "ठीक है। अब अपना खाता नंबर एक-एक अंक करके बोलिए।",
    en: "Alright. Now please say your account number, one digit at a time.",
    ta: "சரி. இப்போது உங்கள் கணக்கு எண்ணை ஒவ்வொரு எண்ணாகச் சொல்லுங்கள்.",
  },
  branch_of: { hi: "{bank} की {branch} शाखा", en: "{bank}, {branch} branch", ta: "{bank} {branch} கிளை" },
  ask_payeeBank: {
    hi: "यह खाता किस बैंक में है?",
    en: "Which bank is this account with?",
    ta: "இந்தக் கணக்கு எந்த வங்கியில் உள்ளது?",
  },
  ask_payeeIfsc: {
    hi: "उस खाते का IFSC कोड बताइए। यह पासबुक के पहले पन्ने पर लिखा होता है, अक्षर एक-एक करके बोलिए। न पता हो तो बोलिए, पता नहीं।",
    en: "Please tell me the account's IFSC code. It's printed on the first page of the passbook. Say it letter by letter, or say you don't know.",
    ta: "அந்தக் கணக்கின் IFSC குறியீட்டைச் சொல்லுங்கள். பாஸ்புக்கின் முதல் பக்கத்தில் இருக்கும். எழுத்து எழுத்தாகச் சொல்லுங்கள், தெரியாவிட்டால் 'தெரியாது' என்று சொல்லுங்கள்.",
  },
  ask_kyc: {
    hi: "पहचान के लिए आपके पास कौन सा कार्ड है? आधार, वोटर कार्ड, या मनरेगा जॉब कार्ड?",
    en: "Which ID card do you have? Aadhaar, voter ID, or MGNREGA job card?",
    ta: "அடையாளத்துக்கு உங்களிடம் எந்த அட்டை உள்ளது? ஆதார், வாக்காளர் அட்டை, அல்லது நூறு நாள் வேலை அட்டை?",
  },
  ask_docs_hospital_record: {
    hi: "{cause} के मामले में FIR और पोस्टमार्टम ज़रूरी नहीं है। फ़ॉर्म के नियम के अनुसार अस्पताल का रिकॉर्ड काफ़ी है। क्या आपके पास अस्पताल का पर्चा या रिकॉर्ड है?",
    en: "For {cause}, the FIR and post-mortem are not required. Under the form's rule, a hospital record is enough. Do you have a hospital record or slip?",
    ta: "{cause} வழக்கில் FIR, பிரேத பரிசோதனை தேவையில்லை. படிவ விதிப்படி மருத்துவமனை பதிவு போதும். உங்களிடம் மருத்துவமனை சீட்டு அல்லது பதிவு உள்ளதா?",
  },
  ask_docs_proof_fir_pm: {
    hi: "दुर्घटना के दावे में तीन काग़ज़ लगते हैं: मृत्यु प्रमाण पत्र, FIR, और पोस्टमार्टम रिपोर्ट। इनमें से आपके पास क्या-क्या है?",
    en: "An accident claim needs three papers: the death certificate, the FIR, and the post-mortem report. Which of these do you have?",
    ta: "விபத்து கோரிக்கைக்கு மூன்று ஆவணங்கள் வேண்டும்: இறப்புச் சான்றிதழ், FIR, பிரேத பரிசோதனை அறிக்கை. இவற்றில் எவை உங்களிடம் உள்ளன?",
  },
  ask_docs_proof_only: {
    hi: "क्या मृत्यु प्रमाण पत्र बन गया है? या अस्पताल का कोई काग़ज़ है?",
    en: "Has the death certificate been issued? Or do you have any hospital paper?",
    ta: "இறப்புச் சான்றிதழ் கிடைத்துவிட்டதா? அல்லது மருத்துவமனை ஆவணம் ஏதாவது உள்ளதா?",
  },
  ask_docs_id: {
    hi: "और आपकी पहचान के लिए कौन सा कार्ड है, आधार, वोटर कार्ड या जॉब कार्ड, वह भी बता दीजिए।",
    en: "And tell me which ID card you have: Aadhaar, voter ID or job card.",
    ta: "உங்கள் அடையாளத்துக்கு எந்த அட்டை உள்ளது என்றும் சொல்லுங்கள்: ஆதார், வாக்காளர் அட்டை அல்லது வேலை அட்டை.",
  },
  ack: { hi: "जी।", en: "Okay.", ta: "சரி." },
  ack_soft: { hi: "समझ गई।", en: "I understand.", ta: "புரிந்தது." },
  recap: {
    hi: "समझ गई। मैंने लिख लिया है: {facts}।",
    en: "I understand. I have written down: {facts}.",
    ta: "புரிந்தது. குறித்துக்கொண்டேன்: {facts}.",
  },
  age_years: { hi: "{n} साल के", en: "{n} years old", ta: "{n} வயது" },
  confirmed: { hi: "धन्यवाद, लिख लिया।", en: "Thank you, noted.", ta: "நன்றி, குறித்துக்கொண்டேன்." },
  say_again: {
    hi: "माफ़ कीजिए। कृपया धीरे-धीरे दोबारा बोलिए।",
    en: "Sorry. Please say it again, slowly.",
    ta: "மன்னிக்கவும். தயவுசெய்து மெதுவாக மீண்டும் சொல்லுங்கள்.",
  },
  not_understood: {
    hi: "माफ़ कीजिए, मैं ठीक से समझ नहीं पाई।",
    en: "Sorry, I didn't quite catch that.",
    ta: "மன்னிக்கவும், எனக்குச் சரியாகப் புரியவில்லை.",
  },
  skip_ok: {
    hi: "कोई बात नहीं, इसे बैंक में भर लेंगे।",
    en: "That's alright, the bank can fill this in.",
    ta: "பரவாயில்லை, இதை வங்கியில் நிரப்பிக்கொள்ளலாம்.",
  },
  yes_no_hint: {
    hi: "हाँ या नहीं बोलिए।",
    en: "Please say yes or no.",
    ta: "ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  },
  no_passbook: {
    hi: "कोई बात नहीं। पासबुक के बिना मैं पक्का नहीं कह सकती कि बीमा चालू था, पर बैंक अपने रिकॉर्ड से देख लेगा। हम फ़ॉर्म तैयार कर लेते हैं, ताकि एक ही चक्कर में काम हो जाए।",
    en: "That's alright. Without the passbook I can't be sure the insurance was active, but the bank can check its records. Let's prepare the form so one visit is enough.",
    ta: "பரவாயில்லை. பாஸ்புக் இல்லாமல் காப்பீடு செயலில் இருந்ததா என்று உறுதியாகச் சொல்ல முடியாது, ஆனால் வங்கி தன் பதிவுகளில் பார்க்கும். ஒரே முறை சென்றால் போதும் என்பதற்காக படிவத்தைத் தயார் செய்வோம்.",
  },
  appointee_note: {
    hi: "ठीक है, तो आप संरक्षक के रूप में दावा करेंगे।",
    en: "Alright, you will claim as the guardian (appointee).",
    ta: "சரி, நீங்கள் பாதுகாவலராகக் கோருவீர்கள்.",
  },
  legal_heir_note: {
    hi: "समझ गई। तब आप क़ानूनी वारिस के रूप में दावा करेंगे, और एक वारिस प्रमाण पत्र या उत्तराधिकार प्रमाण पत्र लगेगा। मैं यह सूची में जोड़ रही हूँ।",
    en: "I understand. Then you will claim as a legal heir, and a legal heir or succession certificate is needed. I am adding it to your list.",
    ta: "புரிந்தது. அப்படியானால் நீங்கள் சட்டப்பூர்வ வாரிசாகக் கோருவீர்கள், வாரிசு அல்லது வாரிசுரிமைச் சான்றிதழ் தேவை. அதைப் பட்டியலில் சேர்க்கிறேன்.",
  },
  unknown_nominee_note: {
    hi: "कोई बात नहीं। बैंक के रिकॉर्ड में नॉमिनी का नाम होता है। मैं आपको नॉमिनी मानकर भर रही हूँ, बैंक मिलान कर लेगा।",
    en: "No problem. The bank's records show the nominee. I'll fill you in as the nominee and the bank will verify.",
    ta: "பரவாயில்லை. நாமினி பெயர் வங்கிப் பதிவில் இருக்கும். உங்களை நாமினியாக நிரப்புகிறேன், வங்கி சரிபார்க்கும்.",
  },
  done: {
    hi: "आपका फ़ॉर्म तैयार है। {forms} नीचे से डाउनलोड या प्रिंट कीजिए। बैंक जाते समय ये काग़ज़ साथ ले जाइए: {docs}। हस्ताक्षर बैंक में ही कीजिए। मुझे उम्मीद है यह आपके परिवार के काम आएगा।",
    en: "Your form is ready. {forms} Download or print it below. Take these papers to the bank: {docs}. Sign only at the bank. I hope this helps your family.",
    ta: "உங்கள் படிவம் தயார். {forms} கீழே பதிவிறக்கம் அல்லது அச்சிடுங்கள். வங்கிக்கு இந்த ஆவணங்களை எடுத்துச் செல்லுங்கள்: {docs}. வங்கியில் மட்டுமே கையெழுத்திடுங்கள். இது உங்கள் குடும்பத்துக்கு உதவும் என்று நம்புகிறேன்.",
  },
  late_note: {
    hi: "एक बात: फ़ॉर्म पर लिखा है 'जहाँ तक हो सके 30 दिन के अंदर'। यह सलाह है, आख़िरी तारीख़ नहीं। देर हो गई हो, तब भी दावा ज़रूर कीजिए।",
    en: "One thing: the form says 'preferably within 30 days'. That is advice, not a deadline. Please file even if it's late.",
    ta: "ஒன்று: படிவத்தில் 'முடிந்தவரை 30 நாட்களுக்குள்' என்று உள்ளது. இது அறிவுரை, கடைசி தேதி அல்ல. தாமதமானாலும் கோரிக்கை செய்யுங்கள்.",
  },

  // ---------------- verdicts ----------------
  v_found_debits: {
    hi: "{n} की पासबुक में {date} को {amounts} कटे हैं। यही बीमा का प्रीमियम है।",
    en: "{n}'s passbook shows {amounts} debited on {date}. That is the insurance premium.",
    ta: "{n} அவர்களின் பாஸ்புக்கில் {date} அன்று {amounts} கழிக்கப்பட்டுள்ளது. அதுதான் காப்பீட்டு பிரீமியம்.",
  },
  v_cover_window: {
    hi: "यानी {from} से {to} तक बीमा चालू था, और {event} इसी के अंदर आता है।",
    en: "So the cover ran from {from} to {to}, and {event} falls inside it.",
    ta: "அதாவது {from} முதல் {to} வரை காப்பீடு செயலில் இருந்தது, {event} அதற்குள் வருகிறது.",
  },
  v_go_branch: {
    hi: "{bank}, {branch} शाखा जाइए। उनका खाता वहीं है, और दावा उसी शाखा में जमा होता है।",
    en: "Go to {bank}, {branch} branch. The account is there, and the claim is submitted at that branch.",
    ta: "{bank}, {branch} கிளைக்குச் செல்லுங்கள். கணக்கு அங்கே உள்ளது, கோரிக்கையை அந்தக் கிளையிலேயே கொடுக்க வேண்டும்.",
  },
  v_go_bank: {
    hi: "{bank} की उसी शाखा में जाइए जहाँ उनका खाता है। दावा वहीं जमा होता है।",
    en: "Go to the {bank} branch where the account is. The claim is submitted there.",
    ta: "கணக்கு உள்ள {bank} கிளைக்குச் செல்லுங்கள். கோரிக்கையை அங்கேயே கொடுக்க வேண்டும்.",
  },
  v_rest: {
    hi: "पासबुक से खाता नंबर और पता मैंने फ़ॉर्म पर लिख दिया है। अब बस कुछ बातें बाकी हैं।",
    en: "I have written the account number and address from the passbook onto the form. Only a few things are left.",
    ta: "பாஸ்புக்கில் உள்ள கணக்கு எண்ணையும் முகவரியையும் படிவத்தில் எழுதிவிட்டேன். இன்னும் சில விஷயங்கள் மட்டுமே.",
  },
  v_rest_short: { hi: "अब बस कुछ बातें बाकी हैं।", en: "Only a few things are left.", ta: "இன்னும் சில விஷயங்கள் மட்டுமே." },
  v_amount_both: {
    hi: "{cause} की वजह से आपका {total} का हक़ बनता है: सुरक्षा बीमा के 2 लाख, और जीवन ज्योति बीमा के 2 लाख। चलिए, दोनों फ़ॉर्म एक साथ भरते हैं।",
    en: "Because this was {cause}, your family is entitled to {total}: 2 lakh from Suraksha Bima and 2 lakh from Jeevan Jyoti Bima. Let's fill both forms together.",
    ta: "{cause} என்பதால் உங்களுக்கு {total} உரிமை உண்டு: சுரக்ஷா பீமாவில் 2 லட்சம், ஜீவன் ஜோதி பீமாவில் 2 லட்சம். இரண்டு படிவங்களையும் சேர்ந்து நிரப்புவோம்.",
  },
  v_amount_pmjjby_only: {
    hi: "सुरक्षा बीमा सिर्फ़ दुर्घटना में मृत्यु पर मिलता है, इसलिए वह इस मामले में नहीं बनता। लेकिन जीवन ज्योति बीमा किसी भी कारण से मृत्यु पर 2 लाख देता है। चलिए, उसका फ़ॉर्म भरते हैं।",
    en: "Suraksha Bima pays only for accidental death, so it does not apply here. But Jeevan Jyoti Bima pays 2 lakh for death from any cause. Let's fill that form.",
    ta: "சுரக்ஷா பீமா விபத்து மரணத்துக்கு மட்டுமே, அதனால் இங்கு பொருந்தாது. ஆனால் ஜீவன் ஜோதி பீமா எந்தக் காரணத்தால் இறந்தாலும் 2 லட்சம் தரும். அந்தப் படிவத்தை நிரப்புவோம்.",
  },
  v_amount_single: {
    hi: "आपका {scheme} में {total} का हक़ बनता है। चलिए, फ़ॉर्म भरते हैं।",
    en: "Your family is entitled to {total} under {scheme}. Let's fill the form.",
    ta: "{scheme} கீழ் உங்களுக்கு {total} உரிமை உண்டு. படிவத்தை நிரப்புவோம்.",
  },
  v_other_not: {
    hi: "{scheme} इस मामले में नहीं बनता: {why}",
    en: "{scheme} does not apply here: {why}",
    ta: "{scheme} இங்கு பொருந்தாது: {why}",
  },
  v_check_bank: {
    hi: "पासबुक से पक्का नहीं हो रहा कि {scheme} का प्रीमियम कटा था। फ़ॉर्म तैयार कर लेते हैं, बैंक अपने रिकॉर्ड से पुष्टि करेगा।",
    en: "The passbook doesn't clearly show the {scheme} premium. Let's prepare the form; the bank will confirm from its records.",
    ta: "{scheme} பிரீமியம் கட்டப்பட்டதா என்று பாஸ்புக்கில் உறுதியாகத் தெரியவில்லை. படிவத்தைத் தயார் செய்வோம், வங்கி தன் பதிவுகளில் உறுதிப்படுத்தும்.",
  },
  v_lien_accident: {
    hi: "बीमा शुरू हुए 30 दिन नहीं हुए थे, पर यह दुर्घटना थी, इसलिए जीवन ज्योति का दावा बनता है।",
    en: "The cover was less than 30 days old, but this was an accident, so the Jeevan Jyoti claim still applies.",
    ta: "காப்பீடு தொடங்கி 30 நாட்கள் ஆகவில்லை, ஆனால் இது விபத்து என்பதால் ஜீவன் ஜோதி கோரிக்கை பொருந்தும்.",
  },
  v_other_missed: {
    hi: "{scheme} का इस साल का प्रीमियम खाते से नहीं कटा।",
    en: "For {scheme}, this year's premium was not taken from the account.",
    ta: "{scheme} திட்டத்துக்கான இந்த ஆண்டு பிரீமியம் கணக்கிலிருந்து கழிக்கப்படவில்லை.",
  },
  // A premium the bank did not take. The passbook's "insufficient balance" is the bank's reason; the
  // balance printed beside it is what we compare. Never a promise: only what the passbook shows, and
  // what to ask for in writing.
  v_missed_intro: {
    hi: "मुझे आपको सच बताना चाहिए। इस पासबुक में आख़िरी प्रीमियम {last} को कटा था। उसके बाद का प्रीमियम नहीं दिखता, इसलिए {year} के लिए बीमा चालू नहीं दिखता।",
    en: "I should be honest with you. The last premium in this passbook was paid on {last}. No premium shows after that, so the insurance doesn't look active for {year}.",
    ta: "உங்களிடம் உண்மையைச் சொல்ல வேண்டும். இந்தப் பாஸ்புக்கில் கடைசி பிரீமியம் {last} அன்று கட்டப்பட்டது. அதன் பிறகு பிரீமியம் எதுவும் இல்லை, அதனால் {year} ஆண்டுக்கு காப்பீடு செயலில் இல்லை எனத் தெரிகிறது.",
  },
  missed_reason_insuff: {
    hi: " 'पैसे कम' लिखकर",
    en: ", marked 'insufficient balance'",
    ta: " 'போதிய இருப்பு இல்லை' என்று",
  },
  missed_returned_one: {
    hi: "{date} को बैंक ने {scheme} के {amt}{reason} लौटा दिए।",
    en: "On {date}, the bank sent back the {scheme} premium of {amt}{reason}.",
    ta: "{date} அன்று {scheme} பிரீமியம் {amt}{reason} வங்கியால் திருப்பி அனுப்பப்பட்டது.",
  },
  missed_returned_both: {
    hi: "{date} को बैंक ने दोनों प्रीमियम{reason} लौटा दिए।",
    en: "On {date}, the bank sent back both premiums{reason}.",
    ta: "{date} அன்று இரண்டு பிரீமியங்களும்{reason} வங்கியால் திருப்பி அனுப்பப்பட்டன.",
  },
  missed_bal_enough_one: {
    hi: "पर पासबुक के हिसाब से उस दिन खाते में {bal} थे, यानी {amt} से ज़्यादा।",
    en: "But the passbook shows {bal} in the account that day, more than {amt}.",
    ta: "ஆனால் பாஸ்புக்கின்படி அன்று கணக்கில் {bal} இருந்தது. அது பிரீமியத்தை விட அதிகம்.",
  },
  missed_bal_short_one: {
    hi: "उस दिन पासबुक में {bal} थे, जो {amt} से कम है।",
    en: "The passbook shows {bal} that day, less than {amt}.",
    ta: "அன்று பாஸ்புக்கில் {bal} இருந்தது. அது பிரீமியத்தை விடக் குறைவு.",
  },
  missed_bal_enough_all: {
    hi: "पर पासबुक के हिसाब से उस दिन खाते में {bal} थे, जो दोनों प्रीमियम के लिए काफ़ी थे।",
    en: "But the passbook shows {bal} in the account that day, enough for both.",
    ta: "ஆனால் பாஸ்புக்கின்படி அன்று கணக்கில் {bal} இருந்தது. அது இரண்டுக்கும் போதுமானது.",
  },
  missed_bal_short_all: {
    hi: "उस दिन पासबुक में {bal} थे, जो प्रीमियम से कम है।",
    en: "The passbook shows {bal} that day, less than the premium.",
    ta: "அன்று பாஸ்புக்கில் {bal} இருந்தது. அது பிரீமியத்தை விடக் குறைவு.",
  },
  missed_bal_split: {
    hi: "पासबुक के हिसाब से उस दिन खाते में {bal} थे। {short_scheme} के {short_amt} के लिए यह कम था, पर {enough_scheme} के {enough_amt} तो कट सकते थे।",
    en: "The passbook shows {bal} in the account that day. That was short of the {short_amt} for {short_scheme}, but enough for the {enough_scheme} premium of {enough_amt}.",
    ta: "பாஸ்புக்கின்படி அன்று கணக்கில் {bal} இருந்தது. அது {short_scheme} பிரீமியத்துக்குப் போதாது, ஆனால் {enough_amt} {enough_scheme} பிரீமியத்தைக் கழித்திருக்க முடியும்.",
  },
  missed_window_enough: {
    hi: "{from} से {to} के बीच {scheme} का प्रीमियम कटा ही नहीं, जबकि पासबुक के हिसाब से उस पूरे समय खाते में कम से कम {bal} थे, यानी {amt} से ज़्यादा।",
    en: "Between {from} and {to}, the {scheme} premium was not taken at all, though the passbook shows at least {bal} in the account the whole time, more than {amt}.",
    ta: "{from} முதல் {to} வரை {scheme} பிரீமியம் கழிக்கப்படவே இல்லை. ஆனால் பாஸ்புக்கின்படி அந்த நாட்கள் முழுவதும் கணக்கில் குறைந்தது {bal} இருந்தது. அது பிரீமியத்தை விட அதிகம்.",
  },
  missed_ask_enough: {
    hi: "इसका जवाब बैंक को देना चाहिए। बैंक से लिखकर पूछिए कि प्रीमियम क्यों नहीं कटा, और क्या खाताधारक को इसकी ख़बर दी गई थी। ऐसे कुछ मामलों में उपभोक्ता आयोग ने बैंक को ज़िम्मेदार ठहराया है।",
    en: "That is for the bank to explain. Ask the bank in writing why the premium was not taken, and whether the account holder was told. In some cases like this, consumer commissions have held the bank responsible.",
    ta: "இதற்கு வங்கிதான் விளக்கம் தர வேண்டும். பிரீமியம் ஏன் கழிக்கப்படவில்லை, கணக்குதாரருக்கு அது தெரிவிக்கப்பட்டதா என்று வங்கியிடம் எழுத்துமூலம் கேளுங்கள். இது போன்ற சில வழக்குகளில் நுகர்வோர் ஆணையம் வங்கியைப் பொறுப்பாக்கியுள்ளது.",
  },
  missed_ask: {
    hi: "बैंक जाएँ तो लिखकर पूछिए कि क्या खाताधारक को बताया गया था कि प्रीमियम नहीं कटा।",
    en: "When you go to the bank, ask them in writing whether the account holder was told that the premium had not been taken.",
    ta: "வங்கிக்குச் செல்லும்போது, பிரீமியம் கழிக்கப்படவில்லை என்று கணக்குதாரருக்குத் தெரிவிக்கப்பட்டதா என்று எழுத்துமூலம் கேளுங்கள்.",
  },
  missed_helpline: {
    hi: "साथ ही हेल्पलाइन 1800 180 1111 पर पूछ लीजिए कि कहीं किसी और खाते से बीमा तो नहीं था।",
    en: "Also call the helpline, 1800 180 1111, and ask whether there was cover through another account.",
    ta: "மேலும் 1800 180 1111 உதவி எண்ணில் அழைத்து, வேறு கணக்கில் காப்பீடு இருந்ததா என்று கேளுங்கள்.",
  },
  offer_missed: {
    hi: "क्या मैं दावे का फ़ॉर्म तैयार कर दूँ, साथ में बैंक के लिए सवालों का एक पन्ना?",
    en: "Shall I prepare the claim form, with a page of questions for the bank?",
    ta: "கோரிக்கைப் படிவத்தையும், வங்கிக்கான கேள்விகள் அடங்கிய ஒரு பக்கத்தையும் தயார் செய்யட்டுமா?",
  },
  end_missed: {
    hi: "ठीक है। जब भी बैंक जाएँ, छूटे हुए प्रीमियम के बारे में लिखकर पूछिए। मेरी संवेदनाएँ आपके परिवार के साथ हैं। कभी भी ज़रूरत हो, मैं यहीं हूँ।",
    en: "Alright. Whenever you go to the bank, ask them in writing about the missed premium. My condolences to your family. I'm here whenever you need me.",
    ta: "சரி. எப்போது வங்கிக்குச் சென்றாலும், கழிக்கப்படாத பிரீமியம் பற்றி எழுத்துமூலம் கேளுங்கள். உங்கள் குடும்பத்துக்கு என் இரங்கல்கள். எப்போது தேவைப்பட்டாலும் நான் இங்கே இருக்கிறேன்.",
  },
  v_do_not_travel_rules: {
    hi: "मुझे आपको सच बताना चाहिए। {why} अभी बैंक का चक्कर मत लगाइए। कोई सवाल हो तो हेल्पलाइन 1800 180 1111 पर पूछ सकते हैं।",
    en: "I should be honest with you. {why} Please don't make the trip to the bank for this. If you have questions, the helpline is 1800 180 1111.",
    ta: "உங்களிடம் உண்மையைச் சொல்ல வேண்டும். {why} இதற்காக வங்கிக்குப் போக வேண்டாம். கேள்விகள் இருந்தால் 1800 180 1111 உதவி எண்ணை அழைக்கலாம்.",
  },
  v_do_not_travel_notfound: {
    hi: "इन पन्नों में मई से {event} तक कहीं भी बीमा का प्रीमियम कटा नहीं दिखता। हो सकता है वे इस खाते से बीमा में जुड़े ही नहीं थे। बैंक जाने से पहले हेल्पलाइन 1800 180 1111 पर फ़ोन करके पूछ लीजिए।",
    en: "These pages show no insurance premium from May through {event}. They may not have been enrolled through this account. Before going to the bank, call the helpline, 1800 180 1111, to check.",
    ta: "இந்தப் பக்கங்களில் மே முதல் {event} வரை காப்பீட்டு பிரீமியம் எதுவும் கழிக்கப்படவில்லை. இந்தக் கணக்கு மூலம் அவர் சேர்ந்திருக்காமல் இருக்கலாம். வங்கிக்குச் செல்லும் முன் 1800 180 1111 உதவி எண்ணில் கேளுங்கள்.",
  },
  why_not_accident: {
    hi: "सुरक्षा बीमा सिर्फ़ दुर्घटना में मृत्यु पर मिलता है।",
    en: "Suraksha Bima pays only for accidental death.",
    ta: "சுரக்ஷா பீமா விபத்து மரணத்துக்கு மட்டுமே.",
  },
  why_lien: {
    hi: "जीवन ज्योति बीमा शुरू होने के 30 दिन के अंदर बीमारी से मृत्यु पर दावा नहीं बनता। यह नियम फ़ॉर्म पर ही लिखा है।",
    en: "Jeevan Jyoti Bima does not pay for death from illness within 30 days of joining. This rule is printed on the form itself.",
    ta: "ஜீவன் ஜோதி பீமாவில் சேர்ந்த 30 நாட்களுக்குள் நோயால் இறந்தால் கோரிக்கை இல்லை. இந்த விதி படிவத்திலேயே உள்ளது.",
  },
  why_age: {
    hi: "{scheme} का बीमा {cap} साल की उम्र पर ख़त्म हो जाता है। अगर उम्र अलग है, तो बैंक का रिकॉर्ड मान्य होगा।",
    en: "{scheme} cover ends at age {cap}. If the age is different, the bank's record decides.",
    ta: "{scheme} காப்பீடு {cap} வயதில் முடிகிறது. வயது வேறு என்றால் வங்கிப் பதிவே இறுதி.",
  },
  why_not_started: {
    hi: "इस साल का प्रीमियम मृत्यु के बाद कटा, और बीमा कटने की तारीख़ से ही शुरू होता है।",
    en: "This year's premium was debited after the death, and cover starts only from the debit date.",
    ta: "இந்த ஆண்டு பிரீமியம் இறப்புக்குப் பிறகு கழிக்கப்பட்டது, காப்பீடு கழிக்கப்பட்ட தேதியிலிருந்தே தொடங்கும்.",
  },
  why_not_found: {
    hi: "इन पन्नों में इसका प्रीमियम कहीं नहीं दिखता।",
    en: "No premium for it appears in these pages.",
    ta: "இந்தப் பக்கங்களில் அதற்கான பிரீமியம் இல்லை.",
  },

  // ---------------- FAQ ----------------
  faq_how_much: {
    hi: "सुरक्षा बीमा में दुर्घटना से मृत्यु पर 2 लाख, और जीवन ज्योति बीमा में किसी भी कारण से मृत्यु पर 2 लाख रुपये मिलते हैं।",
    en: "Suraksha Bima pays 2 lakh rupees for accidental death, and Jeevan Jyoti Bima pays 2 lakh for death from any cause.",
    ta: "சுரக்ஷா பீமா விபத்து மரணத்துக்கு 2 லட்சம், ஜீவன் ஜோதி பீமா எந்தக் காரணத்தால் இறந்தாலும் 2 லட்சம் ரூபாய் தரும்.",
  },
  faq_late: {
    hi: "फ़ॉर्म पर लिखा है 'जहाँ तक हो सके 30 दिन के अंदर'। यह सलाह है, आख़िरी तारीख़ नहीं। देर हो गई हो, तब भी दावा ज़रूर कीजिए।",
    en: "The form says 'preferably within 30 days'. That is advice, not a deadline. Please file even if it's late.",
    ta: "படிவத்தில் 'முடிந்தவரை 30 நாட்களுக்குள்' என்று உள்ளது. இது அறிவுரை, கடைசி தேதி அல்ல. தாமதமானாலும் கோரிக்கை செய்யுங்கள்.",
  },
  faq_how_long: {
    hi: "बैंक फ़ॉर्म बीमा कंपनी को भेजता है, और पैसा सीधे आपके खाते में आता है। समय हर बैंक में अलग हो सकता है। जमा करते समय विनम्रता से तारीख़ वाली पावती माँग लीजिए।",
    en: "The bank sends the form to the insurer, and the money comes straight into your account. Timing varies by bank. When you submit, politely ask for a dated acknowledgement.",
    ta: "வங்கி படிவத்தைக் காப்பீட்டு நிறுவனத்துக்கு அனுப்பும், பணம் நேரடியாக உங்கள் கணக்கில் வரும். நேரம் வங்கிக்கு வங்கி மாறலாம். சமர்ப்பிக்கும்போது தேதியுடன் கூடிய ஒப்புகைச் சீட்டை மரியாதையாகக் கேளுங்கள்.",
  },
  faq_where_fir: {
    hi: "FIR की कॉपी उस थाने से मिलती है जहाँ मामला दर्ज हुआ था।",
    en: "You get a copy of the FIR from the police station where the case was registered.",
    ta: "வழக்கு பதிவு செய்யப்பட்ட காவல் நிலையத்தில் FIR நகல் கிடைக்கும்.",
  },
  faq_where_pm: {
    hi: "पोस्टमार्टम रिपोर्ट उस सरकारी अस्पताल से मिलती है जहाँ पोस्टमार्टम हुआ था, या थाने के ज़रिए।",
    en: "The post-mortem report comes from the government hospital that conducted it, or through the police station.",
    ta: "பிரேத பரிசோதனை அறிக்கை அதைச் செய்த அரசு மருத்துவமனையில் அல்லது காவல் நிலையம் மூலம் கிடைக்கும்.",
  },
  faq_cost: {
    hi: "योजना के नियमों और फ़ॉर्म में दावे की कोई फ़ीस नहीं लिखी है। कोई पैसे माँगे, तो हेल्पलाइन 1800 180 1111 पर बताइए।",
    en: "The scheme rules and the form list no fee for a claim. If anyone asks you for money, report it to the helpline, 1800 180 1111.",
    ta: "திட்ட விதிகளிலும் படிவத்திலும் கோரிக்கைக் கட்டணம் எதுவும் இல்லை. யாராவது பணம் கேட்டால் 1800 180 1111 உதவி எண்ணில் தெரிவியுங்கள்.",
  },
  faq_who_decides: {
    hi: "फ़ैसला बीमा कंपनी करती है, बैंक के ज़रिए। मैं सिर्फ़ नियमों के हिसाब से बताती हूँ और फ़ॉर्म भरती हूँ।",
    en: "The insurer decides, through the bank. I only explain the rules and fill the form.",
    ta: "முடிவை காப்பீட்டு நிறுவனம் வங்கி மூலம் எடுக்கும். நான் விதிகளை விளக்கி படிவத்தை நிரப்புகிறேன், அவ்வளவுதான்.",
  },
  faq_aadhaar: {
    hi: "आधार नंबर फ़ॉर्म पर वैकल्पिक है। आपकी सुरक्षा के लिए मैं आधार नंबर नहीं पूछती। चाहें तो बैंक में ख़ुद लिख दीजिए।",
    en: "The Aadhaar number is optional on the form. For your safety I never ask for it. You can write it at the bank if you wish.",
    ta: "ஆதார் எண் படிவத்தில் விருப்பத்துக்குரியது. உங்கள் பாதுகாப்புக்காக நான் அதைக் கேட்பதில்லை. விரும்பினால் வங்கியில் நீங்களே எழுதலாம்.",
  },
  faq_what_is: {
    hi: "ये सरकार की दो बीमा योजनाएँ हैं, जो बैंक खाते से जुड़ी होती हैं। सुरक्षा बीमा ₹20 सालाना में दुर्घटना से मृत्यु पर 2 लाख देता है। जीवन ज्योति बीमा ₹436 सालाना में किसी भी कारण से मृत्यु पर 2 लाख देता है। प्रीमियम हर साल खाते से अपने-आप कटता है, इसलिए यह आसानी से नज़र से छूट जाता है।",
    en: "They are two government insurance schemes linked to a bank account. Suraksha Bima costs ₹20 a year and pays 2 lakh for accidental death. Jeevan Jyoti Bima costs ₹436 a year and pays 2 lakh for death from any cause. The premium is taken from the account automatically each year, so it is easy to miss.",
    ta: "இவை வங்கிக் கணக்குடன் இணைந்த இரண்டு அரசுக் காப்பீட்டுத் திட்டங்கள். சுரக்ஷா பீமா ஆண்டுக்கு ₹20, விபத்து மரணத்துக்கு 2 லட்சம் தரும். ஜீவன் ஜோதி பீமா ஆண்டுக்கு ₹436, எந்தக் காரணத்தால் இறந்தாலும் 2 லட்சம் தரும். பிரீமியம் ஒவ்வொரு ஆண்டும் கணக்கிலிருந்து தானாகப் பிடிக்கப்படுவதால், இது எளிதில் கவனிக்கப்படாமல் போகலாம்.",
  },
  faq_who_are_you: {
    hi: "मैं आसरा हूँ, एक कंप्यूटर सहायक। मैं बैंक नहीं हूँ, और दावे का फ़ैसला नहीं करती। मैं आपकी बात सुनकर सरकारी दावा फ़ॉर्म भरती हूँ, ताकि आप बैंक एक बार में, पूरी तैयारी के साथ जाएँ।",
    en: "I am Aasra, a computer helper. I am not the bank, and I do not decide the claim. I listen to you and fill the government claim form, so you can go to the bank once, ready.",
    ta: "நான் ஆஸ்ரா, ஒரு கணினி உதவியாளர். நான் வங்கி அல்ல, கோரிக்கையின் முடிவையும் எடுப்பதில்லை. நீங்கள் சொல்வதைக் கேட்டு அரசுக் கோரிக்கைப் படிவத்தை நிரப்புகிறேன், அதனால் நீங்கள் தயாராக ஒரே முறை வங்கிக்குப் போகலாம்.",
  },
  later_ok: {
    hi: "ज़रूर, कोई जल्दी नहीं। जब मन हो, माइक दबाकर बोलिए, हम यहीं से आगे बढ़ेंगे।",
    en: "Of course, there is no hurry. Whenever you are ready, press the mic and we will continue from here.",
    ta: "நிச்சயமாக, அவசரம் இல்லை. நீங்கள் தயாரானதும் மைக்கை அழுத்திப் பேசுங்கள், இங்கிருந்தே தொடர்வோம்.",
  },
  date_heard: { hi: "{date}, लिख लिया।", en: "{date}, noted.", ta: "{date}, குறித்துக்கொண்டேன்." },
  date_need_exact: {
    hi: "फ़ॉर्म पर ठीक तारीख़ लिखनी होती है। मृत्यु प्रमाण पत्र हो, तो उस पर लिखी तारीख़ बता दीजिए।",
    en: "The form needs the exact date. If you have the death certificate, the date is written on it.",
    ta: "படிவத்தில் சரியான தேதி வேண்டும். இறப்புச் சான்றிதழ் இருந்தால், அதில் தேதி எழுதியிருக்கும்.",
  },
  corrected_name: { hi: "ठीक है, नाम बदल दिया: {name}।", en: "Okay, I have changed the name to {name}.", ta: "சரி, பெயரை {name} என்று மாற்றினேன்." },
  corrected_date: { hi: "ठीक है, तारीख़ बदल दी: {date}।", en: "Okay, I have changed the date to {date}.", ta: "சரி, தேதியை {date} என்று மாற்றினேன்." },
  corrected_age: { hi: "ठीक है, उम्र बदल दी: {n} साल।", en: "Okay, I have changed the age to {n}.", ta: "சரி, வயதை {n} என்று மாற்றினேன்." },
  cause_noted: { hi: "ठीक है, लिख लिया: {cause} से।", en: "Okay, I have written the cause as {cause}.", ta: "சரி, காரணம்: {cause} என்று எழுதிக்கொண்டேன்." },
  greet_back: { hi: "नमस्ते जी।", en: "Hello.", ta: "வணக்கம்." },
  thanks_back: { hi: "जी, कोई बात नहीं।", en: "You are welcome.", ta: "பரவாயில்லைங்க." },
  back_to: {
    hi: "अब आगे बढ़ते हैं।",
    en: "Let's continue.",
    ta: "தொடர்வோம்.",
  },
  ask_who: {
    hi: "बताइए, किसका देहांत हुआ है? जैसे, मेरे पति, मेरे पिताजी।",
    en: "Please tell me, who passed away? For example, my husband, my father.",
    ta: "யார் இறந்தார் என்று சொல்லுங்கள்? உதாரணமாக, என் கணவர், என் அப்பா.",
  },
  ask_who_nominee: {
    hi: "तो नॉमिनी कौन है? कोई नाबालिग बच्चा, या कोई नॉमिनी नहीं था? पता न हो तो बोलिए, पता नहीं।",
    en: "Then who is the nominee? A minor child, or was there no nominee? If you're not sure, just say so.",
    ta: "அப்படியானால் நாமினி யார்? மைனர் குழந்தையா, அல்லது நாமினி யாரும் இல்லையா? தெரியாவிட்டால் சொல்லுங்கள்.",
  },
  passbook_go: {
    hi: "ठीक है। नीचे पासबुक वाले बटन से फ़ोटो लीजिए, या चुनिए।",
    en: "Alright. Use the passbook button below to take or choose a photo.",
    ta: "சரி. கீழே உள்ள பாஸ்புக் பொத்தானில் புகைப்படம் எடுங்கள் அல்லது தேர்ந்தெடுங்கள்.",
  },
  passbook_seen: {
    hi: "पासबुक मिल गई। मैं प्रीमियम की एंट्री देख रही हूँ।",
    en: "Got the passbook. I'm checking the premium entries.",
    ta: "பாஸ்புக் கிடைத்தது. பிரீமியம் பதிவுகளைப் பார்க்கிறேன்.",
  },
  name_from_passbook: {
    hi: "नाम की स्पेलिंग पासबुक से ली है, ताकि बैंक के रिकॉर्ड से मेल खाए।",
    en: "I've used the name spelling from the passbook, so it matches the bank's record.",
    ta: "வங்கிப் பதிவுடன் பொருந்த, பெயரின் எழுத்துக்கூட்டலை பாஸ்புக்கிலிருந்து எடுத்தேன்.",
  },
  offer_continue: {
    hi: "अगर आपको लगता है कि किसी और खाते से प्रीमियम कटा था, तो मैं फिर भी फ़ॉर्म तैयार कर सकती हूँ। क्या फ़ॉर्म तैयार करूँ?",
    en: "If you believe the premium was paid from another account, I can still prepare the form. Shall I prepare it?",
    ta: "வேறு கணக்கிலிருந்து பிரீமியம் கட்டப்பட்டதாக நினைத்தால், நான் படிவத்தைத் தயார் செய்யலாம். தயார் செய்யட்டுமா?",
  },
  end_kind: {
    hi: "ठीक है। आपका समय और किराया बचाना भी मेरा काम है। मेरी संवेदनाएँ आपके परिवार के साथ हैं। कभी भी ज़रूरत हो, मैं यहीं हूँ।",
    en: "Alright. Saving you a wasted trip is part of my job too. My condolences to your family. I'm here whenever you need me.",
    ta: "சரி. வீண் பயணத்தைத் தவிர்ப்பதும் என் வேலைதான். உங்கள் குடும்பத்துக்கு என் இரங்கல்கள். எப்போது தேவைப்பட்டாலும் நான் இங்கே இருக்கிறேன்.",
  },
  forms_ready: {
    hi: "{forms} का फ़ॉर्म भर दिया है।",
    en: "I have filled the {forms} form.",
    ta: "{forms} படிவத்தை நிரப்பிவிட்டேன்.",
  },
  forms_ready_both: {
    hi: "दोनों फ़ॉर्म भर दिए हैं, {forms}।",
    en: "I have filled both forms, {forms}.",
    ta: "இரண்டு படிவங்களையும் நிரப்பிவிட்டேன், {forms}.",
  },
  still_missing: {
    hi: "अभी {docs} बनवाना बाकी है। मैंने सूची में लिखा है कि वह कहाँ से मिलेगा।",
    en: "You still need to get {docs}. The list shows where to get it.",
    ta: "இன்னும் {docs} வாங்க வேண்டும். அது எங்கே கிடைக்கும் என்று பட்டியலில் உள்ளது.",
  },
  missing_dont_wait: {
    hi: "{docs} के लिए घर पर इंतज़ार मत कीजिए। जो काग़ज़ हैं, उनके साथ शाखा जाइए, और पूछिए कि क्या अभी जमा करके {docs} बाद में दे सकते हैं।",
    en: "Don't wait at home for the {docs}. Go to the branch with what you have, and ask whether you can submit now and bring the {docs} later.",
    ta: "{docs} க்காக வீட்டில் காத்திருக்க வேண்டாம். உள்ள ஆவணங்களுடன் கிளைக்குச் சென்று, இப்போது சமர்ப்பித்துவிட்டு {docs} ஐ பின்னர் கொடுக்கலாமா என்று கேளுங்கள்.",
  },
  done_close: {
    hi: "नीचे बैंक के लिए एक मिनट का सार है। जाने से पहले एक बार सुन लीजिए। काउंटर पर क्या कहना है, वह भी उसमें लिखा है।",
    en: "Below is a one-minute brief for the bank. Listen to it once before you go. What to say at the counter is written there too.",
    ta: "கீழே வங்கிக்கான ஒரு நிமிடச் சுருக்கம் உள்ளது. போவதற்கு முன் ஒருமுறை கேளுங்கள். கவுண்டரில் என்ன சொல்ல வேண்டும் என்பதும் அதில் உள்ளது.",
  },
  route_hospital: {
    hi: "एक अच्छी बात।",
    en: "Some good news.",
    ta: "ஒரு நல்ல செய்தி.",
  },
  ask_accident_time_only: {
    hi: "लगभग किस समय हुई थी? पता न हो तो बोलिए, पता नहीं।",
    en: "At about what time? If you don't know, just say so.",
    ta: "சுமார் எத்தனை மணிக்கு? தெரியாவிட்டால் சொல்லுங்கள்.",
  },
  lang_switched: {
    hi: "ठीक है, अब हिंदी में बात करते हैं।",
    en: "Sure, let's continue in English.",
    ta: "சரி, இனி தமிழில் பேசலாம்.",
  },
  ended_again: {
    hi: "बात पूरी हो गई है। नया दावा शुरू करने के लिए, नई शुरुआत वाला बटन दबाइए।",
    en: "We're finished. To start a new claim, press the start-over button.",
    ta: "உரையாடல் முடிந்தது. புதிய கோரிக்கைக்கு, மீண்டும் தொடங்கு பொத்தானை அழுத்துங்கள்.",
  },
  done_again: {
    hi: "आपका फ़ॉर्म तैयार है। नीचे से डाउनलोड कीजिए। कुछ बदलना हो तो फ़ॉर्म पर उस जगह को छूकर ठीक कर सकते हैं।",
    en: "Your form is ready below. To change anything, tap that line on the form and correct it.",
    ta: "உங்கள் படிவம் கீழே தயாராக உள்ளது. எதையாவது மாற்ற, படிவத்தில் அந்த வரியைத் தொட்டுத் திருத்துங்கள்.",
  },

  // ---------------- the one-minute bank brief (shown on the card, and read aloud on "Listen") ----------------
  brief_intro: { hi: "बैंक के लिए एक मिनट का सार।", en: "Your one-minute brief for the bank.", ta: "வங்கிக்கான ஒரு நிமிடச் சுருக்கம்." },
  brief_where_unknown: {
    hi: "उनका खाता जिस शाखा में है, वहीं जाइए। दावा उसी शाखा में जमा होता है।",
    en: "Go to the branch where the account is. The claim is submitted there.",
    ta: "கணக்கு உள்ள கிளைக்குச் செல்லுங்கள். கோரிக்கையை அங்கேயே கொடுக்க வேண்டும்.",
  },
  brief_claim: {
    hi: "{n} के नाम पर {schemes} का दावा, {amount} तक।",
    en: "A claim under {schemes} in {n}'s name, up to {amount}.",
    ta: "{n} அவர்களின் பெயரில் {schemes} கோரிக்கை, {amount} வரை.",
  },
  brief_claim_only: {
    hi: "{n} के नाम पर {schemes} का दावा।",
    en: "A claim under {schemes} in {n}'s name.",
    ta: "{n} அவர்களின் பெயரில் {schemes} கோரிக்கை.",
  },
  brief_last4: {
    hi: "खाते के आख़िरी चार अंक: {last4}।",
    en: "The account ends in {last4}.",
    ta: "கணக்கின் கடைசி நான்கு இலக்கங்கள்: {last4}.",
  },
  brief_premium: {
    hi: "पासबुक में बीमा का प्रीमियम कटा है: {debits}।",
    en: "The passbook shows the insurance premium debited: {debits}.",
    ta: "பாஸ்புக்கில் காப்பீட்டு பிரீமியம் கழிக்கப்பட்டுள்ளது: {debits}.",
  },
  brief_debit_on: { hi: "{date} को {amounts}", en: "{amounts} on {date}", ta: "{date} அன்று {amounts}" },
  brief_family_member: { hi: "मेरे परिवार के सदस्य", en: "my family member", ta: "என் குடும்ப உறுப்பினர்" },
  brief_show_passbook: {
    hi: "बैंक में पासबुक का यही पन्ना खोलकर दिखाइए।",
    en: "At the bank, open the passbook at this page and show it.",
    ta: "வங்கியில் பாஸ்புக்கின் இந்தப் பக்கத்தைத் திறந்து காட்டுங்கள்.",
  },
  brief_premium_ask: {
    hi: "पासबुक के पन्नों में इस साल का प्रीमियम नहीं दिखा। बैंक अपने रिकॉर्ड में देख सकता है कि बीमा चालू था या नहीं।",
    en: "The passbook pages did not show this year's premium. The bank can check its own records for the cover.",
    ta: "பாஸ்புக் பக்கங்களில் இந்த ஆண்டின் பிரீமியம் தெரியவில்லை. காப்பீடு செயலில் இருந்ததா என்று வங்கி தன் பதிவுகளில் பார்க்கலாம்.",
  },
  brief_bag: { hi: "बैग में रखिए: {docs}।", en: "In your bag: {docs}.", ta: "பையில் வைத்துக்கொள்ளுங்கள்: {docs}." },
  brief_forms_one: { hi: "छपा हुआ फ़ॉर्म, बिना दस्तख़त के", en: "the printed form, not yet signed", ta: "அச்சிட்ட படிவம், கையெழுத்திடாமல்" },
  brief_forms_both: { hi: "दोनों छपे हुए फ़ॉर्म, बिना दस्तख़त के", en: "both printed forms, not yet signed", ta: "அச்சிட்ட இரண்டு படிவங்களும், கையெழுத்திடாமல்" },
  brief_pb_of: { hi: "{n} की पासबुक", en: "{n}'s passbook", ta: "{n} அவர்களின் பாஸ்புக்" },
  brief_not_needed_hospital: {
    hi: "FIR और पोस्टमार्टम रिपोर्ट नहीं चाहिए। फ़ॉर्म के फ़ुटनोट {ref} में लिखा है कि {cause} के मामले में अस्पताल का रिकॉर्ड उनकी जगह चलता है।",
    en: "No FIR or post-mortem report is needed. Footnote {ref} on the form says that for {cause}, a hospital record takes their place.",
    ta: "FIR, பிரேத பரிசோதனை அறிக்கை தேவையில்லை. {cause} வழக்கில் மருத்துவமனைப் பதிவு அவற்றுக்குப் பதிலாகச் செல்லும் என்று படிவத்தின் அடிக்குறிப்பு {ref} சொல்கிறது.",
  },
  brief_not_needed_proof_only: {
    hi: "जीवन ज्योति के इस दावे में FIR या पोस्टमार्टम नहीं चाहिए। मृत्यु का एक प्रमाण काफ़ी है।",
    en: "This Jeevan Jyoti claim needs no FIR or post-mortem. One proof of death is enough.",
    ta: "இந்த ஜீவன் ஜோதி கோரிக்கைக்கு FIR, பிரேத பரிசோதனை தேவையில்லை. இறப்புக்கு ஒரு சான்று போதும்.",
  },
  brief_aadhaar_optional: {
    hi: "फ़ॉर्म पर आधार नंबर लिखना ज़रूरी नहीं है।",
    en: "Writing an Aadhaar number on the form is optional.",
    ta: "படிவத்தில் ஆதார் எண் எழுதுவது கட்டாயம் இல்லை.",
  },
  brief_nominee: {
    hi: "नॉमिनी कौन है, यह बैंक के रिकॉर्ड में लिखा होता है। फ़ॉर्म का भाग 3 बैंक ख़ुद अपने रिकॉर्ड से भरता है, उसमें नॉमिनी का नाम भी है। कोई शक हो, तो बैंक से रिकॉर्ड देखकर बताने को कहिए।",
    en: "Who the nominee is, is written in the bank's records. The bank fills Part 3 of the form from those records, and it includes the nominee's name. If there is any doubt, ask them to check the record.",
    ta: "நாமினி யார் என்பது வங்கிப் பதிவில் இருக்கும். படிவத்தின் பகுதி 3-ஐ வங்கியே தன் பதிவுகளில் இருந்து நிரப்பும், அதில் நாமினி பெயரும் உள்ளது. சந்தேகம் இருந்தால், பதிவைப் பார்த்துச் சொல்லச் சொல்லுங்கள்.",
  },
  brief_counter_intro: { hi: "काउंटर पर ऐसे कह सकते हैं।", en: "At the counter, you can say this.", ta: "கவுண்டரில் இப்படிச் சொல்லலாம்." },
  brief_not_alone: {
    hi: "आप यह अकेले नहीं कर रहे। जब चाहें, यह सार फिर से सुन लीजिए।",
    en: "You are not doing this alone. Listen to this again whenever you need.",
    ta: "நீங்கள் இதைத் தனியாகச் செய்யவில்லை. தேவைப்படும்போது இதை மீண்டும் கேளுங்கள்.",
  },
  counter_claim: {
    hi: "नमस्ते। मुझे {n} के {schemes} का दावा जमा करना है।",
    en: "Namaste. I have come to submit a claim under {schemes} for {n}.",
    ta: "வணக்கம். {n} அவர்களின் {schemes} கோரிக்கையைச் சமர்ப்பிக்க வந்திருக்கிறேன்.",
  },
  counter_last4: {
    hi: "उनका खाता इसी शाखा में है, आख़िरी चार अंक {last4}।",
    en: "The account is at this branch, ending in {last4}.",
    ta: "கணக்கு இந்தக் கிளையில் உள்ளது, கடைசி நான்கு இலக்கங்கள் {last4}.",
  },
  counter_premium: {
    hi: "पासबुक में प्रीमियम कटा है, {debits}। यह देखिए।",
    en: "The passbook shows the premium, {debits}. Here it is.",
    ta: "பாஸ்புக்கில் பிரீமியம் கழிக்கப்பட்டுள்ளது, {debits}. இதோ பாருங்கள்.",
  },
  brief_missed_ask: {
    hi: "बैंक से इसका जवाब लिखकर माँगिए। सवाल फ़ॉर्म के साथ, दूसरे पन्ने पर छपे हैं।",
    en: "Ask the bank for a written answer. The questions are printed on page 2 of the packet.",
    ta: "இதற்கு வங்கியிடம் எழுத்துமூலம் பதில் கேளுங்கள். கேள்விகள் தொகுப்பின் இரண்டாம் பக்கத்தில் அச்சிடப்பட்டுள்ளன.",
  },
  counter_missed_premium: {
    hi: "इस साल का प्रीमियम खाते से नहीं कटा। कृपया लिखकर बताइए कि क्यों नहीं कटा, और क्या {n} को इसकी ख़बर दी गई थी। सवाल इस पन्ने पर लिखे हैं।",
    en: "This year's premium was not taken from the account. Could you please tell me in writing why, and whether {n} was told? The questions are on this page.",
    ta: "இந்த ஆண்டு பிரீமியம் கணக்கிலிருந்து கழிக்கப்படவில்லை. ஏன் என்றும், {n} அவர்களுக்குத் தெரிவிக்கப்பட்டதா என்றும் எழுத்துமூலம் சொல்லுங்கள். கேள்விகள் இந்தப் பக்கத்தில் உள்ளன.",
  },
  counter_ack: {
    hi: "फ़ॉर्म लेने के बाद, कृपया तारीख़ वाली पावती दे दीजिए।",
    en: "Once you take the form, could you please give me an acknowledgement with the date?",
    ta: "படிவத்தைப் பெற்றுக்கொண்டதும், தயவுசெய்து தேதியுடன் ஒப்புகைச் சீட்டு கொடுங்கள்.",
  },
  counter_footnote: {
    hi: "{cause} के मामले में फ़ॉर्म का फ़ुटनोट {ref} कहता है कि अस्पताल का रिकॉर्ड FIR और पोस्टमार्टम की जगह चलता है। यह रही वह लाइन।",
    en: "For {cause}, footnote {ref} on the form says a hospital record is accepted in place of the FIR and post-mortem. Here is the line.",
    ta: "{cause} வழக்கில், மருத்துவமனைப் பதிவு FIR, பிரேத பரிசோதனைக்குப் பதிலாக ஏற்கப்படும் என்று படிவத்தின் அடிக்குறிப்பு {ref} சொல்கிறது. இதோ அந்த வரி.",
  },
  counter_missing: {
    hi: "{docs} अभी हमारे पास नहीं है। क्या हम आज जमा करके वह बाद में दे सकते हैं?",
    en: "We don't have the {docs} yet. Can we submit today and bring it later?",
    ta: "{docs} இன்னும் எங்களிடம் இல்லை. இன்று சமர்ப்பித்து, அதைப் பின்னர் கொடுக்கலாமா?",
  },
} satisfies Record<string, Entry>;

export type CopyKey = keyof typeof COPY;

export function say(lang: Lang, key: CopyKey, vars: Vars = {}): string {
  const tpl = COPY[key][lang] ?? COPY[key].en;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export const CAUSE_SPOKEN: Record<string, Entry> = {
  road_accident: { hi: "सड़क दुर्घटना", en: "a road accident", ta: "சாலை விபத்து" },
  snakebite: { hi: "सांप के काटने", en: "snakebite", ta: "பாம்புக் கடி" },
  fall_from_tree: { hi: "पेड़ से गिरने", en: "a fall from a tree", ta: "மரத்திலிருந்து விழுந்தது" },
  drowning: { hi: "डूबने", en: "drowning", ta: "நீரில் மூழ்கியது" },
  electrocution: { hi: "करंट लगने", en: "electric shock", ta: "மின்சாரம் தாக்கியது" },
  fire_burns: { hi: "आग से जलने", en: "burns", ta: "தீக்காயம்" },
  fall: { hi: "ऊँचाई से गिरने", en: "a fall", ta: "உயரத்திலிருந்து விழுந்தது" },
  animal_attack: { hi: "जानवर के हमले", en: "an animal attack", ta: "விலங்குத் தாக்குதல்" },
  lightning: { hi: "बिजली गिरने", en: "a lightning strike", ta: "மின்னல் தாக்கியது" },
  other_accident: { hi: "दुर्घटना", en: "an accident", ta: "விபத்து" },
  illness: { hi: "बीमारी", en: "illness", ta: "உடல்நலக் குறைவு" },
  // Old age / natural death: still cause "illness" for the rules, said the way the family said it.
  natural: { hi: "स्वाभाविक कारणों", en: "natural causes", ta: "இயற்கை மரணம்" },
};

export const SCHEME_SPOKEN: Record<"PMSBY" | "PMJJBY", Entry> = {
  PMSBY: { hi: "प्रधानमंत्री सुरक्षा बीमा", en: "PM Suraksha Bima", ta: "பிரதமர் சுரக்ஷா பீமா" },
  PMJJBY: { hi: "प्रधानमंत्री जीवन ज्योति बीमा", en: "PM Jeevan Jyoti Bima", ta: "பிரதமர் ஜீவன் ஜோதி பீமா" },
};

export const DOC_SPOKEN: Record<string, Entry> = {
  death_certificate: { hi: "मृत्यु प्रमाण पत्र", en: "death certificate", ta: "இறப்புச் சான்றிதழ்" },
  hospital_discharge: { hi: "अस्पताल का डिस्चार्ज पर्चा", en: "hospital discharge summary", ta: "மருத்துவமனை டிஸ்சார்ஜ் சீட்டு" },
  doctor_certificate: { hi: "डॉक्टर का प्रमाण पत्र", en: "doctor's certificate", ta: "டாக்டர் சான்றிதழ்" },
  fir: { hi: "FIR", en: "FIR", ta: "FIR" },
  postmortem: { hi: "पोस्टमार्टम रिपोर्ट", en: "post-mortem report", ta: "பிரேத பரிசோதனை அறிக்கை" },
  magistrate_certificate: { hi: "मजिस्ट्रेट का प्रमाण पत्र", en: "magistrate certificate", ta: "நீதிபதி சான்றிதழ்" },
  hospital_record: { hi: "अस्पताल का रिकॉर्ड", en: "hospital record", ta: "மருத்துவமனை பதிவு" },
  kyc: { hi: "आपका पहचान पत्र", en: "your ID card", ta: "உங்கள் அடையாள அட்டை" },
  claimant_passbook: { hi: "आपकी पासबुक", en: "your passbook", ta: "உங்கள் பாஸ்புக்" },
  advance_receipt: { hi: "भरी हुई रसीद", en: "the filled receipt", ta: "நிரப்பிய ரசீது" },
  nominee_death_proof: { hi: "नॉमिनी का मृत्यु प्रमाण", en: "nominee's death proof", ta: "நாமினியின் இறப்புச் சான்று" },
  legal_heir_certificate: { hi: "वारिस प्रमाण पत्र", en: "legal heir certificate", ta: "வாரிசுச் சான்றிதழ்" },
  aadhaar_pan: { hi: "आधार और पैन", en: "Aadhaar and PAN", ta: "ஆதார், பான்" },
};

const DIGIT_WORDS: Record<Lang, string[]> = {
  hi: ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"],
  ta: ["பூஜ்யம்", "ஒன்று", "இரண்டு", "மூன்று", "நான்கு", "ஐந்து", "ஆறு", "ஏழு", "எட்டு", "ஒன்பது"],
};

/**
 * Prepares caption text for a speech engine. Long digit runs (helplines, PINs) are read one digit at a
 * time with a pause between the groups as written, so "1800 180 1111" is never read as "one thousand
 * eight hundred". Short numbers (dates, amounts, ages) are left for the engine to read naturally.
 */
export function speechText(text: string, lang: Lang): string {
  return text.replace(/\d[\d -]{5,}\d/g, (run) => {
    const groups = run.split(/[\s-]+/).filter(Boolean);
    if (groups.join("").length < 6) return run;
    return groups.map((g) => [...g].map((d) => DIGIT_WORDS[lang][Number(d)]).join(" ")).join(", ");
  });
}

/** "20 रुपये": small amounts as they are said; the ₹ sign is not read the same way by every voice. */
export function rupeesSpoken(n: number, lang: Lang): string {
  return lang === "hi" ? `${n} रुपये` : lang === "ta" ? `${n} ரூபாய்` : `${n} rupees`;
}

export function lakh(n: number, lang: Lang): string {
  const l = n / 100_000;
  return lang === "hi" ? `${l} लाख रुपये` : lang === "ta" ? `${l} லட்சம் ரூபாய்` : `${l} lakh rupees`;
}

export function joinList(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join("");
  const and = lang === "hi" ? " और " : lang === "ta" ? " மற்றும் " : " and ";
  return items.slice(0, -1).join(", ") + and + items[items.length - 1];
}

const BANK_SPOKEN: Record<string, Partial<Record<Lang, string>>> = {
  "State Bank of India": { hi: "स्टेट बैंक ऑफ़ इंडिया", ta: "ஸ்டேட் பேங்க் ஆஃப் இந்தியா" },
  "Punjab National Bank": { hi: "पंजाब नेशनल बैंक", ta: "பஞ்சாப் நேஷனல் வங்கி" },
  "Bank of Baroda": { hi: "बैंक ऑफ़ बड़ौदा", ta: "பேங்க் ஆஃப் பரோடா" },
  "Canara Bank": { hi: "केनरा बैंक", ta: "கனரா வங்கி" },
  "Union Bank of India": { hi: "यूनियन बैंक ऑफ़ इंडिया", ta: "யூனியன் பேங்க் ஆஃப் இந்தியா" },
  "Bank of India": { hi: "बैंक ऑफ़ इंडिया", ta: "பேங்க் ஆஃப் இந்தியா" },
  "Central Bank of India": { hi: "सेंट्रल बैंक ऑफ़ इंडिया", ta: "சென்ட்ரல் பேங்க் ஆஃப் இந்தியா" },
  "Indian Overseas Bank": { hi: "इंडियन ओवरसीज़ बैंक", ta: "இந்தியன் ஓவர்சீஸ் வங்கி" },
  "Indian Bank": { hi: "इंडियन बैंक", ta: "இந்தியன் வங்கி" },
  "UCO Bank": { hi: "यूको बैंक", ta: "யூகோ வங்கி" },
  "Uttar Bihar Gramin Bank": { hi: "उत्तर बिहार ग्रामीण बैंक" },
  "Dakshin Bihar Gramin Bank": { hi: "दक्षिण बिहार ग्रामीण बैंक" },
  "Tamil Nadu Grama Bank": { ta: "தமிழ்நாடு கிராம வங்கி" },
  "India Post Payments Bank": { hi: "इंडिया पोस्ट पेमेंट्स बैंक", ta: "இந்தியா போஸ்ட் பேமெண்ட்ஸ் வங்கி" },
};

/** A bank's name as it would be said in the conversation language; the form keeps the English name. */
export function bankSpoken(bank: string, lang: Lang): string {
  return BANK_SPOKEN[bank]?.[lang] ?? bank;
}

/** "19:30" as people say it: "शाम साढ़े 7 बजे", "7:30 in the evening", "மாலை 7:30 மணி". */
export function spokenTime(hhmm: string, lang: Lang): string {
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 || 12;
  if (lang === "hi") {
    const part = h < 4 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : h < 20 ? "शाम" : "रात";
    if (m === 0) return `${part} ${h12} बजे`;
    if (m === 30) return h12 === 1 ? `${part} डेढ़ बजे` : h12 === 2 ? `${part} ढाई बजे` : `${part} साढ़े ${h12} बजे`;
    if (m === 15) return `${part} सवा ${h12} बजे`;
    if (m === 45) return `${part} पौने ${(h12 % 12) + 1} बजे`;
    return `${part} ${h12}:${String(m).padStart(2, "0")} बजे`;
  }
  const clock = m === 0 ? `${h12}` : `${h12}:${String(m).padStart(2, "0")}`;
  if (lang === "ta") {
    const part = h < 4 ? "இரவு" : h < 12 ? "காலை" : h < 16 ? "மதியம்" : h < 20 ? "மாலை" : "இரவு";
    return `${part} ${clock} மணி`;
  }
  const part = h < 4 ? "at night" : h < 12 ? "in the morning" : h < 16 ? "in the afternoon" : h < 20 ? "in the evening" : "at night";
  return `${clock} ${part}`;
}
