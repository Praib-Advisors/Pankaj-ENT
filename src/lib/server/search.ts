// Site search over the published content only: doctors, specialities, treatments/clinics/diagnostics, conditions,
// articles, FAQs and patient-information pages. Nothing is invented: every result is a real, published page.
import type { Db } from "./db";
import { getArticles, getDoctors, getFaqs, getPublishedTreatments, getSpecialities } from "./content";
import { CONCERNS } from "@/content/symptoms";
import { CONDITIONS } from "@/content/conditions";
import { href, type Lang } from "@/i18n/dictionaries";

export type SearchGroup = "doctors" | "specialties" | "treatments" | "diagnostics" | "conditions" | "articles" | "patient";
export interface SearchHit { group: SearchGroup; title: string; description: string; href: string; score: number }

const GROUP_LABEL: Record<Lang, Record<SearchGroup, string>> = {
  en: { doctors: "Doctors", specialties: "Specialties", treatments: "Treatments & procedures", diagnostics: "Diagnostics & clinics", conditions: "Conditions", articles: "Health library", patient: "Patient services" },
  hi: { doctors: "डॉक्टर", specialties: "विशेषताएँ", treatments: "इलाज और प्रक्रियाएँ", diagnostics: "जाँच और क्लिनिक", conditions: "समस्याएँ", articles: "हेल्थ लाइब्रेरी", patient: "मरीज़ सेवाएँ" },
};
export const groupLabels = (lang: Lang) => GROUP_LABEL[lang];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Score a candidate: whole-title match > title prefix > word in title > word in body. Every query word must match somewhere. */
function score(words: string[], title: string, body: string): number {
  const t = norm(title), b = norm(body);
  let total = 0;
  for (const w of words) {
    let s = 0;
    if (t === w) s = 12;
    else if (t.startsWith(w)) s = 9;
    else if (t.split(" ").some((x) => x.startsWith(w))) s = 7;
    else if (t.includes(w)) s = 5;
    else if (b.split(" ").some((x) => x.startsWith(w))) s = 2;
    else if (b.includes(w)) s = 1;
    if (!s) return 0;
    total += s;
  }
  return total;
}

const PATIENT_PAGES: { path: string; en: string; hi: string; enBody: string; hiBody: string }[] = [
  { path: "/book-appointment/", en: "Book an appointment", hi: "अपॉइंटमेंट बुक करें", enBody: "request appointment consultation booking visit", hiBody: "अपॉइंटमेंट बुकिंग परामर्श" },
  { path: "/appointment-status/", en: "Check appointment status", hi: "अपॉइंटमेंट की स्थिति", enBody: "status reference cancel reschedule", hiBody: "स्थिति रद्द बदलें" },
  { path: "/opd-queue/", en: "OPD token queue", hi: "ओपीडी टोकन कतार", enBody: "queue token waiting opd timings", hiBody: "कतार टोकन ओपीडी समय" },
  { path: "/insurance-tpa/", en: "Insurance & TPA", hi: "बीमा और टीपीए", enBody: "cashless insurance tpa mediclaim", hiBody: "कैशलेस बीमा" },
  { path: "/ayushman-bharat/", en: "Ayushman Bharat (PM-JAY)", hi: "आयुष्मान भारत", enBody: "ayushman pmjay card scheme", hiBody: "आयुष्मान कार्ड योजना" },
  { path: "/patient-information/", en: "Patient information", hi: "मरीज़ों के लिए जानकारी", enBody: "visit preparation documents emergency ambulance", hiBody: "आने से पहले एम्बुलेंस इमरजेंसी" },
  { path: "/contact-us/", en: "Contact & directions", hi: "संपर्क और रास्ता", enBody: "address phone map directions whatsapp opd", hiBody: "पता फ़ोन नक्शा" },
  { path: "/hearing-check/", en: "Hearing questionnaire", hi: "सुनने की जाँच प्रश्नावली", enBody: "hearing check self questionnaire", hiBody: "सुनना प्रश्नावली" },
  { path: "/gallery/", en: "Hospital gallery", hi: "अस्पताल गैलरी", enBody: "photos infrastructure hospital", hiBody: "फ़ोटो अस्पताल" },
  { path: "/portal/", en: "Patient login / my account", hi: "पेशेंट लॉगिन", enBody: "portal account login appointments payments", hiBody: "अकाउंट लॉगिन" },
];

export async function searchSite(db: Db, rawQuery: string, lang: Lang, limit = 24): Promise<{ query: string; hits: SearchHit[] }> {
  const query = rawQuery.trim().slice(0, 80);
  const words = norm(query).split(" ").filter((w) => w.length > 0);
  if (!words.length) return { query, hits: [] };
  const hi = lang === "hi";
  const h = (p: string) => href(lang, p);
  const [doctors, specialities, treatments, articles, faqs] = await Promise.all([getDoctors(db), getSpecialities(db), getPublishedTreatments(db), getArticles(db), getFaqs(db)]);
  const hits: SearchHit[] = [];
  const add = (group: SearchGroup, title: string, body: string, desc: string, path: string, boost = 0) => {
    const s = score(words, title, body);
    if (s > 0) hits.push({ group, title, description: clip(desc), href: h(path), score: s + boost });
  };

  for (const d of doctors) add("doctors", hi && d.full_name_hi ? d.full_name_hi : d.full_name, `${d.designation} ${d.qualifications} ${d.bio}`, `${hi && d.designation_hi ? d.designation_hi : d.designation} · ${d.qualifications}`, `/doctors/${d.slug}/`, 1);
  for (const s of specialities) add("specialties", hi && s.name_hi ? s.name_hi : s.name, `${s.summary} ${s.name}`, hi && s.summary_hi ? s.summary_hi : s.summary, `/specialities/${s.slug}/`, 2);
  for (const t of treatments) {
    const group: SearchGroup = t.kind === "treatment" ? "treatments" : "diagnostics";
    add(group, hi && t.short_title_hi ? t.short_title_hi : t.short_title, `${t.title} ${t.summary}`, hi && t.summary_hi ? t.summary_hi : t.summary, `/${t.slug}/`, 1);
  }
  for (const c of CONDITIONS) add("conditions", hi ? c.nameHi : c.name, `${c.name} ${c.aka} ${c.akaHi} ${c.summary} ${c.symptoms.join(" ")}`, hi ? c.summaryHi : c.summary, `/conditions/${c.slug}/`, 2);
  for (const c of CONCERNS) add("conditions", hi ? c.labelHi : c.label, `${c.label} ${c.guidance}`, hi ? c.guidanceHi : c.guidance, "/symptom-guide/");
  for (const a of articles) add("articles", hi && a.title_hi ? a.title_hi : a.title, `${a.excerpt} ${a.category}`, hi && a.excerpt_hi ? a.excerpt_hi : a.excerpt, `/health-education/${a.slug}/`);
  for (const f of faqs.slice(0, 80)) add("articles", hi && f.question_hi ? f.question_hi : f.question, `${f.answer} ${f.keywords}`, hi && f.answer_hi ? f.answer_hi : f.answer, "/faqs/");
  for (const p of PATIENT_PAGES) add("patient", hi ? p.hi : p.en, hi ? p.hiBody : p.enBody, hi ? p.hiBody : p.enBody, p.path);

  const seen = new Set<string>();
  const out = hits
    .sort((a, b) => b.score - a.score)
    .filter((x) => { const k = `${x.title}|${x.href}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, limit);
  return { query, hits: out };
}
