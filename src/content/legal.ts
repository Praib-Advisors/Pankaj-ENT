// Legal/privacy copy for this website. `approved: true` = wording approved by the hospital (indexable, in the XML sitemap):
// Medical Disclaimer (Dec 2026 brief), Privacy Notice and Terms of Use (approved 11 Dec 2026, notice version
// 2026-12-approved-1). The Cancellation Policy and Patient Consent pages are still drafts (noindex).
export interface LegalDoc {
  slug: string; title: string; titleHi: string; sections: { h?: string; p: string[] }[];
  /** Approved final wording: indexable and listed in the XML sitemap. Drafts stay noindex. */
  approved?: boolean;
}

export const LEGAL: LegalDoc[] = [
  {
    slug: "privacy-policy", title: "Privacy Notice", titleHi: "गोपनीयता सूचना", approved: true,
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
    slug: "terms", title: "Terms of Use", titleHi: "उपयोग की शर्तें", approved: true,
    sections: [
      { h: "Information only", p: ["Content on this website is general information about the hospital and ENT conditions. It is not medical advice and is not a substitute for consultation with a doctor. In an emergency call 112 or go to the nearest emergency department."] },
      { h: "Appointment requests", p: ["Submitting a form creates a request, not a confirmed appointment. The hospital confirms by phone. The hospital may reschedule or decline requests."] },
      { h: "Accuracy", p: ["We try to keep information accurate, including OPD timings, but it may change. Please call to confirm before visiting."] },
      { h: "Insurance and schemes", p: ["Information about insurers, TPAs and government schemes is for guidance. Eligibility, approvals and coverage are decided by the insurer, TPA or scheme and subject to hospital verification."] },
      { h: "Acceptable use", p: ["Do not submit false information, attempt to disrupt the service, or access areas you are not authorised to use."] },
    ],
  },
  {
    slug: "cancellation-policy", title: "Appointment & Cancellation Policy", titleHi: "अपॉइंटमेंट एवं रद्दीकरण नीति",
    sections: [
      { h: "Requests and confirmation", p: ["An online booking is a request until the reception team confirms it. You can check status with your reference number and mobile number."] },
      { h: "Cancel or reschedule", p: ["You can cancel or reschedule online using your reference number and mobile number up to the cut-off time shown on the status page (default: 2 hours before the appointment). After that, please call the hospital."] },
      { h: "Consultation fee and refunds", p: ["The consultation fee, if displayed, is payable at the hospital unless online payment has been enabled by the hospital. Refund terms for any online payment will be published before online payment is switched on."] },
      { h: "Missed appointments", p: ["If you cannot attend, please cancel so another patient can use the slot. Repeated missed appointments may affect future online booking."] },
    ],
  },
  {
    slug: "patient-consent", title: "Patient Consent Information", titleHi: "मरीज़ सहमति जानकारी",
    sections: [
      { h: "Consent for website forms", p: ["When you tick the consent box on a form, you agree that the hospital may use the details you enter to deal with that request, as set out in the Privacy Notice. You can withdraw consent at any time by contacting the hospital."] },
      { h: "Consent for messages", p: ["SMS, email or WhatsApp messages about your appointment are sent only if the hospital has configured those channels. WhatsApp reminders are sent only to people who have opted in; you can opt out at any time by replying STOP or telling reception."] },
      { h: "Consent for treatment", p: ["Consent for examinations, procedures and anaesthesia is taken separately and in person by your doctor after explaining the risks, benefits and alternatives. It is not given through this website."] },
      { h: "Testimonials", p: ["The hospital publishes a patient's words or video only with their written consent, which can be withdrawn."] },
    ],
  },
  {
    // Exact wording supplied and approved by the client (Dec 2026 brief, Phase 7). Do not edit without the hospital's approval.
    slug: "medical-disclaimer", title: "Medical Disclaimer", titleHi: "चिकित्सा अस्वीकरण", approved: true,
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
