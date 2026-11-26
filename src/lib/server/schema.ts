// MongoDB collections: column defaults, allowed values and indexes.
// Documents keep snake_case field names; `_id` always equals `id` (settings, flags and counters use their key).
// Constraints that a relational database would enforce are checked here before every write.
// This file has relative imports only, so Node scripts can load it directly.

export interface Column {
  /** Value used when the writer gives none. Columns without a default and not nullable are required. */
  def?: string | number | (() => unknown);
  nullable?: boolean;
  int?: boolean;
  values?: readonly (string | number)[];
  min?: number;
  max?: number;
}
export interface Index { keys: Record<string, 1 | -1>; unique?: boolean; partial?: Record<string, unknown> }
export interface CollectionSpec { columns: Record<string, Column>; indexes?: Index[] }

const now = () => new Date().toISOString();
const req = (values?: readonly (string | number)[]): Column => ({ values });
const opt = (values?: readonly (string | number)[]): Column => ({ nullable: true, values });
const str = (def = "", values?: readonly (string | number)[]): Column => ({ def, values });
const int = (def: number, min?: number, max?: number): Column => ({ def, int: true, min, max });
const reqInt = (min?: number, max?: number): Column => ({ int: true, min, max });
const optInt = (min?: number, max?: number): Column => ({ nullable: true, int: true, min, max });
const stamp: Column = { def: now };
const timestamps = { created_at: stamp, updated_at: stamp };
const HHMM = ["morning", "afternoon", "evening"] as const;
const CONTENT_STATUS = ["draft", "published", "archived"] as const;
const REVIEW_STATUS = ["draft", "in_review", "published", "archived"] as const;

export const ACTIVE_APPOINTMENT_STATUSES = ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "rescheduled"] as const;
export const APPOINTMENT_STATUSES = ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "completed", "cancelled", "rescheduled", "no_show"] as const;

const spec = (columns: Record<string, Column>, indexes: Index[] = []): CollectionSpec => ({ columns, indexes });
const unique = (...keys: string[]): Index => ({ keys: Object.fromEntries(keys.map((k) => [k, 1 as const])), unique: true });
const index = (...keys: string[]): Index => ({ keys: Object.fromEntries(keys.map((k) => [k, 1 as const])) });

export const SCHEMA = {
  users: spec({ email: req(), name: req(), password_hash: req(), status: str("active", ["active", "disabled"]), roles: { def: () => [] }, doctor_id: opt(), failed_logins: int(0), locked_until: opt(), must_change_password: int(0, 0, 1), last_login_at: opt(), ...timestamps }, [unique("email")]),
  sessions: spec({ user_id: req(), created_at: stamp, last_seen_at: req(), expires_at: req(), revoked_at: opt(), ip_hash: opt(), user_agent: opt() }, [index("user_id")]),
  otp_challenges: spec({ channel: req(["sms", "email", "whatsapp"]), destination_hash: req(), purpose: req(["patient_login"]), code_hash: req(), attempts: int(0), expires_at: req(), consumed_at: opt(), created_at: stamp }, [index("destination_hash", "created_at")]),
  patients: spec({ full_name: req(), phone: req(), email: opt(), preferred_language: str("en", ["en", "hi"]), notify_sms: int(1, 0, 1), notify_whatsapp: int(0, 0, 1), notify_email: int(0, 0, 1), ...timestamps }, [unique("phone", "full_name"), index("phone")]),
  patient_sessions: spec({ phone: req(), created_at: stamp, expires_at: req(), revoked_at: opt() }),
  consent_records: spec({ purpose: req(["appointment", "enquiry", "whatsapp_updates", "testimonial_publication", "patient_portal"]), notice_version: req(), granted: reqInt(0, 1), patient_id: opt(), subject_ref: opt(), ip_hash: opt(), user_agent: opt(), created_at: stamp, withdrawn_at: opt() }),
  specialities: spec({ slug: req(), name: req(), name_hi: opt(), summary: str(), summary_hi: opt(), icon: str("ear"), image: opt(), sort_order: int(0), status: str("published", CONTENT_STATUS), ...timestamps }, [unique("slug")]),
  treatments: spec({ slug: req(), kind: req(["treatment", "clinic", "diagnostic"]), speciality_id: opt(), title: req(), title_hi: opt(), short_title: req(), short_title_hi: opt(), summary: str(), summary_hi: opt(), icon: str("stethoscope"), hero_image: opt(), card_image: opt(), image_is_representative: int(0, 0, 1), video: opt(), body_json: str('{"sections":[]}'), seo_title: opt(), seo_description: opt(), status: str("draft", REVIEW_STATUS), clinical_reviewer: opt(), clinical_reviewed_at: opt(), sort_order: int(0), ...timestamps }, [unique("slug"), index("speciality_id", "status", "sort_order")]),
  doctors: spec({ slug: req(), full_name: req(), full_name_hi: opt(), designation: str(), designation_hi: opt(), qualifications: str(), registration_council: opt(), registration_number: opt(), languages: str("Hindi, English"), bio: str(), bio_hi: opt(), profile_json: str("{}"), photo: opt(), photo_alt: opt(), consultation_fee_paise: optInt(0), accepts_online_booking: int(1, 0, 1), status: str("draft", ["draft", "active", "inactive"]), verification_note: opt(), speciality_ids: { def: () => [] }, sort_order: int(0), ...timestamps }, [unique("slug")]),
  doctor_schedules: spec({ doctor_id: req(), weekday: reqInt(0, 6), session: req(HHMM), start_time: req(), end_time: req(), slot_minutes: optInt(5, 240), capacity: int(1, 1, 500), valid_from: opt(), valid_to: opt(), active: int(1, 0, 1), ...timestamps }, [index("doctor_id", "weekday", "active")]),
  availability_exceptions: spec({ doctor_id: opt(), date: req(), kind: req(["closed", "leave", "override"]), session: opt(HHMM), start_time: opt(), end_time: opt(), capacity: optInt(0), reason: opt(), ...timestamps }, [index("date", "doctor_id")]),
  // One document per doctor/date/start time. `booked` is only changed inside booking transactions.
  appointment_slots: spec({ doctor_id: req(), date: req(), session: req(), start_time: req(), end_time: req(), capacity: reqInt(0), booked: int(0, 0), created_at: stamp }, [unique("doctor_id", "date", "start_time")]),
  appointments: spec({ reference: req(), patient_id: req(), patient_name: req(), patient_phone: req(), doctor_id: req(), speciality_id: opt(), treatment_id: opt(), slot_id: req(), appointment_date: req(), start_time: req(), session: req(), visit_type: str("new", ["new", "follow_up"]), status: str("requested", APPOINTMENT_STATUSES), source: str("web", ["web", "reception", "phone", "whatsapp", "portal"]), idempotency_key: req(), consent_id: opt(), fee_paise: optInt(), payment_status: str("not_required", ["not_required", "pending", "paid", "failed", "refunded", "partially_refunded"]), internal_notes: opt(), cancel_reason: opt(), locale: str("en"), ...timestamps }, [
    unique("reference"), unique("idempotency_key"),
    // Duplicate booking protection: one active appointment per mobile + doctor + date.
    { keys: { patient_phone: 1, doctor_id: 1, appointment_date: 1 }, unique: true, partial: { status: { $in: [...ACTIVE_APPOINTMENT_STATUSES] } } },
    index("appointment_date", "doctor_id", "status"), index("status", "appointment_date"), index("slot_id", "status"), index("patient_id"),
  ]),
  appointment_status_history: spec({ appointment_id: req(), from_status: opt(), to_status: req(), actor: req(["patient", "staff", "system"]), user_id: opt(), note: opt(), created_at: stamp, seq: int(0) }, [index("appointment_id", "created_at", "seq")]),
  opd_tokens: spec({ appointment_id: req(), doctor_id: req(), token_date: req(), token_number: reqInt(1), status: str("waiting", ["waiting", "in_consultation", "completed", "skipped"]), checked_in_at: req(), called_at: opt(), completed_at: opt() }, [unique("appointment_id"), unique("doctor_id", "token_date", "token_number")]),
  counters: spec({ n: int(0) }),
  insurance_providers: spec({ name: req(), type: req(["insurer", "tpa", "government_scheme"]), logo: opt(), cashless: str("unknown", ["yes", "no", "unknown"]), notes: opt(), status: str("draft", CONTENT_STATUS), verified_at: opt(), sort_order: int(0), ...timestamps }, [unique("name")]),
  enquiries: spec({ type: req(["contact", "callback", "insurance", "ayushman", "hearing_care", "general"]), name: req(), phone: req(), email: opt(), message: opt(), preferred_time: opt(), status: str("new", ["new", "assigned", "in_progress", "closed"]), assigned_to: opt(), follow_up_note: opt(), consent_id: opt(), locale: str("en"), insurance: { nullable: true }, ...timestamps }, [index("status", "type", "created_at")]),
  media_assets: spec({ storage: req(["static", "cloudinary"]), object_key: req(), url: req(), mime: req(), bytes: int(0), width: optInt(), height: optInt(), alt: str(), alt_hi: opt(), title: opt(), category: str("general", ["general", "hospital", "facilities", "equipment", "doctors", "operation_theatre", "events", "video", "representative", "document"]), is_representative: int(0, 0, 1), in_gallery: int(0, 0, 1), video_url: opt(), sort_order: int(0), uploaded_by: opt(), ...timestamps }, [unique("object_key")]),
  homepage_banners: spec({ eyebrow: opt(), eyebrow_hi: opt(), title: req(), title_hi: opt(), subtitle: opt(), subtitle_hi: opt(), image_desktop: req(), image_mobile: opt(), image_alt: str(), cta_label: opt(), cta_label_hi: opt(), cta_href: opt(), cta2_label: opt(), cta2_label_hi: opt(), cta2_href: opt(), sort_order: int(0), status: str("draft", CONTENT_STATUS), starts_at: opt(), ends_at: opt(), ...timestamps }),
  facilities: spec({ slug: req(), name: req(), name_hi: opt(), category: req(["diagnostic", "surgical", "clinic", "support"]), summary: str(), summary_hi: opt(), image: opt(), status: str("draft", CONTENT_STATUS), sort_order: int(0), ...timestamps }, [unique("slug")]),
  equipment: spec({ slug: req(), facility_id: opt(), name: req(), manufacturer: opt(), description: str(), used_for: opt(), image: opt(), source_note: opt(), hospital_confirmed: int(0, 0, 1), status: str("draft", CONTENT_STATUS), sort_order: int(0), ...timestamps }, [unique("slug")]),
  articles: spec({ slug: req(), title: req(), title_hi: opt(), category: req(["hearing", "ear", "nose_sinus", "throat_voice", "vertigo", "patient_guide"]), excerpt: str(), body_md: str(), cover_image: opt(), author: opt(), clinical_reviewer: opt(), reviewed_at: opt(), status: str("draft", REVIEW_STATUS), published_at: opt(), seo_title: opt(), seo_description: opt(), ...timestamps }, [unique("slug")]),
  faqs: spec({ category: req(["appointment", "timings", "location", "insurance", "departments", "patient_care", "treatment"]), treatment_id: opt(), question: req(), question_hi: opt(), answer: req(), answer_hi: opt(), keywords: str(), sort_order: int(0), status: str("draft", CONTENT_STATUS), ...timestamps }, [index("category", "treatment_id", "status", "sort_order")]),
  testimonials: spec({ display_name: req(), body: req(), video_url: opt(), consent_id: opt(), consent_recorded_by: opt(), status: str("submitted", ["submitted", "approved", "rejected", "published", "unpublished"]), review_note: opt(), ...timestamps }),
  announcements: spec({ message: req(), message_hi: opt(), link: opt(), level: str("info", ["info", "important"]), starts_at: opt(), ends_at: opt(), status: str("draft", CONTENT_STATUS), ...timestamps }),
  seo_metadata: spec({ path: req(), title: opt(), description: opt(), canonical: opt(), og_image: opt(), noindex: int(0, 0, 1), structured_data_json: opt(), ...timestamps }, [unique("path")]),
  url_redirects: spec({ source_path: req(), target_path: req(), status_code: int(301, 301, 308), active: int(1, 0, 1), note: opt(), ...timestamps }, [unique("source_path")]),
  notification_templates: spec({ key: req(), channel: req(["sms", "email", "whatsapp"]), locale: str("en"), subject: opt(), body: req(), provider_template_id: opt(), status: str("draft", ["draft", "approved", "disabled"]), ...timestamps }, [unique("key", "channel", "locale")]),
  notification_logs: spec({ template_key: req(), channel: req(), recipient_masked: req(), entity_type: opt(), entity_id: opt(), status: req(["queued", "sent", "delivered", "read", "failed", "not_configured", "disabled"]), provider_message_id: opt(), error: opt(), ...timestamps }, [index("provider_message_id"), index("created_at")]),
  payment_orders: spec({ appointment_id: req(), amount_paise: reqInt(1), currency: str("INR"), provider: str("razorpay"), provider_order_id: opt(), status: str("created", ["created", "attempted", "paid", "failed", "expired"]), idempotency_key: req(), ...timestamps }, [unique("provider_order_id"), unique("idempotency_key"), index("appointment_id")]),
  payments: spec({ order_id: req(), provider_payment_id: req(), amount_paise: reqInt(), status: req(["authorized", "captured", "failed", "refunded", "partially_refunded"]), method: opt(), verified_via: req(["webhook", "server_signature"]), refund_status: opt(), ...timestamps }, [unique("provider_payment_id"), index("order_id")]),
  webhook_events: spec({ provider: req(["razorpay", "whatsapp", "msg91", "resend"]), event_id: req(), event_type: opt(), payload_sha256: req(), status: str("received", ["received", "processed", "ignored", "failed"]), error: opt(), received_at: stamp, processed_at: opt() }, [unique("provider", "event_id")]),
  audit_logs: spec({ actor_user_id: opt(), actor_label: req(), action: req(), entity_type: opt(), entity_id: opt(), summary: str(), metadata_json: opt(), ip_hash: opt(), created_at: stamp }, [index("created_at"), index("entity_type", "entity_id")]),
  website_settings: spec({ key: req(), value_json: req(), description: str(), verified: int(0, 0, 1), updated_by: opt(), updated_at: stamp }, [unique("key")]),
  feature_flags: spec({ key: req(), enabled: int(0, 0, 1), description: str(), requires: opt(), updated_by: opt(), updated_at: stamp }, [unique("key")]),
  rate_limits: spec({ window_start: reqInt(), count: reqInt() }),
} satisfies Record<string, CollectionSpec>;

export type CollectionName = keyof typeof SCHEMA;

export class ConstraintError extends Error {
  constructor(message: string) { super(message); this.name = "ConstraintError"; }
}

function checkValue(collection: string, name: string, column: Column, value: unknown): void {
  if (value === null) {
    if (!column.nullable) throw new ConstraintError(`NOT NULL constraint failed: ${collection}.${name}`);
    return;
  }
  if (column.values && !column.values.includes(value as string | number)) throw new ConstraintError(`CHECK constraint failed: ${collection}.${name}`);
  if (column.int) {
    if (!Number.isInteger(value) || (column.min !== undefined && (value as number) < column.min) || (column.max !== undefined && (value as number) > column.max)) {
      throw new ConstraintError(`CHECK constraint failed: ${collection}.${name}`);
    }
  } else if (column.def === undefined || typeof column.def === "string") {
    // Text columns must never receive objects: this also blocks query-operator injection through stored values.
    if (typeof value !== "string" && !(name === "insurance" || name === "roles" || name === "speciality_ids")) throw new ConstraintError(`CHECK constraint failed: ${collection}.${name} must be text`);
  }
}

const normalise = (v: unknown) => (typeof v === "boolean" ? (v ? 1 : 0) : v);

/** Builds a complete document for insertion: unknown fields are rejected, defaults applied, constraints checked. */
export function buildDocument(collection: CollectionName, values: Record<string, unknown>): Record<string, unknown> {
  const { columns } = SCHEMA[collection] as CollectionSpec;
  for (const k of Object.keys(values)) if (k !== "id" && !(k in columns)) throw new ConstraintError(`Unknown field: ${collection}.${k}`);
  const id = String(values.id ?? values.key ?? crypto.randomUUID());
  const doc: Record<string, unknown> = { _id: id, id };
  for (const [name, column] of Object.entries(columns)) {
    let v = normalise(values[name]);
    if (v === undefined || (v === null && !column.nullable && column.def !== undefined)) {
      v = column.def !== undefined ? (typeof column.def === "function" ? column.def() : column.def) : column.nullable ? null : undefined;
    }
    if (v === undefined) throw new ConstraintError(`NOT NULL constraint failed: ${collection}.${name}`);
    checkValue(collection, name, column, v);
    doc[name] = v;
  }
  return doc;
}

/** Validates a partial update and returns it (booleans stored as 0/1). */
export function buildUpdate(collection: CollectionName, values: Record<string, unknown>): Record<string, unknown> {
  const { columns } = SCHEMA[collection] as CollectionSpec;
  const out: Record<string, unknown> = {};
  for (const [name, raw] of Object.entries(values)) {
    if (raw === undefined) continue;
    const column = columns[name];
    if (!column) throw new ConstraintError(`Unknown field: ${collection}.${name}`);
    const v = normalise(raw);
    checkValue(collection, name, column, v);
    out[name] = v;
  }
  return out;
}
