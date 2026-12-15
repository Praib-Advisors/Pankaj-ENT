import type { Db } from "./db";
import { cache } from "react";
import { safeJsonParse } from "../utils";
import type { BodySection } from "@/content/treatments";

export interface BannerRow { id: string; eyebrow: string | null; eyebrow_hi: string | null; title: string; title_hi: string | null; subtitle: string | null; subtitle_hi: string | null; image_desktop: string; image_mobile: string | null; image_alt: string; cta_label: string | null; cta_label_hi: string | null; cta_href: string | null; cta2_label: string | null; cta2_label_hi: string | null; cta2_href: string | null }
export interface SpecialityRow { id: string; slug: string; name: string; name_hi: string | null; summary: string; summary_hi: string | null; icon: string; image: string | null }
export interface TreatmentRow { id: string; slug: string; kind: "treatment" | "clinic" | "diagnostic"; speciality_id: string | null; title: string; title_hi: string | null; short_title: string; short_title_hi: string | null; summary: string; summary_hi: string | null; icon: string; hero_image: string | null; card_image: string | null; image_is_representative: number; video: string | null; body_json: string; seo_title: string | null; seo_description: string | null; clinical_reviewer: string | null; clinical_reviewed_at: string | null; updated_at: string }
export interface TreatmentBody { sections: BodySection[]; sectionsHi?: BodySection[]; facilities: string[]; related: string[]; source?: string }
export interface DoctorRow { id: string; slug: string; full_name: string; full_name_hi: string | null; designation: string; designation_hi: string | null; qualifications: string; registration_council: string | null; registration_number: string | null; languages: string; bio: string; bio_hi: string | null; profile_json: string; photo: string | null; photo_alt: string | null; consultation_fee_paise: number | null; accepts_online_booking: number }
export interface DoctorProfile { hi?: DoctorProfile; education?: { degree: string; institution?: string; year?: number; note?: string }[]; training?: string[]; memberships?: string[]; academic?: string[]; community?: string[]; other_roles?: string[]; areas?: string[] }
export interface ScheduleRow { weekday: number; session: string; start_time: string; end_time: string; slot_minutes: number | null }
export interface FacilityRow { id: string; slug: string; name: string; name_hi: string | null; category: string; summary: string; summary_hi: string | null; image: string | null }
export interface EquipmentRow { id: string; slug: string; facility_id: string | null; name_hi: string | null; description_hi: string | null; used_for_hi: string | null; name: string; manufacturer: string | null; description: string; used_for: string | null; image: string | null; source_note: string | null; hospital_confirmed: number }
export interface FaqRow { id: string; category: string; treatment_id: string | null; question: string; question_hi: string | null; answer: string; answer_hi: string | null; keywords: string; sort_order: number }
export interface InsurerRow { id: string; name: string; type: string; logo: string | null; cashless: string; notes: string | null }
export interface MediaRow { id: string; url: string; alt: string; alt_hi: string | null; title: string | null; category: string; is_representative: number; video_url: string | null }
export interface ArticleRow { id: string; slug: string; title: string; title_hi: string | null; category: string; excerpt: string; excerpt_hi: string | null; body_md: string; body_md_hi: string | null; cover_image: string | null; author: string | null; clinical_reviewer: string | null; reviewed_at: string | null; published_at: string | null; updated_at: string; seo_title: string | null; seo_description: string | null }
export interface AnnouncementRow { id: string; message: string; message_hi: string | null; link: string | null; level: string }

const all = async <T,>(db: Db, sql: string, ...p: unknown[]) => (await db.prepare(sql).bind(...p).all<T>()).results;

export const getBanners = (db: Db) => {
  const now = new Date().toISOString();
  return all<BannerRow>(db, "SELECT * FROM homepage_banners WHERE status = 'published' AND (starts_at IS NULL OR starts_at <= ?) AND (ends_at IS NULL OR ends_at >= ?) ORDER BY sort_order", now, now);
};
export const getSpecialities = cache((db: Db) => all<SpecialityRow>(db, "SELECT * FROM specialities WHERE status = 'published' ORDER BY sort_order"));
/** Lists never need the page body (it is large and is read for every page via the layout), so it is left out. */
export type TreatmentListRow = Omit<TreatmentRow, "body_json">;
const TREATMENT_LIST_COLUMNS = "id, slug, kind, speciality_id, title, title_hi, short_title, short_title_hi, summary, summary_hi, icon, hero_image, card_image, image_is_representative, video, seo_title, seo_description, clinical_reviewer, clinical_reviewed_at, updated_at";
export const getPublishedTreatments = cache((db: Db) => all<TreatmentListRow>(db, `SELECT ${TREATMENT_LIST_COLUMNS} FROM treatments WHERE status = 'published' ORDER BY sort_order`));
export const getTreatmentBySlug = cache(async (db: Db, slug: string) => {
  const t = await db.prepare("SELECT * FROM treatments WHERE slug = ? AND status = 'published'").bind(slug).first<TreatmentRow>();
  return t ? { ...t, body: safeJsonParse<TreatmentBody>(t.body_json, { sections: [], facilities: [], related: [] }) } : null;
});
type DoctorListRow = Omit<DoctorRow, "profile_json">;
export const getDoctors = cache((db: Db) => all<DoctorListRow>(db, "SELECT id, slug, full_name, full_name_hi, designation, designation_hi, qualifications, registration_council, registration_number, languages, bio, bio_hi, photo, photo_alt, consultation_fee_paise, accepts_online_booking FROM doctors WHERE status = 'active' ORDER BY sort_order"));
export async function getDoctorBySlug(db: Db, slug: string) {
  const d = await db.prepare("SELECT * FROM doctors WHERE slug = ? AND status = 'active'").bind(slug).first<DoctorRow>();
  if (!d) return null;
  const [specialities, schedules] = await Promise.all([
    all<SpecialityRow>(db, "SELECT s.* FROM specialities s JOIN doctor_specialities ds ON ds.speciality_id = s.id WHERE ds.doctor_id = ? ORDER BY s.sort_order", d.id),
    all<ScheduleRow>(db, "SELECT weekday, session, start_time, end_time, slot_minutes FROM doctor_schedules WHERE doctor_id = ? AND active = 1 ORDER BY weekday, start_time", d.id),
  ]);
  return { ...d, profile: safeJsonParse<DoctorProfile>(d.profile_json, {}), specialities, schedules };
}
export const getDoctorSchedules = (db: Db) => all<ScheduleRow & { doctor_id: string }>(db, "SELECT doctor_id, weekday, session, start_time, end_time, slot_minutes FROM doctor_schedules WHERE active = 1 ORDER BY weekday, start_time");
export const getDoctorSpecialityMap = (db: Db) => all<{ doctor_id: string; speciality_id: string }>(db, "SELECT ds.doctor_id, ds.speciality_id FROM doctor_specialities ds JOIN doctors d ON d.id = ds.doctor_id WHERE d.status = 'active'");
export const getFacilities = (db: Db) => all<FacilityRow>(db, "SELECT * FROM facilities WHERE status = 'published' ORDER BY sort_order");
export const getEquipment = (db: Db) => all<EquipmentRow>(db, "SELECT * FROM equipment WHERE status = 'published' ORDER BY sort_order");
export const getFaqs = (db: Db, category?: string) =>
  category
    ? all<FaqRow>(db, "SELECT * FROM faqs WHERE status = 'published' AND category = ? ORDER BY sort_order", category)
    : all<FaqRow>(db, "SELECT * FROM faqs WHERE status = 'published' AND treatment_id IS NULL ORDER BY category, sort_order");
export const getTreatmentFaqs = (db: Db, treatmentId: string) => all<FaqRow>(db, "SELECT * FROM faqs WHERE status = 'published' AND treatment_id = ? ORDER BY sort_order", treatmentId);
/** A digest for hub pages: the first published FAQ of each listed treatment, in the order given, capped at `limit`. */
export async function getFaqDigest(db: Db, treatmentIds: string[], limit = 8): Promise<FaqRow[]> {
  if (!treatmentIds.length) return [];
  const rows = await all<FaqRow>(db, `SELECT * FROM faqs WHERE status = 'published' AND treatment_id IN (${treatmentIds.map(() => "?").join(", ")}) ORDER BY sort_order`, ...treatmentIds);
  return treatmentIds.map((id) => rows.find((r) => r.treatment_id === id)).filter((r): r is FaqRow => Boolean(r)).slice(0, limit);
}
export const getAllPublishedFaqs = (db: Db) => all<FaqRow>(db, "SELECT * FROM faqs WHERE status = 'published' ORDER BY category, sort_order");
export const getInsurers = (db: Db) => all<InsurerRow>(db, "SELECT id, name, type, logo, cashless, notes FROM insurance_providers WHERE status = 'published' ORDER BY sort_order, name");
export const getGallery = (db: Db) => all<MediaRow>(db, "SELECT id, url, alt, alt_hi, title, category, is_representative, video_url FROM media_assets WHERE in_gallery = 1 ORDER BY sort_order, created_at");
type ArticleListRow = Omit<ArticleRow, "body_md" | "body_md_hi">;
export const getArticles = (db: Db) => all<ArticleListRow>(db, "SELECT id, slug, title, title_hi, category, excerpt, excerpt_hi, cover_image, author, clinical_reviewer, reviewed_at, published_at, updated_at, seo_title, seo_description FROM articles WHERE status = 'published' ORDER BY published_at DESC");
export const getArticleBySlug = (db: Db, slug: string) => db.prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published'").bind(slug).first<ArticleRow>();
export const getAnnouncements = (db: Db) => {
  const now = new Date().toISOString();
  return all<AnnouncementRow>(db, "SELECT id, message, message_hi, link, level FROM announcements WHERE status = 'published' AND (starts_at IS NULL OR starts_at <= ?) AND (ends_at IS NULL OR ends_at >= ?) ORDER BY level DESC, created_at DESC LIMIT 3", now, now);
};
export const getRedirect = (db: Db, path: string) =>
  db.prepare("SELECT target_path, status_code FROM url_redirects WHERE active = 1 AND source_path = ?").bind(path).first<{ target_path: string; status_code: number }>();
export const getSeoOverride = (db: Db, path: string) =>
  db.prepare("SELECT title, description, canonical, og_image, noindex FROM seo_metadata WHERE path = ?").bind(path).first<{ title: string | null; description: string | null; canonical: string | null; og_image: string | null; noindex: number }>();
export const getTestimonials = (db: Db) => all<{ id: string; display_name: string; body: string; video_url: string | null }>(db, "SELECT id, display_name, body, video_url FROM testimonials WHERE status = 'published' AND consent_id IS NOT NULL ORDER BY updated_at DESC LIMIT 12");
