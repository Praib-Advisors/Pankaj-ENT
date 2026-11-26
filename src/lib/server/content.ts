import type { Db } from "./mongo";
import { findMany, findOne } from "./mongo";
import { safeJsonParse } from "../utils";
import type { BodySection } from "@/content/treatments";

export interface BannerRow { id: string; eyebrow: string | null; eyebrow_hi: string | null; title: string; title_hi: string | null; subtitle: string | null; subtitle_hi: string | null; image_desktop: string; image_mobile: string | null; image_alt: string; cta_label: string | null; cta_label_hi: string | null; cta_href: string | null; cta2_label: string | null; cta2_label_hi: string | null; cta2_href: string | null }
export interface SpecialityRow { id: string; slug: string; name: string; name_hi: string | null; summary: string; summary_hi: string | null; icon: string; image: string | null }
export interface TreatmentRow { id: string; slug: string; kind: "treatment" | "clinic" | "diagnostic"; speciality_id: string | null; title: string; title_hi: string | null; short_title: string; short_title_hi: string | null; summary: string; summary_hi: string | null; icon: string; hero_image: string | null; card_image: string | null; image_is_representative: number; video: string | null; body_json: string; seo_title: string | null; seo_description: string | null; clinical_reviewer: string | null; clinical_reviewed_at: string | null; updated_at: string }
export interface TreatmentBody { sections: BodySection[]; facilities: string[]; related: string[]; source?: string }
export interface DoctorRow { id: string; slug: string; full_name: string; full_name_hi: string | null; designation: string; designation_hi: string | null; qualifications: string; registration_council: string | null; registration_number: string | null; languages: string; bio: string; bio_hi: string | null; profile_json: string; photo: string | null; photo_alt: string | null; consultation_fee_paise: number | null; accepts_online_booking: number }
export interface DoctorProfile { education?: { degree: string; institution?: string; year?: number; note?: string }[]; training?: string[]; memberships?: string[]; academic?: string[]; community?: string[]; other_roles?: string[]; areas?: string[] }
export interface ScheduleRow { weekday: number; session: string; start_time: string; end_time: string; slot_minutes: number | null }
export interface FacilityRow { id: string; slug: string; name: string; name_hi: string | null; category: string; summary: string; summary_hi: string | null; image: string | null }
export interface EquipmentRow { id: string; slug: string; facility_id: string | null; name: string; manufacturer: string | null; description: string; used_for: string | null; image: string | null; source_note: string | null; hospital_confirmed: number }
export interface FaqRow { id: string; category: string; treatment_id: string | null; question: string; question_hi: string | null; answer: string; answer_hi: string | null; keywords: string }
export interface InsurerRow { id: string; name: string; type: string; logo: string | null; cashless: string; notes: string | null }
export interface MediaRow { id: string; url: string; alt: string; alt_hi: string | null; title: string | null; category: string; is_representative: number; video_url: string | null }
export interface ArticleRow { id: string; slug: string; title: string; title_hi: string | null; category: string; excerpt: string; body_md: string; cover_image: string | null; author: string | null; clinical_reviewer: string | null; reviewed_at: string | null; published_at: string | null; updated_at: string; seo_title: string | null; seo_description: string | null }
export interface AnnouncementRow { id: string; message: string; message_hi: string | null; link: string | null; level: string }

const published = { status: "published" };
const bySort = { sort: { sort_order: 1 as const } };
/** Rows whose optional start/end window includes now. */
const inWindow = () => {
  const now = new Date().toISOString();
  return { ...published, $and: [{ $or: [{ starts_at: null }, { starts_at: { $lte: now } }] }, { $or: [{ ends_at: null }, { ends_at: { $gte: now } }] }] };
};
const SCHEDULE_FIELDS = ["doctor_id", "weekday", "session", "start_time", "end_time", "slot_minutes"];
const INSURER_FIELDS = ["id", "name", "type", "logo", "cashless", "notes"];

export const getBanners = (db: Db) => findMany<BannerRow>(db, "homepage_banners", inWindow(), bySort);
export const getSpecialities = (db: Db) => findMany<SpecialityRow>(db, "specialities", published, bySort);
export const getPublishedTreatments = (db: Db) => findMany<TreatmentRow>(db, "treatments", published, bySort);
export async function getTreatmentBySlug(db: Db, slug: string) {
  const t = await findOne<TreatmentRow>(db, "treatments", { slug: String(slug), ...published });
  return t ? { ...t, body: safeJsonParse<TreatmentBody>(t.body_json, { sections: [], facilities: [], related: [] }) } : null;
}
export const getDoctors = (db: Db) => findMany<DoctorRow>(db, "doctors", { status: "active" }, bySort);
export async function getDoctorBySlug(db: Db, slug: string) {
  const d = await findOne<DoctorRow & { speciality_ids?: string[] }>(db, "doctors", { slug: String(slug), status: "active" });
  if (!d) return null;
  const [specialities, schedules] = await Promise.all([
    findMany<SpecialityRow>(db, "specialities", { id: { $in: d.speciality_ids ?? [] } }, bySort),
    findMany<ScheduleRow>(db, "doctor_schedules", { doctor_id: d.id, active: 1 }, { sort: { weekday: 1, start_time: 1 }, fields: SCHEDULE_FIELDS }),
  ]);
  return { ...d, profile: safeJsonParse<DoctorProfile>(d.profile_json, {}), specialities, schedules };
}
export const getDoctorSchedules = (db: Db) => findMany<ScheduleRow & { doctor_id: string }>(db, "doctor_schedules", { active: 1 }, { sort: { weekday: 1, start_time: 1 }, fields: SCHEDULE_FIELDS });
export async function getDoctorSpecialityMap(db: Db) {
  const doctors = await findMany<{ id: string; speciality_ids?: string[] }>(db, "doctors", { status: "active" }, { fields: ["id", "speciality_ids"] });
  return doctors.flatMap((d) => (d.speciality_ids ?? []).map((speciality_id) => ({ doctor_id: d.id, speciality_id })));
}
export const getFacilities = (db: Db) => findMany<FacilityRow>(db, "facilities", published, bySort);
export const getEquipment = (db: Db) => findMany<EquipmentRow>(db, "equipment", published, bySort);
export const getFaqs = (db: Db, category?: string) =>
  category
    ? findMany<FaqRow>(db, "faqs", { ...published, category }, bySort)
    : findMany<FaqRow>(db, "faqs", { ...published, treatment_id: null }, { sort: { category: 1, sort_order: 1 } });
export const getTreatmentFaqs = (db: Db, treatmentId: string) => findMany<FaqRow>(db, "faqs", { ...published, treatment_id: treatmentId }, bySort);
export const getAllPublishedFaqs = (db: Db) => findMany<FaqRow>(db, "faqs", published, { sort: { category: 1, sort_order: 1 } });
export const getInsurers = (db: Db) => findMany<InsurerRow>(db, "insurance_providers", published, { sort: { sort_order: 1, name: 1 }, fields: INSURER_FIELDS });
export const getGallery = (db: Db) => findMany<MediaRow>(db, "media_assets", { in_gallery: 1 }, { sort: { sort_order: 1, created_at: 1 }, fields: ["id", "url", "alt", "alt_hi", "title", "category", "is_representative", "video_url"] });
export const getArticles = (db: Db) => findMany<ArticleRow>(db, "articles", published, { sort: { published_at: -1 } });
export const getArticleBySlug = (db: Db, slug: string) => findOne<ArticleRow>(db, "articles", { slug: String(slug), ...published });
export const getAnnouncements = (db: Db) =>
  // "info" sorts before "important" in descending order, matching the previous behaviour.
  findMany<AnnouncementRow>(db, "announcements", inWindow(), { sort: { level: -1, created_at: -1 }, limit: 3, fields: ["id", "message", "message_hi", "link", "level"] });
export const getRedirect = (db: Db, path: string) =>
  findOne<{ target_path: string; status_code: number }>(db, "url_redirects", { active: 1, source_path: String(path) }, { fields: ["target_path", "status_code"] });
export const getSeoOverride = (db: Db, path: string) =>
  findOne<{ title: string | null; description: string | null; canonical: string | null; og_image: string | null; noindex: number }>(db, "seo_metadata", { path: String(path) });
export const getTestimonials = (db: Db) =>
  findMany<{ id: string; display_name: string; body: string; video_url: string | null }>(db, "testimonials", { ...published, consent_id: { $type: "string" } }, { sort: { updated_at: -1 }, limit: 12, fields: ["id", "display_name", "body", "video_url"] });
