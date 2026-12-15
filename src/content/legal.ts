// Legal/privacy copy for this website. `approved: true` = wording approved by the hospital (indexable, in the XML sitemap):
// Medical Disclaimer (Dec 2026 brief), Privacy Notice and Terms of Use (approved 11 Dec 2026, notice version
// 2026-12-approved-1). The Cancellation Policy and Patient Consent pages are still drafts (noindex).
export interface LegalDoc {
  slug: string; title: string; titleHi: string; sections: { h?: string; p: string[] }[];
  /** Everyday-Hindi version of `sections`, same shape. */
  sectionsHi: { h?: string; p: string[] }[];
  /** Approved final wording: indexable and listed in the XML sitemap. Drafts stay noindex. */
  approved?: boolean;
}

export const LEGAL: LegalDoc[] = [
  {
    slug: "privacy-policy", title: "Privacy Notice", titleHi: "प्राइवेसी सूचना", approved: true,
    sectionsHi: [{ h: "हम कौन हैं", p: ["पंकज ईएनटी अस्पताल, 56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, पूरन नगर चौराहे के पास, लखनऊ, उत्तर प्रदेश 226005 (\"अस्पताल\") यह वेबसाइट चलाता है। संपर्क: info@pankajent.com, +91 86048 32357, 0522-4010637, 0522-4071220."] }, { h: "हम क्या जानकारी लेते हैं और क्यों", p: ["अपॉइंटमेंट रिक्वेस्ट: मरीज़ का नाम, मोबाइल नंबर, ईमेल (अगर दें), चुना हुआ डॉक्टर, तारीख और समय, और विज़िट का प्रकार (नया/फॉलो-अप)। इनका इस्तेमाल सिर्फ़ आपका अपॉइंटमेंट तय करने, पक्का करने, बदलने या रद्द करने और उस बारे में आपसे संपर्क करने के लिए होता है।", "पूछताछ (संपर्क, कॉल-बैक, बीमा, आयुष्मान भारत, सुनने की देखभाल): नाम, मोबाइल नंबर, ईमेल (अगर दें), आपका मैसेज और कॉल का पसंदीदा समय। इनका इस्तेमाल सिर्फ़ आपको जवाब देने के लिए होता है।", "हमारी आपसे विनती है कि वेबसाइट से मेडिकल रिपोर्ट या बीमारी का पूरा इतिहास न भेजें। उन्हें डॉक्टर को दिखाते समय साथ लाएँ।", "सहमति का रिकॉर्ड: जब आप फ़ॉर्म भेजते हैं तो हम दर्ज करते हैं कि आपने सहमति दी, नोटिस का कौन-सा वर्शन था, समय क्या था, और सुरक्षा व ऑडिट के लिए आपके IP पते का हैश किया हुआ (वापस न पढ़ा जा सकने वाला) रूप।"] }, { h: "आपकी जानकारी कौन देख सकता है", p: ["सिर्फ़ अस्पताल के वे अधिकृत कर्मचारी जिन्हें इसकी ज़रूरत है (रिसेप्शन, इलाज करने वाले डॉक्टर, मैनेजर)। वेबसाइट की सामग्री बदलने वाले लोग मरीज़ों की जानकारी नहीं देख सकते। हर पहुँच का रिकॉर्ड रखा जाता है।", "अस्पताल की ओर से काम करने वाली कंपनियाँ (जैसे SMS, ईमेल या व्हाट्सऐप भेजने वाली और क्लाउड होस्टिंग) सीमित जानकारी सिर्फ़ मैसेज भेजने या सेवा चलाने के लिए इस्तेमाल करती हैं।"] }, { h: "हम जानकारी कितने समय रखते हैं", p: ["अपॉइंटमेंट और पूछताछ के रिकॉर्ड सीमित समय तक रखे जाते हैं (अभी आम तौर पर 180 दिन, जिसे अस्पताल बदल सकता है) और फिर मिटा दिए जाते हैं या पहचान हटा दी जाती है, जब तक किसी कानूनी या इलाज से जुड़ी वजह से अस्पताल को उन्हें रखना ज़रूरी न हो।"] }, { h: "आपके विकल्प", p: ["आप info@pankajent.com पर लिखकर या +91 86048 32357 पर कॉल करके अस्पताल से वेबसाइट से भेजी अपनी जानकारी ठीक करने या मिटाने, मैसेज की सहमति वापस लेने, या यह बताने को कह सकते हैं कि आपके बारे में क्या रखा गया है।"] }, { h: "कुकीज़ और एनालिटिक्स", p: ["यह वेबसाइट सिर्फ़ ज़रूरी कुकीज़ इस्तेमाल करती है: स्टाफ़ के साइन-इन के लिए, और अगर आप पेशेंट पोर्टल इस्तेमाल करें तो आपके पोर्टल सेशन के लिए। एनालिटिक्स अलग सूचना और सहमति के साथ ही जोड़े जाएँगे।"] }, { h: "गूगल मैप्स और गूगल रिव्यू", p: ["संपर्क पेज पर गूगल मैप दिखता है, और कुछ पेजों पर अस्पताल की गूगल रेटिंग और रिव्यू दिख सकते हैं। इन्हें दिखाने के लिए आपका ब्राउज़र गूगल से जुड़ता है, जिसे गूगल की अपनी प्राइवेसी पॉलिसी के तहत आपका IP पता जैसी तकनीकी जानकारी मिलती है। अस्पताल आपके फ़ॉर्म की जानकारी गूगल को नहीं भेजता और गूगल रिव्यू अपने डेटाबेस में नहीं रखता। गूगल मैप्स के लिंक गूगल की वेबसाइट खोलते हैं।"] }, { h: "सुरक्षा", p: ["जानकारी HTTPS से भेजी जाती है, पहुँच पर नियंत्रण वाले क्लाउड डेटाबेस में रखी जाती है और भूमिका के हिसाब से पहुँच से सुरक्षित की जाती है। कोई भी सिस्टम पूरी तरह सुरक्षित नहीं होता; गलत इस्तेमाल का शक हो तो अस्पताल से संपर्क करें।"] }, { h: "बदलाव", p: ["यह नोटिस बदल सकता है; हर सहमति वाले बॉक्स के साथ दिखाया गया वर्शन दर्ज किया जाता है।"] }],
    sections: [
      { h: "Who we are", p: ["Pankaj ENT Hospital, 56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005 (\"the hospital\") operates this website. Contact: info@pankajent.com, +91 86048 32357, 0522-4010637, 0522-4071220."] },
      { h: "What we collect and why", p: ["Appointment requests: patient name, mobile number, optional email, chosen doctor, date and session, and visit type (new/follow-up). We use these only to arrange, confirm, change or cancel your appointment and to contact you about it.", "Enquiries (contact, call-back, insurance, Ayushman Bharat, hearing care): name, mobile number, optional email, your message and preferred call time. We use these only to respond to you.", "We ask you NOT to share medical reports or detailed medical history through the website. Bring them to your consultation.", "Consent records: when you submit a form we record that you agreed, the notice version, the time, and a hashed (non-reversible) form of your IP address for security and audit."] },
      { h: "Who can see your data", p: ["Only authorised hospital staff with a need to know (reception, the treating doctor, managers). Content editors cannot see patient data. Access is logged.", "Service providers acting for the hospital (for example SMS, email or WhatsApp delivery, and cloud hosting) process limited data only to deliver messages or run the service."] },
      { h: "How long we keep it", p: ["Appointment and enquiry records are kept for a limited period (currently 180 days by default, configurable by the hospital) and then deleted or anonymised, unless the hospital must retain them for a legal or clinical reason."] },
      { h: "Your choices", p: ["You may ask the hospital to correct or delete your website-submitted details, withdraw consent for messages, or tell you what is held about you, by contacting info@pankajent.com or calling +91 86048 32357."] },
      { h: "Cookies and analytics", p: ["This website uses only essential cookies for staff sign-in and, if you use the patient portal, for your portal session. Analytics will be added only with a separate notice and consent mechanism."] },
      { h: "Google Maps and Google reviews", p: ["The Contact page shows an embedded Google Map, and some pages may show the hospital's Google rating and reviews. To display them, your browser connects to Google, which receives technical data such as your IP address under Google's own privacy policy. The hospital does not send your form details to Google and does not store Google reviews in its own database. Links to Google Maps open Google's website."] },
      { h: "Security", p: ["Data is transmitted over HTTPS, stored in access-controlled cloud databases, and protected by role-based access. No system is perfectly secure; contact the hospital if you suspect misuse."] },
      { h: "Updates", p: ["This notice may change; the version shown with each consent checkbox is recorded."] },
    ],
  },
  {
    slug: "terms", title: "Terms of Use", titleHi: "इस्तेमाल की शर्तें", approved: true,
    sectionsHi: [{ h: "सिर्फ़ जानकारी के लिए", p: ["इस वेबसाइट की सामग्री अस्पताल और ईएनटी बीमारियों के बारे में सामान्य जानकारी है। यह मेडिकल सलाह नहीं है और डॉक्टर से सलाह का विकल्प नहीं है। इमरजेंसी में 112 पर कॉल करें या पास के इमरजेंसी डिपार्टमेंट जाएँ।"] }, { h: "अपॉइंटमेंट रिक्वेस्ट", p: ["फ़ॉर्म भेजने से रिक्वेस्ट बनती है, पक्का अपॉइंटमेंट नहीं। अस्पताल फ़ोन से पक्का करता है। अस्पताल रिक्वेस्ट का समय बदल सकता है या उसे मना कर सकता है।"] }, { h: "सही जानकारी", p: ["हम जानकारी, ओपीडी का समय समेत, सही रखने की कोशिश करते हैं, पर वह बदल सकती है। आने से पहले कॉल करके पक्का करें।"] }, { h: "बीमा और योजनाएँ", p: ["बीमा कंपनियों, TPA और सरकारी योजनाओं की जानकारी सिर्फ़ मार्गदर्शन के लिए है। पात्रता, मंज़ूरी और कवरेज बीमा कंपनी, TPA या योजना तय करती है और अस्पताल के वेरिफिकेशन पर निर्भर है।"] }, { h: "सही इस्तेमाल", p: ["गलत जानकारी न भेजें, सेवा में रुकावट डालने की कोशिश न करें, और जिन हिस्सों की आपको इजाज़त नहीं है उनमें न जाएँ।"] }],
    sections: [
      { h: "Information only", p: ["Content on this website is general information about the hospital and ENT conditions. It is not medical advice and is not a substitute for consultation with a doctor. In an emergency call 112 or go to the nearest emergency department."] },
      { h: "Appointment requests", p: ["Submitting a form creates a request, not a confirmed appointment. The hospital confirms by phone. The hospital may reschedule or decline requests."] },
      { h: "Accuracy", p: ["We try to keep information accurate, including OPD timings, but it may change. Please call to confirm before visiting."] },
      { h: "Insurance and schemes", p: ["Information about insurers, TPAs and government schemes is for guidance. Eligibility, approvals and coverage are decided by the insurer, TPA or scheme and subject to hospital verification."] },
      { h: "Acceptable use", p: ["Do not submit false information, attempt to disrupt the service, or access areas you are not authorised to use."] },
    ],
  },
  {
    slug: "cancellation-policy", title: "Appointment & Cancellation Policy", titleHi: "अपॉइंटमेंट और कैंसिल करने की पॉलिसी",
    sectionsHi: [{ h: "रिक्वेस्ट और कन्फ़र्मेशन", p: ["ऑनलाइन बुकिंग तब तक रिक्वेस्ट है जब तक रिसेप्शन टीम उसे पक्का न करे। आप रेफरेंस नंबर और मोबाइल नंबर से स्थिति देख सकते हैं।"] }, { h: "रद्द करना या समय बदलना", p: ["आप रेफरेंस नंबर और मोबाइल नंबर से, स्थिति वाले पेज पर दिखाई गई आख़िरी समय-सीमा तक (आम तौर पर अपॉइंटमेंट से 2 घंटे पहले), ऑनलाइन रद्द कर सकते हैं या समय बदल सकते हैं। उसके बाद अस्पताल को कॉल करें।"] }, { h: "कंसल्टेशन फीस और रिफ़ंड", p: ["अगर कंसल्टेशन फीस दिखाई गई है, तो वह अस्पताल में देनी होती है, जब तक अस्पताल ने ऑनलाइन पेमेंट चालू न किया हो। ऑनलाइन पेमेंट चालू करने से पहले उसके रिफ़ंड की शर्तें प्रकाशित की जाएँगी।"] }, { h: "अपॉइंटमेंट पर न आना", p: ["अगर आप नहीं आ सकते तो रद्द कर दें, ताकि वह समय किसी और मरीज़ को मिल सके। बार-बार न आने से आगे की ऑनलाइन बुकिंग पर असर पड़ सकता है।"] }],
    sections: [
      { h: "Requests and confirmation", p: ["An online booking is a request until the reception team confirms it. You can check status with your reference number and mobile number."] },
      { h: "Cancel or reschedule", p: ["You can cancel or reschedule online using your reference number and mobile number up to the cut-off time shown on the status page (default: 2 hours before the appointment). After that, please call the hospital."] },
      { h: "Consultation fee and refunds", p: ["The consultation fee, if displayed, is payable at the hospital unless online payment has been enabled by the hospital. Refund terms for any online payment will be published before online payment is switched on."] },
      { h: "Missed appointments", p: ["If you cannot attend, please cancel so another patient can use the slot. Repeated missed appointments may affect future online booking."] },
    ],
  },
  {
    slug: "patient-consent", title: "Patient Consent Information", titleHi: "मरीज़ सहमति जानकारी",
    sectionsHi: [{ h: "वेबसाइट फ़ॉर्म की सहमति", p: ["जब आप फ़ॉर्म पर सहमति वाला बॉक्स टिक करते हैं, तो आप मानते हैं कि अस्पताल आपकी भरी हुई जानकारी उस रिक्वेस्ट को पूरा करने के लिए इस्तेमाल कर सकता है, जैसा प्राइवेसी सूचना में बताया गया है। आप अस्पताल से संपर्क करके कभी भी सहमति वापस ले सकते हैं।"] }, { h: "मैसेज भेजने की सहमति", p: ["आपके अपॉइंटमेंट के SMS, ईमेल या व्हाट्सऐप मैसेज तभी भेजे जाते हैं जब अस्पताल ने वे माध्यम चालू किए हों। व्हाट्सऐप रिमाइंडर सिर्फ़ उन्हें भेजे जाते हैं जिन्होंने हाँ कहा हो; आप STOP लिखकर या रिसेप्शन को बताकर कभी भी बंद करा सकते हैं।"] }, { h: "इलाज की सहमति", p: ["जाँच, प्रोसीजर और बेहोशी की सहमति आपके डॉक्टर अलग से और आमने-सामने लेते हैं, जोखिम, फ़ायदे और दूसरे विकल्प समझाने के बाद। यह इस वेबसाइट से नहीं ली जाती।"] }, { h: "मरीज़ों के अनुभव", p: ["अस्पताल किसी मरीज़ के शब्द या वीडियो सिर्फ़ उनकी लिखी हुई सहमति से प्रकाशित करता है, जिसे वापस लिया जा सकता है।"] }],
    sections: [
      { h: "Consent for website forms", p: ["When you tick the consent box on a form, you agree that the hospital may use the details you enter to deal with that request, as set out in the Privacy Notice. You can withdraw consent at any time by contacting the hospital."] },
      { h: "Consent for messages", p: ["SMS, email or WhatsApp messages about your appointment are sent only if the hospital has configured those channels. WhatsApp reminders are sent only to people who have opted in; you can opt out at any time by replying STOP or telling reception."] },
      { h: "Consent for treatment", p: ["Consent for examinations, procedures and anaesthesia is taken separately and in person by your doctor after explaining the risks, benefits and alternatives. It is not given through this website."] },
      { h: "Testimonials", p: ["The hospital publishes a patient's words or video only with their written consent, which can be withdrawn."] },
    ],
  },
  {
    // Exact wording supplied and approved by the client (Dec 2026 brief, Phase 7). Do not edit without the hospital's approval.
    slug: "medical-disclaimer", title: "Medical Disclaimer", titleHi: "मेडिकल डिस्क्लेमर", approved: true,
    sectionsHi: [{ p: ["पंकज ईएनटी अस्पताल की वेबसाइट पर दी गई जानकारी सिर्फ़ सामान्य जानकारी और समझाने के लिए है।", "हम जानकारी को सही और ताज़ा रखने की कोशिश करते हैं, फिर भी इस वेबसाइट की सामग्री को पेशेवर मेडिकल सलाह, बीमारी की पहचान या इलाज का विकल्प न मानें।", "हर मरीज़ की तकलीफ़ अलग होती है। बीमारी की पहचान और इलाज के फ़ैसले किसी योग्य डॉक्टर से सही सलाह और जाँच के बाद ही लेने चाहिए।", "इस वेबसाइट की जानकारी के आधार पर डॉक्टर की सलाह को नज़रअंदाज़ न करें और इलाज लेने में देर न करें।", "इस वेबसाइट को देखने या पढ़ने से डॉक्टर और मरीज़ का रिश्ता नहीं बनता।", "मेडिकल इमरजेंसी में तुरंत पास के सही इमरजेंसी अस्पताल में इलाज लें।"] }],
    sections: [
      { p: [
        "The information provided on the Pankaj ENT Hospital website is intended for general educational and informational purposes only.",
        "Although we strive to keep the information accurate and up to date, the content on this website should not be considered a substitute for professional medical advice, diagnosis or treatment.",
        "Every patient's medical condition is unique. Diagnosis and treatment decisions should be made following an appropriate consultation and clinical examination by a qualified healthcare professional.",
        "Patients should not disregard professional medical advice or delay seeking medical attention based on information available on this website.",
        "This website does not establish a doctor-patient relationship through browsing or reading its content.",
        "For medical emergencies, please seek immediate medical attention at the nearest appropriate emergency facility.",
      ] },
    ],
  },
];
