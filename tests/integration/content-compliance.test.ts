import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TREATMENTS } from "../../src/content/treatments";
import { SETTINGS, FEATURE_FLAGS, DOCTORS, GENERAL_FAQS, BANNERS, ARTICLES, HOSPITAL } from "../../src/content/site";
import { LEGAL } from "../../src/content/legal";
import { DENTAL_SERVICES, DENTAL_FACILITIES, DENTAL_SPECIALIST, DENTAL_FAQS } from "../../src/content/dental";
import { createTestDb } from "../helpers/sqlite-db";

// Content rules derived from INTERNAL checklist (NMC advertising guideline notes) and the master brief:
// no superlatives, no unverified 24x7/outcome claims, no fabricated ratings/testimonials/counters.
const BANNED: [RegExp, string][] = [
  [/\bbest\b/i, "superlative 'best'"], [/\b(guarantee|guaranteed)\b/i, "guarantee"], [/\b100\s?%/, "100%"], [/\bno\s+pain\b/i, "no pain"],
  [/24\s?[x×]\s?7/i, "24x7 claim"], [/\bworld[- ]class|number one|#1|top[- ]rated|leading\b/i, "comparative/superlative"], [/\b(happy patients|5[- ]star|five[- ]star|successful surgeries)\b/i, "outcome/review counters"],
  [/\bcure[sd]?\b(?! rate)/i, "cure claim"],
];
const walk = (v: unknown, out: string[] = []): string[] => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach((x) => walk(x, out)); else if (v && typeof v === "object") Object.values(v).forEach((x) => walk(x, out)); return out; };

describe("published content compliance", () => {
  const corpus: [string, string][] = [
    ...TREATMENTS.flatMap((t) => walk([t.title, t.summary, t.seoTitle, t.seoDescription, t.sections, t.faqs]).map((s) => [`treatment:${t.slug}`, s] as [string, string])),
    ...BANNERS.flatMap((b) => walk([b.title, b.subtitle]).map((s) => [`banner:${b.title}`, s] as [string, string])),
    ...GENERAL_FAQS.flatMap((f) => [[`faq:${f.q}`, f.a] as [string, string]]),
    ...ARTICLES.filter((a) => a.status === "published").map((a) => [`article:${a.slug}`, a.body] as [string, string]),
    ...LEGAL.flatMap((d) => walk(d.sections).map((s) => [`legal:${d.slug}`, s] as [string, string])),
    ...DENTAL_SERVICES.flatMap((d) => walk([d.name, d.summary]).map((s) => [`dental:${d.key}`, s] as [string, string])),
    ...DENTAL_FAQS.flatMap((f) => [[`dental-faq:${f.q}`, f.a] as [string, string]]),
  ];
  it("contains no banned promotional or unverifiable claims", () => {
    const hits = corpus.flatMap(([src, text]) => BANNED.filter(([re]) => re.test(text)).map(([, why]) => `${src}: ${why} — "${text.slice(0, 60)}"`));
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
  it("only Dr. Pankaj Srivastava is public; Dr. Ayush Agrawal stays draft until verified", () => {
    expect(DOCTORS.filter((d) => d.status === "active").map((d) => d.fullName)).toEqual(["Dr. Pankaj Srivastava"]);
    expect(DOCTORS.find((d) => d.slug === "dr-ayush-agrawal")?.status).toBe("draft");
  });
  it("unverified operational facts are flagged unverified", () => {
    const s = Object.fromEntries(SETTINGS.map((x) => [x.key, x]));
    expect(s.opd_hours!.verified).toBe(false); expect(s.consultation_fee_paise!.value).toBeNull(); expect(s.emergency!.verified).toBe(false);
    expect((s.emergency!.value as { show_24x7: boolean }).show_24x7).toBe(false);
    expect((s.accreditation!.value as { display: boolean }).display).toBe(false);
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
  it("dental services, facilities and specialist stay unpublished until the hospital confirms them", () => {
    // Flip an item to confirmed only with the hospital's written confirmation, and record it in confirmedBy.
    for (const d of [...DENTAL_SERVICES, ...DENTAL_FACILITIES]) if (d.confirmed) expect(d.confirmedBy, d.key).toBeTruthy();
    expect(DENTAL_SPECIALIST === null || DENTAL_SPECIALIST.registration.length > 0).toBe(true);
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
  it("migration 0018 publishes the approved FAQs first and adds the flag switched off", () => {
    const db = createTestDb();
    const rows = db.raw.prepare("SELECT question FROM faqs WHERE treatment_id IS NULL AND status = 'published' ORDER BY sort_order LIMIT 4").all() as { question: string }[];
    expect(rows.map((r) => r.question)).toEqual(["Which doctor should I consult for ear, nose and throat problems?", "Do I need an appointment?", "Does the hospital provide sinus treatment?", "Does the hospital treat children?"]);
    expect((db.raw.prepare("SELECT enabled FROM feature_flags WHERE key = 'google_reviews'").get() as { enabled: number }).enabled).toBe(0);
  });
});
