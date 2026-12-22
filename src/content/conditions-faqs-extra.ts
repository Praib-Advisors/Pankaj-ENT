// Additional condition-specific FAQs for the first 15 condition guides (22 Dec 2026), so every guide has at least five questions
// that patients commonly ask about that condition. Plain-language, no medicine names or doses, no promises.
import type { ConditionFaq } from "./conditions";

const F = (q: string, a: string, qHi: string, aHi: string): ConditionFaq => ({ q, a, qHi, aHi });

export const EXTRA_FAQS: Record<string, ConditionFaq[]> = {
  sinusitis: [
    F("How do I know if I have sinusitis or just a cold?", "A cold usually improves within a week to ten days. Sinusitis is more likely if facial pain, a blocked nose and thick discharge last longer or get worse after first improving.", "मुझे साइनस है या सिर्फ़ ज़ुकाम, कैसे जानूँ?", "ज़ुकाम आमतौर पर एक हफ़्ते से दस दिन में ठीक होता है। अगर चेहरे में दर्द, बंद नाक और गाढ़ा पानी ज़्यादा दिन रहे या सुधरकर फिर बढ़े, तो साइनस की संभावना ज़्यादा है।"),
    F("Does steam inhalation help sinusitis?", "Steam and saline rinses can loosen mucus and ease a blocked nose. Be careful with hot water, especially around children.", "क्या भाप लेना साइनस में मदद करता है?", "भाप और नमक वाले पानी से नाक धोना बलगम ढीला करके बंद नाक में आराम देते हैं। गर्म पानी से सावधान रहें, खासकर बच्चों के पास।"),
    F("When is sinus surgery needed?", "When chronic sinusitis or nasal polyps continue despite proper medical treatment. Endoscopic sinus surgery (FESS) opens the blocked sinus passages.", "साइनस का ऑपरेशन कब ज़रूरी है?", "जब ठीक इलाज के बाद भी पुराना साइनस या नाक के पॉलिप बने रहें। एंडोस्कोपिक साइनस सर्जरी (FESS) बंद साइनस रास्ते खोलती है।"),
    F("Can sinusitis cause headaches?", "Yes, pressure around the cheeks, eyes or forehead is common. Many headaches are not from the sinuses, so an examination helps find the cause.", "क्या साइनस से सिरदर्द होता है?", "हाँ, गालों, आँखों या माथे के आस-पास दबाव आम है। कई सिरदर्द साइनस से नहीं होते, इसलिए जाँच से वजह पता चलती है।"),
  ],
  "allergic-rhinitis": [
    F("What triggers nasal allergy?", "Common triggers are house dust mites, pollen, mould, pet dander, smoke and strong smells.", "नाक की एलर्जी किससे होती है?", "आम वजहें हैं घर की धूल के कण, पराग, फफूँद, पालतू जानवरों के बाल, धुआँ और तेज़ गंध।"),
    F("Can allergy tests find the cause?", "Yes. Allergy testing can show which allergens you react to, so you can avoid them and plan treatment.", "क्या एलर्जी जाँच से वजह पता चलती है?", "हाँ। एलर्जी जाँच से पता चलता है कि आप किन चीज़ों पर प्रतिक्रिया करते हैं, ताकि उनसे बचें और इलाज तय हो।"),
    F("Will nasal allergy go away permanently?", "It is usually long-term, but avoiding triggers and treatment keep symptoms well controlled.", "क्या नाक की एलर्जी हमेशा के लिए ठीक हो जाएगी?", "यह आमतौर पर लंबी चलती है, पर वजहों से बचाव और इलाज से लक्षण अच्छे से काबू में रहते हैं।"),
    F("Can nasal allergy affect sleep and asthma?", "Yes. A blocked nose can disturb sleep, and nasal allergy is often linked with asthma. Treating the nose can help both.", "क्या नाक की एलर्जी से नींद और दमे पर असर होता है?", "हाँ। बंद नाक से नींद ख़राब होती है, और नाक की एलर्जी अक्सर दमे से जुड़ी होती है। नाक का इलाज दोनों में मदद करता है।"),
  ],
  "deviated-nasal-septum": [
    F("Does everyone with a bent septum need surgery?", "No. Many people have a slightly bent septum without symptoms. Surgery is considered when it blocks breathing.", "क्या हर टेढ़ी नाक की हड्डी में ऑपरेशन चाहिए?", "नहीं। कई लोगों की हड्डी थोड़ी टेढ़ी होती है और कोई दिक्कत नहीं होती। साँस रुके तभी ऑपरेशन सोचा जाता है।"),
    F("Will septoplasty change the shape of my nose?", "Septoplasty corrects the inside of the nose and does not usually change its outside shape.", "क्या सेप्टोप्लास्टी से नाक का आकार बदलेगा?", "सेप्टोप्लास्टी नाक के अंदर का हिस्सा ठीक करती है और आमतौर पर बाहरी आकार नहीं बदलती।"),
    F("How long is recovery after septoplasty?", "Most people return to light work in about a week. The nose feels blocked for a week or two as it heals.", "सेप्टोप्लास्टी के बाद ठीक होने में कितना समय लगता है?", "ज़्यादातर लोग करीब एक हफ़्ते में हल्का काम करने लगते हैं। भरते समय एक-दो हफ़्ते नाक बंद लगती है।"),
    F("Can a deviated septum cause snoring?", "It can contribute to snoring and mouth breathing by blocking the nose.", "क्या टेढ़ी हड्डी से खर्राटे आते हैं?", "नाक बंद करके यह खर्राटों और मुँह से साँस लेने में योगदान दे सकती है।"),
  ],
  "nasal-polyps": [
    F("Are nasal polyps cancer?", "No. Nasal polyps are soft, non-cancerous swellings. A one-sided growth is checked carefully to be sure.", "क्या नाक के पॉलिप कैंसर हैं?", "नहीं। नाक के पॉलिप नरम, कैंसर-रहित सूजन हैं। एक तरफ़ की गाँठ को पक्का करने के लिए ध्यान से जाँचा जाता है।"),
    F("Can polyps come back after surgery?", "Yes, they can return. Regular follow-up and continued treatment help keep them away.", "क्या ऑपरेशन के बाद पॉलिप दोबारा हो सकते हैं?", "हाँ, लौट सकते हैं। नियमित फ़ॉलो-अप और लगातार इलाज इन्हें दूर रखने में मदद करते हैं।"),
    F("Why have I lost my sense of smell?", "Polyps block air from reaching the smell area at the top of the nose. Treatment often improves smell.", "मेरी गंध क्यों चली गई?", "पॉलिप हवा को नाक के ऊपरी गंध वाले हिस्से तक पहुँचने से रोकते हैं। इलाज से अक्सर गंध बेहतर होती है।"),
    F("Are polyps linked to asthma?", "Yes, nasal polyps are more common in people with asthma, and treating them can help breathing overall.", "क्या पॉलिप दमे से जुड़े हैं?", "हाँ, दमे वालों में नाक के पॉलिप ज़्यादा होते हैं, और इनके इलाज से साँस में कुल मिलाकर मदद मिलती है।"),
  ],
  nosebleeds: [
    F("How do I stop a nosebleed?", "Sit up, lean forward and pinch the soft part of the nose firmly for 10 to 15 minutes without letting go. Do not tilt the head back.", "नकसीर कैसे रोकें?", "सीधे बैठें, आगे झुकें और नाक का नरम हिस्सा 10 से 15 मिनट बिना छोड़े कसकर दबाएँ। सिर पीछे न झुकाएँ।"),
    F("Why do children get nosebleeds?", "Picking the nose, dry air and colds are the most common reasons. They are usually not serious.", "बच्चों को नकसीर क्यों होती है?", "नाक में उँगली डालना, सूखी हवा और ज़ुकाम सबसे आम वजहें हैं। आमतौर पर गंभीर नहीं होतीं।"),
    F("Can high blood pressure cause nosebleeds?", "It can make nosebleeds heavier or harder to stop, especially in older adults. Have your blood pressure checked.", "क्या हाई ब्लड प्रेशर से नकसीर होती है?", "इससे नकसीर ज़्यादा या रोकना मुश्किल हो सकता है, खासकर बड़ी उम्र में। ब्लड प्रेशर जँचवाएँ।"),
    F("What is cautery for nosebleeds?", "A simple procedure that seals the small blood vessel that keeps bleeding, done under local anaesthetic.", "नकसीर के लिए कॉटरी क्या है?", "एक आसान प्रक्रिया जो बार-बार बहने वाली छोटी नस को सील करती है, लोकल एनेस्थीसिया में।"),
  ],
  tonsillitis: [
    F("When are tonsils removed?", "Usually after repeated tonsillitis that affects school or work, after quinsy, or when large tonsils block breathing during sleep.", "टॉन्सिल कब निकाले जाते हैं?", "आमतौर पर बार-बार टॉन्सिलाइटिस से स्कूल या काम पर असर हो, क्विन्सी के बाद, या बड़े टॉन्सिल सोते समय साँस रोकें।"),
    F("Is tonsillitis contagious?", "The infections that cause it can spread through coughs, sneezes and shared utensils.", "क्या टॉन्सिलाइटिस फैलता है?", "इसकी वजह बनने वाले इन्फेक्शन खाँसी, छींक और साझा बर्तनों से फैल सकते हैं।"),
    F("How long is recovery after tonsillectomy?", "About ten days to two weeks. Throat pain is common in the first week, and soft food and plenty of fluids help.", "टॉन्सिलेक्टॉमी के बाद ठीक होने में कितना समय?", "करीब दस दिन से दो हफ़्ते। पहले हफ़्ते गले में दर्द आम है, और नरम खाना और ख़ूब तरल मदद करते हैं।"),
    F("Does removing tonsils weaken immunity?", "No. The body has many other defences, and studies show no lasting effect on immunity.", "क्या टॉन्सिल निकालने से इम्युनिटी कमज़ोर होती है?", "नहीं। शरीर में दूसरी कई सुरक्षा व्यवस्थाएँ हैं, और इम्युनिटी पर कोई लंबा असर नहीं दिखता।"),
  ],
  hoarseness: [
    F("When should hoarseness be checked?", "If it lasts more than three weeks, especially in smokers, or comes with difficulty swallowing or breathing.", "आवाज़ बैठने की जाँच कब कराएँ?", "अगर तीन हफ़्ते से ज़्यादा रहे, खासकर धूम्रपान करने वालों में, या निगलने या साँस में दिक्कत के साथ हो।"),
    F("What is a voice clinic examination?", "The vocal cords are seen with a thin camera, and stroboscopy shows how they vibrate when you speak.", "वॉइस क्लिनिक में जाँच कैसे होती है?", "पतले कैमरे से वोकल कॉर्ड देखे जाते हैं, और स्ट्रोबोस्कोपी से बोलते समय उनका कंपन दिखता है।"),
    F("Can reflux cause hoarseness?", "Yes. Acid reaching the throat irritates the voice box, especially in the morning.", "क्या रिफ्लक्स से आवाज़ बैठती है?", "हाँ। गले तक पहुँचने वाला एसिड वॉइस बॉक्स में जलन करता है, खासकर सुबह।"),
    F("How can I look after my voice?", "Drink water, avoid shouting and whispering, rest your voice when tired, and avoid smoking.", "अपनी आवाज़ का ध्यान कैसे रखें?", "पानी पिएँ, चिल्लाने और फुसफुसाने से बचें, थकने पर आवाज़ को आराम दें, और धूम्रपान न करें।"),
  ],
  "snoring-sleep-apnoea": [
    F("Is snoring harmful?", "Simple snoring is usually harmless, but snoring with pauses in breathing and daytime sleepiness may be sleep apnoea, which needs assessment.", "क्या खर्राटे नुकसानदेह हैं?", "साधारण खर्राटे आमतौर पर हानिरहित हैं, पर साँस रुकने और दिन में नींद के साथ खर्राटे स्लीप एपनिया हो सकते हैं, जिसकी जाँच ज़रूरी है।"),
    F("What is a sleep study?", "A test done while you sleep that records breathing, oxygen level and pauses in breathing.", "स्लीप स्टडी क्या है?", "सोते समय होने वाली जाँच जो साँस, ऑक्सीजन और साँस रुकने को रिकॉर्ड करती है।"),
    F("Can losing weight reduce snoring?", "Yes, for many people. Avoiding alcohol at night and sleeping on the side also help.", "क्या वज़न घटाने से खर्राटे कम होते हैं?", "हाँ, कई लोगों में। रात में शराब न लेना और करवट सोना भी मदद करता है।"),
    F("Does snoring surgery help everyone?", "Surgery helps when a specific blockage, such as a bent septum or large tonsils, is found. The ENT examination decides.", "क्या खर्राटों का ऑपरेशन सबको फ़ायदा देता है?", "ऑपरेशन तब मदद करता है जब कोई खास रुकावट, जैसे टेढ़ी हड्डी या बड़े टॉन्सिल, मिले। ईएनटी जाँच से तय होता है।"),
  ],
  "ear-infection": [
    F("Should I put drops in my child's ear?", "Only drops prescribed by a doctor. Avoid oil and home remedies, especially if the ear is discharging.", "क्या बच्चे के कान में ड्रॉप डालूँ?", "सिर्फ़ डॉक्टर के बताए ड्रॉप। तेल और घरेलू नुस्खों से बचें, खासकर कान बह रहा हो तो।"),
    F("Why do children get more ear infections?", "Their Eustachian tubes are shorter and more level, so infection from the nose reaches the ear more easily.", "बच्चों को कान का इन्फेक्शन ज़्यादा क्यों होता है?", "उनकी यूस्टेशियन ट्यूब छोटी और सीधी होती है, इसलिए नाक का इन्फेक्शन आसानी से कान तक पहुँचता है।"),
    F("Can I fly or swim with an ear infection?", "It is better to wait until it settles, as pressure changes and water can make it worse.", "क्या कान के इन्फेक्शन में हवाई यात्रा या तैराकी कर सकते हैं?", "ठीक होने तक रुकना बेहतर है, क्योंकि दबाव का बदलाव और पानी इसे बढ़ा सकते हैं।"),
    F("When does an ear infection need an ENT doctor?", "If it lasts more than two or three days, keeps coming back, or there is discharge, hearing loss or swelling behind the ear.", "कान के इन्फेक्शन में ईएनटी डॉक्टर कब दिखाएँ?", "अगर दो-तीन दिन से ज़्यादा रहे, बार-बार हो, या कान बहे, कम सुनाई दे या कान के पीछे सूजन हो।"),
  ],
  "glue-ear": [
    F("Will glue ear go away by itself?", "Often, yes, within about three months. Hearing is checked again before deciding on treatment.", "क्या ग्लू ईयर अपने-आप ठीक हो जाता है?", "अक्सर हाँ, करीब तीन महीने में। इलाज तय करने से पहले फिर सुनने की जाँच होती है।"),
    F("How does glue ear affect learning?", "Muffled hearing can make it hard to follow speech at school and can delay speech in young children.", "ग्लू ईयर से पढ़ाई पर कैसे असर होता है?", "धीमा सुनाई देने से स्कूल में बात समझना मुश्किल होता है और छोटे बच्चों में बोलना देर से आता है।"),
    F("What are grommets?", "Tiny tubes placed in the eardrum to let air in and fluid out. They fall out on their own after some months.", "ग्रोमेट क्या हैं?", "पर्दे में लगने वाली छोटी नलियाँ जो हवा अंदर और पानी बाहर करती हैं। ये कुछ महीनों बाद अपने-आप निकल जाती हैं।"),
    F("Can my child swim with grommets?", "Usually yes, with surface swimming, but ask your doctor about ear protection.", "क्या ग्रोमेट के साथ बच्चा तैर सकता है?", "आमतौर पर हाँ, सतह पर तैराकी, पर कान की सुरक्षा के बारे में डॉक्टर से पूछें।"),
  ],
  "earwax-build-up": [
    F("Should I clean earwax with cotton buds?", "No. Earwax cleans and protects the ear. Cotton buds push it deeper and can injure the ear.", "क्या ईयरबड से मैल साफ़ करें?", "नहीं। कान का मैल कान को साफ़ और सुरक्षित रखता है। ईयरबड इसे और अंदर धकेलते हैं और कान को चोट कर सकते हैं।"),
    F("How is earwax removed at the hospital?", "With gentle suction or fine instruments under a microscope, or with ear drops to soften it first.", "अस्पताल में मैल कैसे निकाला जाता है?", "माइक्रोस्कोप में हल्के सक्शन या बारीक औज़ार से, या पहले ड्रॉप से नरम करके।"),
    F("Is ear candling safe?", "No. Ear candling does not remove wax and can cause burns. Please avoid it.", "क्या ईयर कैंडलिंग सुरक्षित है?", "नहीं। ईयर कैंडलिंग से मैल नहीं निकलता और जलन हो सकती है। इससे बचें।"),
    F("Can earwax cause hearing loss?", "Yes, a plug of wax can muffle hearing. Hearing usually returns once it is removed.", "क्या मैल से सुनाई कम होता है?", "हाँ, मैल का गोला सुनाई धीमा कर सकता है। निकलने पर सुनाई आमतौर पर लौट आता है।"),
  ],
  "hearing-loss": [
    F("What hearing tests are available?", "Pure tone audiometry, impedance (tympanometry), OAE and BERA, chosen according to age and the problem.", "कौन सी सुनने की जाँचें होती हैं?", "प्योर टोन ऑडियोमेट्री, इम्पीडेंस (टिम्पैनोमेट्री), OAE और BERA, उम्र और दिक्कत के हिसाब से।"),
    F("Do hearing aids work for everyone?", "They help most people with hearing loss. A hearing aid trial lets you try one before deciding.", "क्या हियरिंग एड सबके लिए काम करते हैं?", "ये कम सुनाई वाले ज़्यादातर लोगों की मदद करते हैं। ट्रायल से तय करने से पहले आज़मा सकते हैं।"),
    F("Is hearing loss part of ageing?", "Hearing often declines gradually with age, but it should still be tested, as treatment improves daily life.", "क्या कम सुनाई उम्र का हिस्सा है?", "उम्र के साथ सुनाई अक्सर धीरे-धीरे घटता है, फिर भी जाँच ज़रूरी है, क्योंकि इलाज से रोज़ का जीवन बेहतर होता है।"),
    F("When is a cochlear implant considered?", "When hearing loss is severe to profound and hearing aids do not give enough benefit.", "कॉक्लियर इम्प्लांट कब सोचा जाता है?", "जब सुनाई बहुत ज़्यादा कम हो और हियरिंग एड से पूरा फ़ायदा न मिले।"),
  ],
  tinnitus: [
    F("Can tinnitus be cured?", "There is often no single cure, but it can be managed so that it bothers you much less. Treating hearing loss often helps.", "क्या टिनिटस ठीक हो सकता है?", "अक्सर एक पक्का इलाज नहीं होता, पर इसे इस तरह संभाला जा सकता है कि बहुत कम परेशान करे। कम सुनाई का इलाज अक्सर मदद करता है।"),
    F("Why is tinnitus worse at night?", "In a quiet room the brain notices the sound more. Low background sound can help.", "रात में टिनिटस ज़्यादा क्यों लगता है?", "शांत कमरे में दिमाग़ इस आवाज़ पर ज़्यादा ध्यान देता है। हल्की पृष्ठभूमि आवाज़ मदद कर सकती है।"),
    F("Should I get a hearing test for tinnitus?", "Yes. Tinnitus often comes with some hearing loss, and the test guides treatment.", "क्या टिनिटस में सुनने की जाँच कराएँ?", "हाँ। टिनिटस अक्सर कुछ कम सुनाई के साथ होता है, और जाँच से इलाज तय होता है।"),
    F("When is tinnitus a concern?", "If it is in one ear only, beats with your pulse, or comes with sudden hearing loss or dizziness, see an ENT doctor soon.", "टिनिटस कब चिंता की बात है?", "अगर सिर्फ़ एक कान में हो, नब्ज़ के साथ धड़के, या अचानक कम सुनाई या चक्कर के साथ हो, तो जल्दी ईएनटी डॉक्टर को दिखाएँ।"),
  ],
  vertigo: [
    F("What is BPPV?", "Benign paroxysmal positional vertigo: brief spinning, lasting seconds, when you turn in bed or look up. It is common and treatable.", "BPPV क्या है?", "बिनाइन पैरॉक्सिस्मल पोज़िशनल वर्टिगो: बिस्तर में करवट लेने या ऊपर देखने पर कुछ सेकंड का घूमना। यह आम है और इसका इलाज होता है।"),
    F("What is the Epley manoeuvre?", "A series of head movements, done by the doctor, that moves loose crystals in the inner ear back into place to treat BPPV.", "एप्ली मनूवर क्या है?", "डॉक्टर द्वारा सिर की कुछ हरकतें, जो BPPV में अंदरूनी कान के ढीले कणों को वापस जगह पर ले जाती हैं।"),
    F("Is vertigo dangerous?", "Most vertigo comes from the inner ear and is not dangerous. Vertigo with weakness, numbness, slurred speech or double vision needs emergency care.", "क्या चक्कर ख़तरनाक है?", "ज़्यादातर चक्कर अंदरूनी कान से होते हैं और ख़तरनाक नहीं। कमज़ोरी, सुन्नपन, बोली लड़खड़ाने या दो-दो दिखने के साथ चक्कर हो तो इमरजेंसी जाएँ।"),
    F("What tests are done for vertigo?", "Examination of eye movements and balance, hearing tests and vestibular tests in the vertigo clinic.", "चक्कर के लिए कौन सी जाँच होती है?", "आँखों की हरकत और बैलेंस की जाँच, सुनने की जाँच और वर्टिगो क्लिनिक में वेस्टिबुलर जाँच।"),
  ],
  "salivary-gland-stones": [
    F("How do I know I have a salivary stone?", "Swelling and pain under the jaw or in the cheek that start when you eat are the typical sign.", "लार ग्रंथि की पथरी का पता कैसे चलता है?", "खाना शुरू करते ही जबड़े के नीचे या गाल में सूजन और दर्द इसका आम संकेत है।"),
    F("Can a stone pass on its own?", "Small stones sometimes pass with plenty of fluids, massage and sour sweets that increase saliva.", "क्या पथरी अपने-आप निकल सकती है?", "छोटी पथरी कभी-कभी ख़ूब पानी, मालिश और लार बढ़ाने वाली खट्टी टॉफ़ी से निकल जाती है।"),
    F("Is sialendoscopy done without a cut on the face?", "Yes, it is done through the opening of the duct inside the mouth.", "क्या सायलेंडोस्कोपी में चेहरे पर चीरा नहीं लगता?", "हाँ, यह मुँह के अंदर नली के मुहाने से होती है।"),
    F("Can stones come back?", "They can. Drinking enough water and good mouth care lower the risk.", "क्या पथरी दोबारा हो सकती है?", "हो सकती है। पर्याप्त पानी और मुँह की अच्छी सफ़ाई से ख़तरा घटता है।"),
  ],
};
