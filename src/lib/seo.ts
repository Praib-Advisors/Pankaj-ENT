import "server-only";
import type { Metadata } from "next";
import { getDb, getEnv } from "./server/db";
import { getSeoOverride } from "./server/content";
import type { Lang } from "@/i18n/dictionaries";
import type { HospitalInfo } from "./server/settings";

export async function siteUrl(): Promise<string> {
  const env = await getEnv();
  return (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Staging/development are never indexable. */
export async function robotsForEnv(): Promise<Metadata["robots"]> {
  const env = await getEnv();
  return env.APP_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false };
}

/** Hindi meta descriptions for pages whose metadata is written in English only (Hindi pages otherwise repeat the
    English description). Same facts as the English text; pending the Hindi reviewer's approval like other Hindi copy. */
const HI_DESCRIPTIONS: Record<string, string> = {
  "/about-us/": "पंकज ईएनटी अस्पताल, सिंगार नगर, आलमबाग, लखनऊ: निदेशक डॉ. पंकज श्रीवास्तव के नेतृत्व में समर्पित ईएनटी अस्पताल, ऑडियोलॉजी, स्पीच थेरेपी, एंडोस्कोपी, वर्टिगो व एलर्जी क्लिनिक सहित।",
  "/specialities/": "पंकज ईएनटी अस्पताल, लखनऊ के सभी ईएनटी विभाग एवं सेवाएँ: कान, श्रवण व संतुलन; नाक व साइनस; गला, आवाज़ व वाणी; सिर एवं गर्दन।",
  "/doctors/": "पंकज ईएनटी अस्पताल, लखनऊ के ईएनटी विशेषज्ञ — योग्यता, भूमिका, भाषाएँ और ओपीडी समय-सारणी।",
  "/facilities-diagnostics/": "पंकज ईएनटी अस्पताल, लखनऊ में ऑडियोलॉजी (PTA, इम्पीडेंस, फ्री-फ़ील्ड, OAE, BERA), वर्टिगो जाँच, ईएनटी एंडोस्कोपी और ऑपरेशन थिएटर उपकरण।",
  "/patient-information/": "पंकज ईएनटी अस्पताल, लखनऊ: क्या साथ लाएँ, ओपीडी प्रक्रिया, भर्ती व डिस्चार्ज की जानकारी, दवा दुकान, एम्बुलेंस और आपातकालीन मार्गदर्शन।",
  "/gallery/": "पंकज ईएनटी अस्पताल, लखनऊ की तस्वीरें और वीडियो: भवन, सुविधाएँ, जाँच उपकरण और ऑपरेशन थिएटर।",
  "/insurance-tpa/": "पंकज ईएनटी अस्पताल, लखनऊ में कैशलेस व प्रतिपूर्ति मार्गदर्शन, दस्तावेज़ सूची और बीमा डेस्क संपर्क। पात्रता की पुष्टि आपकी बीमा कंपनी या टीपीए करती है।",
  "/health-education/": "पंकज ईएनटी अस्पताल, लखनऊ से मरीज़ गाइड और ईएनटी स्वास्थ्य जानकारी: श्रवण, कान, नाक व साइनस, गला व आवाज़, वर्टिगो।",
  "/symptom-guide/": "जानें कि आपकी समस्या की जाँच सामान्यतः कौन-सा ईएनटी विभाग करता है। यह केवल मार्गदर्शन है — निदान नहीं।",
  "/faqs/": "पंकज ईएनटी अस्पताल, लखनऊ: अपॉइंटमेंट, ओपीडी समय, पता, बीमा, विभाग और ईएनटी उपचार से जुड़े सामान्य प्रश्नों के उत्तर।",
  "/ent-anatomy/": "कान, नाक और गले की इंटरैक्टिव शैक्षिक गाइड, पंकज ईएनटी अस्पताल की संबंधित समस्याओं और सेवाओं के साथ।",
  "/hearing-check/": "रोज़मर्रा की सुनने की क्षमता पर एक शैक्षिक प्रश्नावली। यह क्लिनिकल श्रवण परीक्षण नहीं है; आवश्यकता होने पर ऑडियोमेट्री की सलाह देती है।",
  "/book-appointment/": "पंकज ईएनटी अस्पताल, लखनऊ में अपॉइंटमेंट बुक करें: डॉक्टर, उपलब्ध तारीख और समय चुनें; भुगतान ऑनलाइन या अस्पताल में। पुष्टि और अपॉइंटमेंट स्लिप तुरंत।",
  "/patient-testimonials/": "पंकज ईएनटी अस्पताल, लखनऊ की गूगल समीक्षाएँ और मरीज़ों द्वारा लिखित सहमति से साझा किए गए अनुभव।",
  "/contact-us/": "पंकज ईएनटी अस्पताल, 56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, लखनऊ 226005 से संपर्क करें। फ़ोन +91 86048 32357, 0522-4010637, 0522-4071220। सभी दिन 24×7 खुला।",
  "/ent-diagnostic-services/": "पंकज ईएनटी अस्पताल, लखनऊ में ईएनटी जाँच: ऑडियोमेट्री, इम्पीडेंस, OAE, BERA, नाक व फ्लेक्सिबल एंडोस्कोपी, लैरिंगोस्कोपी, स्ट्रोबोस्कोपी, VNG, एलर्जी टेस्ट और स्लीप स्टडी।",
  "/sitemap/": "पंकज ईएनटी अस्पताल की वेबसाइट के सभी पृष्ठ।",
  "/medical-disclaimer/": "पंकज ईएनटी अस्पताल, लखनऊ का चिकित्सा अस्वीकरण: वेबसाइट की जानकारी शैक्षिक है और परामर्श का विकल्प नहीं है।",
};

/** `absolute`: use the title as given, without the " | Pankaj ENT Hospital" template (for titles that already name the hospital). */
export async function pageMetadata(o: { lang: Lang; path: string; title: string; description: string; image?: string; noindex?: boolean; absolute?: boolean }): Promise<Metadata> {
  const base = await siteUrl();
  const enPath = o.path;
  const hiPath = o.path === "/" ? "/hi/" : `/hi${o.path}`;
  const canonical = o.lang === "hi" ? hiPath : enPath;
  const env = await getEnv();
  // Staff overrides (Admin → SEO metadata) take precedence for the matching path.
  if (o.lang === "hi" && HI_DESCRIPTIONS[o.path] && !/[\u0900-\u097F]/.test(o.description)) o = { ...o, description: HI_DESCRIPTIONS[o.path]! };
  const ov = await getSeoOverride(await getDb(), o.path).catch(() => null);
  if (ov?.title) o = { ...o, title: ov.title };
  if (ov?.description) o = { ...o, description: ov.description };
  if (ov?.og_image) o = { ...o, image: ov.og_image };
  if (ov?.noindex) o = { ...o, noindex: true };
  const img = o.image?.startsWith("/media/") && /\.webp$/.test(o.image) ? o.image.replace(/^\/media\//, "/media/w1200/") : o.image;
  const canon = ov?.canonical || `${base}${canonical}`;
  return {
    // Titles that already name the hospital are used as they are, so the layout template does not repeat the name.
    title: (o.absolute && !ov?.title) || /Pankaj ENT Hospital|पंकज ईएनटी अस्पताल/.test(o.title) ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: canon, languages: { "en-IN": `${base}${enPath}`, "hi-IN": `${base}${hiPath}`, "x-default": `${base}${enPath}` } },
    openGraph: { title: o.title, description: o.description, url: canon, images: img ? [{ url: img }] : undefined, locale: o.lang === "hi" ? "hi_IN" : "en_IN" },
    robots: o.noindex || env.APP_ENV !== "production" ? { index: false, follow: !o.noindex } : undefined,
  };
}

/** Hospital / MedicalClinic structured data from confirmed facts only (no ratings, no opening hours until OPD timings are supplied, no keywords). */
export function hospitalJsonLd(h: HospitalInfo, base: string) {
  return {
    "@context": "https://schema.org",
    "@type": ["Hospital", "MedicalOrganization", "MedicalClinic"],
    "@id": `${base}/#hospital`,
    name: h.name,
    alternateName: h.nameHi,
    slogan: "Advanced ENT Care. Trusted Expertise.",
    description: "ENT hospital in Singar Nagar, Alambagh, Lucknow providing consultation, diagnosis and treatment for ear, nose and throat conditions.",
    url: `${base}/`,
    logo: `${base}/media/brand/pankaj-ent-logo.webp`,
    image: `${base}/media/w1200/hospital-exterior-wide.webp`,
    telephone: [h.phone, h.landline, h.landline2].filter(Boolean),
    email: h.email,
    medicalSpecialty: ["Otolaryngologic", "Dentistry"],
    // Facilities confirmed by the hospital (Dec 2026).
    availableService: [
      ...["Audiometry", "Sleep Study for Snoring", "Ear CT Scan", "ENT Endoscopy"].map((name) => ({ "@type": "MedicalTest", name })),
      ...["Hearing Aid Trial", "Hearing Aid Programming", "Ear & Nose Piercing", "Dental Care", "24×7 Emergency ENT Care", "Ambulance Service"].map((name) => ({ "@type": "MedicalProcedure", name })),
    ],
    address: { "@type": "PostalAddress", streetAddress: `${h.addressLine}, ${h.landmark}`, addressLocality: h.city, addressRegion: h.state, postalCode: h.pincode, addressCountry: "IN" },
    areaServed: { "@type": "City", name: "Lucknow" },
    geo: { "@type": "GeoCoordinates", latitude: h.geo.lat, longitude: h.geo.lng },
    hasMap: h.mapUrl,
    sameAs: [h.social.facebook, h.social.instagram].filter(Boolean),
  };
}

export function breadcrumbJsonLd(base: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${base}${it.path}` })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) };
}
