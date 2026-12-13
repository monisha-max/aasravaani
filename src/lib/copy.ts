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
  ask_claimantName_other: {
    hi: "नॉमिनी का पूरा नाम क्या है, जैसा बैंक के रिकॉर्ड में लिखा है?",
    en: "What is the nominee's full name, as written in the bank's records?",
    ta: "வங்கிப் பதிவில் உள்ளபடி, நாமினியின் முழுப் பெயர் என்ன?",
  },
  ask_claimantAge_other: {
    hi: "नॉमिनी की उम्र कितनी है?",
    en: "How old is the nominee?",
    ta: "நாமினியின் வயது என்ன?",
  },
  ask_mobile_other: {
    hi: "नॉमिनी का मोबाइल नंबर बोलिए, ताकि बैंक उनसे संपर्क कर सके।",
    en: "Please say the nominee's mobile number, so the bank can reach them.",
    ta: "வங்கி நாமினியைத் தொடர்புகொள்ள, அவர்களின் மொபைல் எண்ணைச் சொல்லுங்கள்.",
  },
  ask_payeeAccount_other: {
    hi: "दावे का पैसा नॉमिनी के अपने खाते में आता है। वह खाता नंबर एक-एक अंक करके बोलिए।",
    en: "The claim money goes into the nominee's own account. Please say that account number, one digit at a time.",
    ta: "கோரிக்கைப் பணம் நாமினியின் சொந்தக் கணக்கில் வரும். அந்தக் கணக்கு எண்ணை ஒவ்வொரு எண்ணாகச் சொல்லுங்கள்.",
  },
  ask_kyc_other: {
    hi: "पहचान के लिए नॉमिनी के पास कौन सा कार्ड है? आधार, वोटर कार्ड, या मनरेगा जॉब कार्ड?",
    en: "Which ID card does the nominee have? Aadhaar, voter ID, or MGNREGA job card?",
    ta: "அடையாளத்துக்கு நாமினியிடம் எந்த அட்டை உள்ளது? ஆதார், வாக்காளர் அட்டை, அல்லது நூறு நாள் வேலை அட்டை?",
  },
  ask_nominee_minor: {
    hi: "क्या नॉमिनी की उम्र 18 साल से कम है?",
    en: "Is the nominee under 18?",
    ta: "நாமினிக்கு 18 வயதுக்குக் குறைவா?",
  },
  nominee_other_note: {
    hi: "तब दावा नॉमिनी के नाम से होगा, और बैंक में फ़ॉर्म पर हस्ताक्षर वही करेंगे। मैं फ़ॉर्म उन्हीं की जानकारी से भरूँगी, तो अब उनके बारे में बताइए।",
    en: "Then the claim is in the nominee's name, and they sign the form at the bank. I'll fill it with their details, so please tell me about them now.",
    ta: "அப்படியானால் கோரிக்கை நாமினியின் பெயரில் இருக்கும், வங்கியில் படிவத்தில் அவர்கள்தான் கையெழுத்திடுவார்கள். அவர்களின் விவரங்களோடு படிவத்தை நிரப்புகிறேன், இப்போது அவர்களைப் பற்றிச் சொல்லுங்கள்.",
  },
  mobile_count: {
    hi: "मैंने {n} अंक सुने: {spoken}। मोबाइल नंबर में दस अंक होते हैं। धीरे-धीरे फिर से बोलिए।",
    en: "I heard {n} digits: {spoken}. A mobile number has ten. Please say it again, slowly.",
    ta: "நான் {n} எண்கள் கேட்டேன்: {spoken}. மொபைல் எண்ணில் பத்து எண்கள் இருக்கும். மெதுவாக மீண்டும் சொல்லுங்கள்.",
  },
  mobile_none: {
    hi: "कोई बात नहीं, मैं इसे खाली छोड़ देती हूँ। घर के किसी और का नंबर देना हो, तो बैंक में जोड़ सकते हैं।",
    en: "That's alright, I'll leave it blank. If someone else in the family has a number you can give, it can be added at the bank.",
    ta: "பரவாயில்லை, இதைக் காலியாக விடுகிறேன். குடும்பத்தில் வேறு யாருடைய எண்ணையாவது கொடுக்கலாம் என்றால், வங்கியில் சேர்க்கலாம்.",
  },
  payee_no_account: {
    hi: "दावे का पैसा दावेदार के नाम के बैंक खाते में ही आता है, इसलिए एक खाता चाहिए। जन धन खाता किसी भी बैंक शाखा या बैंक मित्र के पास खुल सकता है, और उसमें कोई न्यूनतम राशि नहीं रखनी होती। यह लाइन मैं खाली छोड़ रही हूँ, खाता खुलने पर बैंक में भर दीजिए।",
    en: "The claim money is paid into a bank account in the claimant's own name, so one is needed. A Jan Dhan account can be opened at any bank branch or Bank Mitra, and it needs no minimum balance. I'll leave this line blank; fill it in at the bank once the account is open.",
    ta: "கோரிக்கைப் பணம் கோருபவரின் சொந்தப் பெயரில் உள்ள வங்கிக் கணக்கில்தான் வரும், அதனால் ஒரு கணக்கு தேவை. ஜன் தன் கணக்கை எந்த வங்கிக் கிளையிலும் அல்லது பேங்க் மித்ராவிடமும் திறக்கலாம், அதில் குறைந்தபட்ச இருப்பு தேவையில்லை. இந்த வரியைக் காலியாக விடுகிறேன், கணக்கு திறந்ததும் வங்கியில் நிரப்புங்கள்.",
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
    hi: "ठीक है। अब खाता नंबर एक-एक अंक करके बोलिए।",
    en: "Alright. Now please say the account number, one digit at a time.",
    ta: "சரி. இப்போது கணக்கு எண்ணை ஒவ்வொரு எண்ணாகச் சொல்லுங்கள்.",
  },
  bank_noted: { hi: "{bank}, लिख लिया।", en: "{bank}, noted.", ta: "{bank}, குறித்துக்கொண்டேன்." },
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
  retry_example: {
    hi: "जैसे, आप बोल सकते हैं: {example}। चाहें तो नीचे लिख भी सकते हैं।",
    en: "For example, you could say: {example}. You can also type it below.",
    ta: "உதாரணமாக, இப்படிச் சொல்லலாம்: {example}. கீழே தட்டச்சும் செய்யலாம்.",
  },
  not_understood: {
    hi: "माफ़ कीजिए, मैं ठीक से समझ नहीं पाई।",
    en: "Sorry, I didn't quite catch that.",
    ta: "மன்னிக்கவும், எனக்குச் சரியாகப் புரியவில்லை.",
  },
  skip_needed: {
    hi: "यह फ़ॉर्म पर ज़रूरी है। जितना पता हो, उतना बताइए।",
    en: "This one is needed on the form. Please tell me as best you can.",
    ta: "இது படிவத்தில் தேவை. தெரிந்த அளவு சொல்லுங்கள்.",
  },
  minor_speaker: {
    hi: "आपकी उम्र 18 से कम है, इसलिए फ़ॉर्म पर आपकी तरफ़ से कोई बड़ा व्यक्ति संरक्षक के रूप में साइन करेगा। नॉमिनी के रूप में नाम आपका ही रहेगा। उन्हें अभी अपने पास बुला लीजिए।",
    en: "You are under 18, so an adult signs the form for you, as your guardian (appointee). Your name stays on it as the nominee. Please ask that adult to sit with you now.",
    ta: "உங்களுக்கு 18 வயதுக்குக் குறைவு, அதனால் உங்கள் சார்பாக ஒரு பெரியவர் பாதுகாவலராகக் கையெழுத்திடுவார். நாமினியாக உங்கள் பெயரே இருக்கும். அவரை இப்போது அருகில் அழைத்துக்கொள்ளுங்கள்.",
  },
  ask_guardianName: {
    hi: "जो बड़े आपकी तरफ़ से साइन करेंगे, उनका पूरा नाम क्या है?",
    en: "What is the full name of the adult who will sign for you?",
    ta: "உங்களுக்காகக் கையெழுத்திடும் பெரியவரின் முழுப் பெயர் என்ன?",
  },
  ask_guardianAge: {
    hi: "और उनकी उम्र कितनी है?",
    en: "And how old are they?",
    ta: "அவருக்கு வயது என்ன?",
  },
  minor_heir_note: {
    hi: "आपकी उम्र 18 से कम है, इसलिए बैंक में आपकी तरफ़ से कोई बड़ा संरक्षक साइन करेगा। उन्हें साथ ले जाइए।",
    en: "You are under 18, so at the bank an adult guardian signs for you. Please take them with you.",
    ta: "உங்களுக்கு 18 வயதுக்குக் குறைவு, அதனால் வங்கியில் உங்கள் சார்பாக ஒரு பெரியவர் பாதுகாவலராகக் கையெழுத்திடுவார். அவரை உடன் அழைத்துச் செல்லுங்கள்.",
  },
  verdict_changed: {
    hi: "इससे पहले बताई बात बदल जाती है, इसलिए फिर से बताती हूँ।",
    en: "That changes what I told you earlier, so here it is again.",
    ta: "இது முன்பு சொன்னதை மாற்றுகிறது, அதனால் மீண்டும் சொல்கிறேன்.",
  },
  form_updated: {
    hi: "फ़ॉर्म में भी यही बदल दिया है।",
    en: "The form now shows this.",
    ta: "படிவத்திலும் இதை மாற்றிவிட்டேன்.",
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
  passbook_none_early: {
    hi: "कोई बात नहीं, पासबुक के बिना भी फ़ॉर्म बन जाएगा। बीमा चालू था या नहीं, यह बैंक अपने रिकॉर्ड से देख लेगा। बाद में मिल जाए, तो दिखा दीजिए।",
    en: "That's alright, the form can be made without it. The bank can check its own records for the insurance. If you find it later, just show it to me.",
    ta: "பரவாயில்லை, பாஸ்புக் இல்லாமலும் படிவம் தயாராகும். காப்பீடு செயலில் இருந்ததா என்பதை வங்கி தன் பதிவுகளில் பார்க்கும். பிறகு கிடைத்தால் காட்டுங்கள்.",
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
    hi: "एक बात: फ़ॉर्म पर लिखा है 'जहाँ तक हो सके 30 दिन के अंदर'। योजना के नियमों में मुझे कोई आख़िरी तारीख़ नहीं मिली। देर हो गई हो, तब भी दावा ज़रूर कीजिए।",
    en: "One thing: the form says 'preferably within 30 days'. I found no cut-off date in the scheme rules. Please file even if it's late.",
    ta: "ஒன்று: படிவத்தில் 'முடிந்தவரை 30 நாட்களுக்குள்' என்று உள்ளது. திட்ட விதிகளில் கடைசி தேதி எதுவும் எனக்குக் கிடைக்கவில்லை. தாமதமானாலும் கோரிக்கை செய்யுங்கள்.",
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
  v_amount_pmjjby_suicide: {
    hi: "मुझे बहुत दुख है। सुरक्षा बीमा आत्महत्या पर नहीं मिलता, इसलिए वह इस मामले में नहीं बनता। लेकिन जीवन ज्योति बीमा किसी भी कारण से मृत्यु पर 2 लाख देता है, इसमें आत्महत्या भी शामिल है। चलिए, उसका फ़ॉर्म भरते हैं।",
    en: "I am so sorry. Suraksha Bima does not pay for suicide, so it does not apply here. But Jeevan Jyoti Bima pays 2 lakh for death from any cause, and that includes suicide. Let's fill that form.",
    ta: "மிகவும் வருந்துகிறேன். தற்கொலைக்கு சுரக்ஷா பீமா இல்லை, அதனால் இங்கு பொருந்தாது. ஆனால் ஜீவன் ஜோதி பீமா எந்தக் காரணத்தால் இறந்தாலும் 2 லட்சம் தரும், தற்கொலையும் இதில் அடங்கும். அந்தப் படிவத்தை நிரப்புவோம்.",
  },
  v_check_bank_age: {
    hi: "उम्र {cap} साल की सीमा के बिल्कुल पास है, इसलिए {scheme} पर आख़िरी बात बैंक के रिकॉर्ड में लिखी जन्मतिथि से तय होगी। फ़ॉर्म फिर भी तैयार कर लेते हैं।",
    en: "The age is right at the {cap}-year line, so for {scheme} the date of birth on the bank's record decides. We'll still prepare the form.",
    ta: "வயது {cap} வரம்புக்கு மிக அருகில் உள்ளது, எனவே {scheme} பற்றி வங்கிப் பதிவில் உள்ள பிறந்த தேதியே முடிவு செய்யும். படிவத்தைத் தயார் செய்வோம்.",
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
    hi: "इसका जवाब बैंक को देना चाहिए। बैंक से लिखकर पूछिए कि पैसे होते हुए भी प्रीमियम क्यों नहीं कटा, और क्या खाताधारक को इसकी ख़बर दी गई थी। बैंक का लिखित जवाब संभालकर रखिए।",
    en: "That is for the bank to explain. Ask the bank in writing why the premium was not taken when the money was there, and whether the account holder was told. Keep the bank's written answer safe.",
    ta: "இதற்கு வங்கிதான் விளக்கம் தர வேண்டும். பணம் இருந்தும் பிரீமியம் ஏன் கழிக்கப்படவில்லை, கணக்குதாரருக்கு அது தெரிவிக்கப்பட்டதா என்று வங்கியிடம் எழுத்துமூலம் கேளுங்கள். வங்கியின் எழுத்துப்பூர்வ பதிலைப் பத்திரமாக வைத்திருங்கள்.",
  },
  missed_ask: {
    hi: "बैंक जाएँ तो लिखकर पूछिए कि क्या खाताधारक को बताया गया था कि प्रीमियम नहीं कटा।",
    en: "When you go to the bank, ask them in writing whether the account holder was told that the premium had not been taken.",
    ta: "வங்கிக்குச் செல்லும்போது, பிரீமியம் கழிக்கப்படவில்லை என்று கணக்குதாரருக்குத் தெரிவிக்கப்பட்டதா என்று எழுத்துமூலம் கேளுங்கள்.",
  },
  missed_helpline: {
    hi: "साथ ही जन सुरक्षा के टोल-फ़्री नंबर पर पूछ लीजिए कि कहीं किसी और खाते से बीमा तो नहीं था। {tollfree}",
    en: "Also call the Jan Suraksha toll-free line and ask whether there was cover through another account. {tollfree}",
    ta: "மேலும் ஜன் சுரக்ஷா இலவச உதவி எண்ணில் அழைத்து, வேறு கணக்கில் காப்பீடு இருந்ததா என்று கேளுங்கள். {tollfree}",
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
    hi: "मुझे आपको सच बताना चाहिए। {why} अभी बैंक का चक्कर मत लगाइए। कोई सवाल हो तो जन सुरक्षा के टोल-फ़्री नंबर पर पूछ सकते हैं। {tollfree}",
    en: "I should be honest with you. {why} Please don't make the trip to the bank for this. If you have questions, call the Jan Suraksha toll-free line. {tollfree}",
    ta: "உங்களிடம் உண்மையைச் சொல்ல வேண்டும். {why} இதற்காக வங்கிக்குப் போக வேண்டாம். கேள்விகள் இருந்தால் ஜன் சுரக்ஷா இலவச உதவி எண்ணை அழைக்கலாம். {tollfree}",
  },
  v_do_not_travel_notfound: {
    hi: "इन पन्नों में मई से {event} तक कहीं भी बीमा का प्रीमियम कटा नहीं दिखता। हो सकता है वे इस खाते से बीमा में जुड़े ही नहीं थे। बैंक जाने से पहले जन सुरक्षा के टोल-फ़्री नंबर पर फ़ोन करके पूछ लीजिए। {tollfree}",
    en: "These pages show no insurance premium from May through {event}. They may not have been enrolled through this account. Before going to the bank, call the Jan Suraksha toll-free line to check. {tollfree}",
    ta: "இந்தப் பக்கங்களில் மே முதல் {event} வரை காப்பீட்டு பிரீமியம் எதுவும் கழிக்கப்படவில்லை. இந்தக் கணக்கு மூலம் அவர் சேர்ந்திருக்காமல் இருக்கலாம். வங்கிக்குச் செல்லும் முன் ஜன் சுரக்ஷா இலவச உதவி எண்ணில் கேளுங்கள். {tollfree}",
  },
  why_not_accident: {
    hi: "सुरक्षा बीमा सिर्फ़ दुर्घटना में मृत्यु पर मिलता है।",
    en: "Suraksha Bima pays only for accidental death.",
    ta: "சுரக்ஷா பீமா விபத்து மரணத்துக்கு மட்டுமே.",
  },
  why_suicide: {
    hi: "सुरक्षा बीमा आत्महत्या पर नहीं मिलता। यह उसके सवाल-जवाब में साफ़ लिखा है।",
    en: "Suraksha Bima does not pay when the death was by suicide. Its official FAQ says so plainly.",
    ta: "தற்கொலை மரணத்துக்கு சுரக்ஷா பீமா இல்லை. இது அதன் அதிகாரப்பூர்வ கேள்வி-பதிலில் தெளிவாக உள்ளது.",
  },
  why_too_young: {
    hi: "{scheme} में सिर्फ़ 18 साल या उससे बड़े लोग जुड़ सकते हैं। अगर उम्र अलग है, तो बैंक का रिकॉर्ड मान्य होगा।",
    en: "{scheme} enrols only people aged 18 and over. If the age is different, the bank's record decides.",
    ta: "{scheme} 18 வயது அல்லது அதற்கு மேற்பட்டவர்களை மட்டுமே சேர்க்கும். வயது வேறு என்றால் வங்கிப் பதிவே இறுதி.",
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
    hi: "फ़ॉर्म पर लिखा है 'जहाँ तक हो सके 30 दिन के अंदर'। सुरक्षा बीमा में यह दुर्घटना के दिन से गिना जाता है, जीवन ज्योति में मृत्यु के दिन से। योजना के नियमों में मुझे कोई आख़िरी तारीख़ नहीं मिली। देर हो गई हो, तब भी दावा ज़रूर कीजिए।",
    en: "The form says 'preferably within 30 days': from the accident for Suraksha Bima, from the death for Jeevan Jyoti. I found no cut-off date in the scheme rules. Please file even if it's late.",
    ta: "படிவத்தில் 'முடிந்தவரை 30 நாட்களுக்குள்' என்று உள்ளது: சுரக்ஷா பீமாவுக்கு விபத்து நாளிலிருந்து, ஜீவன் ஜோதிக்கு இறந்த நாளிலிருந்து. திட்ட விதிகளில் கடைசி தேதி எதுவும் எனக்குக் கிடைக்கவில்லை. தாமதமானாலும் கோரிக்கை செய்யுங்கள்.",
  },
  faq_how_long: {
    hi: "बैंक फ़ॉर्म बीमा कंपनी को भेजता है, और पैसा नॉमिनी के बैंक खाते में आता है। योजना के नियमों और सवाल-जवाब में मुझे कोई तय समय नहीं मिला। जमा करते समय विनम्रता से तारीख़ वाली पावती माँग लीजिए।",
    en: "The bank sends the form to the insurer, and the money is paid into the nominee's bank account. The scheme rules and FAQs I have give no fixed time. When you submit, politely ask for a dated acknowledgement.",
    ta: "வங்கி படிவத்தைக் காப்பீட்டு நிறுவனத்துக்கு அனுப்பும், பணம் நாமினியின் வங்கிக் கணக்கில் செலுத்தப்படும். திட்ட விதிகளிலும் கேள்வி-பதிலிலும் குறிப்பிட்ட கால அளவு எதுவும் எனக்குக் கிடைக்கவில்லை. சமர்ப்பிக்கும்போது தேதியுடன் கூடிய ஒப்புகைச் சீட்டை மரியாதையாகக் கேளுங்கள்.",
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
    hi: "योजना के नियमों और फ़ॉर्म में दावे की कोई फ़ीस नहीं लिखी है। कोई पैसे माँगे, तो जन सुरक्षा के टोल-फ़्री नंबर पर बताइए। {tollfree}",
    en: "The scheme rules and the form list no fee for a claim. If anyone asks you for money, report it on the Jan Suraksha toll-free line. {tollfree}",
    ta: "திட்ட விதிகளிலும் படிவத்திலும் கோரிக்கைக் கட்டணம் எதுவும் இல்லை. யாராவது பணம் கேட்டால் ஜன் சுரக்ஷா இலவச உதவி எண்ணில் தெரிவியுங்கள். {tollfree}",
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
  faq_who_made: {
    hi: "मुझे अलग से, एक मुफ़्त सहायक के रूप में बनाया गया है, उन परिवारों के लिए जो इन दो योजनाओं का दावा कर रहे हैं। मैं सरकार, बैंक या बीमा कंपनी की ओर से नहीं हूँ।",
    en: "I was built independently, as a free helper for families claiming these two schemes. I am not from the government, a bank or an insurance company.",
    ta: "இந்த இரண்டு திட்டங்களில் கோரிக்கை செய்யும் குடும்பங்களுக்காக, ஒரு இலவச உதவியாளராக, தனியாக உருவாக்கப்பட்டேன். நான் அரசு, வங்கி அல்லது காப்பீட்டு நிறுவனத்தைச் சேர்ந்தவள் அல்ல.",
  },
  faq_scam: {
    hi: "सावधान रहना सही है। मैं कभी पैसे, ओटीपी, एटीएम पिन या पासवर्ड नहीं माँगती, और आधार नंबर भी नहीं पूछती। दावा मैं जमा नहीं करती: फ़ॉर्म आप ख़ुद बैंक में देते हैं, और पैसा नॉमिनी के बैंक खाते में आता है। कोई इस दावे के लिए पैसे या ओटीपी माँगे, तो मत दीजिए, और जन सुरक्षा के टोल-फ़्री नंबर पर बताइए। {tollfree}",
    en: "It is right to be careful. I never ask for money, an OTP, an ATM PIN or a password, and I never ask for your Aadhaar number. I don't submit the claim: you hand in the form yourself at the bank, and the money is paid into the nominee's bank account. If anyone asks you for money or an OTP for this claim, don't give it, and report it on the Jan Suraksha toll-free line. {tollfree}",
    ta: "கவனமாக இருப்பது சரிதான். நான் ஒருபோதும் பணம், ஓடிபி, ஏடிஎம் பின் அல்லது கடவுச்சொல் கேட்பதில்லை, ஆதார் எண்ணும் கேட்பதில்லை. கோரிக்கையை நான் சமர்ப்பிப்பதில்லை: படிவத்தை நீங்களே வங்கியில் கொடுக்கிறீர்கள், பணம் நாமினியின் வங்கிக் கணக்கில் வரும். இந்தக் கோரிக்கைக்காக யாராவது பணம் அல்லது ஓடிபி கேட்டால் கொடுக்காதீர்கள், ஜன் சுரக்ஷா இலவச எண்ணில் தெரிவியுங்கள். {tollfree}",
  },
  faq_privacy: {
    hi: "आप जो बताते हैं, वह मैं कहीं सहेजकर नहीं रखती। वह आपके फ़ोन पर इसी पन्ने में रहता है, और पन्ना बंद करते ही मिट जाता है। आपकी आवाज़ समझने और पासबुक पढ़ने के लिए, रिकॉर्डिंग और फ़ोटो एक स्पीच सेवा को भेजे जाते हैं, जो उन्हें लिखे शब्दों में बदलती है। मैं आधार नंबर, ओटीपी या एटीएम पिन कभी नहीं पूछती।",
    en: "I don't save what you tell me anywhere. It stays in this page on your phone, and is gone when you close it. To understand your voice and read the passbook, the recording and the photo are sent to a speech service that turns them into text. I never ask for your Aadhaar number, an OTP or an ATM PIN.",
    ta: "நீங்கள் சொல்வதை நான் எங்கும் சேமிப்பதில்லை. அது உங்கள் போனில் இந்தப் பக்கத்திலேயே இருக்கும், பக்கத்தை மூடினால் அழிந்துவிடும். உங்கள் குரலைப் புரிந்துகொள்ளவும் பாஸ்புக்கைப் படிக்கவும், பதிவும் புகைப்படமும் ஒரு பேச்சு சேவைக்கு அனுப்பப்பட்டு எழுத்தாக மாற்றப்படும். ஆதார் எண், ஓடிபி அல்லது ஏடிஎம் பின் நான் ஒருபோதும் கேட்பதில்லை.",
  },
  faq_call_bank: {
    hi: "मैं आपकी ओर से बैंक को फ़ोन नहीं कर सकती, न वहाँ जा सकती हूँ। मैं दावा फ़ॉर्म भर सकती हूँ, और शाखा के लिए सवालों का एक पन्ना बना सकती हूँ, ताकि एक बार जाने में काम हो जाए।",
    en: "I can't call or visit the bank for you. What I can do is fill the claim form, with a page of questions for the branch, so that one visit is enough.",
    ta: "உங்களுக்காக நான் வங்கியை அழைக்கவோ அங்கு செல்லவோ முடியாது. கோரிக்கைப் படிவத்தை நிரப்பி, கிளைக்கான கேள்விகள் கொண்ட ஒரு பக்கத்தையும் தயார் செய்வேன், அதனால் ஒரு முறை சென்றால் போதும்.",
  },
  faq_human: {
    hi: "मैं एक कंप्यूटर सहायक हूँ, इंसान नहीं। किसी व्यक्ति से बात करनी हो, तो जन सुरक्षा के टोल-फ़्री नंबर पर फ़ोन कीजिए। {tollfree} अपनी बैंक शाखा में भी पूछ सकते हैं, जहाँ दावा जमा होता है। और अगर मन की बात किसी से कहनी हो, तो टेली-मानस {tm} मुफ़्त है, दिन-रात।",
    en: "I am a computer helper, not a person. To talk to a person, call the Jan Suraksha toll-free line. {tollfree} You can also ask at your bank branch, where the claim is handed in. And if you would like someone to talk to about how you are feeling, Tele-MANAS on {tm} is free, day and night.",
    ta: "நான் ஒரு கணினி உதவியாளர், மனிதர் அல்ல. ஒருவரிடம் பேச வேண்டுமென்றால், ஜன் சுரக்ஷா இலவச எண்ணை அழையுங்கள். {tollfree} கோரிக்கை கொடுக்கப்படும் உங்கள் வங்கிக் கிளையிலும் கேட்கலாம். மனம் விட்டுப் பேச யாராவது வேண்டுமென்றால், டெலி-மனஸ் {tm} இலவசம், இரவும் பகலும்.",
  },
  faq_what_nominee: {
    hi: "नॉमिनी वह व्यक्ति है, जिसका नाम खाताधारक ने योजना में जुड़ते समय, पैसा पाने के लिए लिखवाया था। किसी का नाम न लिखा हो, तो क़ानूनी वारिस दावा कर सकते हैं। बैंक बता सकता है कि किसका नाम लिखा है।",
    en: "The nominee is the person the account holder named, when joining the scheme, to receive the money. If no one was named, the legal heirs can claim. The bank can tell you who was named.",
    ta: "நாமினி என்பவர், திட்டத்தில் சேரும்போது பணம் பெறுவதற்காகக் கணக்கு வைத்திருந்தவர் பெயர் குறிப்பிட்டவர். யாரும் குறிப்பிடப்படவில்லை என்றால், சட்டப்பூர்வ வாரிசுகள் கோரலாம். யார் பெயர் உள்ளது என்று வங்கி சொல்லும்.",
  },
  faq_what_passbook: {
    hi: "पासबुक बैंक की वह छोटी किताब है, जिसमें खाते की एंट्री छपी होती हैं। मई और जून की एंट्री वाला पन्ना खोलिए, उसे अच्छी रोशनी में सीधा रखिए, और उसकी फ़ोटो लीजिए।",
    en: "The passbook is the small book from the bank with the account's entries printed in it. Open the page with the May and June entries, lay it flat in good light, and take a photo of it.",
    ta: "பாஸ்புக் என்பது கணக்கின் பதிவுகள் அச்சிடப்பட்ட வங்கியின் சிறிய புத்தகம். மே, ஜூன் பதிவுகள் உள்ள பக்கத்தைத் திறந்து, நல்ல வெளிச்சத்தில் தட்டையாக வைத்து, புகைப்படம் எடுங்கள்.",
  },
  faq_disability: {
    hi: "सुरक्षा बीमा दुर्घटना से हुई कुछ स्थायी विकलांगता पर भी पैसा देता है: दोनों आँखें, या दोनों हाथ या दोनों पैर, या एक आँख और एक हाथ या पैर, पूरी तरह और हमेशा के लिए चले जाएँ, तो 2 लाख रुपये; एक आँख, या एक हाथ या पैर, तो 1 लाख। इससे कम चोट पर, और अस्पताल के ख़र्च पर, कुछ नहीं मिलता। यह पैसा बीमा वाले व्यक्ति के अपने बैंक खाते में आता है।",
    en: "Suraksha Bima also pays for some permanent disabilities from an accident: 2 lakh rupees for the total loss of both eyes, or of the use of both hands or both feet, or of one eye and one hand or foot; 1 lakh for the loss of one eye, or of the use of one hand or foot. Smaller injuries are not paid, and nor are hospital bills. That money goes into the insured person's own bank account.",
    ta: "விபத்தால் ஏற்படும் சில நிரந்தர ஊனத்துக்கும் சுரக்ஷா பீமா பணம் தரும்: இரண்டு கண்களும், அல்லது இரண்டு கைகள் அல்லது இரண்டு கால்களின் பயன்பாடும், அல்லது ஒரு கண்ணும் ஒரு கை அல்லது காலும் முழுமையாக, நிரந்தரமாக இழந்தால் 2 லட்சம் ரூபாய்; ஒரு கண், அல்லது ஒரு கை அல்லது காலின் பயன்பாடு இழந்தால் 1 லட்சம். இதைவிடச் சிறிய காயத்துக்கும், மருத்துவமனைச் செலவுக்கும் எதுவும் கிடைக்காது. அந்தப் பணம் காப்பீடு செய்தவரின் சொந்த வங்கிக் கணக்கில் வரும்.",
  },
  faq_missing: {
    hi: "सुरक्षा बीमा के नियमों में लिखा है कि वह उसी मृत्यु पर पैसा देता है, जिसकी पुष्टि काग़ज़ों से हो। कृपया थाने में गुमशुदगी की रिपोर्ट लिखवाइए और उसकी कॉपी रखिए। जीवन ज्योति बीमा के लिए क्या चाहिए, यह बैंक बता देगा।",
    en: "The Suraksha Bima rules say it pays only for a death that is confirmed by documents. Please report the missing person to the police and keep a copy of the report. The bank can tell you what Jeevan Jyoti Bima needs.",
    ta: "ஆவணங்களால் உறுதிசெய்யப்பட்ட மரணத்துக்கு மட்டுமே சுரக்ஷா பீமா பணம் தரும் என்று அதன் விதிகள் சொல்கின்றன. காணாமல் போனவர் பற்றி காவல் நிலையத்தில் புகார் கொடுத்து, அதன் நகலை வைத்துக்கொள்ளுங்கள். ஜீவன் ஜோதி பீமாவுக்கு என்ன தேவை என்று வங்கி சொல்லும்.",
  },
  faq_post_office: {
    hi: "डाकघर के बचत खाते से भी ये योजनाएँ ली जा सकती हैं, और दावा फ़ॉर्म बैंक और डाकघर दोनों के खातों के लिए है। फ़ॉर्म वहीं दीजिए, जहाँ खाता था।",
    en: "These schemes can also be taken through a post office savings account, and the claim form is for bank and post office accounts alike. Hand it in where the account was.",
    ta: "அஞ்சலக சேமிப்புக் கணக்கு மூலமும் இந்தத் திட்டங்களில் சேரலாம், கோரிக்கைப் படிவம் வங்கி, அஞ்சலகக் கணக்குகள் இரண்டுக்கும் உரியது. கணக்கு இருந்த இடத்திலேயே படிவத்தைக் கொடுங்கள்.",
  },
  faq_other_scheme: {
    hi: "मैं सिर्फ़ दो योजनाओं में मदद करती हूँ: सुरक्षा बीमा और जीवन ज्योति बीमा, जो बैंक खाते के साथ होती हैं। {scheme} के लिए उसी दफ़्तर में पूछिए। इन दो का प्रीमियम खाते से अपने-आप कटता है, इसलिए इन्हें भी ज़रूर जाँच लीजिए।",
    en: "I help with two schemes only: Suraksha Bima and Jeevan Jyoti Bima, which come with a bank account. For {scheme}, please ask that office. The premium for these two is taken from the account automatically, so it is worth checking them as well.",
    ta: "நான் இரண்டு திட்டங்களுக்கு மட்டுமே உதவுகிறேன்: வங்கிக் கணக்குடன் வரும் சுரக்ஷா பீமா, ஜீவன் ஜோதி பீமா. {scheme} பற்றி அந்த அலுவலகத்தில் கேளுங்கள். இந்த இரண்டின் பிரீமியம் கணக்கிலிருந்து தானாகப் பிடிக்கப்படுவதால், இவற்றையும் சரிபார்ப்பது நல்லது.",
  },

  // ---------------- Off-script ----------------
  hear_you: {
    hi: "जी, मैं आपको सुन पा रही हूँ।",
    en: "Yes, I can hear you.",
    ta: "ஆம், நீங்கள் பேசுவது எனக்குக் கேட்கிறது.",
  },
  distress: {
    hi: "मुझे बहुत दुख है। यह बहुत भारी समय है, और कोई जल्दी नहीं है। आज ही पूरा करना ज़रूरी नहीं। किसी से बात करने से मन हल्का हो, तो टेली-मानस को {tm} पर फ़ोन कर सकते हैं। यह सरकार की मुफ़्त हेल्पलाइन है, जो दिन-रात चलती है। जब मन हो, हम यहीं से आगे बढ़ेंगे।",
    en: "I am so sorry. This is a very heavy time, and there is no hurry at all. You don't have to finish today. If it would help to talk to someone, Tele-MANAS is the government's free helpline, on {tm}, day and night. Whenever you are ready, we will continue from here.",
    ta: "மிகவும் வருந்துகிறேன். இது மிகவும் கடினமான நேரம், அவசரம் எதுவும் இல்லை. இன்றே முடிக்க வேண்டியதில்லை. யாரிடமாவது பேசினால் ஆறுதலாக இருக்கும் என்றால், டெலி-மனஸ் {tm} அரசின் இலவச உதவி எண், இரவும் பகலும் இயங்கும். நீங்கள் தயாரானதும், இங்கிருந்தே தொடர்வோம்.",
  },
  self_harm: {
    hi: "आपने मुझे बताया, यह अच्छा किया। आपको यह अकेले नहीं सहना है। कृपया अभी टेली-मानस को {tm} पर फ़ोन कीजिए। यह सरकार की मुफ़्त मानसिक स्वास्थ्य हेल्पलाइन है, जो दिन-रात चलती है। अगर अभी ख़तरा है, तो पास के अस्पताल जाइए, या पास के किसी व्यक्ति को बताइए। फ़ॉर्म रुक सकता है। जब आप चाहें, मैं यहीं हूँ।",
    en: "Thank you for telling me. You don't have to carry this alone. Please call Tele-MANAS now, on {tm}. It is the government's free mental health helpline, open day and night. If you are in danger right now, go to the nearest hospital, or tell someone near you. The form can wait. I am here whenever you want.",
    ta: "என்னிடம் சொன்னதற்கு நன்றி. இதை நீங்கள் தனியாகத் தாங்க வேண்டியதில்லை. தயவுசெய்து இப்போதே டெலி-மனஸ் {tm} என்ற எண்ணை அழையுங்கள். இது அரசின் இலவச மனநல உதவி எண், இரவும் பகலும் இயங்கும். இப்போதே ஆபத்து இருந்தால், அருகிலுள்ள மருத்துவமனைக்குச் செல்லுங்கள், அல்லது அருகில் உள்ள ஒருவரிடம் சொல்லுங்கள். படிவம் காத்திருக்கலாம். நீங்கள் விரும்பும்போது நான் இங்கே இருக்கிறேன்.",
  },
  suicide_care: {
    hi: "ऐसे दुख में किसी से बात करना मदद कर सकता है। टेली-मानस, सरकार की मुफ़्त हेल्पलाइन, {tm} पर दिन-रात उपलब्ध है।",
    en: "After a loss like this, talking to someone can help. Tele-MANAS, the government's free helpline, is on {tm}, day and night.",
    ta: "இப்படிப்பட்ட இழப்புக்குப் பிறகு, யாரிடமாவது பேசுவது உதவலாம். அரசின் இலவச உதவி எண் டெலி-மனஸ் {tm}, இரவும் பகலும் இயங்கும்.",
  },
  frustrated: {
    hi: "माफ़ कीजिए, ग़लती मेरी है। आप जवाब टाइप भी कर सकते हैं, या थोड़े शब्दों में बोलिए।",
    en: "I'm sorry, that's my fault. You can also type the answer, or say it in a few words.",
    ta: "மன்னிக்கவும், தவறு என்னுடையது. பதிலைத் தட்டச்சும் செய்யலாம், அல்லது சில வார்த்தைகளில் சொல்லுங்கள்.",
  },
  restart_confirm: {
    hi: "क्या शुरू से फिर करें? अब तक जो बताया है, वह मिट जाएगा। हाँ या नहीं बोलिए।",
    en: "Start again from the beginning? What you have told me so far will be cleared. Please say yes or no.",
    ta: "முதலிலிருந்து மீண்டும் தொடங்கலாமா? இதுவரை சொன்னது அழிக்கப்படும். ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  },
  restart_done: {
    hi: "ठीक है, शुरू से करते हैं।",
    en: "Alright, let's start again.",
    ta: "சரி, முதலிலிருந்து தொடங்குவோம்.",
  },
  restart_kept: {
    hi: "ठीक है, जो लिखा है वह रहने देते हैं।",
    en: "Alright, I'll keep what we have.",
    ta: "சரி, இதுவரை எழுதியதை வைத்துக்கொள்கிறேன்.",
  },
  who_need: {
    hi: "मुझे बहुत दुख है। आपने जो बताया, वह मैंने लिख लिया है। बस इतना बताइए, किसका देहांत हुआ? जैसे, मेरे पति, मेरे पिताजी।",
    en: "I am so sorry. I have noted what you told me. Just tell me who it was: for example, my husband, my father.",
    ta: "மிகவும் வருந்துகிறேன். நீங்கள் சொன்னதைக் குறித்துக்கொண்டேன். யார் என்று மட்டும் சொல்லுங்கள்: உதாரணமாக, என் கணவர், என் அப்பா.",
  },
  who_was_name: {
    hi: "मुझे बहुत दुख है। {name} आपके क्या लगते थे? जैसे, मेरे पति, मेरे पिताजी।",
    en: "I am so sorry. Who was {name} to you? For example, my husband, my father.",
    ta: "மிகவும் வருந்துகிறேன். {name} உங்களுக்கு என்ன உறவு? உதாரணமாக, என் கணவர், என் அப்பா.",
  },
  multi_death: {
    hi: "मुझे बहुत, बहुत दुख है। हर व्यक्ति का दावा अलग फ़ॉर्म पर होता है, इसलिए एक-एक करके भरते हैं, पहले {n} का। यह पूरा होने पर, अगले के लिए नया दावा शुरू कीजिए।",
    en: "I am so very sorry. Each person's claim is a separate form, so let's do one at a time, starting with {n}. When this one is done, start a new claim for the next.",
    ta: "மிக மிக வருந்துகிறேன். ஒவ்வொருவரின் கோரிக்கையும் தனிப் படிவம், எனவே ஒவ்வொன்றாக நிரப்புவோம், முதலில் {n}. இது முடிந்ததும், அடுத்தவருக்குப் புதிய கோரிக்கையைத் தொடங்குங்கள்.",
  },
  alive_note: {
    hi: "मुझे बहुत दुख है, उम्मीद है वे जल्दी ठीक हो जाएँ। मैं मृत्यु के बाद का दावा फ़ॉर्म भरती हूँ, इसलिए अभी भरने को कोई फ़ॉर्म नहीं है।",
    en: "I am so sorry, and I hope they get well soon. I fill the claim form after a death, so there is no form to fill for this now.",
    ta: "மிகவும் வருந்துகிறேன், அவர் விரைவில் குணமடைய வேண்டுகிறேன். மரணத்துக்குப் பிறகான கோரிக்கைப் படிவத்தை நான் நிரப்புகிறேன், எனவே இப்போது நிரப்ப எந்தப் படிவமும் இல்லை.",
  },
  missing_note: {
    hi: "मुझे बहुत दुख है। उम्मीद है वे जल्दी मिल जाएँ।",
    en: "I am so sorry. I hope they are found soon.",
    ta: "மிகவும் வருந்துகிறேன். அவர் விரைவில் கிடைக்க வேண்டுகிறேன்.",
  },
  offramp_misheard: {
    hi: "अगर मैं ग़लत समझी हूँ, और किसी का देहांत हुआ है, तो बताइए किसका।",
    en: "If I have misunderstood, and someone has passed away, please tell me who.",
    ta: "நான் தவறாகப் புரிந்துகொண்டிருந்தால், யாராவது இறந்திருந்தால், யார் என்று சொல்லுங்கள்.",
  },
  later_ok: {
    hi: "ज़रूर, कोई जल्दी नहीं। जब मन हो, माइक दबाकर बोलिए, हम यहीं से आगे बढ़ेंगे।",
    en: "Of course, there is no hurry. Whenever you are ready, press the mic and we will continue from here.",
    ta: "நிச்சயமாக, அவசரம் இல்லை. நீங்கள் தயாரானதும் மைக்கை அழுத்திப் பேசுங்கள், இங்கிருந்தே தொடர்வோம்.",
  },
  date_heard: { hi: "{date}, लिख लिया।", en: "{date}, noted.", ta: "{date}, குறித்துக்கொண்டேன்." },
  date_future: {
    hi: "मैंने {date} सुना, वह तारीख़ अभी आई नहीं है। जिस दिन यह हुआ, वह तारीख़ बताइए। मृत्यु प्रमाण पत्र पर लिखी होती है।",
    en: "I heard {date}, and that date has not come yet. Please tell me the date it happened; it is written on the death certificate.",
    ta: "நான் {date} என்று கேட்டேன், அந்தத் தேதி இன்னும் வரவில்லை. இது நடந்த தேதியைச் சொல்லுங்கள், இறப்புச் சான்றிதழில் எழுதியிருக்கும்.",
  },
  accident_when_unknown: {
    hi: "कोई बात नहीं। फ़ॉर्म पर हादसे की तारीख़ खाली छोड़ देंगे, वह बैंक में भरी जा सकती है।",
    en: "That's alright. I'll leave the accident date blank on the form; it can be filled in at the bank.",
    ta: "பரவாயில்லை. படிவத்தில் விபத்துத் தேதியைக் காலியாக விடுகிறேன், அதை வங்கியில் நிரப்பலாம்.",
  },
  cause_poison: {
    hi: "बहुत दुख हुआ। क्या पता है कि ज़हर कैसे लगा: किसी हादसे से, जैसे खेत में दवा छिड़कते समय, या किसी और तरह? पता न हो तो बोलिए, पता नहीं। पोस्टमार्टम रिपोर्ट में लिखा होगा।",
    en: "I'm so sorry. Do you know how the poison was taken: by accident, for example while spraying in the field, or some other way? If you don't know, just say so; the post-mortem report will say.",
    ta: "மிகவும் வருந்துகிறேன். விஷம் எப்படி உடலில் சேர்ந்தது என்று தெரியுமா: விபத்தாகவா, உதாரணமாக வயலில் மருந்து தெளிக்கும்போது, அல்லது வேறு விதமாகவா? தெரியாவிட்டால் சொல்லுங்கள்; பிரேதப் பரிசோதனை அறிக்கையில் இருக்கும்.",
  },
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
  passbook_kept: {
    hi: "पासबुक मिल गई, धन्यवाद। दो-एक बातें और पूछकर, उसमें प्रीमियम की एंट्री देखती हूँ।",
    en: "Got the passbook, thank you. I'll check its premium entries once I've asked a couple more things.",
    ta: "பாஸ்புக் கிடைத்தது, நன்றி. இன்னும் ஓரிரு விவரங்கள் கேட்டுவிட்டு, அதில் பிரீமியம் பதிவுகளைப் பார்க்கிறேன்.",
  },
  that_scheme: { hi: "उस योजना", en: "that scheme", ta: "அந்தத் திட்டம்" },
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

  /** Said on the verdict card; in voice only, where there is no card, said aloud before the verdict. */
  not_bank_decision: {
    hi: "यह आसरा की जाँच है, बैंक का फ़ैसला नहीं। दावा बैंक और बीमा कंपनी तय करते हैं।",
    en: "This is Aasra's check, not the bank's decision. The bank and insurer decide the claim.",
    ta: "இது ஆஸ்ராவின் சரிபார்ப்பு, வங்கியின் முடிவு அல்ல. வங்கியும் காப்பீட்டு நிறுவனமும் தான் முடிவு செய்யும்.",
  },

  // ---------------- voice only: the lines above, without pointing at the screen ----------------
  // Each is its screen version with the part that points at the screen ("below", "tap", "type", "the
  // list") taken out, so no new wording is added. Where a place has to be named, it is the sentence
  // voice only already uses (ui-copy voPassbook).
  done_vo: {
    hi: "आपका फ़ॉर्म तैयार है। {forms} बैंक जाते समय ये काग़ज़ साथ ले जाइए: {docs}। हस्ताक्षर बैंक में ही कीजिए। मुझे उम्मीद है यह आपके परिवार के काम आएगा।",
    en: "Your form is ready. {forms} Take these papers to the bank: {docs}. Sign only at the bank. I hope this helps your family.",
    ta: "உங்கள் படிவம் தயார். {forms} வங்கிக்கு இந்த ஆவணங்களை எடுத்துச் செல்லுங்கள்: {docs}. வங்கியில் மட்டுமே கையெழுத்திடுங்கள். இது உங்கள் குடும்பத்துக்கு உதவும் என்று நம்புகிறேன்.",
  },
  retry_example_vo: {
    hi: "जैसे, आप बोल सकते हैं: {example}।",
    en: "For example, you could say: {example}.",
    ta: "உதாரணமாக, இப்படிச் சொல்லலாம்: {example}.",
  },
  still_missing_vo: {
    hi: "अभी {docs} बनवाना बाकी है।",
    en: "You still need to get {docs}.",
    ta: "இன்னும் {docs} வாங்க வேண்டும்.",
  },
  frustrated_vo: {
    hi: "माफ़ कीजिए, ग़लती मेरी है। थोड़े शब्दों में बोलिए।",
    en: "I'm sorry, that's my fault. Say it in a few words.",
    ta: "மன்னிக்கவும், தவறு என்னுடையது. சில வார்த்தைகளில் சொல்லுங்கள்.",
  },
  passbook_go_vo: {
    hi: "ठीक है। फ़ोटो वाला बटन बड़े बटन के ठीक ऊपर है।",
    en: "Alright. The photo button is just above the big button.",
    ta: "சரி. புகைப்படப் பொத்தான் பெரிய பொத்தானுக்குச் சற்று மேலே உள்ளது.",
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
  // A third of claimants were asked for papers the form does not list, mostly ID and address proof
  // (MicroSave, "Securing the Masses", Policy Brief 20, 2017).
  brief_address_proof: {
    hi: "आपके पते के सबूत की फ़ोटोकॉपी, जैसे राशन कार्ड या वोटर ID, अगर माँगें तो",
    en: "a photocopy of your address proof, like a ration card or voter ID, in case they ask",
    ta: "உங்கள் முகவரிச் சான்றின் நகல், ரேஷன் அட்டை அல்லது வாக்காளர் அட்டை போல, கேட்டால் கொடுக்க",
  },
  brief_extra_paper: {
    hi: "अगर बैंक कोई ऐसा काग़ज़ माँगे जो फ़ॉर्म में नहीं लिखा, तो उनसे लिखकर देने को कहिए कि कौन-सा, ताकि दोबारा सिर्फ़ एक बार आना पड़े।",
    en: "If the bank asks for a paper the form does not list, ask them to write down which one, so you only need to come back once.",
    ta: "படிவத்தில் இல்லாத ஆவணத்தை வங்கி கேட்டால், அது எது என்று எழுதித் தரச் சொல்லுங்கள், அப்போது ஒருமுறை மட்டுமே திரும்ப வர வேண்டியிருக்கும்.",
  },
  // ---- Other money to ask about (next-steps.ts): questions, never promises ----
  more_intro: {
    hi: "इनके बारे में भी पूछिए। हर एक के अपने नियम हैं, फ़ैसला वही दफ़्तर करता है।",
    en: "Ask about these too. Each has its own rules, and that office decides.",
    ta: "இவை பற்றியும் கேளுங்கள். ஒவ்வொன்றுக்கும் தனி விதிகள் உண்டு, அந்த அலுவலகமே முடிவு செய்யும்.",
  },
  more_own_account: {
    hi: "{n} के अपने खाते में जो पैसा है, उसका दावा अलग होता है। बैंक से पूछिए कि उसके लिए क्या करना है।",
    en: "The money in {n}'s own account is a separate claim. Ask the bank how to claim it.",
    ta: "{n} அவர்களின் சொந்தக் கணக்கில் உள்ள பணத்துக்குத் தனியாகக் கோர வேண்டும். அதற்கு என்ன செய்ய வேண்டும் என்று வங்கியிடம் கேளுங்கள்.",
  },
  more_apy: {
    hi: "पासबुक में अटल पेंशन योजना की किस्तें दिखती हैं। बैंक को देहांत की ख़बर दीजिए, और पूछिए कि यह योजना पति या पत्नी को, या नॉमिनी को क्या देती है।",
    en: "The passbook shows Atal Pension Yojana payments. Tell the bank about the death, and ask what the scheme pays the husband or wife, or the nominee.",
    ta: "பாஸ்புக்கில் அடல் ஓய்வூதியத் திட்டத் தவணைகள் தெரிகின்றன. இறப்பை வங்கிக்குத் தெரிவியுங்கள், இந்தத் திட்டம் கணவருக்கோ மனைவிக்கோ, அல்லது நாமினிக்கோ என்ன தரும் என்று கேளுங்கள்.",
  },
  more_rupay: {
    hi: "अगर {n} का खाता जन धन खाता था और उसके साथ RuPay कार्ड था, तो कार्ड के अपने दुर्घटना बीमा के बारे में पूछिए: {before}, या {after} अगर खाता {date} के बाद खुला था।",
    en: "If {n}'s account was a Jan Dhan account with a RuPay card, ask about the card's own accident insurance: {before}, or {after} if the account was opened after {date}.",
    ta: "{n} அவர்களின் கணக்கு RuPay அட்டையுடன் கூடிய ஜன் தன் கணக்கு என்றால், அந்த அட்டையின் விபத்துக் காப்பீடு பற்றிக் கேளுங்கள்: {before}, அல்லது கணக்கு {date}க்குப் பிறகு திறக்கப்பட்டிருந்தால் {after}.",
  },
  more_edli: {
    hi: "अगर {n} की तनख़्वाह से PF कटता था और देहांत उसी नौकरी में रहते हुए हुआ, तो PF दफ़्तर (EPFO) भी बीमा देता है, कम से कम {min}, उसी को जिसे PF का पैसा मिलता है। जहाँ काम करते थे वहाँ, या EPFO दफ़्तर में पूछिए।",
    en: "If {n} had PF cut from the salary and died while still in that job, the PF office (EPFO) also pays insurance, at least {min}, to whoever gets the PF money. Ask the employer or the EPFO office.",
    ta: "{n} அவர்களின் சம்பளத்தில் PF பிடிக்கப்பட்டு, அந்த வேலையில் இருக்கும்போதே இறந்திருந்தால், PF அலுவலகமும் (EPFO) காப்பீடு தரும், குறைந்தது {min}, PF பணம் பெறுபவருக்கு. வேலை செய்த இடத்திலோ EPFO அலுவலகத்திலோ கேளுங்கள்.",
  },
  // ---- If the claim is refused, or nobody answers (next-steps.ts ESCALATION) ----
  brief_refused: {
    hi: "अगर बैंक दावा आगे न भेजे, या बीमा कंपनी मना कर दे या जवाब न दे: पहले उन्हें लिखकर शिकायत दीजिए, और तारीख़ वाली एक कॉपी अपने पास रखिए। बैंक {bankDays} दिन में जवाब न दे, तो आप RBI लोकपाल से शिकायत कर सकते हैं। बीमा कंपनी मना करे, या एक महीने में जवाब न दे, तो एक साल के अंदर बीमा लोकपाल से शिकायत कर सकते हैं। दोनों ऑनलाइन हो सकती हैं। ये कदम काग़ज़ों में भी छपे हैं।",
    en: "If the bank does not send the claim on, or the insurer says no or does not answer: first complain to them in writing, and keep a copy with the date. If the bank does not reply in {bankDays} days, you can complain to the RBI Ombudsman. If the insurer says no, or does not reply in a month, you can complain to the Insurance Ombudsman, within a year. Both can be done online. These steps are printed in the packet too.",
    ta: "வங்கி கோரிக்கையை அனுப்பவில்லை என்றால், அல்லது காப்பீட்டு நிறுவனம் மறுத்தால் அல்லது பதில் தரவில்லை என்றால்: முதலில் அவர்களிடம் எழுத்துமூலம் புகார் கொடுங்கள், தேதியுடன் ஒரு நகலை வைத்துக்கொள்ளுங்கள். வங்கி {bankDays} நாட்களில் பதில் தரவில்லை என்றால், RBI குறைதீர்ப்பாளரிடம் புகார் செய்யலாம். காப்பீட்டு நிறுவனம் மறுத்தால், அல்லது ஒரு மாதத்தில் பதில் தரவில்லை என்றால், ஒரு வருடத்திற்குள் காப்பீட்டு குறைதீர்ப்பாளரிடம் புகார் செய்யலாம். இரண்டையும் ஆன்லைனில் செய்யலாம். இந்தப் படிகள் தொகுப்பிலும் அச்சிடப்பட்டுள்ளன.",
  },
  // ---- Voice commands: everything on the screen can be asked for out loud ----
  rb_intro: { hi: "अब तक फ़ॉर्म में यह लिखा है।", en: "Here is what is on the form so far.", ta: "இதுவரை படிவத்தில் இருப்பது இது." },
  rb_intro_done: { hi: "फ़ॉर्म में यह लिखा है।", en: "Here is what the form says.", ta: "படிவத்தில் இருப்பது இது." },
  rb_nothing: { hi: "अभी फ़ॉर्म में कुछ नहीं लिखा है।", en: "Nothing is on the form yet.", ta: "படிவத்தில் இன்னும் எதுவும் எழுதவில்லை." },
  rb_fact: { hi: "{label}: {v}।", en: "{label}: {v}.", ta: "{label}: {v}." },
  rb_who: { hi: "रिश्ता", en: "Who died", ta: "இறந்தவர்" },
  rb_name: { hi: "नाम", en: "Name", ta: "பெயர்" },
  rb_deathDate: { hi: "देहांत की तारीख़", en: "Date of death", ta: "இறந்த தேதி" },
  rb_cause: { hi: "कैसे हुआ", en: "Cause", ta: "காரணம்" },
  rb_accident: { hi: "दुर्घटना कब हुई", en: "Accident", ta: "விபத்து நடந்தது" },
  rb_same_day: { hi: "उसी दिन", en: "the same day", ta: "அதே நாள்" },
  rb_place: { hi: "जगह", en: "Place", ta: "இடம்" },
  rb_age_fact: { hi: "उम्र: {n} साल।", en: "Age: {n} years.", ta: "வயது: {n}." },
  rb_address: { hi: "पता", en: "Address", ta: "முகவரி" },
  rb_pin: { hi: "पिन कोड", en: "PIN code", ta: "பின் கோடு" },
  rb_account: { hi: "खाता नंबर", en: "Account number", ta: "கணக்கு எண்" },
  rb_bank: { hi: "बैंक", en: "Bank", ta: "வங்கி" },
  rb_claimant: { hi: "आपका नाम", en: "Your name", ta: "உங்கள் பெயர்" },
  rb_claimant_other: { hi: "नॉमिनी", en: "Nominee", ta: "நாமினி" },
  rb_guardian: { hi: "आपकी तरफ़ से साइन करने वाले", en: "Signing for you", ta: "உங்களுக்காகக் கையெழுத்திடுபவர்" },
  rb_minor: { hi: "नाबालिग नॉमिनी", en: "Minor nominee", ta: "மைனர் நாமினி" },
  rb_mobile: { hi: "मोबाइल नंबर", en: "Mobile number", ta: "மொபைல் எண்" },
  rb_payee: { hi: "पैसा इस खाते में आएगा", en: "Money to be paid into", ta: "பணம் வர வேண்டிய கணக்கு" },
  rb_payeeBank: { hi: "उस खाते का बैंक", en: "That account's bank", ta: "அந்தக் கணக்கின் வங்கி" },
  rb_ifsc: { hi: "IFSC", en: "IFSC", ta: "IFSC" },
  rb_kyc: { hi: "पहचान पत्र", en: "ID card", ta: "அடையாள அட்டை" },
  rb_docs: { hi: "आपके पास के कागज़", en: "Papers you have", ta: "உங்களிடம் உள்ள ஆவணங்கள்" },
  progress_before: {
    hi: "बीमे के बारे में बताने से पहले लगभग {n} सवाल और।",
    en: "About {n} more questions, then I will tell you about the insurance.",
    ta: "இன்னும் சுமார் {n} கேள்விகள், பிறகு காப்பீடு பற்றிச் சொல்கிறேன்.",
  },
  progress_before_one: {
    hi: "बस यही एक सवाल, फिर मैं बीमे के बारे में बताऊँगी।",
    en: "Just this question, then I will tell you about the insurance.",
    ta: "இந்த ஒரு கேள்வி மட்டும், பிறகு காப்பீடு பற்றிச் சொல்கிறேன்.",
  },
  progress_after: {
    hi: "फ़ॉर्म पूरा होने में लगभग {n} सवाल और।",
    en: "About {n} more questions, then the form is ready.",
    ta: "இன்னும் சுமார் {n} கேள்விகள், பிறகு படிவம் தயார்.",
  },
  progress_after_one: { hi: "बस यह आख़िरी सवाल है।", en: "This is the last question.", ta: "இதுதான் கடைசிக் கேள்வி." },
  progress_done: { hi: "सवाल पूरे हो गए। फ़ॉर्म तैयार है।", en: "The questions are finished. The form is ready.", ta: "கேள்விகள் முடிந்தன. படிவம் தயார்." },
  help: {
    hi: "जवाब अपने शब्दों में दीजिए, जैसे किसी से बात कर रहे हों। बीच में कभी भी कह सकते हैं: फिर से बोलिए, पढ़कर सुनाइए, कितने सवाल बाकी हैं, या धीरे बोलिए।",
    en: "Answer in your own words, as you would to a person. At any time you can say: say that again, read it back, how many questions are left, or speak slowly.",
    ta: "உங்கள் சொந்த வார்த்தைகளில், ஒருவரிடம் பேசுவது போல பதில் சொல்லுங்கள். எப்போது வேண்டுமானாலும் சொல்லலாம்: மீண்டும் சொல்லுங்கள், படித்துக் காட்டுங்கள், எத்தனை கேள்விகள் உள்ளன, அல்லது மெதுவாகப் பேசுங்கள்.",
  },
  help_done: {
    hi: "आप कह सकते हैं: बैंक में क्या बोलना है, फ़ॉर्म पढ़कर सुनाइए, या फ़ॉर्म सेव कीजिए।",
    en: "You can say: what do I say at the bank, read the form, or save the form.",
    ta: "நீங்கள் சொல்லலாம்: வங்கியில் என்ன சொல்ல வேண்டும், படிவத்தைப் படித்துக் காட்டுங்கள், அல்லது படிவத்தைச் சேமியுங்கள்.",
  },
  pace_slower: { hi: "ठीक है, मैं धीरे बोलूँगी।", en: "Okay, I will speak more slowly.", ta: "சரி, மெதுவாகப் பேசுகிறேன்." },
  pace_faster: { hi: "ठीक है, मैं थोड़ा जल्दी बोलूँगी।", en: "Okay, I will speak a little faster.", ta: "சரி, கொஞ்சம் வேகமாகப் பேசுகிறேன்." },
  brief_not_yet: {
    hi: "बैंक में क्या कहना है, यह मैं सवाल पूरे होने के बाद बताऊँगी।",
    en: "I will tell you what to say at the bank once the questions are finished.",
    ta: "வங்கியில் என்ன சொல்ல வேண்டும் என்பதைக் கேள்விகள் முடிந்ததும் சொல்கிறேன்.",
  },
  saving: {
    hi: "फ़ॉर्म इस फ़ोन में सेव कर रही हूँ। किसी भरोसेमंद व्यक्ति से इसे बैंक के लिए प्रिंट करवा लीजिए।",
    en: "I am saving the form on this phone. Someone you trust can print it for the bank.",
    ta: "படிவத்தை இந்த போனில் சேமிக்கிறேன். நம்பிக்கையான ஒருவரிடம் வங்கிக்காக அதை அச்சிட்டு வாங்குங்கள்.",
  },
  save_not_yet: {
    hi: "सवाल पूरे होते ही फ़ॉर्म सेव कर सकते हैं।",
    en: "You can save the form as soon as the questions are finished.",
    ta: "கேள்விகள் முடிந்தவுடன் படிவத்தைச் சேமிக்கலாம்.",
  },
  counter_read_to_me: {
    hi: "मुझे ठीक से दिखाई नहीं देता। साइन करने से पहले कृपया फ़ॉर्म पढ़कर सुना दीजिए।",
    en: "I cannot see well. Before I sign, could you please read the form to me?",
    ta: "எனக்குக் கண் சரியாகத் தெரியாது. கையெழுத்திடும் முன், தயவுசெய்து படிவத்தைப் படித்துக் காட்டுங்கள்.",
  },
} satisfies Record<string, Entry>;

export type CopyKey = keyof typeof COPY;

/** True if the line has a {name} slot, in English (every language has the same slots). */
export function uses(key: CopyKey, name: string): boolean {
  return COPY[key].en.includes(`{${name}}`);
}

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
  natural_calamity: { hi: "प्राकृतिक आपदा", en: "a natural disaster", ta: "இயற்கைப் பேரிடர்" },
  murder: { hi: "हत्या", en: "a murder", ta: "கொலை" },
  other_accident: { hi: "दुर्घटना", en: "an accident", ta: "விபத்து" },
  suicide: { hi: "आत्महत्या", en: "suicide", ta: "தற்கொலை" },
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

/** "14416" read one digit at a time, the way a helpline number is said. */
export function digitsSpoken(digits: string, lang: Lang): string {
  return [...digits].map((d) => DIGIT_WORDS[lang][Number(d)] ?? d).join(" ");
}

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
/**
 * Said on the second miss at a question, after asking it again: one answer in the shape the parser
 * reads, so the family hears what kind of answer fits. Keyed by dialogue step. The mobile number is the
 * usual placeholder, not anyone's.
 */
export const RETRY_EXAMPLE: Record<string, Record<Lang, string>> = {
  who: { hi: "मेरे पति का देहांत हुआ", en: "my husband passed away", ta: "என் கணவர் இறந்துவிட்டார்" },
  name: { hi: "उनका नाम रमेश कुमार था", en: "his name was Ramesh Kumar", ta: "அவர் பெயர் ரமேஷ் குமார்" },
  deathDate: { hi: "बीस नवंबर", en: "20 November", ta: "நவம்பர் 20" },
  cause: { hi: "सड़क दुर्घटना में, या बीमारी से", en: "in a road accident, or from an illness", ta: "சாலை விபத்தில், அல்லது நோயால்" },
  accidentWhen: { hi: "उसी दिन, शाम सात बजे", en: "the same day, at 7 in the evening", ta: "அதே நாள், மாலை 7 மணி" },
  accidentTime: { hi: "शाम सात बजे", en: "7 in the evening", ta: "மாலை 7 மணி" },
  age: { hi: "लगभग पैंतालीस साल", en: "about 45", ta: "சுமார் 45 வயது" },
  address: { hi: "गाँव मोहनपुर, ज़िला समस्तीपुर, बिहार", en: "village Mohanpur, district Samastipur, Bihar", ta: "திருமங்கலம், மதுரை மாவட்டம், தமிழ்நாடு" },
  pin: { hi: "आठ चार आठ एक शून्य एक", en: "8 4 8 1 0 1", ta: "6 2 5 0 0 1" },
  claimantRole: { hi: "हाँ, मैं ही नॉमिनी हूँ", en: "yes, I am the nominee", ta: "ஆம், நான்தான் நாமினி" },
  claimantName: { hi: "मेरा नाम सुनीता देवी है", en: "my name is Sunita Devi", ta: "என் பெயர் செல்வி" },
  claimantAge: { hi: "बयालीस साल", en: "42", ta: "42 வயது" },
  mobile: { hi: "नौ आठ सात छह पाँच, चार तीन दो एक शून्य", en: "9 8 7 6 5, 4 3 2 1 0", ta: "9 8 7 6 5, 4 3 2 1 0" },
  payeeAccount: { hi: "उसी शाखा में, खाता नंबर तीन आठ चार सात...", en: "the same branch, account number 3 8 4 7...", ta: "அதே கிளை, கணக்கு எண் 3 8 4 7..." },
  payeeBank: { hi: "स्टेट बैंक", en: "State Bank of India", ta: "இந்தியன் வங்கி" },
  kyc: { hi: "आधार कार्ड", en: "Aadhaar card", ta: "ஆதார் அட்டை" },
  docs: { hi: "मृत्यु प्रमाण पत्र है, एफआईआर नहीं है", en: "I have the death certificate, not the FIR", ta: "இறப்புச் சான்றிதழ் இருக்கு, FIR இல்லை" },
};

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
