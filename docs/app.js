/* HaqBol frontend — voice-first flow.
   Tries the backend API (/api/diagnose, /api/cases) first; if the API is
   unreachable (e.g. the static GitHub Pages copy), the same decision tree
   runs locally in LOCAL_ENGINE below, with identical cases and diagnoses.
   Never claims a live government connection. */

"use strict";

/* ------------------------------------------------------------------ */
/* i18n — UI chrome strings (content stays bilingual in the engine)   */
/* ------------------------------------------------------------------ */
const I18N = {
  hi: {
    brandTag: "बोलो, तुम्हारा हक़ कहाँ है",
    step1of5: "चरण 1 / 5",
    step2of5: "चरण 2 / 5",
    step3of5: "चरण 3 / 5",
    step4of5: "चरण 4 / 5",
    step5of5: "चरण 5 / 5",
    heroSub: "दो मिनट बोलो, अपनी भाषा में। सुनो पैसा कहाँ अटका है, और क्या करना है।",
    tapMic: "माइक दबाएँ, फिर बोलिए",
    listening: "सुन रहा हूँ… बोलिए",
    heard: "सुन लिया ✓",
    hearAloud: "सुनिए — यह क्या करता है",
    noMicTitle: "इस ब्राउज़र में माइक नहीं मिला।",
    noMicBody: "आप डेमो केस से भी पूरा फ़्लो देख सकते हैं, बिना बोले।",
    demoTitle: "डेमो केस आज़माएँ — बिना बोले",
    demoSub: "चार असली जैसे केस। एक दबाएँ, पूरा फ़्लो चलेगा।",
    honesty: "HaqBol सिर्फ़ seeded डेमो केस पर जाँच करता है — यह सरकारी खज़ाने या बैंक से live जुड़ा नहीं है। जाँच offline चलती है; बोलने के लिए internet चाहिए।",
    detailsTitle: "अपने बारे में बोलिए",
    detailsSub: "एक-एक करके बोलिए। कोई लंबा नंबर नहीं चाहिए।",
    speakAll: "एक साथ बोलिए — नाम, गाँव, पैसा",
    fName: "नाम",
    fVillage: "गाँव / शहर",
    fPayment: "कौन सा पैसा रुक गया?",
    fMonth: "पिछली बार पैसा कब आया था?",
    payPension: "बुढ़ापा पेंशन",
    payPmkisan: "PM-KISAN",
    payWages: "मज़दूरी",
    notHeard: "— अभी नहीं सुना",
    typeFallback: "माइक उपलब्ध नहीं है — यहाँ टाइप करके भी आगे बढ़ सकते हैं।",
    continueBtn: "आगे बढ़ें →",
    backBtn: "← वापस",
    readbackTitle: "मैंने यह सुना — सही है?",
    readbackSub: "हर लाइन को दबाकर फिर से सुन सकते हैं।",
    yesCorrect: "✓ हाँ, सही है",
    redoBtn: "↺ दोबारा बोलिए",
    qTitle: "बस 2–3 सवाल",
    nextQ: "अगला सवाल →",
    daysUnit: "दिन",
    qVoiceHint: "या माइक से बोलिए — “हाँ” या “नहीं”।",
    answerByVoice: "जवाब बोलकर दें",
    yesBtn: "✓ हाँ",
    noBtn: "✕ नहीं",
    diagTitle: "पता चल गया",
    nextStepTitle: "अब क्या करना है — एक काम",
    nOffice: "कहाँ जाना है",
    nPaper: "क्या लेकर जाना है",
    nDay: "कब जाना है",
    nPhone: "मदद के लिए कॉल करें",
    replayBtn: "फिर से सुनिए",
    remTitle: "याद दिलाऊँ?",
    remSub: "अगले deadline से पहले बोलकर याद दिला दूँगा।",
    restartBtn: "↺ नया चेक करें",
    micDenied: "माइक की permission नहीं मिली। आप डेमो केस या tap से आगे बढ़ सकते हैं।",
    micError: "माइक से सुन नहीं पाया। फिर से कोशिश करें, या tap से चुनिए।",
    needNameVillage: "पहले नाम और गाँव बोलिए या चुनिए।",
    needPayment: "पहले कौन सा पैसा रुक गया है, यह चुनिए।",
    needMonth: "पिछली बार पैसा कब आया था, यह चुनिए।",
    thinking: "सोच रहा हूँ…",
    reminderOn: "Reminder लग गया। Deadline से पहले याद दिला दूँगा।",
    reminderOff: "Reminder हटा दिया।",
    offlineNote: "Offline mode — diagnosis इसी फ़ोन पर चल रहा है।",
    introSpeech: "HaqBol। मेरा पैसा कब आएगा? दो मिनट बोलो, अपनी भाषा में। सुनो पैसा कहाँ अटका है, और क्या करना है। पेंशन, PM-KISAN, या मज़दूरी — तीनों के लिए।",
    wizName: "अपना नाम बोलिए",
    wizVillage: "अपने गाँव का नाम बोलिए",
    wizPayment: "कौन सा पैसा रुक गया है — पेंशन, PM-KISAN, या मज़दूरी?",
    wizMonth: "पिछली बार पैसा कब आया था?",
    heardAs: "सुना गया: ",
    nextBtn: "आगे →",
    confirmVoice: "“हाँ” बोलकर confirm करें",
    dontKnowBtn: "🤷 पता नहीं",
    shareWa: "WhatsApp पर भेजिए",
    checkAgainBtn: "↺ फिर से चेक करें",
    historyTitle: "पिछले चेक",
    historySub: "सिर्फ़ इस फ़ोन पर save होता है।",
    historyEmpty: "अभी कोई चेक नहीं हुआ।",
    moneyCameQ: "पैसा आया?",
    yesCame: "✓ हाँ, आया",
    noCame: "✕ नहीं आया",
    wageUnit: "₹ / दिन",
    voiceChrome: "आवाज़ Chrome या Edge ब्राउज़र में चलती है।",
    heroTitle: "मेरा पैसा कब आएगा?",
  },
  hg: {
    brandTag: "Bolo, tumhara haq kahan hai",
    step1of5: "Step 1 / 5", step2of5: "Step 2 / 5", step3of5: "Step 3 / 5",
    step4of5: "Step 4 / 5", step5of5: "Step 5 / 5",
    heroSub: "Do minute bolo, apni bhasha me. Suno paisa kahan atka hai, aur kya karna hai.",
    tapMic: "Mic dabayein, phir boliye",
    listening: "Sun raha hoon… boliye",
    heard: "Sun liya ✓",
    hearAloud: "Suniye — ye kya karta hai",
    noMicTitle: "Is browser me mic nahi mila.",
    noMicBody: "Aap demo case se bhi poora flow dekh sakte hain, bina bole.",
    demoTitle: "Demo case try karein — bina bole",
    demoSub: "Teen asal jaise case. Ek dabayein, poora flow chalega.",
    honesty: "HaqBol seeded demo cases par diagnosis karta hai — sarkari treasury ya bank se live juda nahi hai. Diagnosis offline chalta hai; bolna (speech recognition) ke liye internet chahiye.",
    detailsTitle: "Apne baare me boliye",
    detailsSub: "Ek-ek karke boliye. Koi lamba number nahi chahiye.",
    speakAll: "Ek saath boliye — naam, gaon, paisa",
    fName: "Naam", fVillage: "Gaon / Shahar", fPayment: "Kaunsa paisa ruk gaya?",
    fMonth: "Pichhli baar paisa kab aaya tha?",
    payPension: "Budhapa pension", payPmkisan: "PM-KISAN", payWages: "Majdoori",
    notHeard: "— abhi nahi suna",
    typeFallback: "Mic uplabdh nahi hai — yahan type karke bhi aage badh sakte hain.",
    continueBtn: "Aage badhein →", backBtn: "← Wapas",
    readbackTitle: "Maine ye suna — sahi hai?",
    readbackSub: "Har line ko dabakar phir se sun sakte hain.",
    yesCorrect: "✓ Haan, sahi hai", redoBtn: "↺ Dobara boliye",
    qTitle: "Bas 2–3 sawal", nextQ: "Agla sawal →", daysUnit: "din",
    qVoiceHint: "Ya mic se boliye — “haan” ya “nahi”.",
    answerByVoice: "Jawab bolkar dein",
    yesBtn: "✓ Haan", noBtn: "✕ Nahi",
    diagTitle: "Pata chal gaya",
    nextStepTitle: "Ab kya karna hai — ek kaam",
    nOffice: "Kahan jana hai", nPaper: "Kya lekar jana hai", nDay: "Kab jana hai", nPhone: "Madad ke liye call karein",
    replayBtn: "Phir se suniye",
    remTitle: "Yaad dilaun?", remSub: "Agle deadline se pehle bolkar yaad dila dunga.",
    restartBtn: "↺ Naya check karein",
    micDenied: "Mic ki permission nahi mili. Aap demo case ya tap se aage badh sakte hain.",
    micError: "Mic se sun nahi paya. Phir se koshish karein, ya tap se chuniye.",
    needNameVillage: "Pehle naam aur gaon boliye ya chuniye.",
    needPayment: "Pehle kaunsa paisa ruk gaya hai, ye chuniye.",
    needMonth: "Pichhli baar paisa kab aaya tha, ye chuniye.",
    thinking: "Soch raha hoon…",
    reminderOn: "Reminder lag gaya. Deadline se pehle yaad dila dunga.",
    reminderOff: "Reminder hata diya.",
    offlineNote: "Offline mode — diagnosis isi phone par chal raha hai.",
    introSpeech: "HaqBol. Mera paisa kab aayega? Do minute bolo, apni bhasha me. Suno paisa kahan atka hai, aur kya karna hai. Pension, PM-KISAN, ya majdoori — teenon ke liye.",
    wizName: "Apna naam boliye",
    wizVillage: "Apne gaon ka naam boliye",
    wizPayment: "Kaunsa paisa ruk gaya hai — pension, PM-KISAN, ya majdoori?",
    wizMonth: "Pichhli baar paisa kab aaya tha?",
    heardAs: "Suna gaya: ",
    nextBtn: "Aage →",
    confirmVoice: "“Haan” bolkar confirm karein",
    dontKnowBtn: "🤷 Pata nahi",
    shareWa: "WhatsApp par bhejiye",
    checkAgainBtn: "↺ Phir se check karein",
    historyTitle: "Pichle checks",
    historySub: "Sirf is phone par save hota hai.",
    historyEmpty: "Abhi koi check nahi hua.",
    moneyCameQ: "Paisa aaya?",
    yesCame: "✓ Haan, aaya",
    noCame: "✕ Nahi aaya",
    wageUnit: "₹ / din",
    voiceChrome: "Aawaz Chrome ya Edge browser me chalti hai.",
    heroTitle: "Mera paisa kab aayega?"
  },
  en: {
    brandTag: "Speak, and find what is yours",
    step1of5: "Step 1 / 5", step2of5: "Step 2 / 5", step3of5: "Step 3 / 5",
    step4of5: "Step 4 / 5", step5of5: "Step 5 / 5",
    heroSub: "Speak for two minutes, in your own language. Hear where your money is stuck, and what to do.",
    tapMic: "Tap the mic, then speak",
    listening: "Listening… please speak",
    heard: "Heard ✓",
    hearAloud: "Hear what this does",
    noMicTitle: "No mic found in this browser.",
    noMicBody: "You can still see the full flow using a demo case, without speaking.",
    demoTitle: "Try a demo case — no speaking needed",
    demoSub: "Four realistic cases. Tap one and the full flow runs.",
    honesty: "HaqBol diagnoses on seeded demo cases — it is not connected live to any government treasury or bank. Diagnosis works offline; speech recognition needs internet.",
    detailsTitle: "Tell us about yourself",
    detailsSub: "Say each thing one by one, or all at once. No long numbers needed.",
    speakAll: "Say it all at once — name, village, payment",
    fName: "Name", fVillage: "Village / Town", fPayment: "Which money stopped?",
    fMonth: "When did the money last come?",
    payPension: "Old-age pension", payPmkisan: "PM-KISAN", payWages: "Wages",
    notHeard: "— not heard yet",
    typeFallback: "Mic is not available — you can type here to continue.",
    continueBtn: "Continue →", backBtn: "← Back",
    readbackTitle: "This is what I heard — correct?",
    readbackSub: "Tap any line to hear it again.",
    yesCorrect: "✓ Yes, correct", redoBtn: "↺ Speak again",
    qTitle: "Just 2–3 questions", nextQ: "Next question →", daysUnit: "days",
    qVoiceHint: "Or answer by voice — say “yes” or “no”.",
    answerByVoice: "Answer by voice",
    yesBtn: "✓ Yes", noBtn: "✕ No",
    diagTitle: "Found it",
    nextStepTitle: "What to do now — one thing",
    nOffice: "Where to go", nPaper: "What to take", nDay: "When to go", nPhone: "Call for help",
    replayBtn: "Hear it again",
    remTitle: "Remind me?", remSub: "I will remind you by voice before the next deadline.",
    restartBtn: "↺ Start a new check",
    micDenied: "Mic permission was not given. You can continue with a demo case or by tapping.",
    micError: "Could not hear you. Try again, or tap to choose.",
    needNameVillage: "First tell us your name and village.",
    needPayment: "First choose which money stopped.",
    needMonth: "Choose when the money last came.",
    thinking: "Thinking…",
    reminderOn: "Reminder set. I will remind you before the deadline.",
    reminderOff: "Reminder removed.",
    offlineNote: "Offline mode — diagnosis is running on this phone.",
    introSpeech: "HaqBol. When will my money come? Speak for two minutes, in your own language. Hear where your money is stuck, and what to do. Pension, PM-KISAN, or wages.",
    wizName: "Please say your name",
    wizVillage: "Please say your village name",
    wizPayment: "Which money stopped — pension, PM-KISAN, or wages?",
    wizMonth: "When did the money last come?",
    heardAs: "Heard: ",
    nextBtn: "Next →",
    confirmVoice: "Confirm by saying “yes”",
    dontKnowBtn: "🤷 Don't know",
    shareWa: "Share on WhatsApp",
    checkAgainBtn: "↺ Check again",
    historyTitle: "Past checks",
    historySub: "Saved only on this phone.",
    historyEmpty: "No checks yet.",
    moneyCameQ: "Did the money come?",
    yesCame: "✓ Yes, it came",
    noCame: "✕ No, it didn't",
    wageUnit: "₹ / day",
    voiceChrome: "Voice works in Chrome or Edge browser.",
    heroTitle: "When will my money come?",
  },
};

/* Local engine mirror (used when the backend API is unreachable).    */
/* Identical stages, questions and cases as app/engine.py (v2).        */
/* Every date is computed from today — nothing is hardcoded.           */
const WEEKDAYS_HI = ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"];
const WEEKDAYS_HG = ["Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"];
const WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTH_NAMES_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function nextNov30(from) {
  const d = from || new Date();
  let y = d.getFullYear();
  let dl = new Date(y, 10, 30);
  if (d > dl) dl = new Date(y + 1, 10, 30);
  return dl;
}
function monthName(i, lang) {
  return lang === "hi" ? MONTH_NAMES_HI[i] : MONTH_NAMES[i];
}
function fmtDate(d, lang) {
  const wd = lang === "hi" ? WEEKDAYS_HI[(d.getDay() + 6) % 7]
    : lang === "hg" ? WEEKDAYS_HG[(d.getDay() + 6) % 7]
    : WEEKDAYS_EN[(d.getDay() + 6) % 7];
  return `${d.getDate()} ${monthName(d.getMonth(), lang)} ${d.getFullYear()}, ${wd}`;
}
function lifeCertDeadline(lang) {
  const d = nextNov30();
  if (lang === "hi") return `${fmtDate(d, "hi")} से पहले`;
  if (lang === "hg") return `${fmtDate(d, "hg")} se pehle`;
  return `before ${fmtDate(d, "en")}`;
}
function textFor(obj, base, lang) {
  const l = lang || state.lang;
  return obj[base + "_" + l] || obj[base + "_hi"] || obj[base + "_en"] || "";
}
const LANGS = ["hi", "en", "hg"];
const NEXT_LANG = { hi: "en", en: "hg", hg: "hi" };
const NEXT_LABEL = { hi: "English", en: "Hinglish", hg: "हिंदी" };
const NEXT_TITLE = { hi: "Switch to English", en: "Switch to Hinglish (Roman Hindi)", hg: "हिंदी में बदलें" };
const SPEECH_LANG = { hi: "hi-IN", hg: "hi-IN", en: "en-IN" };

const LOCAL_ENGINE = {
  questions: {
    pension: [
      { id: "registered", text_hi: "क्या आपका नाम पेंशन योजना में दर्ज है? क्या पेंशन पहले कभी आई है?", text_hg: "Kya aapka naam pension yojana me darj hai? Kya pension pehle kabhi aayi hai?", text_en: "Is your name registered in the pension scheme? Has the pension ever come before?", kind: "yesno" },
      { id: "life_cert", text_hi: "क्या आपने इस साल जीवन प्रमाण पत्र दिया है?", text_hg: "Kya aapne is saal jeevan praman patra (life certificate) diya hai?", text_en: "Did you give your life certificate this year?", hint_hi: "जीवन प्रमाण — हर साल देना होता है", hint_hg: "Jeevan Pramaan — har saal dena hota hai", hint_en: "Jeevan Pramaan — needed every year", kind: "yesno" },
      { id: "bank_changed", text_hi: "क्या आपका बैंक खाता बदला है या नया खाता खुला है?", text_hg: "Kya aapka bank khata badla hai ya naya khata khula hai?", text_en: "Did your bank account change, or did you open a new account?", kind: "yesno" },
      { id: "biometric_failed", text_hi: "क्या उँगली के निशान या चेहरे की जाँच (fingerprint / face scan) fail हुई थी?", text_hg: "Kya anguli ke nishan ya chehre ki jaanch (fingerprint / face scan) fail hui thi?", text_en: "Did the fingerprint or face scan fail?", kind: "yesno" },
    ],
    pmkisan: [
      { id: "registered", text_hi: "क्या आपका नाम PM-KISAN में दर्ज है? क्या किस्त पहले कभी आई है?", text_hg: "Kya aapka naam PM-KISAN me darj hai? Kya kist pehle kabhi aayi hai?", text_en: "Is your name registered in PM-KISAN? Has an instalment ever come before?", kind: "yesno" },
      { id: "ekyc_done", text_hi: "क्या आपकी eKYC / पहचान जाँच पूरी हो गई है?", text_hg: "Kya aapki eKYC / pehchan jaanch poori ho gayi hai?", text_en: "Is your eKYC / identity check done?", kind: "yesno" },
      { id: "bank_linked", text_hi: "क्या आपका बैंक खाता DBT के लिए link है?", text_hg: "Kya aapka bank khata DBT ke liye link hai?", text_en: "Is your bank account linked for DBT?", kind: "yesno" },
    ],
    wages: [
      { id: "registered", text_hi: "क्या आपका job card बना है? क्या इस काम की मज़दूरी पहले कभी मिली है?", text_hg: "Kya aapka job card bana hai? Kya is kaam ki majdoori pehle kabhi mili hai?", text_en: "Do you have a job card? Have you been paid for this work before?", kind: "yesno" },
      { id: "muster_closed", text_hi: "काम खत्म हुआ, उसकी entry हो गई?", text_hg: "Kaam khatm hua, uski entry ho gayi?", text_en: "Did the work end and get entered?", hint_hi: "Entry होने के बाद ही भुगतान शुरू होता है", hint_hg: "Entry hone ke baad hi bhugtan shuru hota hai", hint_en: "Payment starts only after the entry is made", label_hi: "मस्टर रोल", label_hg: "Muster roll", label_en: "Muster roll", kind: "yesno" },
      { id: "days_since_work", text_hi: "काम खत्म हुए कितने दिन हो गए?", text_hg: "Kaam khatm hue kitne din ho gaye?", text_en: "How many days has it been since the work ended?", kind: "number" },
      { id: "daily_wage", text_hi: "एक दिन की मज़दूरी कितनी है?", text_hg: "Ek din ki majdoori kitni hai?", text_en: "What is one day's wage?", kind: "number" },
      { id: "days_worked", text_hi: "कितने दिन काम किया था?", text_hg: "Kitne din kaam kiya tha?", text_en: "How many days did you work?", kind: "number" },
    ],
  },
  diagnoses: {
    not_enrolled: { stage_hi: "नाम योजना में दर्ज नहीं है", stage_hg: "Naam yojana me darj nahi hai", stage_en: "Name is not registered in the scheme", reason_hi: "आपका नाम इस योजना में दर्ज नहीं मिला, इसलिए पैसा कभी आया ही नहीं।", reason_hg: "Aapka naam is yojana me darj nahi mila, isliye paisa kabhi aaya hi nahi.", reason_en: "Your name is not registered in this scheme, so the money never came.", office_hi: "ग्राम पंचायत या अपने गाँव का CSC केंद्र", office_hg: "Gram panchayat ya apne gaon ka CSC kendra", office_en: "Gram panchayat or your village CSC centre", paper_hi: "Aadhaar card और bank passbook", paper_hg: "Aadhaar card aur bank passbook", paper_en: "Aadhaar card and bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    life_certificate_missed: { stage_hi: "जीवन प्रमाण पत्र नहीं दिया गया", stage_hg: "Jeevan praman patra nahi diya gaya", stage_en: "Life certificate not given", reason_hi: "आपका जीवन प्रमाण पत्र इस साल जमा नहीं हुआ, इसलिए पेंशन रुक गई है।", reason_hg: "Aapka jeevan praman patra is saal jama nahi hua, isliye pension ruk gayi hai.", reason_en: "Your life certificate was not submitted this year, so the pension stopped.", office_hi: "अपने गाँव का CSC केंद्र", office_hg: "Apne gaon ka CSC kendra", office_en: "Your village CSC centre", paper_hi: "Aadhaar card और bank passbook", paper_hg: "Aadhaar card aur bank passbook", paper_en: "Aadhaar card and bank passbook", day_hi: "", day_hg: "", day_en: "", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    bank_mismatch: { stage_hi: "बैंक खाता मेल नहीं खाता", stage_hg: "Bank khata mismatch hai", stage_en: "Bank account mismatch", reason_hi: "आपका बैंक खाता बदला है, इसलिए पैसा पुराने खाते पर अटक गया है।", reason_hg: "Aapka bank khata badla hai, isliye paisa purane khate par atak gaya hai.", reason_en: "Your bank account changed, so the money is stuck on the old account.", office_hi: "अपना बैंक और गाँव का CSC केंद्र", office_hg: "Apna bank aur gaon ka CSC kendra", office_en: "Your bank and your village CSC centre", paper_hi: "Aadhaar card, नई passbook और पुरानी passbook", paper_hg: "Aadhaar card, nayi passbook aur purani passbook", paper_en: "Aadhaar card, new passbook and old passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    biometric_fail: { stage_hi: "उँगली / चेहरे की जाँच fail हुई", stage_hg: "Anguli / chehre ki jaanch fail hui", stage_en: "Biometric check failed", reason_hi: "Fingerprint या face scan fail होने से आपकी पहचान पूरी नहीं हुई।", reason_hg: "Fingerprint ya face scan fail hone se aapki pehchan poori nahi hui.", reason_en: "The fingerprint or face scan failed, so your identity check is incomplete.", office_hi: "अपने गाँव का CSC केंद्र", office_hg: "Apne gaon ka CSC kendra", office_en: "Your village CSC centre", paper_hi: "Aadhaar card और bank passbook", paper_hg: "Aadhaar card aur bank passbook", paper_en: "Aadhaar card and bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    pension_sent_not_credited: { stage_hi: "पैसा भेजा गया, खाते में नहीं आया", stage_hg: "Paisa bheja gaya, khate me nahi aaya", stage_en: "Payment sent but not credited", reason_hi: "आपके काग़ज़ पूरे हैं। पैसा भेजा जा चुका है, बैंक में जमा होने में देर है।", reason_hg: "Aapke kagaz poore hain. Paisa bheja ja chuka hai, bank me jama hone me der hai.", reason_en: "Your papers are complete. The payment was sent; it is delayed reaching your bank.", office_hi: "अपना बैंक", office_hg: "Apna bank", office_en: "Your bank", paper_hi: "Bank passbook", paper_hg: "Bank passbook", paper_en: "Bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    ekyc_pending: { stage_hi: "eKYC / पहचान जाँच अधूरी है", stage_hg: "eKYC / pehchan jaanch adhoori hai", stage_en: "eKYC / identity check pending", reason_hi: "आपकी eKYC पूरी नहीं हुई, इसलिए PM-KISAN की किस्त रुक गई है।", reason_hg: "Aapki eKYC poori nahi hui, isliye PM-KISAN ki kist ruk gayi hai.", reason_en: "Your eKYC is not complete, so the PM-KISAN instalment stopped.", office_hi: "अपने गाँव का CSC केंद्र", office_hg: "Apne gaon ka CSC kendra", office_en: "Your village CSC centre", paper_hi: "Aadhaar card और bank passbook", paper_hg: "Aadhaar card aur bank passbook", paper_en: "Aadhaar card and bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "155261", phone_label_hi: "PM-KISAN helpline (toll free)", phone_label_hg: "PM-KISAN helpline (toll free)", phone_label_en: "PM-KISAN helpline (toll free)" },
    bank_not_linked: { stage_hi: "बैंक खाता DBT के लिए link नहीं है", stage_hg: "Bank khata DBT ke liye link nahi hai", stage_en: "Bank account not linked for DBT", reason_hi: "आपका बैंक खाता DBT से link नहीं है, इसलिए किस्त आपके खाते तक नहीं पहुँची।", reason_hg: "Aapka bank khata DBT se link nahi hai, isliye kist aapke khate tak nahi pahunchi.", reason_en: "Your bank account is not linked for DBT, so the instalment never reached your account.", office_hi: "अपना बैंक और गाँव का CSC केंद्र", office_hg: "Apna bank aur gaon ka CSC kendra", office_en: "Your bank and your village CSC centre", paper_hi: "Aadhaar card और bank passbook", paper_hg: "Aadhaar card aur bank passbook", paper_en: "Aadhaar card and bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "155261", phone_label_hi: "PM-KISAN helpline (toll free)", phone_label_hg: "PM-KISAN helpline (toll free)", phone_label_en: "PM-KISAN helpline (toll free)" },
    pmkisan_sent_not_credited: { stage_hi: "किस्त भेजी गई, खाते में नहीं आई", stage_hg: "Kist bheji gayi, khate me nahi aayi", stage_en: "Instalment sent but not credited", reason_hi: "आपके काग़ज़ पूरे हैं। किस्त भेजी जा चुकी है, बैंक में जमा होने में देर है।", reason_hg: "Aapke kagaz poore hain. Kist bheji ja chuki hai, bank me jama hone me der hai.", reason_en: "Your papers are complete. The instalment was sent; it is delayed reaching your bank.", office_hi: "अपना बैंक", office_hg: "Apna bank", office_en: "Your bank", paper_hi: "Bank passbook", paper_hg: "Bank passbook", paper_en: "Bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "155261", phone_label_hi: "PM-KISAN helpline (toll free)", phone_label_hg: "PM-KISAN helpline (toll free)", phone_label_en: "PM-KISAN helpline (toll free)" },
    muster_not_closed: { stage_hi: "काम की entry अभी नहीं हुई", stage_hg: "Kaam ki entry abhi nahi hui", stage_en: "Work entry not made yet", reason_hi: "काम खत्म हुआ, पर उसकी entry अभी नहीं हुई, इसलिए भुगतान शुरू नहीं हुआ।", reason_hg: "Kaam khatm hua, par uski entry abhi nahi hui, isliye bhugtan shuru nahi hua.", reason_en: "The work ended but the entry was not made yet, so payment has not started.", office_hi: "ग्राम पंचायत कार्यालय", office_hg: "Gram panchayat karyalaya", office_en: "Gram panchayat office", paper_hi: "Job card", paper_hg: "Job card", paper_en: "Job card", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    wages_late: { stage_hi: "मज़दूरी 15 दिन से ज़्यादा late है, मुआवज़ा बनता है", stage_hg: "Majdoori 15 din se zyada late hai, muavza banta hai", stage_en: "Wages delayed beyond 15 days, compensation is owed", reason_hi: "काम खत्म हुए 15 दिन से ज़्यादा हो गए। नियम के हिसाब से 16वें दिन से 0.05% प्रति दिन का मुआवज़ा बनता है।", reason_hg: "Kaam khatm hue 15 din se zyada ho gaye. Niyam ke hisab se 16th din se 0.05% prati din ka muavza banta hai.", reason_en: "It has been more than 15 days since the work ended. From day 16, delay compensation of 0.05% per day is owed.", office_hi: "ग्राम पंचायत कार्यालय", office_hg: "Gram panchayat karyalaya", office_en: "Gram panchayat office", paper_hi: "Job card और bank passbook", paper_hg: "Job card aur bank passbook", paper_en: "Job card and bank passbook", day_hi: "अगले काम के दिन", day_hg: "Agle kaam ke din", day_en: "Next working day", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
    wages_due_soon: { stage_hi: "पैसा 15 दिन के अंदर आना है, अभी late नहीं है", stage_hg: "Paisa 15 din ke andar aana hai, abhi late nahi hai", stage_en: "Payment is due within 15 days, not late yet", reason_hi: "काम खत्म हुए 15 दिन पूरे नहीं हुए। पैसा इस समय सीमा के अंदर आना चाहिए।", reason_hg: "Kaam khatm hue 15 din poore nahi hue. Paisa is samay seema ke andar aana chahiye.", reason_en: "15 days have not passed since the work ended. The payment should arrive within this window.", office_hi: "कहीं जाने की ज़रूरत नहीं, इंतज़ार करें", office_hg: "Kahin jaane ki zaroorat nahi, intezar karein", office_en: "No need to go anywhere, please wait", paper_hi: "Job card अपने पास रखें", paper_hg: "Job card apne paas rakhein", paper_en: "Keep your job card with you", day_hi: "", day_hg: "", day_en: "", phone: "14599", phone_label_hi: "CSC citizen helpline (सोम–शनि, सुबह 9:30 – शाम 6)", phone_label_hg: "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)", phone_label_en: "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)" },
  },
  cases: [
    { id: "kamla-pension", name: "Kamla Devi", village: "Rampur", payment_type: "pension", last_payment_month: "October 2026", last_payment_month_hi: "अक्टूबर 2026", last_payment_month_hg: "October 2026", story_hi: "कमला देवी, 72 साल, बुढ़ापा पेंशन। पिछले महीने पैसा नहीं आया।", story_hg: "Kamla Devi, 72 saal, budhapa pension. Pichle mahine paisa nahi aaya.", story_en: "Kamla Devi, 72, old-age pension. The money did not come last month.", answers: { registered: true, life_cert: false, bank_changed: false, biometric_failed: false }, expected_stage: "life_certificate_missed" },
    { id: "ramesh-pmkisan", name: "Ramesh Kumar", village: "Rampur", payment_type: "pmkisan", last_payment_month: "June 2026", last_payment_month_hi: "जून 2026", last_payment_month_hg: "June 2026", story_hi: "रमेश कुमार, किसान। PM-KISAN की इस बार की किस्त नहीं आई।", story_hg: "Ramesh Kumar, kisan. PM-KISAN ki is baar ki kist nahi aayi.", story_en: "Ramesh Kumar, farmer. This PM-KISAN instalment did not come.", answers: { registered: true, ekyc_done: true, bank_linked: false }, expected_stage: "bank_not_linked" },
    { id: "sunita-wages", name: "Sunita Devi", village: "Rampur", payment_type: "wages", last_payment_month: "November 2026", last_payment_month_hi: "नवंबर 2026", last_payment_month_hg: "November 2026", story_hi: "सुनीता देवी, मज़दूर। काम खत्म हुए 20 दिन हो गए, पैसा नहीं आया।", story_hg: "Sunita Devi, majdoor. Kaam khatm hue 20 din ho gaye, paisa nahi aaya.", story_en: "Sunita Devi, wage worker. 20 days since the work ended, no payment.", answers: { registered: true, muster_closed: true, days_since_work: 20, daily_wage: 400, days_worked: 20 }, expected_stage: "wages_late", expected_compensation_inr: 20 },
    { id: "ramu-pension-chain", name: "Ramu Lal", village: "Rampur", payment_type: "pension", last_payment_month: "August 2026", last_payment_month_hi: "अगस्त 2026", last_payment_month_hg: "August 2026", story_hi: "रामू लाल, 68 साल। जीवन प्रमाण पत्र दिया, बैंक बदला, फिर भी पेंशन नहीं आई।", story_hg: "Ramu Lal, 68 saal. Life certificate diya, bank badla, phir bhi pension nahi aayi.", story_en: "Ramu Lal, 68. Life certificate given, bank changed, pension still did not come.", answers: { registered: true, life_cert: true, bank_changed: true, biometric_failed: true }, expected_stage: "biometric_fail", expected_secondary: "bank_mismatch" },
  ],
};

const PRIORITY = {
  pension: ["not_enrolled", "life_certificate_missed", "biometric_fail", "bank_mismatch", "pension_sent_not_credited"],
  pmkisan: ["not_enrolled", "ekyc_pending", "bank_not_linked", "pmkisan_sent_not_credited"],
  wages: ["not_enrolled", "muster_not_closed", "wages_late", "wages_due_soon"],
};

function localDiagnose(paymentType, answers) {
  const D = LOCAL_ENGINE.diagnoses;
  const qs = LOCAL_ENGINE.questions[paymentType];
  if (!qs) return { status: "error", error: "Unknown payment type" };
  for (const q of qs) {
    if (!(q.id in answers) || answers[q.id] == null) {
      return { status: "ambiguous", question: q, note_hi: "एक-एक करके सारे सवालों के जवाब से सही कारण मिलेगा।", note_hg: "Ek-ek karke saare sawalon ke jawab se sahi kaaran milega.", note_en: "Answering each question in turn finds the right cause." };
    }
  }
  if (paymentType === "wages" && answers.muster_closed === true && typeof answers.days_since_work !== "number") {
    return { status: "ambiguous", question: qs.find((x) => x.id === "days_since_work"), note_hi: "कितने दिन हुए, यह जानना ज़रूरी है।", note_hg: "Kitne din hue, ye jaanna zaroori hai.", note_en: "We need to know how many days it has been." };
  }
  const causes = [];
  if (paymentType === "pension") {
    if (answers.registered === false) causes.push("not_enrolled");
    if (answers.life_cert === false) causes.push("life_certificate_missed");
    if (answers.biometric_failed === true) causes.push("biometric_fail");
    if (answers.bank_changed === true) causes.push("bank_mismatch");
    if (!causes.length) causes.push("pension_sent_not_credited");
  } else if (paymentType === "pmkisan") {
    if (answers.registered === false) causes.push("not_enrolled");
    if (answers.ekyc_done === false) causes.push("ekyc_pending");
    if (answers.bank_linked === false) causes.push("bank_not_linked");
    if (!causes.length) causes.push("pmkisan_sent_not_credited");
  } else if (paymentType === "wages") {
    if (answers.registered === false) causes.push("not_enrolled");
    if (answers.muster_closed !== true) causes.push("muster_not_closed");
    else if (typeof answers.days_since_work === "number" && answers.days_since_work > 15) causes.push("wages_late");
    else if (typeof answers.days_since_work === "number") causes.push("wages_due_soon");
  }
  const order = {};
  PRIORITY[paymentType].forEach((s, i) => { order[s] = i; });
  causes.sort((a, b) => order[a] - order[b]);
  const primaryId = causes[0];
  const secondaryIds = causes.slice(1);
  const d = { stage_id: primaryId, ...D[primaryId], compensation_inr: 0, compensation_note_hi: "", compensation_note_hg: "", compensation_note_en: "", secondary_hi: "", secondary_hg: "", secondary_en: "", kab_aayega_hi: "", kab_aayega_hg: "", kab_aayega_en: "", amount_hi: "", amount_hg: "", amount_en: "", due_by_hi: "", due_by_hg: "", due_by_en: "", check_again_hi: "", check_again_hg: "", check_again_en: "" };
  if (primaryId === "life_certificate_missed") {
    d.day_hi = lifeCertDeadline("hi");
    d.day_hg = lifeCertDeadline("hg");
    d.day_en = lifeCertDeadline("en");
  }
  if (primaryId === "muster_not_closed" && answers.muster_closed === "unknown") {
    d.reason_hi = "Entry हुई या नहीं, यह पता नहीं है। पंचायत में job card दिखाकर पूछें — entry न हुई हो तो भुगतान शुरू नहीं होगा।";
    d.reason_hg = "Entry hui ya nahi, ye pata nahi hai. Panchayat me job card dikhakar poochhein — entry na hui ho to bhugtan shuru nahi hoga.";
    d.reason_en = "It is not known whether the entry was made. Ask at the panchayat with your job card — if the entry was not made, payment cannot start.";
  }
  const unknownNotes = {
    registered: ["नाम योजना में दर्ज है या नहीं", "naam yojana me darj hai ya nahi", "whether your name is registered in the scheme"],
    life_cert: ["जीवन प्रमाण पत्र दिया या नहीं", "jeevan praman patra diya ya nahi", "whether the life certificate was given"],
    bank_changed: ["बैंक खाता बदला या नहीं", "bank khata badla ya nahi", "whether the bank account changed"],
    biometric_failed: ["fingerprint या face scan fail हुई या नहीं", "fingerprint ya face scan fail hui ya nahi", "whether the fingerprint or face scan failed"],
    ekyc_done: ["eKYC पूरी हुई या नहीं", "eKYC poori hui ya nahi", "whether eKYC is done"],
    bank_linked: ["बैंक खाता DBT से link है या नहीं", "bank khata DBT se link hai ya nahi", "whether the bank account is linked for DBT"],
  };
  const partsHi = secondaryIds.map((s) => D[s].stage_hi);
  const partsHg = secondaryIds.map((s) => D[s].stage_hg);
  const partsEn = secondaryIds.map((s) => D[s].stage_en);
  for (const [k, v] of Object.entries(unknownNotes)) {
    if (answers[k] === "unknown") { partsHi.push(v[0]); partsHg.push(v[1]); partsEn.push(v[2]); }
  }
  if (partsHi.length) {
    d.secondary_hi = "और यह भी चेक करें: " + partsHi.join("; ") + "।";
    d.secondary_hg = "Aur ye bhi check karein: " + partsHg.join("; ") + ".";
    d.secondary_en = "Also check this: " + partsEn.join("; ") + ".";
  }
  d.kab_aayega_hi = `कब आएगा: 15 दिन बाद फिर से चेक करें। अगर पैसा तब भी न आए तो ${d.office_hi} दोबारा जाएँ।`;
  d.kab_aayega_hg = `Kab aayega: 15 din baad phir se check karein. Agar paisa tab bhi na aaye to ${d.office_hg} dobara jayein.`;
  d.kab_aayega_en = `When will it come: check again in 15 days. If the money still has not come, go to ${d.office_en} again.`;
  if (paymentType === "pension") {
    d.amount_hi = "दाँव पर: ₹200 महीना केंद्र पेंशन। एक साल रुका तो ₹2,400 से ज़्यादा। राज्य इसके अलग से देता है।";
    d.amount_hg = "Daanv par: ₹200 mahina kendra pension. Ek saal ruka to ₹2,400 se zyada. Rajya iske alag se deta hai.";
    d.amount_en = "At stake: ₹200 a month central pension. A year stopped is ₹2,400 or more. The state pays separately on top.";
  } else if (paymentType === "pmkisan") {
    d.amount_hi = "दाँव पर: ₹2,000 प्रति किस्त (साल में ₹6,000)।";
    d.amount_hg = "Daanv par: ₹2,000 prati kist (saal me ₹6,000).";
    d.amount_en = "At stake: ₹2,000 per instalment (₹6,000 a year).";
  } else if (typeof answers.daily_wage === "number" && typeof answers.days_worked === "number") {
    const unpaid = answers.daily_wage * answers.days_worked;
    d.amount_hi = `दाँव पर: लगभग ₹${unpaid.toLocaleString("en-IN")} की मज़दूरी (${answers.days_worked} दिन × ₹${answers.daily_wage})।`;
    d.amount_hg = `Daanv par: lagbhag ₹${unpaid.toLocaleString("en-IN")} ki majdoori (${answers.days_worked} din × ₹${answers.daily_wage}).`;
    d.amount_en = `At stake: about ₹${unpaid.toLocaleString("en-IN")} in wages (${answers.days_worked} days × ₹${answers.daily_wage}).`;
  } else {
    d.amount_hi = "दाँव पर: आपकी मज़दूरी। राशि job card पर लिखी दर से निकलेगी।";
    d.amount_hg = "Daanv par: aapki majdoori. Rashi job card par likhi dar se niklegi.";
    d.amount_en = "At stake: your wages. The amount follows from the rate on the job card.";
  }
  let daysLate = 0;
  if (paymentType === "wages" && answers.muster_closed === true && typeof answers.days_since_work === "number") {
    const days = answers.days_since_work;
    if (days > 15) {
      daysLate = days - 15;
      if (typeof answers.daily_wage === "number" && typeof answers.days_worked === "number") {
        const unpaid = answers.daily_wage * answers.days_worked;
        const comp = Math.round(unpaid * 0.0005 * daysLate * 100) / 100;
        d.compensation_inr = comp;
        d.compensation_note_hi = `${daysLate} दिन की देरी पर 0.05% प्रति दिन के हिसाब से लगभग ₹${comp} मुआवज़ा बनता है।`;
        d.compensation_note_hg = `${daysLate} din ki deri par 0.05% prati din ke hisab se lagbhag ₹${comp} muavza banta hai.`;
        d.compensation_note_en = `For ${daysLate} days of delay at 0.05% per day, about ₹${comp} compensation is owed.`;
      } else {
        d.compensation_note_hi = `${daysLate} दिन की देरी है। 0.05% प्रति दिन के हिसाब से मुआवज़ा बनता है, राशि job card पर लिखी मज़दूरी से निकलेगी।`;
        d.compensation_note_hg = `${daysLate} din ki deri hai. 0.05% prati din ke hisab se muavza banta hai, rashi job card par likhi majdoori se niklegi.`;
        d.compensation_note_en = `Delay is ${daysLate} days. Compensation of 0.05% per day is owed; the amount follows from the wages on the job card.`;
      }
    } else {
      const today = new Date();
      const dueBy = new Date(today); dueBy.setDate(today.getDate() + (15 - days));
      const checkAgain = new Date(today); checkAgain.setDate(today.getDate() + (16 - days));
      d.due_by_hi = `पैसा ${fmtDate(dueBy, "hi")} तक आना चाहिए।`;
      d.due_by_hg = `Paisa ${fmtDate(dueBy, "hg")} tak aana chahiye.`;
      d.due_by_en = `The payment should arrive by ${fmtDate(dueBy, "en")}.`;
      d.check_again_hi = `अगर न आए तो ${fmtDate(checkAgain, "hi")} को फिर से चेक करें।`;
      d.check_again_hg = `Agar na aaye to ${fmtDate(checkAgain, "hg")} ko phir se check karein.`;
      d.check_again_en = `If it has not come, check again on ${fmtDate(checkAgain, "en")}.`;
    }
  }
  return { status: "diagnosis", diagnosis: d, days_late: daysLate };
}


/* Helpers: speech, toast, loading, i18n                              */
/* ------------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const t = (key) => I18N[state.lang][key] || I18N.hi[key] || key;

const state = {
  lang: "hi",
  screen: "home",
  name: "", village: "", payment: "", month: "",
  answers: {}, unpaid_inr: null,
  currentQuestion: null, qIndex: 0, qTotal: 0,
  numValue: 20, numAnswer: null, numConfig: null,
  diagnosis: null, demoMode: false, offline: false,
  cases: LOCAL_ENGINE.cases,
};

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const speechOK = !!SpeechRecognition && !!window.speechSynthesis;

function speak(text, lang) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang || SPEECH_LANG[state.lang] || "hi-IN";
  u.rate = 0.95;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, 5000);
}

function showLoading(text) {
  $("loadingText").textContent = text || t("thinking");
  $("loading").hidden = false;
}
function hideLoading() { $("loading").hidden = true; }

function listenOnce(onInterim) {
  return new Promise((resolve, reject) => {
    if (!SpeechRecognition) return reject(new Error("unsupported"));
    const rec = new SpeechRecognition();
    rec.lang = SPEECH_LANG[state.lang] || "hi-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    let done = false;
    const finish = (fn, v) => { if (!done) { done = true; try { rec.stop(); } catch (e) {} fn(v); } };
    rec.onresult = (e) => {
      let interim = "";
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      if (interim && onInterim) onInterim(interim);
      if (finalText) finish(resolve, finalText);
    };
    rec.onerror = (e) => finish(reject, new Error(e.error || "listen-error"));
    rec.onend = () => finish(resolve, "");
    try { rec.start(); } catch (e) { finish(reject, e); }
    setTimeout(() => finish(resolve, ""), 12000);
  });
}

async function listenWithUI(btn, statusEl, onInterim) {
  if (!speechOK) { showToast(t("micDenied")); return ""; }
  if (btn) btn.classList.add("listening");
  if (statusEl) { statusEl.textContent = t("listening"); statusEl.classList.remove("heard"); }
  try {
    const text = await listenOnce(onInterim);
    if (statusEl && text) { statusEl.textContent = t("heard"); statusEl.classList.add("heard"); }
    return (text || "").trim();
  } catch (e) {
    showToast(e.message === "not-allowed" || e.message === "service-not-allowed" ? t("micDenied") : t("micError"));
    return "";
  } finally {
    if (btn) btn.classList.remove("listening");
  }
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
const SCREENS = { home: 1, details: 2, readback: 3, questions: 4, diagnosis: 5 };

function goto(screen) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $("screen-" + screen).classList.add("active");
  state.screen = screen;
  const step = SCREENS[screen];
  document.querySelectorAll(".step-dot").forEach((d) => {
    const n = +d.dataset.step;
    d.classList.toggle("active", n === step);
    d.classList.toggle("done", n < step);
  });
  $("progressLabel").textContent = t("step" + step + "of5");
  // Language toggle is always visible, on every screen, so a user who
  // does not understand Hinglish can switch at any point in the flow.
  $("helperToggle").style.visibility = "visible";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function applyLang() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (I18N[state.lang][key]) el.textContent = I18N[state.lang][key];
  });
  document.documentElement.lang = state.lang === "hg" ? "hi-Latn" : state.lang;
  const hero = document.querySelector(".hero");
  if (hero) hero.dataset.speak = t("heroTitle");
  $("helperToggle").setAttribute("aria-pressed", state.lang === "en" ? "true" : "false");
  // Button always shows the language you switch TO, in that language's own script.
  const helperLabel = document.querySelector(".helper-label");
  if (helperLabel) helperLabel.textContent = NEXT_LABEL[state.lang];
  $("helperToggle").title = NEXT_TITLE[state.lang];
  if ($("typeName")) $("typeName").placeholder = t("fName");
  if ($("typeVillage")) $("typeVillage").placeholder = t("fVillage");
  renderDemoCases();
  renderHistory();
  if (state.screen === "details") renderWizardStep(false);
  if (state.screen === "readback") renderReadback();
}

/* ------------------------------------------------------------------ */
/* Parsing spoken input: payment type, months, Hindi numbers           */
/* ------------------------------------------------------------------ */
const MONTHS = [
  ["january", "jan", "जनवरी"], ["february", "feb", "फ़रवरी", "फरवरी"],
  ["march", "mar", "मार्च"], ["april", "apr", "अप्रैल"],
  ["may", "मई"], ["june", "jun", "जून"],
  ["july", "jul", "जुलाई"], ["august", "aug", "अगस्त"],
  ["september", "sep", "सितंबर", "सितम्बर"], ["october", "oct", "अक्टूबर"],
  ["november", "nov", "नवंबर", "नवम्बर"], ["december", "dec", "दिसंबर", "दिसम्बर"],
];
const MONTH_NAMES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function detectPayment(text) {
  const s = " " + text.toLowerCase() + " ";
  if (/(pm[\s-]?kisan|kisan|kist|किसान|किस्त)/.test(s)) return "pmkisan";
  if (/(pension|budhapa|बुढ़ापा|बुधापा|पेंशन|pensioner|vidhwa|विधवा|old age)/.test(s)) return "pension";
  if (/(majdoor|majdoori|मजदूर|मजदूरी|मज़दूर|मज़दूरी|wage|mgnrega|kaam|काम)/.test(s)) return "wages";
  return "";
}

function detectMonth(text) {
  const s = text.toLowerCase();
  if (/pichl[aei]\s+(mahine|month)|last month|pichhla mahina|पिछला महीना|पिछले महीने/.test(s)) {
    const d = new Date(); d.setMonth(d.getMonth() - 1);
    return MONTH_NAMES[d.getMonth()] + " " + d.getFullYear();
  }
  for (let i = 0; i < MONTHS.length; i++) {
    for (const w of MONTHS[i]) if (s.includes(w)) return MONTH_NAMES[i] + " " + new Date().getFullYear();
  }
  return "";
}

const HINDI_NUMBERS = {
  ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhah: 6, chah: 6,
  saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14,
  pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnees: 19, bees: 20, beees: 20,
  ikkees: 21, baees: 22, teees: 23, chaubees: 24, pachees: 25, chhabbees: 26,
  sattaees: 27, atthaees: 28, untees: 29, tees: 30, ektees: 31,
};
const DEV_DIGITS = { "०": 0, "१": 1, "२": 2, "३": 3, "४": 4, "५": 5, "६": 6, "७": 7, "८": 8, "९": 9 };
const DEV_NUMBERS = { "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पाँच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12, "तेरह": 13, "चौदह": 14, "पंद्रह": 15, "सोलह": 16, "सत्रह": 17, "अठारह": 18, "उन्नीस": 19, "बीस": 20, "इक्कीस": 21, "बाईस": 22, "तेईस": 23, "चौबीस": 24, "पच्चीस": 25, "छब्बीस": 26, "सत्ताईस": 27, "अट्ठाईस": 28, "उनतीस": 29, "तीस": 30, "इकतीस": 31 };
function parseNumber(text) {
  const dev = text.replace(/[०-९]/g, (ch) => DEV_DIGITS[ch]);
  const m = dev.match(/\d+/);
  if (m) return parseInt(m[0], 10);
  for (const [w, n] of Object.entries(DEV_NUMBERS)) {
    if (text.includes(w)) return n;
  }
  const s = text.toLowerCase();
  for (const [w, n] of Object.entries(HINDI_NUMBERS)) {
    if (new RegExp(`\\b${w}\\b`).test(s)) return n;
  }
  return null;
}

function parseYesNo(text) {
  const s = text.toLowerCase().trim();
  if (/हाँ|हां|हा|जी/.test(s) || /^(haan|ha|han|yes|ji|bilkul|sahi hai)/.test(s) || s.includes("haan") || s === "yes") return true;
  if (/नहीं|नही|ना/.test(s) || /^(nahi|na|no|nahin|nahi hai)/.test(s) || s.includes("nahi") || s === "no") return false;
  return null;
}

function parseDontKnow(text) {
  const s = text.toLowerCase();
  return /पता नहीं|नहीं पता|मालूम नहीं|pata nahi|nahi pata|don't know|dont know|not sure|malum nahi|maalum nahi/.test(s);
}

/* ------------------------------------------------------------------ */
/* Details step                                                        */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Details wizard — one thing at a time, one short prompt each        */
/* ------------------------------------------------------------------ */
const WIZARD_STEPS = ["name", "village", "payment", "month"];
let wizardStep = 0;

// Month is stored in English ("October 2026") and displayed in the
// current language, so switching language mid-flow never leaves a
// stale month string in the old script.
function monthDisplay(monthStr, lang) {
  if (!monthStr) return monthStr;
  const m = monthStr.match(/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/);
  if (!m) return monthStr;
  return monthName(MONTH_NAMES.indexOf(m[1]), lang || state.lang) + " " + m[2];
}
function monthOptions() {
  const out = [];
  const d = new Date();
  for (let i = 1; i <= 4; i++) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(MONTH_NAMES[m.getMonth()] + " " + m.getFullYear());
  }
  return out;
}

function wizardPromptKey() {
  return { name: "wizName", village: "wizVillage", payment: "wizPayment", month: "wizMonth" }[WIZARD_STEPS[wizardStep]];
}

function wizardHasValue() {
  const s = WIZARD_STEPS[wizardStep];
  if (s === "name") return !!state.name;
  if (s === "village") return !!state.village;
  if (s === "payment") return !!state.payment;
  if (s === "month") return !!state.month;
  return false;
}

function renderWizardStep(speakPrompt = true) {
  const step = WIZARD_STEPS[wizardStep];
  const prompt = $("wizardPrompt");
  prompt.textContent = t(wizardPromptKey());
  prompt.dataset.speak = prompt.textContent;
  $("liveTranscript").hidden = true;
  $("liveTranscript").textContent = "";
  $("wizardStatus").textContent = t("tapMic");
  const field = $("wizardField");
  field.innerHTML = "";
  if (step === "name" || step === "village") {
    const box = document.createElement("div");
    box.className = "field-value" + ((step === "name" ? state.name : state.village) ? " filled" : "");
    box.textContent = (step === "name" ? state.name : state.village) || t("notHeard");
    field.appendChild(box);
  } else if (step === "payment") {
    const row = document.createElement("div");
    row.className = "chip-row";
    [["pension", "👵 " + t("payPension")], ["pmkisan", "🌾 " + t("payPmkisan")], ["wages", "👷 " + t("payWages")]].forEach(([val, label]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (state.payment === val ? " selected" : "");
      b.textContent = label;
      b.onclick = () => { state.payment = val; renderWizardStep(false); };
      row.appendChild(b);
    });
    field.appendChild(row);
  } else if (step === "month") {
    const row = document.createElement("div");
    row.className = "chip-row";
    for (const m of monthOptions()) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (state.month === m ? " selected" : "");
      b.textContent = monthDisplay(m);
      b.onclick = () => { state.month = m; renderWizardStep(false); };
      row.appendChild(b);
    }
    field.appendChild(row);
  }
  $("wizardNext").disabled = !wizardHasValue();
  $("wizardNext").querySelector("span").textContent =
    wizardStep === WIZARD_STEPS.length - 1 ? t("continueBtn") : t("nextBtn");
  // Speak the prompt so the user never has to read it.
  if (speakPrompt) speak(prompt.textContent);
}

function applyWizardSpeech(text) {
  if (!text) return;
  const step = WIZARD_STEPS[wizardStep];
  let captured = false;
  if (step === "name") {
    const v = text.replace(/मेरा नाम|mera naam|my name is/gi, "").trim();
    if (v) { state.name = v; captured = true; }
  } else if (step === "village") {
    const v = text.replace(/मेरा गाँव|मेरा गांव|गाँव|गांव|gaon|village/gi, "").trim();
    if (v) { state.village = v; captured = true; }
  } else if (step === "payment") {
    const p = detectPayment(text);
    if (p) { state.payment = p; captured = true; }
  } else if (step === "month") {
    const m = detectMonth(text);
    if (m) { state.month = m; captured = true; }
  }
  if (captured) {
    renderWizardStep(false);
    setTimeout(() => wizardNext(), 700);
  } else {
    showToast(t("micError"));
  }
}

function wizardNext() {
  if (!wizardHasValue()) return;
  if (wizardStep < WIZARD_STEPS.length - 1) {
    wizardStep += 1;
    renderWizardStep();
  } else {
    if ($("typeName") && $("typeName").value.trim()) state.name = $("typeName").value.trim();
    if ($("typeVillage") && $("typeVillage").value.trim()) state.village = $("typeVillage").value.trim();
    if (!state.name || !state.village) return showToast(t("needNameVillage"));
    if (!state.payment) return showToast(t("needPayment"));
    if (!state.month) return showToast(t("needMonth"));
    renderReadback();
    goto("readback");
    speak(state.lang === "hi" ? "मैंने यह सुना। सही है तो हाँ दबाएँ।" : state.lang === "hg" ? "Maine ye suna. Sahi hai to haan dabayein." : "This is what I heard. If correct, tap yes.");
  }
}

function wizardBack() {
  if (wizardStep > 0) { wizardStep -= 1; renderWizardStep(); }
  else goto("home");
}

function refreshDetails() {
  // Kept for compatibility: re-renders the wizard step.
  renderWizardStep();
}

function parseFreeSpeech(text) {
  applyWizardSpeech(text);
}

/* ------------------------------------------------------------------ */
/* Readback                                                            */
/* ------------------------------------------------------------------ */
function paymentLabel(p) {
  const map = {
    hi: { pension: "बुढ़ापा पेंशन", pmkisan: "PM-KISAN", wages: "मज़दूरी" },
    hg: { pension: "Budhapa pension", pmkisan: "PM-KISAN", wages: "Majdoori" },
    en: { pension: "Old-age pension", pmkisan: "PM-KISAN", wages: "Wages" },
  };
  return (map[state.lang] || map.hi)[p];
}

function renderReadback() {
  const rows = [
    [t("fName"), state.name],
    [t("fVillage"), state.village],
    [t("fPayment"), paymentLabel(state.payment)],
    [t("fMonth"), monthDisplay(state.month)],
  ];
  const list = $("readbackList");
  list.innerHTML = "";
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "readback-row";
    row.innerHTML = `<div><span class="rb-label"></span><span class="rb-value"></span></div>`;
    row.querySelector(".rb-label").textContent = label;
    row.querySelector(".rb-value").textContent = value;
    const spk = document.createElement("button");
    spk.type = "button"; spk.className = "rb-speak"; spk.textContent = "🔊";
    spk.setAttribute("aria-label", "Hear this");
    spk.onclick = () => speak(`${label}: ${value}`);
    row.appendChild(spk);
    list.appendChild(row);
  }
}

/* ------------------------------------------------------------------ */
/* Questions + diagnosis (API first, local fallback)                   */
/* ------------------------------------------------------------------ */
async function apiDiagnose() {
  const payload = { payment_type: state.payment, answers: state.answers };
  if (state.unpaid_inr) payload.unpaid_inr = state.unpaid_inr;
  const res = await fetch("/api/diagnose", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("api-error");
  return res.json();
}

async function runDiagnosisStep() {
  showLoading(t("thinking"));
  let result;
  try {
    result = await apiDiagnose();
  } catch (e) {
    if (!state.offline) { state.offline = true; showToast(t("offlineNote")); }
    result = localDiagnose(state.payment, state.answers);
  }
  hideLoading();
  if (result.status === "diagnosis") {
    showDiagnosis(result.diagnosis);
  } else if (result.status === "question" || result.status === "ambiguous") {
    showQuestion(result.question, result.note_hi, result.note_hg, result.note_en);
  } else {
    showToast(result.error || "Error");
  }
}

const NUM_CONFIG = {
  days_since_work: { min: 0, max: 90, step: 1, def: 20, unit: "daysUnit" },
  daily_wage: { min: 0, max: 2000, step: 50, def: 400, unit: "wageUnit" },
  days_worked: { min: 0, max: 31, step: 1, def: 14, unit: "daysUnit" },
};

function qCounterText() {
  const total = state.qTotal || LOCAL_ENGINE.questions[state.payment].length;
  if (state.lang === "hi") return `सवाल ${state.qIndex} / ${total}`;
  if (state.lang === "hg") return `Sawal ${state.qIndex} / ${total}`;
  return `Question ${state.qIndex} / ${total}`;
}
function showQuestion(q, noteHi, noteHg, noteEn) {
  state.currentQuestion = q;
  state.qIndex += 1;
  const total = LOCAL_ENGINE.questions[state.payment].length;
  state.qTotal = total;
  $("qCounter").textContent = qCounterText();
  const text = textFor(q, "text");
  $("qText").textContent = text;
  const hint = textFor(q, "hint");
  const label = textFor(q, "label");
  $("qHint").textContent = [hint, label ? `(${label})` : ""].filter(Boolean).join(" ");
  const amb = $("qAmbiguous");
  const note = state.lang === "hi" ? noteHi : state.lang === "hg" ? noteHg : noteEn;
  if (note) { amb.hidden = false; amb.textContent = note; }
  else amb.hidden = true;
  const isNumber = q.kind === "number";
  $("qDontKnow").hidden = q.id === "days_since_work";
  $("qYesNo").hidden = isNumber;
  $("qNumber").hidden = !isNumber;
  $("qNext").disabled = false;
  state.numAnswer = null;
  if (isNumber) {
    const cfg = NUM_CONFIG[q.id] || { min: 0, max: 90, step: 1, def: 20, unit: "daysUnit" };
    state.numConfig = cfg;
    state.numValue = cfg.def;
    $("numValue").textContent = cfg.def;
    $("numUnit").textContent = t(cfg.unit);
  }
  goto("questions");
  speak(text);
}

function answerCurrent(value) {
  const q = state.currentQuestion;
  if (!q) return;
  state.answers[q.id] = value;
  runDiagnosisStep();
}

/* ------------------------------------------------------------------ */
/* Diagnosis screen                                                    */
/* ------------------------------------------------------------------ */
function diagText(d, key) {
  return textFor(d, key);
}

function showDiagnosis(d) {
  state.diagnosis = d;
  $("diagStage").textContent = diagText(d, "stage");
  $("diagReason").textContent = diagText(d, "reason");
  const sec = $("diagSecondary");
  if (d.secondary_hi || d.secondary_hg || d.secondary_en) {
    sec.hidden = false;
    sec.textContent = diagText(d, "secondary");
  } else sec.hidden = true;
  $("diagAmount").textContent = diagText(d, "amount");
  $("diagKab").textContent = diagText(d, "kab_aayega");
  const due = $("diagDue");
  const dueText = [diagText(d, "due_by"), diagText(d, "check_again")].filter(Boolean).join(" ");
  if (dueText) { due.hidden = false; due.textContent = dueText; }
  else due.hidden = true;
  $("nextOffice").textContent = diagText(d, "office");
  $("nextPaper").textContent = diagText(d, "paper");
  $("nextDay").textContent = diagText(d, "day");
  const phone = $("nextPhone");
  phone.textContent = `${d.phone} (${diagText(d, "phone_label")})`;
  phone.href = "tel:" + d.phone.replace(/-/g, "");
  const comp = $("diagComp");
  if (d.compensation_inr > 0 || d.compensation_note_hi || d.compensation_note_hg) {
    comp.hidden = false;
    $("diagCompText").textContent = diagText(d, "compensation_note") ||
      (state.lang === "en"
        ? `Compensation: ₹${d.compensation_inr}`
        : state.lang === "hg"
          ? `Muavza: ₹${d.compensation_inr}`
          : `मुआवज़ा: ₹${d.compensation_inr}`);
  } else comp.hidden = true;
  // WhatsApp share: diagnosis + next step + date, prefilled.
  const waText = state.lang === "hi"
    ? `HaqBol: ${d.stage_hi}. ${d.reason_hi} अगला कदम: ${d.office_hi} जाएँ, ${d.paper_hi} लेकर, ${d.day_hi}। ${d.kab_aayega_hi}`
    : state.lang === "hg"
      ? `HaqBol: ${d.stage_hg}. ${d.reason_hg} Agla kadam: ${d.office_hg} jayein, ${d.paper_hg} lekar, ${d.day_hg}. ${d.kab_aayega_hg}`
      : `HaqBol: ${d.stage_en}. ${d.reason_en} Next step: go to ${d.office_en} with ${d.paper_en}, ${d.day_en}. ${d.kab_aayega_en}`;
  $("shareWa").href = "https://wa.me/?text=" + encodeURIComponent(waText);
  saveHistory(d);
  const rem = localStorage.getItem("haqbol_reminder") === "1";
  $("reminderToggle").setAttribute("aria-checked", rem ? "true" : "false");
  goto("diagnosis");
  const speech = state.lang === "hi"
    ? `${d.stage_hi}. ${d.reason_hi} ${d.office_hi} जाएँ, ${d.paper_hi} लेकर, ${d.day_hi}।`
    : state.lang === "hg"
      ? `${d.stage_hg}. ${d.reason_hg} ${d.office_hg} jayein, ${d.paper_hg} lekar, ${d.day_hg}.`
      : `${d.stage_en}. ${d.reason_en} Go to ${d.office_en} with ${d.paper_en}, ${d.day_en}.`;
  speak(speech);
}

/* ------------------------------------------------------------------ */
/* Local history — past diagnoses with outcome, this phone only        */
/* ------------------------------------------------------------------ */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("haqbol_history") || "[]"); }
  catch (e) { return []; }
}

function saveHistory(d) {
  const h = loadHistory();
  h.unshift({
    name: state.name, village: state.village, payment: state.payment,
    stage_hi: d.stage_hi, stage_hg: d.stage_hg, stage_en: d.stage_en, at: new Date().toISOString(),
    outcome: null,
  });
  localStorage.setItem("haqbol_history", JSON.stringify(h.slice(0, 10)));
  renderHistory();
}

function renderHistory() {
  const h = loadHistory();
  const list = $("historyList");
  const empty = $("historyEmpty");
  if (!list) return;
  list.innerHTML = "";
  empty.hidden = h.length > 0;
  h.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "history-row";
    const dateStr = new Date(item.at).toLocaleDateString(state.lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
    row.innerHTML = `<div class="h-name"></div><div class="h-meta"></div>`;
    row.querySelector(".h-name").textContent = `${item.name} · ${item.village}`;
    row.querySelector(".h-meta").textContent = `${textFor(item, "stage")} · ${dateStr}`;
    const out = document.createElement("div");
    out.className = "h-outcome";
    const q = document.createElement("span");
    q.className = "h-q";
    q.textContent = t("moneyCameQ");
    out.appendChild(q);
    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "outcome-btn" + (item.outcome === "yes" ? " selected-yes" : "");
    yes.textContent = t("yesCame");
    yes.onclick = () => { item.outcome = "yes"; persistHistory(h); };
    const no = document.createElement("button");
    no.type = "button";
    no.className = "outcome-btn" + (item.outcome === "no" ? " selected-no" : "");
    no.textContent = t("noCame");
    no.onclick = () => { item.outcome = "no"; persistHistory(h); };
    out.appendChild(yes);
    out.appendChild(no);
    row.appendChild(out);
    list.appendChild(row);
  });
}

function persistHistory(h) {
  localStorage.setItem("haqbol_history", JSON.stringify(h));
  renderHistory();
}

/* ------------------------------------------------------------------ */
/* Demo cases                                                          */
/* ------------------------------------------------------------------ */
function renderDemoCases() {
  const wrap = $("demoCases");
  wrap.innerHTML = "";
  for (const c of state.cases) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "demo-card";
    const tag = { pension: "👵 " + t("payPension"), pmkisan: "🌾 PM-KISAN", wages: "👷 " + t("payWages") }[c.payment_type];
    b.innerHTML = `<span class="demo-name"></span><p class="demo-story"></p><span class="demo-tag"></span>`;
    b.querySelector(".demo-name").textContent = `${c.name} · ${c.village}`;
    b.querySelector(".demo-story").textContent = textFor(c, "story");
    b.querySelector(".demo-tag").textContent = tag;
    b.onclick = () => startDemoCase(c);
    wrap.appendChild(b);
  }
}

function startDemoCase(c) {
  state.demoMode = true;
  state.name = c.name; state.village = c.village;
  state.payment = c.payment_type; state.month = c.last_payment_month;
  state.answers = { ...c.answers };
  if (c.answers.unpaid_inr) state.unpaid_inr = c.answers.unpaid_inr;
  state.qIndex = 0;
  renderReadback();
  goto("readback");
  speak(textFor(c, "story"));
}


function init() {
  applyLang();
  if (!speechOK) {
    $("noMicNote").hidden = false;
    $("typeFallback").hidden = false;
  }

  // Tap any speakable text to hear it.
  document.addEventListener("click", (e) => {
    const el = e.target.closest(".speakable");
    if (!el) return;
    const text = el.dataset.speak || el.textContent.trim();
    if (text) speak(text);
  });

  $("helperToggle").onclick = () => {
    // Cycle: Hindi (Devanagari) -> English -> Hinglish -> Hindi ...
    state.lang = NEXT_LANG[state.lang] || "hi";
    applyLang();
    if (state.screen === "diagnosis" && state.diagnosis) showDiagnosis(state.diagnosis);
    if (state.screen === "questions" && state.currentQuestion) {
      const q = state.currentQuestion;
      $("qText").textContent = textFor(q, "text");
      $("qHint").textContent = [textFor(q, "hint"), textFor(q, "label") ? `(${textFor(q, "label")})` : ""].filter(Boolean).join(" ");
      $("qCounter").textContent = qCounterText();
    }
    if (state.screen === "details") renderWizardStep(false);
    if (state.screen === "readback") renderReadback();
  };

  $("hearIntro").onclick = () => speak(t("introSpeech"));

  // Home mic starts the one-thing-at-a-time wizard.
  $("micStart").onclick = () => {
    wizardStep = 0;
    goto("details");
    renderWizardStep();
  };

  // Wizard mic: listen for the current field, show the live transcript.
  $("wizardMic").onclick = async () => {
    const btn = $("wizardMic");
    const live = $("liveTranscript");
    live.hidden = false;
    live.textContent = t("listening");
    const text = await listenWithUI(btn, $("wizardStatus"), (interim) => {
      live.textContent = t("heardAs") + "“" + interim + "”";
    });
    if (text) {
      live.textContent = t("heardAs") + "“" + text + "”";
      applyWizardSpeech(text);
    } else {
      live.hidden = true;
    }
  };

  $("wizardNext").onclick = () => wizardNext();
  $("wizardBack").onclick = () => wizardBack();

  document.querySelectorAll("[data-goto]").forEach((b) => {
    b.onclick = () => goto(b.dataset.goto);
  });

  $("confirmDetails").onclick = () => {
    // Demo case: keep the seeded answers, so tapping Kamla goes
    // straight to her correct diagnosis instead of re-asking all
    // 4 questions and letting a wrong tap change the result.
    // Manual flow: answers start empty, as before.
    if (!state.demoMode) state.answers = {};
    state.qIndex = 0;
    runDiagnosisStep();
  };
  $("confirmVoice").onclick = async () => {
    const text = await listenWithUI($("confirmVoice"), null);
    if (!text) return;
    const yn = parseYesNo(text);
    if (yn === true) $("confirmDetails").onclick();
    else if (yn === false) goto("details");
    else showToast(t("micError"));
  };
  $("redoDetails").onclick = () => { wizardStep = 0; goto("details"); renderWizardStep(); };

  $("qYes").onclick = () => answerCurrent(true);
  $("qNo").onclick = () => answerCurrent(false);
  $("qDontKnow").onclick = () => answerCurrent("unknown");

  $("numMinus").onclick = () => {
    const cfg = state.numConfig;
    state.numValue = Math.max(cfg.min, state.numValue - cfg.step);
    $("numValue").textContent = state.numValue;
  };
  $("numPlus").onclick = () => {
    const cfg = state.numConfig;
    state.numValue = Math.min(cfg.max, state.numValue + cfg.step);
    $("numValue").textContent = state.numValue;
  };
  $("numMic").onclick = async () => {
    const text = await listenWithUI($("numMic"), null);
    const n = text ? parseNumber(text) : null;
    if (n != null) {
      const cfg = state.numConfig;
      state.numValue = Math.min(cfg.max, Math.max(cfg.min, n));
      $("numValue").textContent = state.numValue;
    }
  };
  $("qNext").onclick = () => answerCurrent(state.numValue);

  $("qMic").onclick = async () => {
    const text = await listenWithUI($("qMic"), null);
    if (!text) return;
    const q = state.currentQuestion;
    if (!q) return;
    if (q.kind === "number") {
      const n = parseNumber(text);
      if (n != null) {
        const cfg = state.numConfig;
        state.numValue = Math.min(cfg.max, Math.max(cfg.min, n));
        $("numValue").textContent = state.numValue;
        answerCurrent(state.numValue);
      }
      return;
    }
    if (parseDontKnow(text)) { answerCurrent("unknown"); return; }
    const yn = parseYesNo(text);
    if (yn !== null) answerCurrent(yn);
    else showToast(t("micError"));
  };

  $("replayDiag").onclick = () => {
    if (state.diagnosis) showDiagnosis(state.diagnosis);
  };

  $("checkAgainBtn").onclick = () => {
    Object.assign(state, { name: "", village: "", payment: "", month: "", answers: {}, unpaid_inr: null, currentQuestion: null, qIndex: 0, diagnosis: null, demoMode: false });
    wizardStep = 0;
    goto("home");
  };

  $("reminderToggle").onclick = () => {
    const on = $("reminderToggle").getAttribute("aria-checked") !== "true";
    $("reminderToggle").setAttribute("aria-checked", on ? "true" : "false");
    localStorage.setItem("haqbol_reminder", on ? "1" : "0");
    speak(t(on ? "reminderOn" : "reminderOff"));
  };

  $("restartBtn").onclick = () => {
    Object.assign(state, { name: "", village: "", payment: "", month: "", answers: {}, unpaid_inr: null, currentQuestion: null, qIndex: 0, diagnosis: null, demoMode: false });
    wizardStep = 0;
    goto("home");
  };

  // Load cases from the API when available (identical to the local copy).
  fetch("/api/cases")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => { if (d.cases && d.cases.length) { state.cases = d.cases; renderDemoCases(); } })
    .catch(() => { state.offline = true; });

  renderHistory();
  wizardStep = 0;
  renderWizardStep();
}


document.addEventListener("DOMContentLoaded", init);
if (window.speechSynthesis) window.speechSynthesis.getVoices();
