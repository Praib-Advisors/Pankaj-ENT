// ENT condition pages (redesign, Dec 2026).
//
// STATUS: DRAFT — PENDING CLINICAL APPROVAL. This is general patient information written from the public sources listed
// on each entry (NHS, MedlinePlus/NIH, NIDCD, Cleveland Clinic; every URL was checked on 18 Dec 2026). It has NOT yet been
// reviewed by the hospital's doctors. While `approved` is false a page shows a "pending clinical review" notice, is
// `noindex` and is left out of the sitemap. Set `approved: true` with the reviewer's name and date once a doctor signs off.
//
// Rules followed: no medicine names or doses, no success rates, no promises. Hospital services are linked only when the
// hospital has confirmed them (services on UNCONFIRMED_SERVICES are never offered here).

import { EAR_CONDITIONS } from "./conditions-ear";
import { NOSE_CONDITIONS } from "./conditions-nose";
import { THROAT_CONDITIONS } from "./conditions-throat";
import { HEADNECK_CONDITIONS } from "./conditions-headneck";
import { CHILD_CONDITIONS } from "./conditions-child";
import { EXTRA_FAQS } from "./conditions-faqs-extra";

export interface ConditionSource { label: string; url: string }
export interface ConditionFaq { q: string; a: string; qHi: string; aHi: string }
export interface Condition {
  slug: string;
  name: string; nameHi: string;
  /** Other names patients search for. */
  aka: string; akaHi: string;
  /** Department page slug. */
  speciality: string;
  summary: string; summaryHi: string;
  what: string[]; whatHi: string[];
  /** Types or forms of the condition (optional). */
  types?: string[]; typesHi?: string[];
  /** Recovery and aftercare (optional). */
  recovery?: string[]; recoveryHi?: string[];
  symptoms: string[]; symptomsHi: string[];
  causes: string[]; causesHi: string[];
  diagnosis: string[]; diagnosisHi: string[];
  treatment: string[]; treatmentHi: string[];
  /** When to see an ENT doctor soon. */
  seeDoctor: string[]; seeDoctorHi: string[];
  /** Seek urgent care. */
  urgent: string[]; urgentHi: string[];
  /** Confirmed hospital service pages (treatment slugs). */
  services: string[];
  /** Concern ids in symptoms.ts that lead to this page. */
  concerns: string[];
  faqs: ConditionFaq[];
  sources: ConditionSource[];
  approved: boolean;
  reviewer?: string;
  reviewedAt?: string;
}

const NHS = (path: string, label: string): ConditionSource => ({ label: `NHS, ${label}`, url: `https://www.nhs.uk/conditions/${path}/` });

const BASE_CONDITIONS: Condition[] = [
  {
    slug: "sinusitis", name: "Sinusitis", nameHi: "साइनसाइटिस (साइनस में सूजन)", aka: "Sinus infection", akaHi: "साइनस इन्फेक्शन",
    speciality: "nose-sinus",
    summary: "Swelling of the lining of the sinuses, the air spaces around the nose. It often follows a cold and usually settles, but some people have symptoms that last for months.",
    summaryHi: "नाक के आस-पास की हवा वाली जगहों (साइनस) की अंदरूनी परत में सूजन। यह अक्सर ज़ुकाम के बाद होती है और ज़्यादातर अपने-आप ठीक हो जाती है, पर कुछ लोगों में लक्षण महीनों तक रहते हैं।",
    what: ["The sinuses are small air-filled spaces in the bones of the face. When their lining swells, mucus cannot drain properly and the face can feel blocked or painful.", "Sinusitis that lasts less than 12 weeks is called acute. Symptoms lasting 12 weeks or more are called chronic sinusitis and usually need an ENT assessment."],
    whatHi: ["साइनस चेहरे की हड्डियों में बनी छोटी हवा वाली जगहें हैं। जब इनकी परत सूज जाती है, तो बलगम ठीक से बाहर नहीं निकल पाता और चेहरे में भारीपन या दर्द महसूस हो सकता है।", "12 हफ़्ते से कम रहने वाले साइनसाइटिस को एक्यूट कहते हैं। 12 हफ़्ते या उससे ज़्यादा रहने पर इसे क्रोनिक साइनसाइटिस कहते हैं, और इसमें आमतौर पर ईएनटी डॉक्टर से जाँच ज़रूरी होती है।"],
    symptoms: ["Blocked or runny nose", "Pain, pressure or tenderness around the cheeks, eyes or forehead", "Thick yellow or green mucus from the nose or down the back of the throat", "Reduced sense of smell", "Headache, and sometimes fever or toothache"],
    symptomsHi: ["नाक बंद रहना या बहना", "गालों, आँखों या माथे के आस-पास दर्द, दबाव या छूने पर दर्द", "नाक से या गले के पीछे गाढ़ा पीला या हरा बलगम", "सूँघने की क्षमता कम होना", "सिरदर्द, और कभी-कभी बुखार या दाँत में दर्द"],
    causes: ["A cold or other viral infection (the most common cause)", "Allergies such as allergic rhinitis", "Nasal polyps or a deviated nasal septum that blocks drainage", "Smoking and dental infections can also play a part"],
    causesHi: ["ज़ुकाम या कोई और वायरल इन्फेक्शन (सबसे आम वजह)", "एलर्जी, जैसे नाक की एलर्जी", "नाक के पॉलिप या टेढ़ी नाक की हड्डी, जिससे बलगम बाहर नहीं निकल पाता", "धूम्रपान और दाँतों का इन्फेक्शन भी कारण बन सकते हैं"],
    diagnosis: ["Questions about your symptoms and an examination of the nose", "Nasal endoscopy: a thin camera to look inside the nose and at the sinus openings", "A CT scan of the sinuses when symptoms are long-standing or surgery is being considered"],
    diagnosisHi: ["आपके लक्षणों के बारे में बातचीत और नाक की जाँच", "नेज़ल एंडोस्कोपी: पतले कैमरे से नाक के अंदर और साइनस के रास्तों को देखना", "लंबे समय से लक्षण हों या सर्जरी पर विचार हो, तो साइनस का सीटी स्कैन"],
    treatment: ["Most short-term sinusitis gets better on its own within 2 to 3 weeks", "Rest, fluids and saline nasal rinses can ease symptoms", "Your doctor may prescribe nasal sprays or other medicines depending on the cause", "Treating an underlying allergy", "Endoscopic sinus surgery (FESS) may be advised when chronic sinusitis does not improve with medicines"],
    treatmentHi: ["कम समय वाला साइनसाइटिस ज़्यादातर 2 से 3 हफ़्ते में अपने-आप ठीक हो जाता है", "आराम, पानी और नमक वाले पानी से नाक धोने से आराम मिल सकता है", "कारण के हिसाब से डॉक्टर नाक का स्प्रे या दूसरी दवाएँ दे सकते हैं", "अगर एलर्जी है तो उसका इलाज", "दवाओं से ठीक न होने वाले क्रोनिक साइनसाइटिस में एंडोस्कोपिक साइनस सर्जरी (FESS) की सलाह दी जा सकती है"],
    seeDoctor: ["Symptoms last more than 10 days or keep coming back", "Symptoms are severe or getting worse", "You have had sinus symptoms for 12 weeks or more"],
    seeDoctorHi: ["लक्षण 10 दिन से ज़्यादा रहें या बार-बार हों", "लक्षण बहुत ज़्यादा हों या बढ़ते जाएँ", "12 हफ़्ते या उससे ज़्यादा समय से साइनस की तकलीफ़ हो"],
    urgent: ["Swelling or redness around the eyes, double vision or changes in eyesight", "Severe headache, stiff neck, confusion or high fever"],
    urgentHi: ["आँखों के आस-पास सूजन या लाली, दो-दो दिखना या नज़र में बदलाव", "बहुत तेज़ सिरदर्द, गर्दन में अकड़न, उलझन या तेज़ बुखार"],
    services: ["sinus-surgery-in-lucknow", "endoscopy", "allergy-clinic"], concerns: ["sinus", "blocked-nose"],
    faqs: [
      { q: "Is sinusitis contagious?", a: "Sinusitis itself is not usually passed on, but the cold virus that often starts it can be.", qHi: "क्या साइनसाइटिस छूत की बीमारी है?", aHi: "साइनसाइटिस खुद आमतौर पर नहीं फैलता, लेकिन जिस ज़ुकाम के वायरस से यह अक्सर शुरू होता है, वह फैल सकता है।" },
      { q: "Will I need surgery?", a: "Most people do not. Surgery is considered only for chronic sinusitis or polyps that do not improve with medical treatment, after an examination and usually a CT scan.", qHi: "क्या सर्जरी करानी पड़ेगी?", aHi: "ज़्यादातर लोगों को नहीं। सर्जरी पर तभी विचार होता है जब क्रोनिक साइनसाइटिस या पॉलिप दवा से ठीक न हों, और उससे पहले जाँच व आमतौर पर सीटी स्कैन किया जाता है।" },
    ],
    sources: [NHS("sinusitis-sinus-infection", "Sinusitis (sinus infection)"), { label: "MedlinePlus (NIH), Sinusitis", url: "https://medlineplus.gov/sinusitis.html" }],
    approved: false,
  },
  {
    slug: "allergic-rhinitis", name: "Allergic Rhinitis (Nasal Allergy)", nameHi: "नाक की एलर्जी (एलर्जिक राइनाइटिस)", aka: "Hay fever, dust allergy", akaHi: "धूल की एलर्जी, छींकें आना",
    speciality: "nose-sinus",
    summary: "Sneezing, a runny or blocked nose and itching caused by the body reacting to things such as dust mites, pollen, mould or pet hair.",
    summaryHi: "धूल के कण, पराग, फफूँद या पालतू जानवरों के बाल जैसी चीज़ों के प्रति शरीर की प्रतिक्रिया से छींकें आना, नाक बहना या बंद होना और खुजली।",
    what: ["In allergic rhinitis the lining of the nose reacts to a substance (an allergen) that is harmless to most people.", "It can happen at certain times of the year or all year round, and it often runs in families alongside asthma or eczema."],
    whatHi: ["नाक की एलर्जी में नाक की अंदरूनी परत किसी ऐसी चीज़ (एलर्जन) पर प्रतिक्रिया करती है जो ज़्यादातर लोगों के लिए नुकसानदेह नहीं होती।", "यह साल के कुछ खास समय पर या पूरे साल हो सकती है, और अक्सर परिवार में दमा या एक्ज़िमा के साथ देखी जाती है।"],
    symptoms: ["Repeated sneezing", "Runny or blocked nose", "Itchy nose, eyes, throat or roof of the mouth", "Watery, red eyes", "Mucus running down the back of the throat"],
    symptomsHi: ["बार-बार छींकें आना", "नाक बहना या बंद होना", "नाक, आँख, गले या तालू में खुजली", "आँखों से पानी आना और लाल होना", "गले के पीछे बलगम गिरना"],
    causes: ["House dust mites", "Pollen from trees, grass and plants", "Mould", "Animal hair and skin flakes", "Smoke, strong smells and pollution can make symptoms worse"],
    causesHi: ["घर की धूल के बहुत छोटे कीड़े (डस्ट माइट)", "पेड़, घास और पौधों के पराग", "फफूँद", "जानवरों के बाल और त्वचा के कण", "धुआँ, तेज़ खुशबू और प्रदूषण से लक्षण बढ़ सकते हैं"],
    diagnosis: ["Your symptoms, their pattern and possible triggers", "Examination of the nose, sometimes with nasal endoscopy", "Allergy testing (such as a skin prick test) when the doctor advises it"],
    diagnosisHi: ["आपके लक्षण, वे कब होते हैं और किस चीज़ से बढ़ते हैं", "नाक की जाँच, कभी-कभी नेज़ल एंडोस्कोपी से", "डॉक्टर की सलाह पर एलर्जी टेस्ट (जैसे स्किन प्रिक टेस्ट)"],
    treatment: ["Avoiding known triggers where possible", "Saline nasal rinses", "Medicines such as antihistamines or nasal sprays, as prescribed by your doctor", "Checking for and treating related problems such as sinusitis or nasal polyps"],
    treatmentHi: ["जहाँ तक हो सके, एलर्जी बढ़ाने वाली चीज़ों से बचना", "नमक वाले पानी से नाक धोना", "डॉक्टर की लिखी दवाएँ, जैसे एंटीहिस्टामिन या नाक का स्प्रे", "साइनसाइटिस या नाक के पॉलिप जैसी जुड़ी हुई समस्याओं की जाँच और इलाज"],
    seeDoctor: ["Symptoms affect your sleep, work or studies", "Medicines from the chemist do not help", "You also have a constantly blocked nose on one side, facial pain or loss of smell"],
    seeDoctorHi: ["लक्षणों से नींद, काम या पढ़ाई पर असर पड़े", "केमिस्ट की दवाओं से आराम न मिले", "साथ में एक तरफ़ से लगातार नाक बंद रहे, चेहरे में दर्द हो या सूँघना कम हो जाए"],
    urgent: ["Wheezing or difficulty breathing", "Swelling of the lips, tongue or throat"],
    urgentHi: ["साँस में सीटी जैसी आवाज़ या साँस लेने में दिक्कत", "होंठ, जीभ या गले में सूजन"],
    services: ["allergy-clinic", "endoscopy", "nose-surgery-in-lucknow"], concerns: ["sneezing", "blocked-nose"],
    faqs: [
      { q: "Can nasal allergy be cured?", a: "It usually cannot be cured completely, but symptoms can often be well controlled with trigger avoidance and treatment advised by your doctor.", qHi: "क्या नाक की एलर्जी पूरी तरह ठीक हो सकती है?", aHi: "आमतौर पर यह पूरी तरह ख़त्म नहीं होती, लेकिन एलर्जी वाली चीज़ों से बचकर और डॉक्टर के बताए इलाज से लक्षण अक्सर अच्छी तरह काबू में रहते हैं।" },
    ],
    sources: [NHS("allergic-rhinitis", "Allergic rhinitis")],
    approved: false,
  },
  {
    slug: "deviated-nasal-septum", name: "Deviated Nasal Septum (DNS)", nameHi: "नाक की टेढ़ी हड्डी (DNS)", aka: "Crooked septum", akaHi: "डीएनएस, नाक का पर्दा टेढ़ा होना",
    speciality: "nose-sinus",
    summary: "The wall between the two sides of the nose (the septum) is off-centre. Many people have no problems, but some have a blocked nose, often on one side.",
    summaryHi: "नाक के दोनों हिस्सों के बीच की दीवार (सेप्टम) बीच में न होकर एक तरफ़ झुकी होती है। कई लोगों को कोई दिक्कत नहीं होती, पर कुछ की नाक बंद रहती है, अक्सर एक तरफ़ से।",
    what: ["The septum is made of cartilage and bone. A small bend is very common and often causes no symptoms.", "A larger bend can narrow one side of the nose and make breathing, sleep or sinus drainage harder."],
    whatHi: ["सेप्टम कार्टिलेज (मुलायम हड्डी) और हड्डी से बना होता है। थोड़ा टेढ़ापन बहुत आम है और अक्सर कोई तकलीफ़ नहीं देता।", "ज़्यादा टेढ़ापन होने पर नाक का एक हिस्सा तंग हो सकता है, जिससे साँस लेने, नींद या साइनस के बलगम के बाहर निकलने में दिक्कत होती है।"],
    symptoms: ["Blocked nose, often worse on one side", "Noisy breathing or snoring during sleep", "Frequent sinus problems", "Nosebleeds", "Facial pain or headaches in some people"],
    symptomsHi: ["नाक बंद रहना, अक्सर एक तरफ़ ज़्यादा", "सोते समय साँस में आवाज़ या खर्राटे", "बार-बार साइनस की तकलीफ़", "नाक से खून आना", "कुछ लोगों में चेहरे में दर्द या सिरदर्द"],
    causes: ["Present from birth or develops as the face grows", "An injury to the nose"],
    causesHi: ["जन्म से होना या चेहरे के बढ़ने के साथ बनना", "नाक पर चोट लगना"],
    diagnosis: ["Examination of the inside of the nose", "Nasal endoscopy to see the bend and check the sinus openings", "A CT scan may be advised if sinus disease is also suspected"],
    diagnosisHi: ["नाक के अंदर की जाँच", "नेज़ल एंडोस्कोपी से टेढ़ापन और साइनस के रास्ते देखना", "साइनस की बीमारी का शक हो तो सीटी स्कैन की सलाह दी जा सकती है"],
    treatment: ["No treatment is needed if it causes no problems", "Medicines can ease swelling of the nasal lining but do not straighten the septum", "Septoplasty, an operation done through the nostrils to straighten the septum, may be advised when blockage persists"],
    treatmentHi: ["अगर कोई तकलीफ़ नहीं है तो इलाज की ज़रूरत नहीं", "दवाओं से नाक की परत की सूजन कम हो सकती है, पर हड्डी सीधी नहीं होती", "लगातार नाक बंद रहने पर सेप्टोप्लास्टी (नथुनों के अंदर से की जाने वाली सर्जरी, जिससे सेप्टम सीधा किया जाता है) की सलाह दी जा सकती है"],
    seeDoctor: ["A blocked nose that does not go away", "Repeated sinus infections or nosebleeds", "Disturbed sleep because of a blocked nose or snoring"],
    seeDoctorHi: ["नाक बंद रहना जो ठीक न हो", "बार-बार साइनस इन्फेक्शन या नाक से खून आना", "नाक बंद होने या खर्राटों से नींद ख़राब होना"],
    urgent: ["Heavy nosebleed that does not stop after 10 to 15 minutes of pressure", "A recent injury with a bent nose, a swelling inside the nose or clear fluid running from it"],
    urgentHi: ["नाक से तेज़ खून जो 10 से 15 मिनट दबाने पर भी न रुके", "हाल की चोट के बाद नाक टेढ़ी होना, नाक के अंदर सूजन या नाक से साफ़ पानी जैसा द्रव बहना"],
    services: ["nose-surgery-in-lucknow", "endoscopy"], concerns: ["blocked-nose", "snoring"],
    faqs: [
      { q: "Will septoplasty change the shape of my nose?", a: "Septoplasty works on the inside of the nose to improve breathing. It is not a cosmetic operation.", qHi: "क्या सेप्टोप्लास्टी से नाक का आकार बदल जाएगा?", aHi: "सेप्टोप्लास्टी नाक के अंदर की जाती है ताकि साँस ठीक से आए। यह नाक की सुंदरता बदलने वाली सर्जरी नहीं है।" },
    ],
    sources: [{ label: "Cleveland Clinic, Deviated septum", url: "https://my.clevelandclinic.org/health/diseases/16924-deviated-septum" }],
    approved: false,
  },
  {
    slug: "nasal-polyps", name: "Nasal Polyps", nameHi: "नाक के पॉलिप (मस्से)", aka: "Nose polyps", akaHi: "नाक में मांस बढ़ना",
    speciality: "nose-sinus",
    summary: "Soft, painless swellings that grow from the lining of the nose or sinuses. They are not cancer, but larger polyps can block the nose and reduce smell.",
    summaryHi: "नाक या साइनस की अंदरूनी परत से निकलने वाली मुलायम, बिना दर्द की सूजन। ये कैंसर नहीं होते, पर बड़े पॉलिप नाक बंद कर सकते हैं और सूँघना कम कर सकते हैं।",
    what: ["Nasal polyps develop from long-standing swelling (inflammation) of the nasal and sinus lining.", "They usually affect both sides of the nose. A swelling on one side only should always be checked by an ENT doctor."],
    whatHi: ["नाक के पॉलिप नाक और साइनस की परत में लंबे समय तक रहने वाली सूजन से बनते हैं।", "ये आमतौर पर नाक के दोनों तरफ़ होते हैं। अगर सूजन सिर्फ़ एक तरफ़ हो, तो ईएनटी डॉक्टर से ज़रूर जाँच करानी चाहिए।"],
    symptoms: ["Blocked nose", "Runny nose and mucus down the throat", "Reduced or lost sense of smell and taste", "Snoring", "Facial pressure"],
    symptomsHi: ["नाक बंद रहना", "नाक बहना और गले में बलगम गिरना", "सूँघने और स्वाद की क्षमता कम होना या ख़त्म होना", "खर्राटे", "चेहरे में भारीपन"],
    causes: ["Chronic sinusitis", "Asthma and sensitivity to aspirin are linked in some people", "Allergies may contribute"],
    causesHi: ["क्रोनिक साइनसाइटिस", "कुछ लोगों में दमा और एस्पिरिन से संवेदनशीलता से संबंध", "एलर्जी भी कारण हो सकती है"],
    diagnosis: ["Nasal endoscopy to see the polyps", "A CT scan of the sinuses when surgery is being considered"],
    diagnosisHi: ["नेज़ल एंडोस्कोपी से पॉलिप देखना", "सर्जरी पर विचार हो तो साइनस का सीटी स्कैन"],
    treatment: ["Steroid nasal sprays or drops prescribed by your doctor can shrink polyps", "Endoscopic sinus surgery to remove polyps that do not respond to medicines", "Polyps can come back, so follow-up and continued treatment are often needed"],
    treatmentHi: ["डॉक्टर के लिखे स्टेरॉयड नेज़ल स्प्रे या ड्रॉप्स से पॉलिप छोटे हो सकते हैं", "दवा से ठीक न होने पर एंडोस्कोपिक साइनस सर्जरी से पॉलिप निकाले जाते हैं", "पॉलिप दोबारा हो सकते हैं, इसलिए फ़ॉलो-अप और लगातार इलाज अक्सर ज़रूरी होता है"],
    seeDoctor: ["A blocked nose or loss of smell that lasts", "Symptoms on one side of the nose only", "Bleeding from one side of the nose"],
    seeDoctorHi: ["नाक बंद रहना या सूँघना कम होना जो लंबे समय तक रहे", "सिर्फ़ एक तरफ़ से लक्षण", "नाक के एक तरफ़ से खून आना"],
    urgent: ["Swelling around the eyes, double vision or severe headache"],
    urgentHi: ["आँखों के आस-पास सूजन, दो-दो दिखना या बहुत तेज़ सिरदर्द"],
    services: ["sinus-surgery-in-lucknow", "endoscopy", "allergy-clinic"], concerns: ["blocked-nose", "smell-loss"],
    faqs: [
      { q: "Are nasal polyps cancer?", a: "Typical nasal polyps on both sides are not cancer. A growth on one side only is examined carefully because it can have other causes.", qHi: "क्या नाक के पॉलिप कैंसर होते हैं?", aHi: "दोनों तरफ़ के आम पॉलिप कैंसर नहीं होते। अगर बढ़त सिर्फ़ एक तरफ़ हो, तो उसकी ध्यान से जाँच की जाती है क्योंकि उसकी दूसरी वजहें हो सकती हैं।" },
    ],
    sources: [NHS("nasal-polyps", "Nasal polyps")],
    approved: false,
  },
  {
    slug: "nosebleeds", name: "Nosebleeds", nameHi: "नाक से खून आना (नकसीर)", aka: "Epistaxis", akaHi: "नकसीर फूटना",
    speciality: "nose-sinus",
    summary: "Bleeding from the nose is common and usually not serious. Most nosebleeds come from the front of the nose and can be stopped at home.",
    summaryHi: "नाक से खून आना आम है और आमतौर पर गंभीर नहीं होता। ज़्यादातर नकसीर नाक के आगे के हिस्से से होती है और घर पर रोकी जा सकती है।",
    what: ["The front of the nose has many small blood vessels close to the surface, which can break easily.", "Repeated or heavy nosebleeds need an ENT examination to find the source."],
    whatHi: ["नाक के आगे वाले हिस्से में सतह के पास बहुत-सी छोटी नसें होती हैं जो आसानी से फट सकती हैं।", "बार-बार या ज़्यादा खून आने पर ईएनटी जाँच से कारण ढूँढना ज़रूरी है।"],
    symptoms: ["Blood from one or both nostrils", "Blood running down the back of the throat"],
    symptomsHi: ["एक या दोनों नथुनों से खून", "गले के पीछे खून गिरना"],
    causes: ["Picking the nose or blowing it hard", "Dry air", "Colds, sinusitis and allergies", "An injury to the nose", "Blood-thinning medicines and some blood disorders"],
    causesHi: ["नाक खुरचना या ज़ोर से छिनकना", "सूखी हवा", "ज़ुकाम, साइनसाइटिस और एलर्जी", "नाक पर चोट", "खून पतला करने वाली दवाएँ और खून की कुछ बीमारियाँ"],
    diagnosis: ["Examination of the nose, often with nasal endoscopy", "Blood tests or a blood pressure check when the doctor advises"],
    diagnosisHi: ["नाक की जाँच, अक्सर नेज़ल एंडोस्कोपी से", "डॉक्टर की सलाह पर खून की जाँच या ब्लड प्रेशर की जाँच"],
    treatment: ["First aid: sit up, lean forward and pinch the soft part of the nose for 10 to 15 minutes, breathing through the mouth", "Cautery to seal a bleeding vessel, done by the ENT doctor", "Nasal packing for heavier bleeding", "Treating the underlying cause"],
    treatmentHi: ["पहली मदद: सीधे बैठें, आगे की ओर झुकें और 10 से 15 मिनट तक नाक के मुलायम हिस्से को दबाकर रखें, मुँह से साँस लें", "ईएनटी डॉक्टर द्वारा कॉटरी, जिससे खून वाली नस बंद की जाती है", "ज़्यादा खून आने पर नाक में पैकिंग", "असली कारण का इलाज"],
    seeDoctor: ["Nosebleeds keep happening", "You take blood-thinning medicine", "A child under 2 has a nosebleed"],
    seeDoctorHi: ["नकसीर बार-बार हो", "आप खून पतला करने की दवा लेते हों", "2 साल से छोटे बच्चे की नाक से खून आए"],
    urgent: ["Bleeding does not stop after 10 to 15 minutes of pressure", "Bleeding is heavy, or you feel faint or breathless", "The nosebleed followed a head injury"],
    urgentHi: ["10 से 15 मिनट दबाने के बाद भी खून न रुके", "बहुत ज़्यादा खून हो, चक्कर आए या साँस फूले", "सिर में चोट के बाद नकसीर हुई हो"],
    services: ["endoscopy", "nose-surgery-in-lucknow"], concerns: ["nosebleed"],
    faqs: [
      { q: "Should I tilt my head back during a nosebleed?", a: "No. Lean forward so the blood does not run down your throat, and pinch the soft part of the nose.", qHi: "नकसीर में सिर पीछे झुकाना चाहिए?", aHi: "नहीं। आगे की ओर झुकें ताकि खून गले में न जाए, और नाक के मुलायम हिस्से को दबाएँ।" },
    ],
    sources: [NHS("nosebleed", "Nosebleed")],
    approved: false,
  },
  {
    slug: "tonsillitis", name: "Tonsillitis", nameHi: "टॉन्सिल में सूजन (टॉन्सिलाइटिस)", aka: "Tonsil infection", akaHi: "टॉन्सिल बढ़ना, गले में गाँठ",
    speciality: "throat-voice-speech",
    summary: "Infection and swelling of the tonsils at the back of the throat. It is common in children and usually gets better within a week.",
    summaryHi: "गले के पीछे के टॉन्सिल में इन्फेक्शन और सूजन। यह बच्चों में आम है और आमतौर पर एक हफ़्ते में ठीक हो जाती है।",
    what: ["The tonsils are two small pads of tissue at the back of the throat that help fight infection.", "Most tonsillitis is caused by viruses; some is caused by bacteria."],
    whatHi: ["टॉन्सिल गले के पीछे दो छोटी गद्दी जैसी गाँठें होती हैं जो इन्फेक्शन से लड़ने में मदद करती हैं।", "ज़्यादातर टॉन्सिलाइटिस वायरस से होता है; कुछ मामलों में बैक्टीरिया से।"],
    symptoms: ["Sore throat and pain on swallowing", "Red, swollen tonsils, sometimes with white patches", "Fever", "Swollen, tender glands in the neck", "Bad breath, earache or loss of voice"],
    symptomsHi: ["गले में दर्द और निगलने में दर्द", "लाल, सूजे हुए टॉन्सिल, कभी-कभी सफ़ेद धब्बों के साथ", "बुखार", "गर्दन की गिल्टियों में सूजन और दर्द", "मुँह से बदबू, कान में दर्द या आवाज़ बैठना"],
    causes: ["Viral infections, such as those that cause colds", "Bacterial infections, such as streptococcus"],
    causesHi: ["वायरल इन्फेक्शन, जैसे ज़ुकाम वाले वायरस", "बैक्टीरियल इन्फेक्शन, जैसे स्ट्रेप्टोकोकस"],
    diagnosis: ["Looking at the throat and feeling the neck", "A throat swab or blood test is sometimes needed"],
    diagnosisHi: ["गले को देखना और गर्दन की जाँच", "कभी-कभी गले का स्वाब या खून की जाँच"],
    treatment: ["Rest, fluids and soft foods", "Pain relief as advised by your doctor", "Antibiotics only when a bacterial infection is likely", "Tonsillectomy (removal of the tonsils) may be considered when tonsillitis is frequent and severe"],
    treatmentHi: ["आराम, ज़्यादा पानी और नरम खाना", "डॉक्टर की सलाह से दर्द की दवा", "एंटीबायोटिक सिर्फ़ तब, जब बैक्टीरियल इन्फेक्शन की संभावना हो", "बार-बार और गंभीर टॉन्सिलाइटिस में टॉन्सिल निकालने (टॉन्सिलेक्टॉमी) पर विचार किया जा सकता है"],
    seeDoctor: ["Symptoms do not improve after 4 days", "Tonsillitis keeps coming back", "Pain is severe or swallowing is very difficult"],
    seeDoctorHi: ["4 दिन बाद भी आराम न हो", "टॉन्सिलाइटिस बार-बार हो", "बहुत तेज़ दर्द हो या निगलना बहुत मुश्किल हो"],
    urgent: ["Difficulty breathing or noisy breathing", "Cannot swallow saliva or open the mouth properly", "Swelling on one side of the throat that is getting worse (possible abscess)"],
    urgentHi: ["साँस लेने में दिक्कत या साँस में आवाज़", "थूक न निगल पाना या मुँह ठीक से न खुलना", "गले के एक तरफ़ बढ़ती सूजन (फोड़ा हो सकता है)"],
    services: ["throat-surgery-in-lucknow", "paediatric-ent-in-lucknow"], concerns: ["throat"],
    faqs: [
      { q: "When are tonsils removed?", a: "Usually only when tonsillitis is frequent and severe, or the tonsils cause breathing problems during sleep. The ENT doctor decides after reviewing your history.", qHi: "टॉन्सिल कब निकाले जाते हैं?", aHi: "आमतौर पर तभी, जब टॉन्सिलाइटिस बार-बार और गंभीर हो, या टॉन्सिल से सोते समय साँस में दिक्कत हो। ईएनटी डॉक्टर आपकी पूरी जानकारी देखकर तय करते हैं।" },
    ],
    sources: [NHS("tonsillitis", "Tonsillitis")],
    approved: false,
  },
  {
    slug: "hoarseness", name: "Hoarseness and Voice Problems", nameHi: "आवाज़ बैठना और आवाज़ की दिक्कतें", aka: "Laryngitis, voice change", akaHi: "गला बैठना, आवाज़ भारी होना",
    speciality: "throat-voice-speech",
    summary: "A rough, weak or strained voice. Short-term hoarseness after a cold is common; hoarseness lasting more than 3 weeks should be checked by an ENT doctor.",
    summaryHi: "आवाज़ का खुरदुरा, कमज़ोर या भारी हो जाना। ज़ुकाम के बाद कुछ दिन आवाज़ बैठना आम है; 3 हफ़्ते से ज़्यादा रहे तो ईएनटी डॉक्टर से जाँच करानी चाहिए।",
    what: ["The voice is made by the vocal cords in the voice box (larynx). Anything that affects how they vibrate changes the voice.", "Laryngitis is swelling of the voice box, often after a cold or overuse of the voice."],
    whatHi: ["आवाज़ गले की आवाज़-पेटी (लैरिंक्स) में मौजूद वोकल कॉर्ड से बनती है। जो भी चीज़ उनके कंपन पर असर डाले, उससे आवाज़ बदल जाती है।", "लैरिंजाइटिस आवाज़-पेटी की सूजन है, जो अक्सर ज़ुकाम या आवाज़ के ज़्यादा इस्तेमाल के बाद होती है।"],
    symptoms: ["Rough, breathy or strained voice", "Voice that tires easily or loss of voice", "Throat clearing, a tickly throat or a dry cough"],
    symptomsHi: ["खुरदुरी, हवा भरी या ज़ोर लगाकर निकलने वाली आवाज़", "आवाज़ जल्दी थक जाना या आवाज़ चली जाना", "बार-बार गला साफ़ करना, गले में खराश या सूखी खाँसी"],
    causes: ["Colds and laryngitis", "Overusing or straining the voice (teachers, singers, speakers)", "Acid reflux", "Smoking", "Vocal cord nodules, polyps or cysts", "Less commonly, problems with the nerve to the vocal cords or a growth"],
    causesHi: ["ज़ुकाम और लैरिंजाइटिस", "आवाज़ का ज़्यादा इस्तेमाल या ज़ोर लगाना (शिक्षक, गायक, वक्ता)", "एसिड रिफ्लक्स", "धूम्रपान", "वोकल कॉर्ड पर नोड्यूल, पॉलिप या सिस्ट", "कभी-कभी वोकल कॉर्ड की नस में दिक्कत या कोई गाँठ"],
    diagnosis: ["Questions about your voice use, smoking and reflux", "Laryngoscopy or endoscopy to see the vocal cords", "Stroboscopy to see how the vocal cords vibrate, where advised"],
    diagnosisHi: ["आवाज़ के इस्तेमाल, धूम्रपान और रिफ्लक्स के बारे में सवाल", "लैरिंगोस्कोपी या एंडोस्कोपी से वोकल कॉर्ड देखना", "ज़रूरत हो तो स्ट्रोबोस्कोपी, जिससे वोकल कॉर्ड का कंपन दिखता है"],
    treatment: ["Voice rest and drinking enough water", "Stopping smoking", "Treating reflux or infection", "Voice therapy with a speech therapist", "Surgery, including laser procedures, for some vocal cord lesions"],
    treatmentHi: ["आवाज़ को आराम देना और पर्याप्त पानी पीना", "धूम्रपान छोड़ना", "रिफ्लक्स या इन्फेक्शन का इलाज", "स्पीच थेरेपिस्ट के साथ आवाज़ की थेरेपी", "कुछ वोकल कॉर्ड की गाँठों के लिए सर्जरी, लेज़र प्रक्रियाओं सहित"],
    seeDoctor: ["Hoarseness lasting more than 3 weeks", "Hoarseness in a smoker", "Voice problems that affect your work"],
    seeDoctorHi: ["3 हफ़्ते से ज़्यादा आवाज़ बैठी रहे", "धूम्रपान करने वाले व्यक्ति की आवाज़ बैठना", "आवाज़ की दिक्कत से काम पर असर"],
    urgent: ["Difficulty breathing or noisy breathing", "Coughing up blood", "Difficulty swallowing or a lump in the neck along with hoarseness"],
    urgentHi: ["साँस लेने में दिक्कत या साँस में आवाज़", "खाँसी में खून आना", "आवाज़ बैठने के साथ निगलने में दिक्कत या गर्दन में गाँठ"],
    services: ["voice-clinic", "laser-surgery-in-lucknow", "speech-therapy", "endoscopy"], concerns: ["voice"],
    faqs: [
      { q: "Does whispering rest the voice?", a: "Whispering can strain the voice. Gentle, quiet speech and rest are usually better; follow your doctor's or speech therapist's advice.", qHi: "क्या फुसफुसाकर बोलने से आवाज़ को आराम मिलता है?", aHi: "फुसफुसाने से आवाज़ पर ज़ोर पड़ सकता है। धीरे और कम बोलना व आराम आमतौर पर बेहतर है; डॉक्टर या स्पीच थेरेपिस्ट की सलाह मानें।" },
    ],
    sources: [{ label: "NIDCD (NIH), Hoarseness", url: "https://www.nidcd.nih.gov/health/hoarseness" }, { label: "MedlinePlus (NIH), Hoarseness", url: "https://medlineplus.gov/ency/article/003054.htm" }, NHS("laryngitis", "Laryngitis")],
    approved: false,
  },
  {
    slug: "snoring-sleep-apnoea", name: "Snoring and Sleep Apnoea", nameHi: "खर्राटे और स्लीप एपनिया", aka: "Obstructive sleep apnoea (OSA)", akaHi: "नींद में साँस रुकना",
    speciality: "nose-sinus",
    summary: "Snoring is the noise of air passing a narrowed airway during sleep. In obstructive sleep apnoea the airway closes repeatedly, so breathing stops and starts.",
    summaryHi: "सोते समय तंग हुए रास्ते से हवा गुज़रने की आवाज़ खर्राटे हैं। ऑब्स्ट्रक्टिव स्लीप एपनिया में साँस का रास्ता बार-बार बंद होता है, जिससे साँस रुकती और फिर चलती है।",
    what: ["Snoring on its own is common. Sleep apnoea is more serious because it disturbs sleep and is linked to high blood pressure and daytime sleepiness.", "A sleep study measures breathing and oxygen levels overnight to tell the two apart."],
    whatHi: ["सिर्फ़ खर्राटे आना आम है। स्लीप एपनिया ज़्यादा गंभीर है क्योंकि इससे नींद टूटती है और यह हाई ब्लड प्रेशर और दिन में नींद आने से जुड़ा है।", "स्लीप स्टडी रात भर साँस और ऑक्सीजन का स्तर मापकर दोनों में फ़र्क़ बताती है।"],
    symptoms: ["Loud snoring", "Breathing that stops and starts, or gasping during sleep (often noticed by a partner)", "Waking up often or feeling unrefreshed", "Daytime sleepiness, poor concentration or morning headaches"],
    symptomsHi: ["तेज़ खर्राटे", "नींद में साँस रुकना और फिर चलना, या हाँफना (अक्सर साथ सोने वाला व्यक्ति देखता है)", "बार-बार नींद खुलना या सोकर भी थकान", "दिन में नींद आना, ध्यान न लगना या सुबह सिरदर्द"],
    causes: ["Being overweight", "A blocked nose, large tonsils or adenoids", "Alcohol and some sleeping medicines", "Sleeping on your back", "Smoking"],
    causesHi: ["ज़्यादा वज़न", "नाक बंद रहना, बड़े टॉन्सिल या एडेनॉइड", "शराब और नींद की कुछ दवाएँ", "पीठ के बल सोना", "धूम्रपान"],
    diagnosis: ["Examination of the nose and throat", "A sleep study for snoring and suspected sleep apnoea"],
    diagnosisHi: ["नाक और गले की जाँच", "खर्राटे और स्लीप एपनिया के शक में स्लीप स्टडी"],
    treatment: ["Lifestyle changes: weight loss, avoiding alcohol before bed, sleeping on your side", "Treating a blocked nose", "CPAP (a mask that keeps the airway open) for moderate or severe sleep apnoea", "Surgery on the nose, tonsils or palate for selected patients"],
    treatmentHi: ["जीवनशैली में बदलाव: वज़न कम करना, सोने से पहले शराब न पीना, करवट लेकर सोना", "बंद नाक का इलाज", "मध्यम या गंभीर स्लीप एपनिया में CPAP (ऐसा मास्क जो साँस का रास्ता खुला रखता है)", "कुछ मरीज़ों में नाक, टॉन्सिल या तालू की सर्जरी"],
    seeDoctor: ["Someone has noticed you stop breathing during sleep", "You feel very sleepy during the day", "A child snores loudly most nights"],
    seeDoctorHi: ["किसी ने देखा हो कि नींद में आपकी साँस रुकती है", "दिन में बहुत नींद आती हो", "बच्चा ज़्यादातर रातों में तेज़ खर्राटे लेता हो"],
    urgent: ["Falling asleep while driving, stop driving and seek advice promptly"],
    urgentHi: ["गाड़ी चलाते समय नींद आना, गाड़ी चलाना बंद करें और जल्दी सलाह लें"],
    services: ["snoring-sleep-apnea-treatment-in-lucknow", "nose-surgery-in-lucknow", "throat-surgery-in-lucknow"], concerns: ["snoring"],
    faqs: [
      { q: "Is snoring always a problem?", a: "No. Simple snoring can be harmless. Snoring with pauses in breathing, gasping or daytime sleepiness should be checked for sleep apnoea.", qHi: "क्या खर्राटे हमेशा समस्या हैं?", aHi: "नहीं। सामान्य खर्राटे नुकसानदेह नहीं भी हो सकते। पर अगर साथ में साँस रुकना, हाँफना या दिन में नींद आए, तो स्लीप एपनिया की जाँच करानी चाहिए।" },
    ],
    sources: [NHS("snoring", "Snoring"), NHS("obstructive-sleep-apnoea", "Obstructive sleep apnoea")],
    approved: false,
  },
  {
    slug: "ear-infection", name: "Ear Infections", nameHi: "कान का इन्फेक्शन", aka: "Otitis media, otitis externa", akaHi: "कान बहना, कान में दर्द",
    speciality: "ear-hearing-balance",
    summary: "Infection of the middle ear (behind the eardrum) or the outer ear canal. Most clear within a few days, but repeated discharge needs an ENT check.",
    summaryHi: "बीच के कान (कान के पर्दे के पीछे) या बाहरी कान की नली में इन्फेक्शन। ज़्यादातर कुछ दिनों में ठीक हो जाते हैं, पर बार-बार कान बहे तो ईएनटी जाँच ज़रूरी है।",
    what: ["Middle ear infections (otitis media) are common in children and often follow a cold.", "Outer ear infections (otitis externa) affect the ear canal and are linked to water, scratching or cotton buds.", "Long-standing discharge can be a sign of a hole in the eardrum or chronic middle ear disease."],
    whatHi: ["बीच के कान का इन्फेक्शन (ओटाइटिस मीडिया) बच्चों में आम है और अक्सर ज़ुकाम के बाद होता है।", "बाहरी कान का इन्फेक्शन (ओटाइटिस एक्सटर्ना) कान की नली में होता है और पानी जाने, खुजलाने या ईयरबड से जुड़ा होता है।", "लंबे समय तक कान बहना कान के पर्दे में छेद या बीच के कान की पुरानी बीमारी का संकेत हो सकता है।"],
    symptoms: ["Ear pain", "Discharge from the ear", "Reduced hearing", "Fever, especially in children", "Itching in the ear canal (outer ear infection)"],
    symptomsHi: ["कान में दर्द", "कान से पानी या मवाद आना", "कम सुनाई देना", "बुखार, ख़ासकर बच्चों में", "कान की नली में खुजली (बाहरी कान का इन्फेक्शन)"],
    causes: ["Colds and other infections spreading to the middle ear", "Water in the ear, scratching or cotton buds (outer ear)", "Allergies and smoke exposure can increase the risk in children"],
    causesHi: ["ज़ुकाम और दूसरे इन्फेक्शन का बीच के कान तक पहुँचना", "कान में पानी जाना, खुजलाना या ईयरबड (बाहरी कान)", "एलर्जी और धुएँ से बच्चों में ख़तरा बढ़ सकता है"],
    diagnosis: ["Looking into the ear with an otoscope or microscope", "Cleaning the ear canal (aural toilet) to see the eardrum", "A hearing test (audiometry) when hearing is affected or discharge keeps returning"],
    diagnosisHi: ["ओटोस्कोप या माइक्रोस्कोप से कान के अंदर देखना", "कान के पर्दे को देखने के लिए कान की नली की सफ़ाई", "सुनाई कम होने या बार-बार कान बहने पर सुनने की जाँच (ऑडियोमेट्री)"],
    treatment: ["Many middle ear infections get better on their own within 3 days", "Pain relief and, when needed, ear drops or antibiotics prescribed by your doctor", "Keeping the ear dry and avoiding cotton buds", "Ear surgery (such as repair of the eardrum) for chronic discharge or a persistent hole"],
    treatmentHi: ["बीच के कान के कई इन्फेक्शन 3 दिन में अपने-आप ठीक हो जाते हैं", "दर्द की दवा, और ज़रूरत हो तो डॉक्टर की लिखी कान की ड्रॉप्स या एंटीबायोटिक", "कान को सूखा रखना और ईयरबड इस्तेमाल न करना", "पुराने कान बहने या पर्दे में छेद रहने पर कान की सर्जरी (जैसे पर्दे की मरम्मत)"],
    seeDoctor: ["Ear pain lasts more than 3 days", "Discharge from the ear", "Hearing is reduced", "Infections keep coming back"],
    seeDoctorHi: ["कान का दर्द 3 दिन से ज़्यादा रहे", "कान से पानी या मवाद आए", "सुनाई कम हो", "इन्फेक्शन बार-बार हो"],
    urgent: ["Swelling, redness or pain behind the ear", "Weakness of the face, severe headache, confusion or dizziness", "High fever in a young child"],
    urgentHi: ["कान के पीछे सूजन, लाली या दर्द", "चेहरे में कमज़ोरी, बहुत तेज़ सिरदर्द, उलझन या चक्कर", "छोटे बच्चे को तेज़ बुखार"],
    services: ["ear-surgery-in-lucknow", "audiometry-in-lucknow", "paediatric-ent-in-lucknow"], concerns: ["ear-pain", "ear-discharge"],
    faqs: [
      { q: "Can I use cotton buds to clean a discharging ear?", a: "No. Cotton buds can push material deeper and injure the ear. Keep the ear dry and have it examined.", qHi: "क्या बहते कान को ईयरबड से साफ़ कर सकते हैं?", aHi: "नहीं। ईयरबड से गंदगी और अंदर जा सकती है और कान को चोट लग सकती है। कान को सूखा रखें और जाँच कराएँ।" },
    ],
    sources: [NHS("ear-infections", "Ear infections")],
    approved: false,
  },
  {
    slug: "glue-ear", name: "Glue Ear in Children", nameHi: "बच्चों में ग्लू ईयर (कान में चिपचिपा द्रव)", aka: "Otitis media with effusion", akaHi: "कान में पानी भरना",
    speciality: "ear-hearing-balance",
    summary: "Sticky fluid builds up behind the eardrum and dulls hearing. It is common in young children and often clears by itself within about 3 months.",
    summaryHi: "कान के पर्दे के पीछे चिपचिपा द्रव जमा हो जाता है, जिससे सुनाई कम देता है। यह छोटे बच्चों में आम है और अक्सर लगभग 3 महीने में अपने-आप ठीक हो जाता है।",
    what: ["The middle ear normally contains air. In glue ear it fills with fluid, so sound does not pass through as well.", "It usually does not hurt, so the first sign may be that the child seems not to hear or not to pay attention."],
    whatHi: ["बीच के कान में आमतौर पर हवा होती है। ग्लू ईयर में वहाँ द्रव भर जाता है, जिससे आवाज़ ठीक से अंदर नहीं पहुँचती।", "इसमें आमतौर पर दर्द नहीं होता, इसलिए पहला संकेत यह हो सकता है कि बच्चा ठीक से सुनता या ध्यान देता नहीं लगता।"],
    symptoms: ["Seeming not to hear, or asking for things to be repeated", "Turning up the TV volume", "Speech that is unclear or slow to develop", "Poor attention at school", "Some children have ear pain or balance problems"],
    symptomsHi: ["ठीक से न सुनना या बात दोबारा पूछना", "टीवी की आवाज़ बढ़ाना", "बोली साफ़ न होना या देर से बोलना सीखना", "स्कूल में ध्यान न लगना", "कुछ बच्चों को कान में दर्द या संतुलन की दिक्कत"],
    causes: ["Colds and ear infections", "Large adenoids", "Allergies", "Exposure to cigarette smoke"],
    causesHi: ["ज़ुकाम और कान के इन्फेक्शन", "बड़े एडेनॉइड", "एलर्जी", "सिगरेट के धुएँ के संपर्क में आना"],
    diagnosis: ["Examination of the ears", "Hearing tests suited to the child's age", "Tympanometry (impedance testing) to check whether fluid is present"],
    diagnosisHi: ["कानों की जाँच", "बच्चे की उम्र के हिसाब से सुनने की जाँच", "टिम्पैनोमेट्री (इम्पीडेंस जाँच) से पता चलता है कि द्रव है या नहीं"],
    treatment: ["Watchful waiting with a repeat hearing test, as it often clears on its own", "Hearing aids for some children while waiting", "Grommets (tiny ventilation tubes in the eardrum) when hearing loss persists and affects speech or learning"],
    treatmentHi: ["इंतज़ार और दोबारा सुनने की जाँच, क्योंकि यह अक्सर अपने-आप ठीक हो जाता है", "इंतज़ार के दौरान कुछ बच्चों को हियरिंग एड", "सुनने की कमी लगातार रहे और बोली या पढ़ाई पर असर पड़े, तो ग्रोमेट (कान के पर्दे में बहुत छोटी नली)"],
    seeDoctor: ["You think your child is not hearing well", "Speech is delayed or unclear", "Teachers notice attention or hearing problems"],
    seeDoctorHi: ["आपको लगे कि बच्चा ठीक से नहीं सुन रहा", "बच्चा देर से या साफ़ नहीं बोलता", "शिक्षक ध्यान या सुनने की दिक्कत बताएँ"],
    urgent: ["High fever with ear pain and the child is unwell or drowsy", "Swelling behind the ear"],
    urgentHi: ["कान दर्द के साथ तेज़ बुखार और बच्चा बीमार या सुस्त लगे", "कान के पीछे सूजन"],
    services: ["paediatric-ent-in-lucknow", "audiometry-in-lucknow", "speech-therapy"], concerns: ["child-speech", "hearing-loss"],
    faqs: [
      { q: "Will glue ear cause permanent hearing loss?", a: "Glue ear usually causes temporary hearing loss that improves when the fluid clears. Regular checks make sure hearing and speech are on track.", qHi: "क्या ग्लू ईयर से हमेशा के लिए सुनाई कम हो जाता है?", aHi: "ग्लू ईयर से आमतौर पर कुछ समय के लिए सुनाई कम होता है, जो द्रव हटने पर ठीक हो जाता है। नियमित जाँच से पता रहता है कि सुनना और बोलना ठीक चल रहा है।" },
    ],
    sources: [NHS("glue-ear", "Glue ear")],
    approved: false,
  },
  {
    slug: "earwax-build-up", name: "Earwax Build-up", nameHi: "कान में मैल जमना", aka: "Impacted ear wax", akaHi: "कान बंद होना, कान का मैल",
    speciality: "ear-hearing-balance",
    summary: "Earwax normally clears by itself. When it builds up it can block the ear and make hearing muffled.",
    summaryHi: "कान का मैल आमतौर पर अपने-आप बाहर निकल जाता है। जब यह जमा हो जाता है, तो कान बंद लग सकता है और आवाज़ दबी हुई सुनाई देती है।",
    what: ["Earwax protects the ear canal. It only needs removing if it causes symptoms.", "Cotton buds and other objects push wax deeper and can injure the ear."],
    whatHi: ["कान का मैल कान की नली की सुरक्षा करता है। इसे तभी निकालना चाहिए जब इससे तकलीफ़ हो।", "ईयरबड और दूसरी चीज़ें मैल को और अंदर धकेलती हैं और कान को चोट पहुँचा सकती हैं।"],
    symptoms: ["Blocked feeling in the ear", "Muffled hearing", "Ringing or buzzing (tinnitus)", "Earache or dizziness in some people"],
    symptomsHi: ["कान बंद-सा लगना", "आवाज़ दबी हुई सुनाई देना", "कान में घंटी या भनभनाहट (टिनिटस)", "कुछ लोगों में कान दर्द या चक्कर"],
    causes: ["Narrow or hairy ear canals", "Using cotton buds, earphones or hearing aids", "Older age, as wax becomes harder"],
    causesHi: ["कान की नली संकरी होना या उसमें ज़्यादा बाल होना", "ईयरबड, ईयरफ़ोन या हियरिंग एड का इस्तेमाल", "उम्र बढ़ने पर मैल का सख़्त होना"],
    diagnosis: ["Looking into the ear with an otoscope or microscope"],
    diagnosisHi: ["ओटोस्कोप या माइक्रोस्कोप से कान के अंदर देखना"],
    treatment: ["Ear drops to soften the wax, as advised", "Removal by the ENT team, for example by microsuction or with instruments under a microscope", "Do not try to dig wax out yourself"],
    treatmentHi: ["सलाह के अनुसार मैल नरम करने वाली कान की ड्रॉप्स", "ईएनटी टीम द्वारा निकालना, जैसे माइक्रोस्कोप से देखकर उपकरणों या सक्शन से", "खुद मैल खोदकर निकालने की कोशिश न करें"],
    seeDoctor: ["Hearing stays muffled after a few days of drops", "You have had ear surgery or a hole in the eardrum", "There is pain or discharge"],
    seeDoctorHi: ["कुछ दिन ड्रॉप्स डालने के बाद भी आवाज़ दबी हुई सुनाई दे", "पहले कान की सर्जरी हुई हो या पर्दे में छेद हो", "दर्द हो या कान बहे"],
    urgent: ["Sudden hearing loss in one ear"],
    urgentHi: ["एक कान से अचानक सुनाई देना बंद होना"],
    services: ["audiometry-in-lucknow", "ear-surgery-in-lucknow"], concerns: ["blocked-ear"],
    faqs: [
      { q: "Should I clean my ears with cotton buds?", a: "No. The ear cleans itself. Cotton buds can push wax deeper or damage the ear canal and eardrum.", qHi: "क्या ईयरबड से कान साफ़ करने चाहिए?", aHi: "नहीं। कान अपने-आप साफ़ होता है। ईयरबड से मैल और अंदर जा सकता है या कान की नली और पर्दे को नुकसान हो सकता है।" },
    ],
    sources: [NHS("earwax-build-up", "Earwax build-up")],
    approved: false,
  },
  {
    slug: "hearing-loss", name: "Hearing Loss", nameHi: "कम सुनाई देना", aka: "Deafness, hard of hearing", akaHi: "बहरापन, ऊँचा सुनना",
    speciality: "ear-hearing-balance",
    summary: "Reduced hearing in one or both ears. It can be temporary or permanent, and a hearing test shows its type and degree.",
    summaryHi: "एक या दोनों कानों से कम सुनाई देना। यह कुछ समय के लिए या स्थायी हो सकता है, और सुनने की जाँच से इसका प्रकार और स्तर पता चलता है।",
    what: ["Conductive hearing loss happens when sound cannot pass through the outer or middle ear, for example because of wax, fluid or a hole in the eardrum.", "Sensorineural hearing loss comes from the inner ear or hearing nerve, often with age or noise exposure.", "Sudden hearing loss in one ear is an emergency for the ear and should be seen within a day."],
    whatHi: ["कंडक्टिव हियरिंग लॉस तब होता है जब आवाज़ बाहरी या बीच के कान से होकर नहीं जा पाती, जैसे मैल, द्रव या पर्दे में छेद की वजह से।", "सेंसरीन्यूरल हियरिंग लॉस अंदरूनी कान या सुनने की नस से होता है, अक्सर उम्र या शोर की वजह से।", "एक कान से अचानक सुनाई कम होना कान की इमरजेंसी है, इसे एक दिन के अंदर दिखाना चाहिए।"],
    symptoms: ["Difficulty following conversations, especially in noise", "Asking people to repeat themselves", "Turning up the TV or phone volume", "Ringing in the ears", "In children: delayed speech or not responding to sounds"],
    symptomsHi: ["बातचीत समझने में दिक्कत, ख़ासकर शोर में", "लोगों से बात दोहराने को कहना", "टीवी या फ़ोन की आवाज़ बढ़ाना", "कान में घंटी बजना", "बच्चों में: देर से बोलना या आवाज़ पर ध्यान न देना"],
    causes: ["Ageing", "Loud noise", "Earwax, ear infections or glue ear", "A hole in the eardrum", "Some medicines, infections such as meningitis, or inherited conditions"],
    causesHi: ["उम्र बढ़ना", "तेज़ शोर", "कान का मैल, कान का इन्फेक्शन या ग्लू ईयर", "कान के पर्दे में छेद", "कुछ दवाएँ, दिमागी बुखार जैसे इन्फेक्शन या ख़ानदानी कारण"],
    diagnosis: ["Examination of the ears", "Pure tone audiometry and speech audiometry", "Impedance testing, OAE or BERA (especially for babies and young children)"],
    diagnosisHi: ["कानों की जाँच", "प्योर टोन ऑडियोमेट्री और स्पीच ऑडियोमेट्री", "इम्पीडेंस जाँच, OAE या BERA (ख़ासकर बच्चों और शिशुओं के लिए)"],
    treatment: ["Treating the cause, such as removing wax or treating infection", "Ear surgery for some types of conductive hearing loss", "Hearing aids, with a trial and programming to your test results", "Cochlear implant evaluation for severe to profound hearing loss", "Speech therapy and auditory training, especially after an implant"],
    treatmentHi: ["कारण का इलाज, जैसे मैल निकालना या इन्फेक्शन का इलाज", "कुछ तरह के कंडक्टिव हियरिंग लॉस में कान की सर्जरी", "हियरिंग एड, ट्रायल के साथ और जाँच के नतीजों के अनुसार प्रोग्रामिंग", "बहुत ज़्यादा सुनाई कम होने पर कॉक्लियर इम्प्लांट की जाँच", "स्पीच थेरेपी और सुनने की ट्रेनिंग, ख़ासकर इम्प्लांट के बाद"],
    seeDoctor: ["Hearing has gradually got worse", "A child does not react to sounds or has delayed speech", "Hearing loss with ringing or dizziness"],
    seeDoctorHi: ["धीरे-धीरे सुनाई कम होता जाए", "बच्चा आवाज़ पर प्रतिक्रिया न दे या देर से बोले", "सुनाई कम होने के साथ कान में आवाज़ या चक्कर"],
    urgent: ["Sudden hearing loss in one or both ears, seek ENT care within 24 hours", "Hearing loss after a head injury"],
    urgentHi: ["एक या दोनों कानों से अचानक सुनाई कम होना, 24 घंटे के अंदर ईएनटी डॉक्टर को दिखाएँ", "सिर में चोट के बाद सुनाई कम होना"],
    services: ["audiometry-in-lucknow", "hearing-aids", "cochlear-implant-surgery-in-lucknow", "speech-therapy", "ear-surgery-in-lucknow"], concerns: ["hearing-loss"],
    faqs: [
      { q: "Do hearing aids restore normal hearing?", a: "Hearing aids make sounds easier to hear but do not restore natural hearing. A trial and careful programming help you get the most benefit.", qHi: "क्या हियरिंग एड से पहले जैसा सुनाई देने लगता है?", aHi: "हियरिंग एड से आवाज़ सुनना आसान होता है, लेकिन प्राकृतिक सुनने की क्षमता वापस नहीं आती। ट्रायल और सही प्रोग्रामिंग से सबसे अच्छा फ़ायदा मिलता है।" },
    ],
    sources: [NHS("hearing-loss", "Hearing loss")],
    approved: false,
  },
  {
    slug: "tinnitus", name: "Tinnitus (Ringing in the Ears)", nameHi: "टिनिटस (कान में आवाज़ आना)", aka: "Ringing, buzzing in the ears", akaHi: "कान में घंटी या सीटी बजना",
    speciality: "ear-hearing-balance",
    summary: "Hearing sounds such as ringing, buzzing or humming that come from inside the body rather than outside. It is often linked to some hearing loss.",
    summaryHi: "बाहर से नहीं, बल्कि अंदर से घंटी, भनभनाहट या गुनगुनाहट जैसी आवाज़ें सुनाई देना। यह अक्सर सुनने में थोड़ी कमी से जुड़ा होता है।",
    what: ["Tinnitus is common and is not a disease in itself but a symptom.", "It often improves over time, and there are ways to make it less noticeable."],
    whatHi: ["टिनिटस आम है और अपने-आप में बीमारी नहीं, बल्कि एक लक्षण है।", "यह अक्सर समय के साथ कम हो जाता है, और इसे कम महसूस कराने के तरीके हैं।"],
    symptoms: ["Ringing, buzzing, hissing, humming or whistling", "It may be constant or come and go", "It may be more noticeable at night or in quiet places"],
    symptomsHi: ["घंटी, भनभनाहट, सरसराहट, गुनगुनाहट या सीटी की आवाज़", "लगातार या रुक-रुक कर", "रात में या शांत जगह पर ज़्यादा महसूस होना"],
    causes: ["Age-related hearing loss", "Exposure to loud noise", "Earwax or ear infections", "Stress and anxiety can make it more noticeable", "Some medicines"],
    causesHi: ["उम्र के साथ सुनाई कम होना", "तेज़ शोर", "कान का मैल या कान का इन्फेक्शन", "तनाव और चिंता से यह ज़्यादा महसूस हो सकता है", "कुछ दवाएँ"],
    diagnosis: ["Examination of the ears", "Hearing tests (audiometry)", "Further tests when tinnitus is on one side only or pulsing"],
    diagnosisHi: ["कानों की जाँच", "सुनने की जाँच (ऑडियोमेट्री)", "अगर आवाज़ सिर्फ़ एक कान में हो या धड़कन जैसी हो, तो और जाँचें"],
    treatment: ["Treating any cause found, such as wax or infection", "Hearing aids when there is hearing loss", "Sound therapy and relaxation techniques", "Counselling and tinnitus management advice"],
    treatmentHi: ["जो कारण मिले उसका इलाज, जैसे मैल या इन्फेक्शन", "सुनाई कम हो तो हियरिंग एड", "साउंड थेरेपी और आराम की तकनीकें", "काउंसलिंग और टिनिटस को संभालने की सलाह"],
    seeDoctor: ["Tinnitus that does not go away", "Tinnitus in one ear only", "It affects your sleep or concentration"],
    seeDoctorHi: ["कान की आवाज़ जो ठीक न हो", "सिर्फ़ एक कान में आवाज़", "इससे नींद या ध्यान पर असर पड़े"],
    urgent: ["Tinnitus with sudden hearing loss", "Tinnitus after a head injury", "Tinnitus with weakness of the face or severe dizziness"],
    urgentHi: ["कान में आवाज़ के साथ अचानक सुनाई कम होना", "सिर की चोट के बाद कान में आवाज़", "कान में आवाज़ के साथ चेहरे में कमज़ोरी या तेज़ चक्कर"],
    services: ["audiometry-in-lucknow", "hearing-aids"], concerns: ["tinnitus"],
    faqs: [
      { q: "Will tinnitus go away?", a: "It often becomes less noticeable over time. Treating hearing loss and using sound therapy can help many people.", qHi: "क्या टिनिटस ठीक हो जाएगा?", aHi: "अक्सर समय के साथ यह कम महसूस होता है। सुनने की कमी का इलाज और साउंड थेरेपी से कई लोगों को मदद मिलती है।" },
    ],
    sources: [NHS("tinnitus", "Tinnitus")],
    approved: false,
  },
  {
    slug: "vertigo", name: "Vertigo and Dizziness", nameHi: "चक्कर (वर्टिगो)", aka: "BPPV, balance problems", akaHi: "सिर घूमना, संतुलन की दिक्कत",
    speciality: "ear-hearing-balance",
    summary: "A feeling that you or your surroundings are spinning. It often comes from the inner ear, which controls balance, and many causes can be treated.",
    summaryHi: "ऐसा लगना कि आप या आपके आस-पास की चीज़ें घूम रही हैं। यह अक्सर अंदरूनी कान से होता है, जो संतुलन संभालता है, और इसके कई कारणों का इलाज हो सकता है।",
    what: ["Benign paroxysmal positional vertigo (BPPV) causes brief spinning when you move your head, such as turning in bed. It is common and treatable with repositioning manoeuvres.", "Other inner ear causes include vestibular neuritis, labyrinthitis and Ménière's disease."],
    whatHi: ["बिनाइन पैरॉक्सिस्मल पोज़िशनल वर्टिगो (BPPV) में सिर हिलाने पर, जैसे बिस्तर पर करवट लेते समय, थोड़ी देर के लिए चक्कर आता है। यह आम है और सिर की ख़ास हरकतों (रीपोज़िशनिंग) से ठीक हो सकता है।", "अंदरूनी कान के दूसरे कारणों में वेस्टिबुलर न्यूराइटिस, लेबिरिंथाइटिस और मेनियर रोग शामिल हैं।"],
    symptoms: ["Spinning sensation", "Loss of balance or unsteadiness", "Feeling sick or vomiting", "With some causes: hearing loss, ringing or a full feeling in the ear"],
    symptomsHi: ["घूमने जैसा महसूस होना", "संतुलन खोना या डगमगाना", "जी मिचलाना या उल्टी", "कुछ कारणों में: सुनाई कम होना, कान में आवाज़ या कान भरा-भरा लगना"],
    causes: ["BPPV (small crystals in the inner ear moving out of place)", "Inner ear infection or inflammation", "Ménière's disease", "Migraine", "Less commonly, problems in the brain"],
    causesHi: ["BPPV (अंदरूनी कान के छोटे कणों का अपनी जगह से हट जाना)", "अंदरूनी कान का इन्फेक्शन या सूजन", "मेनियर रोग", "माइग्रेन", "कभी-कभी दिमाग़ से जुड़ी दिक्कतें"],
    diagnosis: ["Questions about when and how the dizziness happens", "Examination of the ears, eyes and balance, including positional tests", "Hearing tests and specialised balance tests such as videonystagmography (VNG), where advised"],
    diagnosisHi: ["चक्कर कब और कैसे आता है, इसके बारे में सवाल", "कान, आँख और संतुलन की जाँच, सिर की पोज़िशन वाले टेस्ट सहित", "ज़रूरत हो तो सुनने की जाँच और संतुलन की ख़ास जाँचें, जैसे वीडियोनिस्टैग्मोग्राफ़ी (VNG)"],
    treatment: ["Repositioning manoeuvres (such as the Epley manoeuvre) for BPPV", "Medicines for short periods to ease symptoms, as prescribed", "Vestibular rehabilitation exercises", "Treating the underlying cause"],
    treatmentHi: ["BPPV के लिए सिर की ख़ास हरकतें (जैसे एप्ली मैन्युवर)", "डॉक्टर की लिखी दवाएँ थोड़े समय के लिए", "संतुलन सुधारने वाली एक्सरसाइज़ (वेस्टिबुलर रिहैबिलिटेशन)", "असली कारण का इलाज"],
    seeDoctor: ["Vertigo that keeps coming back", "Vertigo with hearing loss or ringing in the ear", "Dizziness affecting daily life or causing falls"],
    seeDoctorHi: ["बार-बार चक्कर आना", "चक्कर के साथ सुनाई कम होना या कान में आवाज़", "चक्कर से रोज़ के काम पर असर या गिर जाना"],
    urgent: ["Dizziness with double vision, slurred speech, weakness, numbness or a drooping face, call 112", "Sudden severe headache or fainting", "Dizziness after a head injury"],
    urgentHi: ["चक्कर के साथ दो-दो दिखना, बोली लड़खड़ाना, कमज़ोरी, सुन्नपन या चेहरा टेढ़ा होना, 112 पर कॉल करें", "अचानक बहुत तेज़ सिरदर्द या बेहोशी", "सिर की चोट के बाद चक्कर"],
    services: ["vertigo-clinic", "audiometry-in-lucknow"], concerns: ["dizziness"],
    faqs: [
      { q: "Is vertigo always caused by the ear?", a: "Often, but not always. Migraine and, rarely, problems in the brain can also cause dizziness, which is why a careful examination matters.", qHi: "क्या चक्कर हमेशा कान से आता है?", aHi: "अक्सर, पर हमेशा नहीं। माइग्रेन और कभी-कभी दिमाग़ की दिक्कतों से भी चक्कर आ सकता है, इसलिए ध्यान से जाँच ज़रूरी है।" },
    ],
    sources: [NHS("vertigo", "Vertigo"), { label: "MedlinePlus (NIH), Benign positional vertigo", url: "https://medlineplus.gov/ency/article/001420.htm" }],
    approved: false,
  },
  {
    slug: "salivary-gland-stones", name: "Salivary Gland Stones", nameHi: "लार ग्रंथि में पथरी", aka: "Sialolithiasis", akaHi: "खाते समय जबड़े के पास सूजन",
    speciality: "head-neck",
    summary: "Small stones that block the tubes carrying saliva into the mouth, causing pain and swelling near the jaw, often at mealtimes.",
    summaryHi: "छोटी पथरियाँ जो मुँह में लार ले जाने वाली नलियों को बंद कर देती हैं, जिससे जबड़े के पास दर्द और सूजन होती है, अक्सर खाना खाते समय।",
    what: ["Saliva is made by glands under the jaw, under the tongue and in front of the ears. A stone can block the flow, so the gland swells when saliva is produced.", "Most stones form in the gland under the jaw (the submandibular gland)."],
    whatHi: ["लार जबड़े के नीचे, जीभ के नीचे और कानों के आगे की ग्रंथियों में बनती है। पथरी लार का बहाव रोक सकती है, इसलिए लार बनने पर ग्रंथि सूज जाती है।", "ज़्यादातर पथरी जबड़े के नीचे वाली ग्रंथि (सबमैंडिबुलर ग्रंथि) में बनती है।"],
    symptoms: ["Pain and swelling under the jaw or in front of the ear, worse when eating", "A bad taste in the mouth", "Redness or pus if the gland becomes infected"],
    symptomsHi: ["जबड़े के नीचे या कान के आगे दर्द और सूजन, खाते समय ज़्यादा", "मुँह में ख़राब स्वाद", "ग्रंथि में इन्फेक्शन होने पर लाली या मवाद"],
    causes: ["Not drinking enough fluids", "Some medicines that reduce saliva", "Injury to the mouth"],
    causesHi: ["कम पानी पीना", "लार कम करने वाली कुछ दवाएँ", "मुँह में चोट"],
    diagnosis: ["Examination of the mouth and neck", "Ultrasound or other imaging", "Sialendoscopy: a very thin camera passed into the duct to see the stone"],
    diagnosisHi: ["मुँह और गर्दन की जाँच", "अल्ट्रासाउंड या दूसरी इमेजिंग", "सायलेंडोस्कोपी: बहुत पतला कैमरा लार की नली में डालकर पथरी देखना"],
    treatment: ["Drinking plenty of water, sucking sour sweets and massaging the gland to help small stones pass", "Treating infection if present", "Sialendoscopy to remove stones through the natural opening of the duct", "Surgery for some larger stones"],
    treatmentHi: ["ज़्यादा पानी पीना, खट्टी गोलियाँ चूसना और ग्रंथि की मालिश, ताकि छोटी पथरी निकल जाए", "इन्फेक्शन हो तो उसका इलाज", "सायलेंडोस्कोपी से नली के प्राकृतिक रास्ते से पथरी निकालना", "कुछ बड़ी पथरियों के लिए सर्जरी"],
    seeDoctor: ["Swelling near the jaw that comes and goes with meals", "A lump in the neck or jaw area that does not go away"],
    seeDoctorHi: ["जबड़े के पास सूजन जो खाने के साथ आती-जाती है", "गर्दन या जबड़े के पास गाँठ जो ठीक न हो"],
    urgent: ["Rapidly increasing swelling with fever", "Difficulty swallowing saliva or breathing"],
    urgentHi: ["बुखार के साथ तेज़ी से बढ़ती सूजन", "लार निगलने या साँस लेने में दिक्कत"],
    services: ["sialendoscopy-in-lucknow"], concerns: ["jaw-swelling"],
    faqs: [
      { q: "Does sialendoscopy leave a scar?", a: "Sialendoscopy works through the natural opening of the duct inside the mouth, so there is usually no skin cut. Your surgeon will explain whether it suits your stone.", qHi: "क्या सायलेंडोस्कोपी से निशान रहता है?", aHi: "सायलेंडोस्कोपी मुँह के अंदर नली के प्राकृतिक रास्ते से की जाती है, इसलिए आमतौर पर त्वचा पर कट नहीं लगता। सर्जन बताएँगे कि आपकी पथरी के लिए यह सही है या नहीं।" },
    ],
    sources: [NHS("salivary-gland-stones", "Salivary gland stones")],
    approved: false,
  },
];

/** The full A to Z library: the first 15 guides plus the conditions added on 22 Dec 2026, sorted by English name. */
export const CONDITIONS: Condition[] = [...BASE_CONDITIONS.map((c) => ({ ...c, faqs: [...c.faqs, ...(EXTRA_FAQS[c.slug] ?? []).filter((x) => !c.faqs.some((f) => f.q === x.q))] })), ...EAR_CONDITIONS, ...NOSE_CONDITIONS, ...THROAT_CONDITIONS, ...HEADNECK_CONDITIONS, ...CHILD_CONDITIONS]
  .sort((a, b) => a.name.localeCompare(b.name));

export const conditionBySlug = (slug: string) => CONDITIONS.find((c) => c.slug === slug);
/** The condition page a symptom-guide concern leads to (first match). */
export const conditionForConcern = (concernId: string) => CONDITIONS.find((c) => c.concerns.includes(concernId));
