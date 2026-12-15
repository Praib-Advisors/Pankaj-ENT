// Declarative admin resources. Every editable table is described here; SQL identifiers come ONLY from this config.
import type { Db } from "./db";
import type { Permission } from "../rbac";
import { nowISO } from "../time";

export type FieldType = "text" | "textarea" | "number" | "rupees" | "select" | "checkbox" | "json" | "ref" | "date" | "time";
export interface Field {
  name: string; label: string; type: FieldType; required?: boolean; options?: string[]; max?: number; help?: string;
  list?: boolean; readonly?: boolean; pattern?: "slug" | "url" | "path"; ref?: { table: string; label: string; nullable?: boolean }; min?: number;
}
export interface Resource {
  key: string; table: string; title: string; singular: string; group: "Content" | "Clinical" | "Patients" | "Operations" | "Platform";
  perm: Permission; fields: Field[]; orderBy: string; searchFields: string[]; statusField?: string; publishValues?: string[];
  canCreate: boolean; canDelete: boolean; help?: string;
  beforeSave?: (db: Db, v: Record<string, unknown>, existing: Record<string, unknown> | null, ctx: { userName: string }) => Promise<string[] | void>;
}

const slug = (name = "slug"): Field => ({ name, label: "URL slug", type: "text", required: true, pattern: "slug", max: 80, list: true, help: "Lowercase letters, numbers and hyphens. Changing a published slug breaks old links — add a redirect." });
const status = (options: string[]): Field => ({ name: "status", label: "Status", type: "select", options, required: true, list: true });
const sort: Field = { name: "sort_order", label: "Sort order", type: "number", min: 0, max: 9999 };

export const RESOURCES: Resource[] = [
  {
    key: "banners", table: "homepage_banners", title: "Homepage banners", singular: "banner", group: "Content", perm: "content.manage", orderBy: "sort_order, created_at",
    searchFields: ["title"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: true,
    help: "Hero slider slides. Use real hospital photographs only. Provide a mobile image where the desktop crop is wide.",
    fields: [
      { name: "title", label: "Title (English)", type: "text", required: true, max: 120, list: true }, { name: "title_hi", label: "Title (Hindi)", type: "text", max: 160 },
      { name: "eyebrow", label: "Eyebrow tag", type: "text", max: 80 }, { name: "eyebrow_hi", label: "Eyebrow tag (Hindi)", type: "text", max: 80 },
      { name: "subtitle", label: "Description", type: "textarea", max: 300 }, { name: "subtitle_hi", label: "Description (Hindi)", type: "textarea", max: 400 },
      { name: "image_desktop", label: "Desktop image URL", type: "text", required: true, pattern: "path", max: 300, help: "e.g. /media/hospital-exterior-wide.webp or an uploaded /media/uploads/… file" },
      { name: "image_mobile", label: "Mobile image URL", type: "text", pattern: "path", max: 300 }, { name: "image_alt", label: "Image alt text", type: "text", required: true, max: 200 },
      { name: "cta_label", label: "Button 1 label", type: "text", max: 40 }, { name: "cta_label_hi", label: "Button 1 label (Hindi)", type: "text", max: 60 }, { name: "cta_href", label: "Button 1 link", type: "text", pattern: "path", max: 200 },
      { name: "cta2_label", label: "Button 2 label", type: "text", max: 40 }, { name: "cta2_label_hi", label: "Button 2 label (Hindi)", type: "text", max: 60 }, { name: "cta2_href", label: "Button 2 link", type: "text", pattern: "path", max: 200 },
      { ...sort, list: true }, status(["draft", "published", "archived"]),
    ],
  },
  {
    key: "specialities", table: "specialities", title: "Specialities", singular: "speciality", group: "Clinical", perm: "content.manage", orderBy: "sort_order", searchFields: ["name"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    fields: [slug(), { name: "name", label: "Name", type: "text", required: true, max: 80, list: true }, { name: "name_hi", label: "Name (Hindi)", type: "text", max: 100 }, { name: "summary", label: "Summary", type: "textarea", max: 300 }, { name: "summary_hi", label: "Summary (Hindi)", type: "textarea", max: 400 },
      { name: "icon", label: "Icon key", type: "text", max: 30 }, { name: "image", label: "Image URL", type: "text", pattern: "path", max: 300 }, sort, status(["draft", "published", "archived"])],
  },
  {
    key: "treatments", table: "treatments", title: "Treatments, clinics & diagnostics", singular: "treatment page", group: "Clinical", perm: "content.manage", orderBy: "sort_order", searchFields: ["title", "slug"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    help: "Existing indexed URLs use the 'xxx-in-lucknow' slugs — do not change them without adding a redirect. Medical text requires clinician review before publishing.",
    fields: [slug(), { name: "kind", label: "Type", type: "select", options: ["treatment", "clinic", "diagnostic"], required: true, list: true }, { name: "speciality_id", label: "Speciality", type: "ref", ref: { table: "specialities", label: "name", nullable: true } },
      { name: "title", label: "Page title", type: "text", required: true, max: 140, list: true }, { name: "title_hi", label: "Page title (Hindi)", type: "text", max: 160 }, { name: "short_title", label: "Short title", type: "text", required: true, max: 60 }, { name: "short_title_hi", label: "Short title (Hindi)", type: "text", max: 80 },
      { name: "summary", label: "Summary", type: "textarea", max: 400 }, { name: "summary_hi", label: "Summary (Hindi)", type: "textarea", max: 500 }, { name: "icon", label: "Icon key", type: "text", max: 30 },
      { name: "hero_image", label: "Banner image URL", type: "text", pattern: "path", max: 300 }, { name: "card_image", label: "Card image URL", type: "text", pattern: "path", max: 300 }, { name: "image_is_representative", label: "Image is representative (not the hospital's own)", type: "checkbox" }, { name: "video", label: "Video URL", type: "text", pattern: "path", max: 300 },
      { name: "seo_title", label: "SEO title", type: "text", max: 70 }, { name: "seo_description", label: "SEO description", type: "textarea", max: 170 },
      { name: "body_json", label: "Page content (JSON sections)", type: "json", required: true, max: 60000, help: "Advanced: structured sections. Validate carefully; invalid JSON is rejected." },
      { name: "clinical_reviewer", label: "Clinical reviewer", type: "text", max: 100 }, { name: "clinical_reviewed_at", label: "Reviewed on (YYYY-MM-DD)", type: "date" }, sort, status(["draft", "in_review", "published", "archived"])],
  },
  {
    key: "articles", table: "articles", title: "Health education articles", singular: "article", group: "Content", perm: "content.manage", orderBy: "published_at DESC, created_at DESC", searchFields: ["title"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    help: "Clinical articles (non-'patient guide') cannot be published without a named clinical reviewer and review date.",
    fields: [slug(), { name: "title", label: "Title", type: "text", required: true, max: 140, list: true }, { name: "title_hi", label: "Title (Hindi)", type: "text", max: 160 },
      { name: "category", label: "Category", type: "select", options: ["patient_guide", "hearing", "ear", "nose_sinus", "throat_voice", "vertigo"], required: true, list: true }, { name: "excerpt", label: "Excerpt", type: "textarea", max: 300 }, { name: "excerpt_hi", label: "Excerpt (Hindi)", type: "textarea", max: 500 },
      { name: "body_md", label: "Body (Markdown: ## headings, - lists, **bold**)", type: "textarea", required: true, max: 30000 }, { name: "body_md_hi", label: "Body (Hindi, Markdown)", type: "textarea", max: 30000 }, { name: "cover_image", label: "Cover image URL", type: "text", pattern: "path", max: 300 }, { name: "author", label: "Author", type: "text", max: 100 },
      { name: "clinical_reviewer", label: "Clinical reviewer", type: "text", max: 100 }, { name: "reviewed_at", label: "Reviewed on (YYYY-MM-DD)", type: "date" }, { name: "seo_title", label: "SEO title", type: "text", max: 70 }, { name: "seo_description", label: "SEO description", type: "textarea", max: 170 }, status(["draft", "in_review", "published", "archived"])],
    beforeSave: async (_db, v, ex) => {
      if (v.status === "published") {
        const errs: string[] = [];
        if (v.category !== "patient_guide" && (!v.clinical_reviewer || !v.reviewed_at)) errs.push("Clinical articles need a clinical reviewer and review date before publishing.");
        if (!ex?.published_at) v.published_at = nowISO();
        return errs.length ? errs : undefined;
      }
    },
  },
  {
    key: "faqs", table: "faqs", title: "FAQs", singular: "FAQ", group: "Content", perm: "content.manage", orderBy: "category, sort_order", searchFields: ["question", "answer"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: true,
    help: "These also power the offline information assistant — keep answers factual.",
    fields: [{ name: "category", label: "Category", type: "select", options: ["appointment", "timings", "location", "insurance", "departments", "patient_care", "treatment"], required: true, list: true }, { name: "treatment_id", label: "Treatment page (for treatment FAQs)", type: "ref", ref: { table: "treatments", label: "title", nullable: true } },
      { name: "question", label: "Question", type: "text", required: true, max: 250, list: true }, { name: "question_hi", label: "Question (Hindi)", type: "text", max: 300 }, { name: "answer", label: "Answer", type: "textarea", required: true, max: 1500 }, { name: "answer_hi", label: "Answer (Hindi)", type: "textarea", max: 1800 },
      { name: "keywords", label: "Search keywords", type: "text", max: 300 }, sort, status(["draft", "published", "archived"])],
  },
  {
    key: "announcements", table: "announcements", title: "Announcements", singular: "announcement", group: "Content", perm: "content.manage", orderBy: "created_at DESC", searchFields: ["message"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: true,
    fields: [{ name: "message", label: "Message", type: "text", required: true, max: 200, list: true }, { name: "message_hi", label: "Message (Hindi)", type: "text", max: 250 }, { name: "link", label: "Link", type: "text", pattern: "path", max: 200 }, { name: "level", label: "Level", type: "select", options: ["info", "important"], required: true }, { name: "starts_at", label: "Show from (ISO, optional)", type: "text", max: 30 }, { name: "ends_at", label: "Show until (ISO, optional)", type: "text", max: 30 }, status(["draft", "published", "archived"])],
  },
  {
    key: "facilities", table: "facilities", title: "Facilities", singular: "facility", group: "Clinical", perm: "content.manage", orderBy: "sort_order", searchFields: ["name"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    fields: [slug(), { name: "name", label: "Name", type: "text", required: true, max: 100, list: true }, { name: "name_hi", label: "Name (Hindi)", type: "text", max: 120 }, { name: "category", label: "Category", type: "select", options: ["diagnostic", "surgical", "clinic", "support"], required: true, list: true }, { name: "summary", label: "Summary", type: "textarea", max: 500 }, { name: "summary_hi", label: "Summary (Hindi)", type: "textarea", max: 600 }, { name: "image", label: "Image URL", type: "text", pattern: "path", max: 300 }, sort, status(["draft", "published", "archived"])],
  },
  {
    key: "equipment", table: "equipment", title: "Equipment", singular: "equipment item", group: "Clinical", perm: "content.manage", orderBy: "sort_order", searchFields: ["name", "manufacturer"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    fields: [slug(), { name: "facility_id", label: "Facility", type: "ref", ref: { table: "facilities", label: "name", nullable: true } }, { name: "name", label: "Name", type: "text", required: true, max: 120, list: true }, { name: "name_hi", label: "Name (Hindi)", type: "text", max: 160 }, { name: "manufacturer", label: "Manufacturer", type: "text", max: 80, list: true }, { name: "description", label: "Description", type: "textarea", max: 600 }, { name: "description_hi", label: "Description (Hindi)", type: "textarea", max: 600 }, { name: "used_for", label: "Used for", type: "text", max: 200 }, { name: "used_for_hi", label: "Used for (Hindi)", type: "text", max: 300 }, { name: "image", label: "Image URL", type: "text", pattern: "path", max: 300 }, { name: "source_note", label: "Source / note", type: "text", max: 250 }, { name: "hospital_confirmed", label: "Confirmed by hospital (make & model verified)", type: "checkbox", list: true }, sort, status(["draft", "published", "archived"])],
  },
  {
    key: "insurance", table: "insurance_providers", title: "Insurers & TPAs", singular: "insurer", group: "Patients", perm: "insurance.manage", orderBy: "sort_order, name", searchFields: ["name"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    help: "Publish only entries confirmed in writing by the hospital. Coverage details remain subject to insurer/TPA verification.",
    fields: [{ name: "name", label: "Name", type: "text", required: true, max: 120, list: true }, { name: "type", label: "Type", type: "select", options: ["insurer", "tpa", "government_scheme"], required: true, list: true }, { name: "logo", label: "Logo URL", type: "text", pattern: "path", max: 300 }, { name: "cashless", label: "Cashless", type: "select", options: ["unknown", "yes", "no"], required: true, list: true }, { name: "notes", label: "Internal notes", type: "textarea", max: 500 }, sort, status(["draft", "published", "archived"])],
    beforeSave: async (_d, v, ex) => { if (v.status === "published" && !ex?.verified_at) v.verified_at = nowISO(); },
  },
  {
    key: "testimonials", table: "testimonials", title: "Testimonials", singular: "testimonial", group: "Content", perm: "testimonials.manage", orderBy: "created_at DESC", searchFields: ["display_name", "body"], statusField: "status", publishValues: ["published"], canCreate: true, canDelete: false,
    help: "Publish only with documented patient consent, and only after review against the NMC advertising guideline. Nothing is shown publicly unless the 'testimonials_public' feature flag is on.",
    fields: [{ name: "display_name", label: "Display name", type: "text", required: true, max: 80, list: true }, { name: "body", label: "Testimonial text", type: "textarea", required: true, max: 1500 }, { name: "video_url", label: "Video URL", type: "text", pattern: "path", max: 300 },
      { name: "consent_recorded_by", label: "Consent: who recorded it and where (required to approve/publish)", type: "text", max: 200 }, { name: "review_note", label: "Review note", type: "textarea", max: 500 }, status(["submitted", "approved", "rejected", "published", "unpublished"])],
    beforeSave: async (db, v, ex) => {
      if (["approved", "published"].includes(String(v.status))) {
        if (!String(v.consent_recorded_by ?? "").trim()) return ["Record how and by whom the patient's written consent was obtained before approving or publishing."];
        if (!ex?.consent_id) {
          const cid = crypto.randomUUID();
          await db.prepare("INSERT INTO consent_records (id, purpose, notice_version, granted, subject_ref) VALUES (?, 'testimonial_publication', 'staff-recorded', 1, ?)").bind(cid, String(ex?.id ?? "new")).run();
          v.consent_id = cid;
        }
      }
    },
  },
  {
    key: "seo", table: "seo_metadata", title: "SEO metadata overrides", singular: "SEO entry", group: "Content", perm: "seo.manage", orderBy: "path", searchFields: ["path", "title"], canCreate: true, canDelete: true,
    fields: [{ name: "path", label: "Path (e.g. /about-us/)", type: "text", required: true, pattern: "path", max: 200, list: true }, { name: "title", label: "Meta title", type: "text", max: 70, list: true }, { name: "description", label: "Meta description", type: "textarea", max: 170 }, { name: "canonical", label: "Canonical URL", type: "text", pattern: "url", max: 300 }, { name: "og_image", label: "Social sharing image", type: "text", pattern: "path", max: 300 }, { name: "noindex", label: "Exclude from search engines", type: "checkbox" }, { name: "structured_data_json", label: "Extra structured data (JSON-LD)", type: "json", max: 8000 }],
  },
  {
    key: "redirects", table: "url_redirects", title: "URL redirects", singular: "redirect", group: "Content", perm: "seo.manage", orderBy: "source_path", searchFields: ["source_path", "target_path"], canCreate: true, canDelete: true,
    help: "Applied to unknown paths on the public site. Core legacy redirects are also built in.",
    fields: [{ name: "source_path", label: "Old path (e.g. /old-page/)", type: "text", required: true, pattern: "path", max: 200, list: true }, { name: "target_path", label: "New path", type: "text", required: true, pattern: "path", max: 200, list: true }, { name: "status_code", label: "Status code", type: "select", options: ["301", "302", "307", "308"], required: true }, { name: "active", label: "Active", type: "checkbox", list: true }, { name: "note", label: "Note", type: "text", max: 200 }],
  },
  {
    key: "templates", table: "notification_templates", title: "Notification templates", singular: "template", group: "Operations", perm: "notifications.manage", orderBy: "key, channel", searchFields: ["key"], statusField: "status", publishValues: ["approved"], canCreate: true, canDelete: false,
    help: "Messages are only sent when a template is 'approved' AND the channel is configured. SMS needs a DLT-registered MSG91 template id; WhatsApp needs a Meta-approved template name in 'provider template id'.",
    fields: [{ name: "key", label: "Template key", type: "text", required: true, pattern: "slug", max: 60, list: true }, { name: "channel", label: "Channel", type: "select", options: ["sms", "email", "whatsapp"], required: true, list: true }, { name: "locale", label: "Language", type: "select", options: ["en", "hi"], required: true, list: true }, { name: "subject", label: "Email subject", type: "text", max: 150 }, { name: "body", label: "Body ({{variables}})", type: "textarea", required: true, max: 1500 }, { name: "provider_template_id", label: "Provider template id / WhatsApp template name", type: "text", max: 100 }, status(["draft", "approved", "disabled"])],
  },
  {
    key: "enquiries", table: "enquiries", title: "Enquiries & callback requests", singular: "enquiry", group: "Patients", perm: "enquiries.manage", orderBy: "created_at DESC", searchFields: ["name", "phone", "message"], statusField: "status", canCreate: false, canDelete: false,
    help: "Contact the person, record the outcome, then close. Do not record clinical details here.",
    fields: [{ name: "type", label: "Type", type: "text", readonly: true, list: true }, { name: "name", label: "Name", type: "text", readonly: true, list: true }, { name: "phone", label: "Mobile", type: "text", readonly: true, list: true }, { name: "email", label: "Email", type: "text", readonly: true }, { name: "message", label: "Message", type: "textarea", readonly: true }, { name: "preferred_time", label: "Preferred call time", type: "text", readonly: true }, { name: "created_at", label: "Received", type: "text", readonly: true, list: true },
      { name: "assigned_to", label: "Assigned to", type: "ref", ref: { table: "users", label: "name", nullable: true } }, { name: "follow_up_note", label: "Follow-up note", type: "textarea", max: 800 }, status(["new", "assigned", "in_progress", "closed"])],
  },
  {
    key: "doctors", table: "doctors", title: "Doctors", singular: "doctor", group: "Clinical", perm: "doctors.manage", orderBy: "sort_order", searchFields: ["full_name"], statusField: "status", publishValues: ["active"], canCreate: true, canDelete: false,
    help: "Only list doctors whose qualifications and registration number are verified. Photos must be the doctor's own, hospital-approved photograph.",
    fields: [slug(), { name: "full_name", label: "Full name", type: "text", required: true, max: 100, list: true }, { name: "full_name_hi", label: "Full name (Hindi)", type: "text", max: 120 }, { name: "designation", label: "Designation / role", type: "text", max: 200 }, { name: "designation_hi", label: "Designation (Hindi)", type: "text", max: 250 }, { name: "qualifications", label: "Qualifications", type: "text", max: 200, list: true },
      { name: "registration_council", label: "Registration council (SMC/NMC)", type: "text", max: 80 }, { name: "registration_number", label: "Registration number", type: "text", max: 40 }, { name: "languages", label: "Languages", type: "text", max: 100 }, { name: "bio", label: "Biography", type: "textarea", max: 3000 }, { name: "bio_hi", label: "Biography (Hindi)", type: "textarea", max: 3500 },
      { name: "photo", label: "Photo URL (approved photograph)", type: "text", pattern: "path", max: 300 }, { name: "photo_alt", label: "Photo alt text", type: "text", max: 200 }, { name: "consultation_fee_paise", label: "Consultation fee (₹)", type: "rupees", min: 0, max: 100000 }, { name: "accepts_online_booking", label: "Accepts online booking", type: "checkbox", list: true },
      { name: "verification_note", label: "Verification note (internal)", type: "textarea", max: 600 }, sort, status(["draft", "active", "inactive"])],
  },
  {
    key: "schedules", table: "doctor_schedules", title: "Doctor schedules (OPD)", singular: "schedule", group: "Operations", perm: "schedules.manage", orderBy: "doctor_id, weekday, start_time", searchFields: [], canCreate: true, canDelete: true,
    help: "Weekly working sessions. Leave 'slot minutes' empty for a session-level request pool (capacity = requests per session), or set e.g. 15 for timed slots (capacity = patients per slot). Timezone: Asia/Kolkata.",
    fields: [{ name: "doctor_id", label: "Doctor", type: "ref", ref: { table: "doctors", label: "full_name" }, required: true, list: true }, { name: "weekday", label: "Weekday (0 = Sunday … 6 = Saturday)", type: "number", min: 0, max: 6, required: true, list: true }, { name: "session", label: "Session", type: "select", options: ["morning", "afternoon", "evening"], required: true, list: true },
      { name: "start_time", label: "Start (HH:MM)", type: "time", required: true, list: true }, { name: "end_time", label: "End (HH:MM)", type: "time", required: true, list: true }, { name: "slot_minutes", label: "Slot minutes (optional)", type: "number", min: 5, max: 240 }, { name: "capacity", label: "Capacity", type: "number", min: 1, max: 500, required: true, list: true },
      { name: "valid_from", label: "Valid from (YYYY-MM-DD)", type: "date" }, { name: "valid_to", label: "Valid to (YYYY-MM-DD)", type: "date" }, { name: "active", label: "Active", type: "checkbox", list: true }],
    beforeSave: async (_d, v) => { if (v.start_time && v.end_time && String(v.end_time) <= String(v.start_time)) return ["End time must be after start time."]; },
  },
  {
    key: "exceptions", table: "availability_exceptions", title: "Holidays, leave & overrides", singular: "exception", group: "Operations", perm: "schedules.manage", orderBy: "date DESC", searchFields: ["reason"], canCreate: true, canDelete: true,
    help: "Hospital holiday = leave doctor empty with kind 'closed'. Doctor leave = pick doctor, kind 'leave' (optionally one session). Override = replace a session's time/capacity for one date.",
    fields: [{ name: "date", label: "Date (YYYY-MM-DD)", type: "date", required: true, list: true }, { name: "doctor_id", label: "Doctor (empty = whole hospital)", type: "ref", ref: { table: "doctors", label: "full_name", nullable: true }, list: true }, { name: "kind", label: "Kind", type: "select", options: ["closed", "leave", "override"], required: true, list: true }, { name: "session", label: "Session (optional)", type: "select", options: ["", "morning", "afternoon", "evening"] },
      { name: "start_time", label: "Override start (HH:MM)", type: "time" }, { name: "end_time", label: "Override end (HH:MM)", type: "time" }, { name: "capacity", label: "Override capacity", type: "number", min: 0, max: 500 }, { name: "reason", label: "Reason", type: "text", max: 200, list: true }],
    beforeSave: async (_d, v) => { if (v.kind === "override" && (!v.session || !v.start_time || !v.end_time)) return ["Overrides need a session, start and end time."]; },
  },
];

export const resourceByKey = (k: string) => RESOURCES.find((r) => r.key === k) ?? null;

// ───────── parsing, validation and persistence ─────────
const PATTERNS = { slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, url: /^https?:\/\/[^\s]+$/, path: /^(\/[^\s]*|https?:\/\/[^\s]+)$/ };

export function parseForm(res: Resource, fd: FormData, existing: Record<string, unknown> | null): { values: Record<string, unknown>; errors: string[] } {
  const values: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const f of res.fields) {
    if (f.readonly) continue;
    const raw = fd.get(f.name);
    const str = typeof raw === "string" ? raw.trim() : "";
    const err = (m: string) => errors.push(`${f.label}: ${m}`);
    if (f.type === "checkbox") { values[f.name] = raw === "on" || raw === "1" ? 1 : 0; continue; }
    if (str === "") {
      if (f.required) err("is required");
      values[f.name] = null;
      continue;
    }
    if (f.max && str.length > f.max) { err(`must be at most ${f.max} characters`); continue; }
    switch (f.type) {
      case "number": { const n = Number(str); if (!Number.isInteger(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) err(`must be a whole number${f.min !== undefined ? ` between ${f.min} and ${f.max}` : ""}`); else values[f.name] = n; break; }
      case "rupees": { const n = Number(str); if (!Number.isFinite(n) || n < 0 || n > (f.max ?? 100000)) err("must be a valid amount"); else values[f.name] = Math.round(n * 100); break; }
      case "select": if (!f.options!.includes(str)) err("invalid choice"); else values[f.name] = f.name === "status_code" ? Number(str) : str; break;
      case "date": if (!/^\d{4}-\d{2}-\d{2}$/.test(str) || Number.isNaN(Date.parse(str))) err("use YYYY-MM-DD"); else values[f.name] = str; break;
      case "time": if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(str)) err("use HH:MM (24h)"); else values[f.name] = str; break;
      case "json": try { JSON.parse(str); values[f.name] = str; } catch { err("is not valid JSON"); } break;
      default:
        if (f.pattern && !PATTERNS[f.pattern].test(str)) err(f.pattern === "slug" ? "use lowercase letters, numbers and hyphens" : f.pattern === "url" ? "must be a full http(s) URL" : "must start with / or be a full URL");
        else values[f.name] = str;
    }
  }
  void existing;
  return { values, errors };
}

export async function loadRefOptions(db: Db, res: Resource) {
  const out: Record<string, { value: string; label: string }[]> = {};
  for (const f of res.fields) {
    if (f.type !== "ref" || !f.ref) continue;
    const rows = (await db.prepare(`SELECT id, ${f.ref.label} AS label FROM ${f.ref.table} ORDER BY ${f.ref.label}`).all<{ id: string; label: string }>()).results;
    out[f.name] = rows.map((r) => ({ value: r.id, label: r.label }));
  }
  return out;
}

export async function listRows(db: Db, res: Resource, opts: { q?: string; status?: string; page?: number; pageSize?: number }) {
  const where: string[] = []; const params: unknown[] = [];
  if (opts.q && res.searchFields.length) { where.push(`(${res.searchFields.map((f) => `${f} LIKE ?`).join(" OR ")})`); res.searchFields.forEach(() => params.push(`%${opts.q}%`)); }
  if (opts.status && res.statusField) { where.push(`${res.statusField} = ?`); params.push(opts.status); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const size = opts.pageSize ?? 40; const offset = ((opts.page ?? 1) - 1) * size;
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM ${res.table} ${w}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  const rows = (await db.prepare(`SELECT * FROM ${res.table} ${w} ORDER BY ${res.orderBy} LIMIT ? OFFSET ?`).bind(...params, size, offset).all<Record<string, unknown>>()).results;
  return { rows, total, size };
}

export async function getRow(db: Db, res: Resource, id: string) {
  return db.prepare(`SELECT * FROM ${res.table} WHERE id = ?`).bind(id).first<Record<string, unknown>>();
}

const metaCache = new Map<string, Map<string, { notnull: boolean; type: string }>>();
async function columnMeta(db: Db, table: string) {
  let m = metaCache.get(table);
  if (!m) {
    const rows = (await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string; notnull: number; type: string }>()).results;
    m = new Map(rows.map((r) => [r.name, { notnull: r.notnull === 1, type: r.type.toUpperCase() }]));
    metaCache.set(table, m);
  }
  return m;
}

/** Inserts/updates using only config-defined columns (plus trusted extras set by beforeSave hooks). NULLs for NOT NULL columns become ''/0. */
export async function saveRow(db: Db, res: Resource, id: string | null, values: Record<string, unknown>) {
  const meta = await columnMeta(db, res.table);
  const cols = Object.keys(values).filter((c) => meta.has(c));
  const val = (c: string) => { const v = values[c]; if (v === null || v === undefined) { const m = meta.get(c)!; return m.notnull ? (m.type.includes("INT") ? 0 : "") : null; } return v; };
  const ts = nowISO();
  if (id) {
    await db.prepare(`UPDATE ${res.table} SET ${[...cols.map((c) => `${c} = ?`), "updated_at = ?"].join(", ")} WHERE id = ?`).bind(...cols.map(val), ts, id).run();
    return id;
  }
  const nid = crypto.randomUUID();
  await db.prepare(`INSERT INTO ${res.table} (id, ${cols.join(", ")}) VALUES (?, ${cols.map(() => "?").join(", ")})`).bind(nid, ...cols.map(val)).run();
  return nid;
}
