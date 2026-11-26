// Verified website content as MongoDB documents (see docs/content-verification.md), safe for every environment,
// plus clearly separated development-only synthetic data. Source of truth: src/content/*.
import { TREATMENTS } from "../src/content/treatments.ts";
import { SETTINGS, FEATURE_FLAGS, SPECIALITIES, DOCTORS, FACILITIES, EQUIPMENT, GENERAL_FAQS, BANNERS, INSURERS, GALLERY, NOTIFICATION_TEMPLATES, ARTICLES } from "../src/content/site.ts";
import { buildDocument, type CollectionName } from "../src/lib/server/schema.ts";
import { insert, type Db, type Doc } from "../src/lib/server/mongo.ts";

export type Seed = Partial<Record<CollectionName, Record<string, unknown>[]>>;

export function contentDocuments(): Seed {
  const faqs: Record<string, unknown>[] = [];
  const treatments = TREATMENTS.map((t, i) => {
    t.faqs.forEach((f, j) => faqs.push({ id: `faq-${t.slug}-${j}`, category: "treatment", treatment_id: `trt-${t.slug}`, question: f.q, answer: f.a, keywords: t.shortTitle.toLowerCase(), sort_order: j, status: "published" }));
    return {
      id: `trt-${t.slug}`, slug: t.slug, kind: t.kind, speciality_id: `spec-${t.speciality}`, title: t.title, title_hi: t.titleHi,
      short_title: t.shortTitle, short_title_hi: t.shortTitleHi, summary: t.summary, summary_hi: t.summaryHi, icon: t.icon,
      hero_image: t.heroImage, card_image: t.cardImage, image_is_representative: t.representative, video: t.video ?? null,
      body_json: JSON.stringify({ sections: t.sections, facilities: t.facilities, related: t.related, source: t.source }),
      seo_title: t.seoTitle, seo_description: t.seoDescription, status: "published", sort_order: i,
    };
  });
  GENERAL_FAQS.forEach((f, i) => faqs.push({ id: `faq-general-${i}`, category: f.category, treatment_id: null, question: f.q, question_hi: f.qHi ?? null, answer: f.a, answer_hi: f.aHi ?? null, keywords: f.keywords, sort_order: i, status: "published" }));

  return {
    website_settings: SETTINGS.map((s) => ({ key: s.key, value_json: JSON.stringify(s.value), description: s.description, verified: s.verified })),
    feature_flags: FEATURE_FLAGS.map((f) => ({ key: f.key, enabled: f.enabled, description: f.description, requires: f.requires ?? null })),
    specialities: SPECIALITIES.map((s, i) => ({ id: `spec-${s.slug}`, slug: s.slug, name: s.name, name_hi: s.nameHi, summary: s.summary, summary_hi: s.summaryHi, icon: s.icon, image: s.image, sort_order: i, status: "published" })),
    treatments,
    faqs,
    doctors: DOCTORS.map((d, i) => ({
      id: `doc-${d.slug}`, slug: d.slug, full_name: d.fullName, full_name_hi: d.fullNameHi, designation: d.designation, designation_hi: d.designationHi,
      qualifications: d.qualifications, registration_council: null, registration_number: null, languages: d.languages, bio: d.bio, bio_hi: d.bioHi,
      profile_json: JSON.stringify(d.profile), photo: d.photo, photo_alt: d.photoAlt, consultation_fee_paise: null, status: d.status,
      verification_note: d.verificationNote, speciality_ids: d.specialities.map((s) => `spec-${s}`), sort_order: i,
    })),
    facilities: FACILITIES.map((f, i) => ({ id: `fac-${f.slug}`, slug: f.slug, name: f.name, name_hi: f.nameHi, category: f.category, summary: f.summary, image: f.image, status: "published", sort_order: i })),
    equipment: EQUIPMENT.map((e, i) => ({ id: `eq-${e.slug}`, slug: e.slug, facility_id: `fac-${e.facility}`, name: e.name, manufacturer: e.manufacturer, description: e.description, used_for: e.usedFor, image: e.image, source_note: e.sourceNote, hospital_confirmed: 0, status: "published", sort_order: i })),
    homepage_banners: BANNERS.map((b, i) => ({
      id: `banner-${i + 1}`, eyebrow: b.eyebrow, eyebrow_hi: b.eyebrowHi, title: b.title, title_hi: b.titleHi, subtitle: b.subtitle, subtitle_hi: b.subtitleHi,
      image_desktop: b.image, image_mobile: b.imageMobile, image_alt: b.alt, cta_label: b.cta[0], cta_label_hi: b.cta[1], cta_href: b.cta[2],
      cta2_label: b.cta2[0], cta2_label_hi: b.cta2[1], cta2_href: b.cta2[2], sort_order: i, status: "published",
    })),
    insurance_providers: INSURERS.map((p, i) => ({ id: `ins-${i + 1}`, name: p.name, type: p.type, logo: p.logo, cashless: "unknown", notes: "Logo displayed on pankajent.com (Nov 2026). Awaiting written empanelment list from the hospital (PDF-A #11).", status: "draft", sort_order: i })),
    media_assets: GALLERY.map((g, i) => ({
      id: `media-${i + 1}`, storage: "static", object_key: `static:${g.video ?? g.url}#${i}`, url: g.url, mime: g.video ? "video/mp4" : "image/webp", bytes: 0,
      alt: g.alt, title: g.title ?? null, category: g.category, is_representative: g.representative ?? false, in_gallery: 1, video_url: g.video ?? null, sort_order: i,
    })),
    notification_templates: NOTIFICATION_TEMPLATES.map((t, i) => ({ id: `tpl-${i + 1}`, key: t.key, channel: t.channel, locale: t.locale, subject: (t as { subject?: string }).subject ?? null, body: t.body, status: "draft" })),
    articles: ARTICLES.map((a, i) => ({
      id: `art-${i + 1}`, slug: a.slug, title: a.title, title_hi: a.titleHi, category: a.category, excerpt: a.excerpt, body_md: a.body,
      cover_image: a.category === "patient_guide" ? (i === 0 ? "/media/waiting-area.webp" : "/media/hospital-entrance.webp") : null,
      author: "Pankaj ENT Hospital", clinical_reviewer: a.reviewer, status: a.status, published_at: a.status === "published" ? "2026-11-25T00:00:00.000Z" : null,
    })),
    url_redirects: ([
      ["/case-details/", "/facilities-diagnostics/", "Renamed (PDF-B p.3)"],
      ["/blog/", "/health-education/", "Renamed (PDF-B p.3)"],
      ["/tympanoplasty-in-lucknow/", "/ear-surgery-in-lucknow/", "Blank page merged (PDF-A #2)"],
      ["/thyroidectomy-in-lucknow/", "/neck-cancer-surgery-in-lucknow/", "Blank page merged (PDF-A #2)"],
    ] as const).map(([src, dst, note]) => ({ id: `redir-${src.replace(/\W/g, "")}`, source_path: src, target_path: dst, status_code: 301, active: 1, note: `${note}. Also enforced in next.config.ts.` })),
  };
}

/** DEVELOPMENT-ONLY synthetic OPD schedules (timings are NOT verified). Never load into staging or production. */
export function devSchedules(): Record<string, unknown>[] {
  return [1, 2, 3, 4, 5, 6].flatMap((d) => [
    { id: `dev-sch-m-${d}`, doctor_id: "doc-dr-pankaj-srivastava", weekday: d, session: "morning", start_time: "10:00", end_time: "14:00", slot_minutes: null, capacity: 20 },
    { id: `dev-sch-e-${d}`, doctor_id: "doc-dr-pankaj-srivastava", weekday: d, session: "evening", start_time: "17:00", end_time: "19:00", slot_minutes: null, capacity: 10 },
  ]);
}
const DEV_SETTINGS: Record<string, unknown> = {
  consultation_fee_paise: 80000, // INR 800 per client brief, unverified
  opd_hours: { verified: false, en: "DEVELOPMENT DATA — OPD timings not yet confirmed by the hospital.", hi: "विकास डेटा — ओपीडी समय की पुष्टि नहीं हुई है।", schedule_text: [] },
};

/**
 * Inserts documents that do not exist yet (matched by id). Existing documents are never changed, so running it
 * again keeps every edit made in the admin panel.
 */
export async function seedMissing(db: Db, seed: Seed): Promise<Record<string, number>> {
  const added: Record<string, number> = {};
  for (const [name, rows] of Object.entries(seed) as [CollectionName, Record<string, unknown>[]][]) {
    if (!rows.length) continue;
    const ops = rows.map((row) => {
      const doc = buildDocument(name, row) as Doc;
      return { updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } };
    });
    added[name] = (await db.c(name).bulkWrite(ops, { ordered: false })).upsertedCount;
  }
  return added;
}

export async function seedDevelopmentData(db: Db): Promise<void> {
  for (const s of devSchedules()) {
    if (!(await db.c("doctor_schedules").findOne({ _id: String(s.id) }))) await insert(db, "doctor_schedules", s);
  }
  for (const [key, value] of Object.entries(DEV_SETTINGS)) {
    await db.c("website_settings").updateOne({ _id: key }, { $set: { value_json: JSON.stringify(value) } });
  }
}
