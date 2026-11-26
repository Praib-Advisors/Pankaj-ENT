import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TREATMENTS } from "../../src/content/treatments";
import { SETTINGS, FEATURE_FLAGS, DOCTORS, GENERAL_FAQS, BANNERS, ARTICLES, HOSPITAL } from "../../src/content/site";
import { LEGAL } from "../../src/content/legal";
import { createTestDb } from "../helpers/mongo-db";
import { contentDocuments } from "../../scripts/seed-data";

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
  it("the seeded database contains no testimonials, ratings, fees or published insurers", async () => {
    const db = await createTestDb();
    const n = (name: Parameters<typeof db.c>[0], filter: Record<string, unknown> = {}) => db.c(name).countDocuments(filter);
    expect(await n("testimonials")).toBe(0);
    expect(await n("insurance_providers", { status: "published" })).toBe(0);
    expect(await n("doctor_schedules")).toBe(0); // OPD schedules only in the development seed
    expect(await n("doctors", { consultation_fee_paise: { $ne: null } })).toBe(0);
    expect(await n("users")).toBe(0); // no default accounts
    expect(await n("notification_templates", { status: { $ne: "draft" } })).toBe(0);
    expect(await n("faqs")).toBe(contentDocuments().faqs!.length); // every FAQ in the content source is present
  });
  it("the production content seed never includes the synthetic development data", () => {
    const seed = contentDocuments();
    for (const name of ["doctor_schedules", "users", "appointments", "patients"] as const) expect(seed[name], name).toBeUndefined();
    expect(JSON.stringify(seed)).not.toMatch(/DEVELOPMENT DATA|dev-sch/);
  });
  it("no secrets are committed in source or env example", () => {
    const root = path.resolve(__dirname, "../..");
    const files: string[] = [];
    const scan = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (["node_modules", ".next", ".open-next", ".wrangler", "research", ".git"].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) scan(p); else if (/\.(ts|tsx|mjs|json|jsonc|md|env.*)$/.test(e.name) && !e.name.endsWith("cloudflare-env.d.ts")) files.push(p); } };
    scan(path.join(root, "src")); scan(path.join(root, "scripts"));
    scan(path.join(root, "tests")); scan(path.join(root, "docs"));
    for (const f of [".env.example", "wrangler.jsonc", "README.md"]) if (fs.existsSync(path.join(root, f))) files.push(path.join(root, f));
    const patterns = [/rzp_(live|test)_[A-Za-z0-9]{10,}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /EAA[A-Za-z0-9]{40,}/, /re_[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN (RSA |EC )?PRIVATE KEY-----/, /gsk_[A-Za-z0-9]{20,}/, /mongodb(\+srv)?:\/\/[^\s:/"'<>]+:[^\s@"'<>]+@/];
    for (const f of files) { const t = fs.readFileSync(f, "utf8"); for (const re of patterns) expect(re.test(t), `${path.relative(root, f)} matches ${re}`).toBe(false); }
  });
});
