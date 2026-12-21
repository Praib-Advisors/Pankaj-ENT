import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TREATMENTS } from "../../src/content/treatments";
import { SETTINGS, FEATURE_FLAGS, DOCTORS, GENERAL_FAQS, BANNERS, ARTICLES, HOSPITAL, FACILITIES, EQUIPMENT, EMERGENCY, OPEN_24X7, UNCONFIRMED_SERVICES } from "../../src/content/site";
import { hiMessage } from "../../src/i18n/errors-hi";
import { LEGAL } from "../../src/content/legal";
import { DENTAL_SERVICES, DENTAL_FACILITIES, DENTAL_SPECIALIST, DENTAL_FAQS } from "../../src/content/dental";
import { createTestDb } from "../helpers/sqlite-db";
import { siteKnowledge, answer } from "../../src/lib/server/assistant";
import { loadSettings } from "../../src/lib/server/settings";
import { MANUAL_GOOGLE_REVIEWS, type ManualGoogleReview } from "../../src/content/google-reviews-manual";
import { manualGoogleReviews, manualReviewSummary } from "../../src/content/google-reviews";
import { WEBSITE_TESTIMONIALS, publishedWebsiteTestimonials } from "../../src/content/testimonials-website";

// Content rules derived from INTERNAL checklist (NMC advertising guideline notes) and the master brief:
// no superlatives, no unverified outcome claims (24x7 is confirmed for the hospital and allowed in its general FAQs only), no fabricated ratings/testimonials/counters.
const BANNED: [RegExp, string][] = [
  [/\bbest\b/i, "superlative 'best'"], [/\b(guarantee|guaranteed)\b/i, "guarantee"], [/\b100\s?%/, "100%"], [/\bno\s+pain\b/i, "no pain"],
  [/24\s?[x×]\s?7/i, "24x7 claim"], [/\bworld[- ]class|number one|#1|top[- ]rated|leading\b/i, "comparative/superlative"], [/\b(happy patients|5[- ]star|five[- ]star|successful surgeries)\b/i, "outcome/review counters"],
  [/\bcure[sd]?\b(?! rate)/i, "cure claim"], [/\b(permanent(ly)?|assured|faster recovery|quick recovery|long[- ]lasting)\b/i, "outcome promise"],
];
const walk = (v: unknown, out: string[] = []): string[] => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach((x) => walk(x, out)); else if (v && typeof v === "object") Object.values(v).forEach((x) => walk(x, out)); return out; };

describe("published content compliance", () => {
  const corpus: [string, string][] = [
    ...TREATMENTS.flatMap((t) => walk([t.title, t.summary, t.seoTitle, t.seoDescription, t.sections, t.sectionsHi, t.faqs]).map((s) => [`treatment:${t.slug}`, s] as [string, string])),
    ...BANNERS.flatMap((b) => walk([b.title, b.subtitle]).map((s) => [`banner:${b.title}`, s] as [string, string])),
    ...GENERAL_FAQS.flatMap((f) => [[`faq:${f.q}`, f.a] as [string, string]]),
    ...ARTICLES.filter((a) => a.status === "published").map((a) => [`article:${a.slug}`, a.body] as [string, string]),
    ...LEGAL.flatMap((d) => walk(d.sections).map((s) => [`legal:${d.slug}`, s] as [string, string])),
    ...DENTAL_SERVICES.flatMap((d) => walk([d.name, d.summary]).map((s) => [`dental:${d.key}`, s] as [string, string])),
    ...DENTAL_FAQS.flatMap((f) => [[`dental-faq:${f.q}`, f.a] as [string, string]]),
  ];
  it("contains no banned promotional or unverifiable claims", () => {
    const hits = corpus.flatMap(([src, text]) => BANNED.filter(([re, why]) => re.test(text) && !(why === "24x7 claim" && src.startsWith("faq:"))).map(([, why]) => `${src}: ${why} — "${text.slice(0, 60)}"`));
    expect(hits).toEqual([]);
  });
  it("does not present HBOT/CBCT as hospital services (belong to a separate clinic / unconfirmed)", () => {
    expect(JSON.stringify(TREATMENTS)).not.toMatch(/hyperbaric|HBOT|CBCT/i);
  });
  it("legacy service URLs are preserved exactly", () => {
    const slugs = TREATMENTS.map((t) => t.slug);
    for (const s of ["ear-surgery-in-lucknow", "nose-surgery-in-lucknow", "throat-surgery-in-lucknow", "laser-surgery-in-lucknow", "neck-cancer-surgery-in-lucknow", "sialendoscopy-in-lucknow", "audiometry-in-lucknow", "cochlear-implant-surgery-in-lucknow"]) expect(slugs).toContain(s);
  });
  it("every service page has symptoms/evaluation, approaches, FAQs and related links", () => {
    for (const t of TREATMENTS) { expect(t.sections.length, t.slug).toBeGreaterThanOrEqual(3); expect(t.faqs.length, t.slug).toBeGreaterThanOrEqual(1); expect(t.related.length, t.slug).toBeGreaterThanOrEqual(1); expect(t.seoDescription.length, t.slug).toBeLessThanOrEqual(200); }
    expect(TREATMENTS.filter((t) => t.kind === "treatment").length).toBeGreaterThanOrEqual(7);
  });
  it("related-page and facility references resolve", () => {
    const slugs = new Set(TREATMENTS.map((t) => t.slug));
    for (const t of TREATMENTS) for (const r of t.related) expect(slugs.has(r), `${t.slug} → ${r}`).toBe(true);
  });
});

describe("no fabricated or unverified facts are published", () => {
  it("public doctors are the ones the hospital supplied (21 Dec 2026); unconfirmed qualifications are not published", () => {
    expect(DOCTORS.filter((d) => d.status === "active").map((d) => d.fullName)).toEqual(["Dr. Pankaj Srivastava", "Dr. Rishi Bhargav", "Dr. Sunny Kumar", "Dr. Kavita Sahu", "Dr. Gargi Shukla"]);
    // Dr. Rishi Bhargav's M.D. was supplied by the hospital; for the others no qualification has been supplied.
    for (const d of DOCTORS.filter((x) => x.status === "active" && !["dr-pankaj-srivastava", "dr-rishi-bhargav"].includes(x.slug))) expect(d.qualifications, d.slug).toBe("");
    expect(DOCTORS.find((d) => d.slug === "dr-rishi-bhargav")?.qualifications).toBe("M.D.");
    // Dr. Ayush Agrawal stays hidden (the hospital asked that he is not shown).
    expect(DOCTORS.find((d) => d.slug === "dr-ayush-agrawal")?.status).toBe("draft");
  });
  it("facts the hospital has not supplied stay unverified; confirmed ones are marked confirmed", () => {
    const s = Object.fromEntries(SETTINGS.map((x) => [x.key, x]));
    // Not supplied yet (Dec 2026): fee, renewed NABH certificate. OPD timings were confirmed on 21 Dec 2026.
    expect(s.opd_hours!.verified).toBe(true); expect(s.consultation_fee_paise!.value).toBeNull();
    expect((s.accreditation!.value as { display: boolean }).display).toBe(false);
    // 24x7 emergency + ambulance confirmed by the hospital on 11 Dec 2026.
    expect(s.emergency!.verified).toBe(true);
    expect((s.emergency!.value as { show_24x7: boolean }).show_24x7).toBe(true);
  });
  it("risky integrations ship disabled", () => {
    const f = Object.fromEntries(FEATURE_FLAGS.map((x) => [x.key, x.enabled]));
    for (const k of ["online_payment", "whatsapp_automation", "assistant_llm", "hearing_audio_screening", "testimonials_public"]) expect(f[k], k).toBe(false);
  });
  it("hospital contact data matches the verified sources", () => {
    expect(HOSPITAL.phone).toBe("+918604832357"); expect(HOSPITAL.email).toBe("info@pankajent.com"); expect(HOSPITAL.pincode).toBe("226005");
  });
  it("the seeded database contains no testimonials, ratings or fees, and only the previous website's insurer panel", () => {
    const db = createTestDb();
    expect((db.raw.prepare("SELECT COUNT(*) c FROM testimonials").get() as { c: number }).c).toBe(0);
    expect((db.raw.prepare("SELECT COUNT(*) c FROM insurance_providers WHERE status = 'published'").get() as { c: number }).c).toBe(12); // owner-requested panel (Dec 2026)
    expect((db.raw.prepare("SELECT COUNT(*) c FROM doctor_schedules").get() as { c: number }).c).toBe(0); // OPD schedules only in dev seed
    expect((db.raw.prepare("SELECT COUNT(*) c FROM doctors WHERE consultation_fee_paise IS NOT NULL").get() as { c: number }).c).toBe(0);
    expect((db.raw.prepare("SELECT COUNT(*) c FROM users").get() as { c: number }).c).toBe(0); // no default accounts
    expect((db.raw.prepare("SELECT COUNT(*) c FROM notification_templates WHERE status <> 'draft'").get() as { c: number }).c).toBe(0);
  });
  it("production migrations never include the synthetic dev seed", () => {
    for (const f of fs.readdirSync(path.resolve(__dirname, "../../migrations"))) {
      const sql = fs.readFileSync(path.resolve(__dirname, "../../migrations", f), "utf8");
      expect(sql, f).not.toMatch(/INSERT INTO doctor_schedules|DEVELOPMENT-ONLY/);
    }
  });
  it("no secrets are committed in source or env example", () => {
    const root = path.resolve(__dirname, "../..");
    const files: string[] = [];
    const scan = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (["node_modules", ".next", ".open-next", ".wrangler", "research", ".git"].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) scan(p); else if (/\.(ts|tsx|mjs|json|jsonc|md|env.*)$/.test(e.name) && !e.name.endsWith("cloudflare-env.d.ts")) files.push(p); } };
    scan(path.join(root, "src")); scan(path.join(root, "scripts"));
    for (const f of [".env.example", "wrangler.jsonc"]) if (fs.existsSync(path.join(root, f))) files.push(path.join(root, f));
    const patterns = [/rzp_(live|test)_[A-Za-z0-9]{10,}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /EAA[A-Za-z0-9]{40,}/, /re_[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN (RSA |EC )?PRIVATE KEY-----/];
    for (const f of files) { const t = fs.readFileSync(f, "utf8"); for (const re of patterns) expect(re.test(t), `${path.relative(root, f)} matches ${re}`).toBe(false); }
  });
});

describe("Dec 2026 website update", () => {
  it("dental items are published only with a recorded confirmation; the specialist needs a registration number", () => {
    for (const d of [...DENTAL_SERVICES, ...DENTAL_FACILITIES]) if (d.confirmed) expect(d.confirmedBy, d.key).toBeTruthy();
    expect(DENTAL_SERVICES.filter((d) => d.confirmed).length).toBe(12);
    expect(DENTAL_SPECIALIST === null || DENTAL_SPECIALIST.registration.length > 0).toBe(true);
    expect(JSON.stringify(DENTAL_FAQS)).not.toMatch(/being confirm|is confirming/i);
  });
  it("only the approved legal pages are indexable", () => {
    expect(LEGAL.filter((d) => d.approved).map((d) => d.slug).sort()).toEqual(["medical-disclaimer", "privacy-policy", "terms"]);
  });
  it("the medical disclaimer carries the client-approved wording exactly", () => {
    const d = LEGAL.find((x) => x.slug === "medical-disclaimer")!;
    expect(d.approved).toBe(true);
    expect(d.sections.flatMap((x) => x.p)).toEqual([
      "The information provided on the Pankaj ENT Hospital website is intended for general educational and informational purposes only.",
      "Although we strive to keep the information accurate and up to date, the content on this website should not be considered a substitute for professional medical advice, diagnosis or treatment.",
      "Every patient's medical condition is unique. Diagnosis and treatment decisions should be made following an appropriate consultation and clinical examination by a qualified healthcare professional.",
      "Patients should not disregard professional medical advice or delay seeking medical attention based on information available on this website.",
      "This website does not establish a doctor-patient relationship through browsing or reading its content.",
      "For medical emergencies, please seek immediate medical attention at the nearest appropriate emergency facility.",
    ]);
  });
  it("Google reviews ship switched off and no review rating schema is emitted", () => {
    expect(FEATURE_FLAGS.find((f) => f.key === "google_reviews")?.enabled).toBe(false);
    const seo = fs.readFileSync(path.resolve(__dirname, "../../src/lib/seo.ts"), "utf8");
    expect(seo).not.toMatch(/aggregateRating|reviewRating/);
  });
  it("migration 0019 publishes the confirmed facilities and the 24x7/ambulance wording, and leaves unsupplied facts alone", () => {
    const db = createTestDb();
    const slugs = (db.raw.prepare("SELECT slug FROM facilities WHERE status = 'published'").all() as { slug: string }[]).map((r) => r.slug);
    for (const f of ["hearing-aid-trial", "hearing-aid-programming", "sleep-lab", "ear-ct-diagnostics", "ear-nose-piercing"]) expect(slugs).toContain(f);
    for (const f of FACILITIES) expect(slugs, f.slug).toContain(f.slug);
    const em = JSON.parse((db.raw.prepare("SELECT value_json v FROM website_settings WHERE key = 'emergency'").get() as { v: string }).v);
    expect(em.show_24x7).toBe(true); expect(em.en).toMatch(/24×7/); expect(em.hi).toMatch(/24×7/);
    const opd = JSON.parse((db.raw.prepare("SELECT value_json v FROM website_settings WHERE key = 'opd_hours'").get() as { v: string }).v);
    // 0041 (21 Dec 2026): the hospital confirmed OPD timings; they stay separate from the 24×7 emergency availability.
    expect(opd.verified).toBe(true); expect(opd.en).toMatch(/6:00 PM/); expect(opd.en).toMatch(/9:00 PM/); expect(opd.en).toMatch(/Sunday OPD is 11:00 AM to 2:00 PM/); expect(opd.en).toMatch(/24×7/);
    const acc = JSON.parse((db.raw.prepare("SELECT value_json v FROM website_settings WHERE key = 'accreditation'").get() as { v: string }).v);
    // 0030/0035 (client instruction, 17 Dec 2026): NABH is shown as current; the recorded certificate dates stay unchanged.
    expect(acc.display).toBe(true); expect(acc.show_as_current).toBe(true); expect(acc.valid_to).toBe("2026-05-31");
    const body = (slug: string) => JSON.parse((db.raw.prepare("SELECT body_json b FROM treatments WHERE slug = ?").get(slug) as { b: string }).b);
    expect(body("hearing-aids").facilities).toEqual(["audiology", "hearing-aid-trial", "hearing-aid-programming"]);
    expect(body("snoring-sleep-apnea-treatment-in-lucknow").facilities[0]).toBe("sleep-lab");
    // Database copy of each treatment's facilities matches src/content.
    for (const t of TREATMENTS) expect(body(t.slug).facilities, t.slug).toEqual(t.facilities);
  });
  it("manual Google reviews: none invented, and only approved, complete entries are shown", () => {
    expect(MANUAL_GOOGLE_REVIEWS.every((r) => r.approval?.approvedBy)).toBe(true);
    const base: ManualGoogleReview = { author: "A", photo: null, rating: 5, date: "2026-01-02", text: "x", reviewUrl: null, approval: { approvedBy: "Hospital", approvedOn: "2026-12-11" } };
    expect(manualGoogleReviews([base, { ...base, approval: null }, { ...base, rating: 6 }, { ...base, date: "2 months ago" }, { ...base, text: " " }])).toHaveLength(1);
    expect(manualGoogleReviews([base])[0]!.publishTime).toBe("2026-01-02T00:00:00Z");
  });
  it("previous-website testimonials are copied word for word, with their photos, and carry no rating or date", () => {
    const crawl = fs.readFileSync(path.resolve(__dirname, "../../research/pankajent/pages/home.txt"), "utf8");
    expect(publishedWebsiteTestimonials().map((t) => t.name)).toEqual(["Saumya Maurya", "Shyam K Pandey", "Arbaz Khan", "Kavita Sahi"]);
    // General feedback only: nothing about a reviewer's own treatment, operation or outcome.
    for (const t of WEBSITE_TESTIMONIALS) expect(t.text, t.name).not.toMatch(/\b(my (problem|treatment|surgery)|operation|operated|surgery|cured|recovered)\b/i);
    for (const t of WEBSITE_TESTIMONIALS) {
      expect(crawl, t.name).toContain(`${t.text}\n\n${t.name}`);
      if (t.title) expect(crawl, t.name).toContain(`${t.title}\n\n${t.text}`);
      expect(fs.existsSync(path.resolve(__dirname, "../../public", `.${t.photo}`)), t.name).toBe(true);
      expect(Object.keys(t)).not.toContain("rating");
    }
  });
  it("the Google rating is a dated snapshot", () => {
    expect(manualReviewSummary()).toEqual({ rating: 4.2, count: 545, checkedOn: "2026-12-11" });
  });
  it("migration 0018 publishes the approved FAQs first and adds the flag switched off", () => {
    const db = createTestDb();
    const rows = db.raw.prepare("SELECT question FROM faqs WHERE treatment_id IS NULL AND status = 'published' ORDER BY sort_order LIMIT 4").all() as { question: string }[];
    expect(rows.map((r) => r.question)).toEqual(["Which doctor should I consult for ear, nose and throat problems?", "Do I need an appointment?", "Does the hospital provide sinus treatment?", "Does the hospital treat children?"]);
    expect((db.raw.prepare("SELECT enabled FROM feature_flags WHERE key = 'google_reviews'").get() as { enabled: number }).enabled).toBe(0);
  });
});

describe("14 Dec 2026 contact and ENT content update (migration 0020)", () => {
  const db = createTestDb();
  const get = <T,>(sql: string) => db.raw.prepare(sql).get() as T;
  it("publishes three phone numbers and the full address, and leaves WhatsApp and the map alone", () => {
    const h = JSON.parse(get<{ v: string }>("SELECT value_json v FROM website_settings WHERE key = 'hospital'").v);
    expect(h).toEqual(HOSPITAL);
    expect([h.phoneDisplay, h.landlineDisplay, h.landline2Display]).toEqual(["+91 86048 32357", "0522-4010637", "0522-4071220"]);
    expect(h.landline2).toBe("+915224071220"); expect(h.whatsapp).toBe("918604832357"); expect(h.geo).toEqual({ lat: 26.8080041, lng: 80.8964313 });
    expect(`${h.addressLine}, ${h.landmark}, ${h.city}, ${h.state} ${h.pincode}`).toBe("56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005");
  });
  it("states 24x7 for the hospital and keeps doctors' OPD timings separate", () => {
    const em = JSON.parse(get<{ v: string }>("SELECT value_json v FROM website_settings WHERE key = 'emergency'").v);
    expect(em).toEqual(EMERGENCY); expect(em.en.startsWith(OPEN_24X7.en)).toBe(true); expect(em.hi.startsWith(OPEN_24X7.hi)).toBe(true); expect(em.en).toMatch(/OPD timings are separate/);
  });
  it("the database copy of every service page and FAQ matches src/content", () => {
    for (const t of TREATMENTS) {
      const r = get<{ b: string; s: string; h: string; d: string }>(`SELECT body_json b, summary s, summary_hi h, seo_description d FROM treatments WHERE slug = '${t.slug}'`);
      expect(JSON.parse(r.b).sections, t.slug).toEqual(t.sections); expect([r.s, r.h, r.d], t.slug).toEqual([t.summary, t.summaryHi, t.seoDescription]);
      const f = db.raw.prepare("SELECT question q, answer a FROM faqs WHERE treatment_id = ? ORDER BY sort_order").all(`trt-${t.slug}`).map((x) => ({ ...x }));
      expect(f, t.slug).toEqual(t.faqs.map(({ q, a }) => ({ q, a })));
    }
  });
  it("cochlear implant page: Hindi mirrors English, the database matches, and no brands, prices or figures of success are published", () => {
    const t = TREATMENTS.find((x) => x.slug === "cochlear-implant-surgery-in-lucknow")!;
    const shape = (s: typeof t.sections) => s.map((x) => [x.type, x.type === "intro" ? x.paragraphs.length : x.type === "table" ? x.rows.length : x.items.length]);
    expect(shape(t.sectionsHi!)).toEqual(shape(t.sections));
    expect(JSON.parse(get<{ b: string }>(`SELECT body_json b FROM treatments WHERE slug = '${t.slug}'`).b).sectionsHi).toEqual(t.sectionsHi);
    const hiFaqs = db.raw.prepare(`SELECT question_hi q, answer_hi a FROM faqs WHERE treatment_id = 'trt-${t.slug}' ORDER BY sort_order`).all().map((x) => ({ ...x }));
    expect(hiFaqs).toEqual(t.faqs.map((f) => ({ q: f.qHi, a: f.aHi })));
    const all = JSON.stringify(t).toLowerCase();
    for (const x of ["electrode array", "sound processor", "congenital", "acquired", "pta", "speech audiometry", "bera", "oae", "ct scan", "mri", "mapping", "auditory-verbal", "speech therapy", "bluetooth", "water-resistant", "waterproof", "meningitis", "würzburg", "insurance", "cost"]) expect(all, x).toContain(x);
    expect(all).not.toMatch(/cochlear (ltd|limited|americas)|nucleus|med-?el|advanced bionics|oticon|₹|\brs\.? ?\d|lakh|\d ?%|success rate|\bbest\b|2\.4 ghz/);
  });
  it("covers the requested ear, nose, throat and head & neck topics", () => {
    const of = (...slugs: string[]) => JSON.stringify(TREATMENTS.filter((t) => slugs.includes(t.slug))).toLowerCase();
    const ear = of("ear-surgery-in-lucknow", "audiometry-in-lucknow", "hearing-aids", "cochlear-implant-surgery-in-lucknow", "vertigo-clinic");
    for (const x of ["ear pain", "ear wax", "foreign body", "perforated eardrum", "conductive hearing loss", "sensorineural", "mixed hearing loss", "sudden hearing loss", "tinnitus", "otosclerosis", "cholesteatoma", "mastoiditis", "glue ear", "vertigo", "otoendoscopy", "otoscopy", "pta", "bera / abr", "oae", "speech audiometry", "impedance", "tympanometry", "free-field", "newborn hearing screening", "balance assessment", "myringoplasty", "tympanoplasty", "mastoidectomy", "ossiculoplasty / torp / porp", "stapes surgery", "grommet", "otoplasty", "outer-ear correction", "split-earlobe", "cochlear implant"]) expect(ear, x).toContain(x);
    const nose = of("nose-surgery-in-lucknow", "sinus-surgery-in-lucknow", "allergy-clinic", "rhinoplasty-in-lucknow", "snoring-sleep-apnea-treatment-in-lucknow", "endoscopy");
    for (const x of ["nasal blockage", "acute and chronic sinusitis", "allergic rhinitis", "dns", "nasal polyps", "nosebleeds", "foreign body in the nose", "nasal injury", "loss of smell", "fungal sinusitis", "turbinate enlargement", "nasal endoscopy", "allergy assessment", "septoplasty", "fess", "polypectomy", "rhinoplasty", "microdebrider", "sleep apnea"]) expect(nose, x).toContain(x);
    const throat = of("throat-surgery-in-lucknow", "voice-clinic", "laser-surgery-in-lucknow", "speech-therapy", "neck-cancer-surgery-in-lucknow", "sialendoscopy-in-lucknow");
    for (const x of ["sore throat", "tonsillitis", "adenoid enlargement", "pharyngitis", "laryngitis", "lpr", "hoarseness", "nodules", "polyps", "paralysis", "dysphagia", "foreign body in the throat", "thyroid swelling", "neck lump", "salivary gland disorders", "laryngeal cancer", "head and neck cancer", "laryngoscopy", "videostroboscopy", "tonsillectomy", "adenoidectomy", "microlaryngeal", "co₂ laser", "coblation", "voice therapy", "sialendoscopy"]) expect(throat, x).toContain(x);
  });
  it("ENT AI gets the exact Hindi address, and hears of held-back services only when there are any", async () => {
    const k = await siteKnowledge(db, await loadSettings(db));
    if (UNCONFIRMED_SERVICES.length) { expect(k).toContain("NOT CONFIRMED"); for (const x of UNCONFIRMED_SERVICES) expect(k).toContain(x); } else expect(k).not.toContain("NOT CONFIRMED");
    expect(k).toContain("56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, पूरन नगर चौराहे के पास"); expect(k).toContain("0522-4071220");
  });
  it("presents thyroid surgery and mouth cancer as hospital services (no availability hedges), and keeps radiotherapy and chemotherapy out of the page sections", () => {
    const n = TREATMENTS.find((t) => t.slug === "neck-cancer-surgery-in-lucknow")!;
    const sections = JSON.stringify(n.sections);
    expect(sections).toContain("Your ENT surgeon will advise whether thyroid surgery is suitable for you");
    expect(sections).toContain("Your surgeon will explain the treatment plan after assessment");
    expect(sections).not.toMatch(/ask the hospital (whether|which|about)|for general information/i);
    expect(sections).not.toMatch(/radiotherap|chemotherap|radiation/i);
    expect(JSON.stringify(n.faqs)).toMatch(/not listed among this hospital's services/);
    // 21 Dec 2026: the hospital asked that all ENT services are shown, so no service is held back.
    expect(UNCONFIRMED_SERVICES).toEqual([]);
  });
  it("publishes no success rates, free-surgery promises, CBCT or ward-room claims from the old site", () => {
    expect(JSON.stringify(TREATMENTS.map((t) => [t.sections, t.sectionsHi, t.faqs]))).not.toMatch(/success rate of \w+ is|\d+ (to|-|–) ?\d+%|free of cost|cbct|cone beam|air-conditioned|NABH/i);
  });
});

describe("Hindi site (migration 0022)", () => {
  const db = createTestDb();
  const all = (sql: string) => db.raw.prepare(sql).all().map((x) => ({ ...x })) as Array<Record<string, string>>;
  const devanagari = /[ऀ-ॿ]/;
  it("every service page has complete Hindi in src and in the database", () => {
    for (const t of TREATMENTS) {
      expect(t.sectionsHi?.length, t.slug).toBe(t.sections.length);
      const r = all(`SELECT title_hi t, summary_hi s, body_json b FROM treatments WHERE slug = '${t.slug}'`)[0]!;
      expect(JSON.parse(r.b!).sectionsHi, t.slug).toEqual(t.sectionsHi); expect([r.t, r.s], t.slug).toEqual([t.titleHi, t.summaryHi]);
    }
    for (const f of all("SELECT id, question_hi q, answer_hi a FROM faqs WHERE status = 'published'")) { expect(f.q, f.id).toMatch(devanagari); expect(f.a, f.id).toMatch(devanagari); }
  });
  it("equipment, guides and legal pages have Hindi", () => {
    expect(all("SELECT name_hi n, description_hi d, used_for_hi u FROM equipment ORDER BY sort_order")).toEqual(EQUIPMENT.map((e) => ({ n: e.nameHi, d: e.descriptionHi, u: e.usedForHi })));
    for (const a of all("SELECT slug, title_hi t, excerpt_hi e, body_md_hi b FROM articles WHERE status = 'published'")) for (const v of [a.t, a.e, a.b]) expect(v, a.slug).toMatch(devanagari);
    for (const d of LEGAL) { expect(d.sectionsHi.length, d.titleHi).toBe(d.sections.length); expect(JSON.stringify(d.sectionsHi)).toMatch(devanagari); }
  });
  it("the assistant still recognises the Hindi suggestions and the word for department", async () => {
    const settings = await loadSettings(db);
    expect((await answer(db, settings, "सुनने की जाँच (ऑडियोमेट्री)", "hi", {})).answer).toMatch(/^ऑडियोमेट्री/);
    expect((await answer(db, settings, "डिपार्टमेंट", "hi", {})).answer).toContain("कान, सुनना और बैलेंस");
  });
  it("API error messages are shown in Hindi", () => {
    for (const m of ["Enter a valid 10-digit Indian mobile number", "That time is fully booked", "Something unexpected"]) expect(hiMessage(m), m).toMatch(devanagari);
    expect(hiMessage("पहले से हिन्दी")).toBe("पहले से हिन्दी");
  });
});
