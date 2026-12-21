// Centres of ENT expertise shown on the home page. Each centre points only at pages, services and concerns that already
// exist in the published content (src/content/treatments.ts, symptoms.ts, site.ts). Nothing here introduces a service.
// Verified against the existing content: Paediatric ENT page, Vertigo & Balance Clinic page, and Hearing Aids & Hearing Care
// plus Speech Therapy & AVT and cochlear-implant rehabilitation (the "Hearing Rehabilitation" centre).
// Head & Neck lists only the sialendoscopy procedure: "head and neck cancer surgery" and "thyroid surgery" are still on the
// UNCONFIRMED_SERVICES list, so they are not offered as available procedures here.

export interface CentreDef {
  id: string;
  label: string; labelHi: string;
  /** Speciality page this centre belongs to (existing route). */
  specialitySlug: string;
  /** Treatment / clinic page slugs (existing routes), shown as available services. */
  services: string[];
  /** Concern ids from symptoms.ts, shown as "conditions we evaluate". */
  concerns: string[];
  /** Where the introduction comes from: the department summary, or the lead service page summary. */
  intro: "speciality" | "service";
  image: string;
  /** Extra links beside the services: existing anchors on the facilities page, typed so the home explorer can group them. */
  extra?: { path: string; label: string; labelHi: string; kind: "clinic" | "diagnostic" }[];
}

/** Approved hospital photograph for each department page and listing (the seed images for two departments are old-website pictures). */
export const DEPT_PHOTO: Record<string, string> = { "ear-hearing-balance": "/media/photo-ent-examination.webp", "nose-sinus": "/media/photo-endoscopy-unit.webp", "throat-voice-speech": "/media/photo-voice-clinic.webp", "head-neck": "/media/ot-head-neck-surgery.webp" };

export const CENTRES: CentreDef[] = [
  { id: "ear", label: "Ear & Hearing Care", labelHi: "कान और सुनने की देखभाल", specialitySlug: "ear-hearing-balance", services: ["audiometry-in-lucknow", "ear-surgery-in-lucknow", "cochlear-implant-surgery-in-lucknow"], concerns: ["ear-pain", "hearing-loss", "ear-discharge", "tinnitus", "blocked-ear"], intro: "speciality", image: "/media/photo-ent-examination.webp", extra: [{ path: "/facilities-diagnostics/#ear-ct-diagnostics", label: "Ear CT & Diagnostic Testing", labelHi: "कान का सीटी स्कैन और जाँच", kind: "diagnostic" }] },
  { id: "nose", label: "Nose & Sinus Care", labelHi: "नाक और साइनस की देखभाल", specialitySlug: "nose-sinus", services: ["sinus-surgery-in-lucknow", "nose-surgery-in-lucknow", "endoscopy", "allergy-clinic", "snoring-sleep-apnea-treatment-in-lucknow"], concerns: ["blocked-nose", "sinus", "sneezing", "nosebleed", "smell-loss", "snoring"], intro: "speciality", image: "/media/photo-endoscopy-unit.webp", extra: [{ path: "/facilities-diagnostics/#sleep-lab", label: "Sleep Lab for Snoring", labelHi: "खर्राटों के लिए स्लीप लैब", kind: "diagnostic" }] },
  { id: "throat", label: "Throat & Voice Care", labelHi: "गले और आवाज़ की देखभाल", specialitySlug: "throat-voice-speech", services: ["throat-surgery-in-lucknow", "laser-surgery-in-lucknow", "voice-clinic", "speech-therapy", "endoscopy"], concerns: ["throat", "voice", "swallowing"], intro: "speciality", image: "/media/photo-voice-clinic.webp" },
  { id: "paediatric", label: "Pediatric ENT", labelHi: "बच्चों की ईएनटी देखभाल", specialitySlug: "throat-voice-speech", services: ["paediatric-ent-in-lucknow", "audiometry-in-lucknow", "speech-therapy"], concerns: ["child-speech"], intro: "service", image: "/media/illus-child-ear-exam.webp" },
  { id: "head-neck", label: "Head & Neck Care", labelHi: "सिर और गर्दन की देखभाल", specialitySlug: "head-neck", services: ["sialendoscopy-in-lucknow"], concerns: ["neck-lump", "thyroid-swelling", "jaw-swelling"], intro: "speciality", image: "/media/ot-head-neck-surgery.webp" },
  { id: "rehab", label: "Hearing Rehabilitation", labelHi: "सुनने की रिहैबिलिटेशन", specialitySlug: "ear-hearing-balance", services: ["hearing-aids", "speech-therapy", "cochlear-implant-surgery-in-lucknow"], concerns: ["hearing-loss", "tinnitus"], intro: "service", image: "/media/photo-hearing-aid-fitting.webp", extra: [{ path: "/facilities-diagnostics/#hearing-aid-trial", label: "Hearing aid trial", labelHi: "हियरिंग एड ट्रायल", kind: "clinic" }, { path: "/facilities-diagnostics/#hearing-aid-programming", label: "Hearing aid programming", labelHi: "हियरिंग एड प्रोग्रामिंग", kind: "clinic" }, { path: "/facilities-diagnostics/#audiology", label: "Audiology & hearing assessment", labelHi: "ऑडियोलॉजी और सुनने की जाँच", kind: "diagnostic" }] },
  { id: "vertigo", label: "Vertigo & Balance Care", labelHi: "चक्कर और बैलेंस की देखभाल", specialitySlug: "ear-hearing-balance", services: ["vertigo-clinic", "audiometry-in-lucknow"], concerns: ["dizziness"], intro: "service", image: "/media/photo-vertigo-clinic.webp" },
];
