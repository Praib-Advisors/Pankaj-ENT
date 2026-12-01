// Information transcribed from the hospital's own notice boards (November 2026 photo shoot, "pr data/new").
// The board photographs are reference material only and are never published. Items that conflict between boards,
// or that may have changed (fees, OPD timings, 24x7 claims, empanelment), are NOT published here; they are listed
// for hospital confirmation in docs/photo-shoot-content.md.

type Bi = { en: string; hi: string };

/** Ground-floor directory of the OPD building (board beside the main entrance, DSC_4304). */
export const GROUND_FLOOR: Bi[] = [
  { en: "Reception", hi: "रिसेप्शन" },
  { en: "Doctors' chambers", hi: "डॉक्टर कक्ष" },
  { en: "Waiting hall", hi: "प्रतीक्षा कक्ष" },
  { en: "Speech therapy", hi: "स्पीच थेरेपी" },
  { en: "Audiometry room", hi: "ऑडियोमेट्री कक्ष" },
  { en: "Hearing-aid dispensary", hi: "हियरिंग एड डिस्पेंसरी" },
  { en: "TPA (insurance) office", hi: "टीपीए (बीमा) कार्यालय" },
  { en: "Accounts & office", hi: "लेखा एवं कार्यालय" },
  { en: "Medical store", hi: "मेडिकल स्टोर" },
];

/** Notices displayed at reception and the entrance (DSC_4373, DSC_4302, DSC_4300). */
export const VISIT_NOTES: Bi[] = [
  { en: "A consultation is valid for 5 days including the day of consultation, or for two visits.", hi: "परामर्श 5 दिनों (परामर्श के दिन सहित) या दो विज़िट के लिए मान्य है।" },
  { en: "Pathology (laboratory) tests are carried out by an outside laboratory.", hi: "सभी पैथोलॉजी जाँचें बाहरी लैब से कराई जाती हैं।" },
  { en: "There is an in-house pharmacy (medical store) on the ground floor.", hi: "भूतल पर अस्पताल का अपना मेडिकल स्टोर है।" },
  { en: "The hospital premises are a no-smoking zone. Please do not spit or smoke.", hi: "अस्पताल परिसर धूम्रपान-निषेध क्षेत्र है। कृपया थूकें या धूम्रपान न करें।" },
  { en: "The premises are monitored by CCTV cameras.", hi: "परिसर में सीसीटीवी कैमरे लगे हैं।" },
];

/** Patient & Family Rights and Responsibilities board (DSC_4309). Wording lightly corrected for spelling only. */
export const PATIENT_RIGHTS: Bi[] = [
  { en: "To receive high-quality care appropriate to your needs and consistent with the scope of the hospital.", hi: "अपनी आवश्यकता के अनुसार और अस्पताल की सेवाओं के दायरे में गुणवत्तापूर्ण देखभाल पाना।" },
  { en: "To receive considerate care regardless of race, gender, ethnicity, religious beliefs or age.", hi: "जाति, लिंग, जातीयता, धर्म या आयु से परे सम्मानजनक देखभाल पाना।" },
  { en: "To know the name of the physician who has primary responsibility for coordinating your care.", hi: "आपकी देखभाल के मुख्य ज़िम्मेदार चिकित्सक का नाम जानना।" },
  { en: "To receive information about the illness, treatment and prognosis, and to have any question answered.", hi: "बीमारी, उपचार और संभावित परिणाम की जानकारी पाना और अपने प्रश्नों के उत्तर पाना।" },
  { en: "To be educated, as appropriate, about medication, diet, prevention and other aspects of the illness, including unanticipated outcomes.", hi: "आवश्यकतानुसार दवा, आहार, बचाव और बीमारी के अन्य पहलुओं (अप्रत्याशित परिणामों सहित) की जानकारी पाना।" },
  { en: "To privacy and confidentiality during examination and treatment.", hi: "जाँच व उपचार के दौरान निजता और गोपनीयता।" },
  { en: "To confidential treatment of medical records, and to approve or refuse the release of such information.", hi: "मेडिकल रिकॉर्ड की गोपनीयता, तथा उनकी जानकारी साझा करने की अनुमति देना या मना करना।" },
  { en: "To counselling on the expected cost of treatment and the payment schedule at admission and afterwards.", hi: "भर्ती के समय व बाद में उपचार के अनुमानित खर्च और भुगतान की जानकारी पाना।" },
  { en: "To request a second opinion about the diagnosis or treatment plan.", hi: "निदान या उपचार योजना पर दूसरी राय माँगना।" },
  { en: "To refuse recommended treatment to the extent permitted by law, and to be informed of the medical consequences.", hi: "कानून की सीमा में सुझाए गए उपचार से मना करना और उसके चिकित्सकीय परिणामों की जानकारी पाना।" },
  { en: "If a transfer to another facility is required, to receive a complete explanation, including alternatives.", hi: "किसी अन्य अस्पताल में स्थानांतरण आवश्यक हो तो विकल्पों सहित पूरी जानकारी पाना।" },
  { en: "To be informed, and asked for consent, before participating in any medical research at the hospital.", hi: "अस्पताल में किसी चिकित्सा शोध में भाग लेने से पहले जानकारी व सहमति माँगा जाना।" },
  { en: "To informed consent before transfusion of blood or blood products, anaesthesia and high-risk medical or surgical interventions.", hi: "रक्त या रक्त उत्पाद चढ़ाने, एनेस्थीसिया और उच्च-जोखिम प्रक्रियाओं से पहले सूचित सहमति।" },
  { en: "To protection from physical abuse or neglect.", hi: "शारीरिक दुर्व्यवहार या उपेक्षा से सुरक्षा।" },
  { en: "To lodge a complaint and be told how it will be addressed. For help with patient rights, please contact the hospital manager.", hi: "शिकायत दर्ज करना और उसके निवारण की प्रक्रिया जानना। सहायता के लिए अस्पताल प्रबंधक से संपर्क करें।" },
];

export const PATIENT_RESPONSIBILITIES: Bi[] = [
  { en: "Provide complete and accurate personal details, including name, address, phone number, date of birth, insurance and employer details where needed.", hi: "नाम, पता, फ़ोन, जन्मतिथि तथा आवश्यकता होने पर बीमा व नियोक्ता की सही और पूरी जानकारी दें।" },
  { en: "Provide accurate information about present complaints, past illnesses, hospital stays, medicines and other health matters.", hi: "वर्तमान तकलीफ़, पुरानी बीमारियों, पहले की भर्ती, दवाओं और अन्य स्वास्थ्य जानकारी सही-सही बताएँ।" },
  { en: "Follow the treatment plan advised by the doctor, including the instructions of nurses and other health professionals.", hi: "डॉक्टर की बताई उपचार योजना और नर्सों व अन्य स्वास्थ्यकर्मियों के निर्देशों का पालन करें।" },
  { en: "Tell us whether you understand the treatment, and ask for clarification when needed.", hi: "बताएँ कि उपचार आपको समझ आया या नहीं, और आवश्यकता हो तो स्पष्टीकरण माँगें।" },
  { en: "Treat staff and other patients with dignity and respect, and avoid any activity that disrupts the hospital's work.", hi: "स्टाफ़ और अन्य मरीज़ों से सम्मानपूर्वक व्यवहार करें और अस्पताल के कार्य में बाधा न डालें।" },
  { en: "Respect the privacy of others and the property of the hospital.", hi: "दूसरों की निजता और अस्पताल की संपत्ति का सम्मान करें।" },
  { en: "Do not bring alcohol, unauthorised drugs or weapons into the hospital.", hi: "अस्पताल में शराब, अनधिकृत दवाएँ या हथियार न लाएँ।" },
  { en: "Respect the no-smoking rule and the hospital's visiting hours.", hi: "धूम्रपान-निषेध नियम और मुलाक़ात के समय का पालन करें।" },
  { en: "Leave valuables at home and bring only what is needed during a hospital stay.", hi: "कीमती सामान घर पर रखें और भर्ती के दौरान केवल आवश्यक सामान लाएँ।" },
  { en: "Ensure that the financial obligations of your care are met as per hospital policy.", hi: "अस्पताल की नीति के अनुसार उपचार के भुगतान दायित्व पूरे करें।" },
  { en: "Patients are responsible for their own actions if they refuse treatment or do not follow the doctor's advice.", hi: "उपचार से मना करने या डॉक्टर की सलाह न मानने पर उसकी ज़िम्मेदारी मरीज़ की होती है।" },
];

/**
 * Insurers and TPAs on the current "TPA Empanelled List" board (identical boards at the entrance and reception,
 * DSC_4302 / DSC_4373). Names are written as the companies are commonly known; board spellings are kept in the docs.
 * An older, different "Empaneled with Pankaj E.N.T." board (DSC_4303) is flagged for confirmation and not used.
 */
export const TPA_BOARD: string[] = [
  "Alankit Health Insurance TPA",
  "Religare Health Insurance",
  "Cigna TTK Health Insurance",
  "Heritage Health TPA",
  "E-Meditek TPA",
  "Reliance Health Insurance",
  "Focus Health Insurance",
  "Vipul MedCorp TPA",
  "Aditya Birla Capital Health Insurance",
  "Star Health & Allied Insurance",
  "Universal Sompo General Insurance",
  "Liberty General Insurance",
  "Good Health TPA",
  "Tata AIG Health Insurance",
  "Family Health Plan (FHPL)",
  "ICICI Lombard Health Insurance",
];

/** Vision, mission and values boards beside reception (DSC_4300, DSC_4301, DSC_4373). */
export const BOARD_STATEMENTS = {
  vision: { en: "To make our hospital a global health care destination.", hi: "अपने अस्पताल को वैश्विक स्वास्थ्य सेवा गंतव्य बनाना।" },
  mission: { en: "Serving with continuous upgradation in skill and instrumentation.", hi: "कौशल और उपकरणों के निरंतर उन्नयन के साथ सेवा।" },
  values: { en: "Committed towards patient care and excellence.", hi: "मरीज़ों की देखभाल और उत्कृष्टता के प्रति प्रतिबद्ध।" },
};
