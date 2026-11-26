-- Pankaj ENT Hospital platform: initial schema (Cloudflare D1 / SQLite)
-- Conventions: TEXT UUID primary keys, ISO-8601 UTC timestamps (created_at/updated_at),
-- hospital calendar dates/times stored as Asia/Kolkata local values (YYYY-MM-DD, HH:MM).
PRAGMA foreign_keys = ON;

-- Identity & access ------------------------------------------------------
CREATE TABLE roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);
CREATE TABLE permissions (
  id TEXT PRIMARY KEY,
  description TEXT NOT NULL DEFAULT ''
);
CREATE TABLE role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
CREATE TABLE doctors (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  full_name_hi TEXT,
  designation TEXT NOT NULL DEFAULT '',
  designation_hi TEXT,
  qualifications TEXT NOT NULL DEFAULT '',
  registration_council TEXT,
  registration_number TEXT,
  languages TEXT NOT NULL DEFAULT 'Hindi, English',
  bio TEXT NOT NULL DEFAULT '',
  bio_hi TEXT,
  profile_json TEXT NOT NULL DEFAULT '{}',
  photo TEXT,
  photo_alt TEXT,
  consultation_fee_paise INTEGER CHECK (consultation_fee_paise IS NULL OR consultation_fee_paise >= 0),
  accepts_online_booking INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','inactive')),
  verification_note TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  doctor_id TEXT REFERENCES doctors(id) ON DELETE SET NULL,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);
-- id = SHA-256 of the opaque cookie token (the token itself is never stored)
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  ip_hash TEXT,
  user_agent TEXT
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE TABLE password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE otp_challenges (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('sms','email','whatsapp')),
  destination_hash TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('patient_login')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_otp_dest ON otp_challenges(destination_hash, created_at);

-- Patients & consent -----------------------------------------------------
CREATE TABLE patients (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','hi')),
  notify_sms INTEGER NOT NULL DEFAULT 1,
  notify_whatsapp INTEGER NOT NULL DEFAULT 0,
  notify_email INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (phone, full_name)
);
CREATE INDEX idx_patients_phone ON patients(phone);
CREATE TABLE patient_sessions (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE TABLE consent_records (
  id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL CHECK (purpose IN ('appointment','enquiry','whatsapp_updates','testimonial_publication','patient_portal')),
  notice_version TEXT NOT NULL,
  granted INTEGER NOT NULL CHECK (granted IN (0,1)),
  patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
  subject_ref TEXT,
  ip_hash TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  withdrawn_at TEXT
);

-- Clinical catalogue -----------------------------------------------------
CREATE TABLE specialities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_hi TEXT,
  summary TEXT NOT NULL DEFAULT '',
  summary_hi TEXT,
  icon TEXT NOT NULL DEFAULT 'ear',
  image TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
-- slug = public path segment, e.g. ear-surgery-in-lucknow (legacy URLs preserved)
CREATE TABLE treatments (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('treatment','clinic','diagnostic')),
  speciality_id TEXT REFERENCES specialities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_hi TEXT,
  short_title TEXT NOT NULL,
  short_title_hi TEXT,
  summary TEXT NOT NULL DEFAULT '',
  summary_hi TEXT,
  icon TEXT NOT NULL DEFAULT 'stethoscope',
  hero_image TEXT,
  card_image TEXT,
  image_is_representative INTEGER NOT NULL DEFAULT 0,
  video TEXT,
  body_json TEXT NOT NULL DEFAULT '{"sections":[]}',
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','published','archived')),
  clinical_reviewer TEXT,
  clinical_reviewed_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_treatments_spec ON treatments(speciality_id, status, sort_order);
CREATE TABLE doctor_qualifications (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  degree TEXT NOT NULL,
  institution TEXT,
  year INTEGER,
  note TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE doctor_specialities (
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  speciality_id TEXT NOT NULL REFERENCES specialities(id) ON DELETE CASCADE,
  PRIMARY KEY (doctor_id, speciality_id)
);

-- Scheduling -------------------------------------------------------------
-- weekday 0 = Sunday. slot_minutes NULL = one session-level request pool (capacity per session).
CREATE TABLE doctor_schedules (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  session TEXT NOT NULL CHECK (session IN ('morning','afternoon','evening')),
  start_time TEXT NOT NULL CHECK (start_time GLOB '[0-2][0-9]:[0-5][0-9]'),
  end_time TEXT NOT NULL CHECK (end_time GLOB '[0-2][0-9]:[0-5][0-9]'),
  slot_minutes INTEGER CHECK (slot_minutes IS NULL OR slot_minutes BETWEEN 5 AND 240),
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity BETWEEN 1 AND 500),
  valid_from TEXT,
  valid_to TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (end_time > start_time)
);
CREATE INDEX idx_schedules_doctor ON doctor_schedules(doctor_id, weekday, active);
-- doctor_id NULL = whole-hospital holiday/closure
CREATE TABLE availability_exceptions (
  id TEXT PRIMARY KEY,
  doctor_id TEXT REFERENCES doctors(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('closed','leave','override')),
  session TEXT CHECK (session IS NULL OR session IN ('morning','afternoon','evening')),
  start_time TEXT,
  end_time TEXT,
  capacity INTEGER,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_exceptions_date ON availability_exceptions(date, doctor_id);
CREATE TABLE appointment_slots (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  session TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (doctor_id, date, start_time)
);
-- Capacity is enforced by conditional INSERT/UPDATE statements that count active appointments per slot
-- (single statement = atomic in SQLite/D1), so there is no separate counter that could drift.

CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  patient_name TEXT NOT NULL,
  patient_phone TEXT NOT NULL,
  doctor_id TEXT NOT NULL REFERENCES doctors(id),
  speciality_id TEXT REFERENCES specialities(id),
  treatment_id TEXT REFERENCES treatments(id),
  slot_id TEXT NOT NULL REFERENCES appointment_slots(id),
  appointment_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  session TEXT NOT NULL,
  visit_type TEXT NOT NULL DEFAULT 'new' CHECK (visit_type IN ('new','follow_up')),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','pending_confirmation','confirmed','checked_in','in_consultation','completed','cancelled','rescheduled','no_show')),
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web','reception','phone','whatsapp','portal')),
  idempotency_key TEXT NOT NULL UNIQUE,
  consent_id TEXT REFERENCES consent_records(id),
  fee_paise INTEGER,
  payment_status TEXT NOT NULL DEFAULT 'not_required' CHECK (payment_status IN ('not_required','pending','paid','failed','refunded','partially_refunded')),
  internal_notes TEXT,
  cancel_reason TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_appt_date ON appointments(appointment_date, doctor_id, status);
CREATE INDEX idx_appt_status ON appointments(status, appointment_date);
CREATE INDEX idx_appt_phone ON appointments(patient_phone);
CREATE INDEX idx_appt_slot ON appointments(slot_id, status);
-- Duplicate booking protection: one active appointment per mobile + doctor + date
CREATE UNIQUE INDEX uq_appt_active_patient_day ON appointments(patient_phone, doctor_id, appointment_date)
  WHERE status IN ('requested','pending_confirmation','confirmed','checked_in','in_consultation','rescheduled');
CREATE TABLE appointment_status_history (
  id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('patient','staff','system')),
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_appt_hist ON appointment_status_history(appointment_id, created_at);
CREATE TABLE opd_tokens (
  id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id),
  token_date TEXT NOT NULL,
  token_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','in_consultation','completed','skipped')),
  checked_in_at TEXT NOT NULL,
  called_at TEXT,
  completed_at TEXT,
  UNIQUE (doctor_id, token_date, token_number)
);

-- Enquiries & insurance --------------------------------------------------
CREATE TABLE insurance_providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('insurer','tpa','government_scheme')),
  logo TEXT,
  cashless TEXT NOT NULL DEFAULT 'unknown' CHECK (cashless IN ('yes','no','unknown')),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  verified_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE enquiries (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('contact','callback','insurance','ayushman','hearing_care','general')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  message TEXT,
  preferred_time TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','assigned','in_progress','closed')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  follow_up_note TEXT,
  consent_id TEXT REFERENCES consent_records(id),
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_enquiries_status ON enquiries(status, type, created_at);
CREATE TABLE insurance_enquiries (
  enquiry_id TEXT PRIMARY KEY REFERENCES enquiries(id) ON DELETE CASCADE,
  provider_id TEXT REFERENCES insurance_providers(id) ON DELETE SET NULL,
  provider_name_text TEXT,
  scheme TEXT NOT NULL CHECK (scheme IN ('private_insurance','corporate','ayushman_bharat','other')),
  has_card INTEGER
);

-- CMS --------------------------------------------------------------------
CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  storage TEXT NOT NULL CHECK (storage IN ('static','r2')),
  object_key TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  alt TEXT NOT NULL DEFAULT '',
  alt_hi TEXT,
  title TEXT,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general','hospital','facilities','equipment','doctors','operation_theatre','events','video','representative')),
  is_representative INTEGER NOT NULL DEFAULT 0,
  in_gallery INTEGER NOT NULL DEFAULT 0,
  video_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE homepage_banners (
  id TEXT PRIMARY KEY,
  eyebrow TEXT, eyebrow_hi TEXT,
  title TEXT NOT NULL, title_hi TEXT,
  subtitle TEXT, subtitle_hi TEXT,
  image_desktop TEXT NOT NULL,
  image_mobile TEXT,
  image_alt TEXT NOT NULL DEFAULT '',
  cta_label TEXT, cta_label_hi TEXT, cta_href TEXT,
  cta2_label TEXT, cta2_label_hi TEXT, cta2_href TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  starts_at TEXT, ends_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE facilities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL, name_hi TEXT,
  category TEXT NOT NULL CHECK (category IN ('diagnostic','surgical','clinic','support')),
  summary TEXT NOT NULL DEFAULT '', summary_hi TEXT,
  image TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE equipment (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  facility_id TEXT REFERENCES facilities(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  manufacturer TEXT,
  description TEXT NOT NULL DEFAULT '',
  used_for TEXT,
  image TEXT,
  source_note TEXT,
  hospital_confirmed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL, title_hi TEXT,
  category TEXT NOT NULL CHECK (category IN ('hearing','ear','nose_sinus','throat_voice','vertigo','patient_guide')),
  excerpt TEXT NOT NULL DEFAULT '',
  body_md TEXT NOT NULL DEFAULT '',
  cover_image TEXT,
  author TEXT,
  clinical_reviewer TEXT,
  reviewed_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','published','archived')),
  published_at TEXT,
  seo_title TEXT, seo_description TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE faqs (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('appointment','timings','location','insurance','departments','patient_care','treatment')),
  treatment_id TEXT REFERENCES treatments(id) ON DELETE CASCADE,
  question TEXT NOT NULL, question_hi TEXT,
  answer TEXT NOT NULL, answer_hi TEXT,
  keywords TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_faqs ON faqs(category, treatment_id, status, sort_order);
CREATE TABLE testimonials (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  body TEXT NOT NULL,
  video_url TEXT,
  consent_id TEXT REFERENCES consent_records(id),
  consent_recorded_by TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','approved','rejected','published','unpublished')),
  review_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL, message_hi TEXT,
  link TEXT,
  level TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info','important')),
  starts_at TEXT, ends_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE seo_metadata (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  title TEXT, description TEXT, canonical TEXT, og_image TEXT,
  noindex INTEGER NOT NULL DEFAULT 0,
  structured_data_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE url_redirects (
  id TEXT PRIMARY KEY,
  source_path TEXT NOT NULL UNIQUE,
  target_path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301 CHECK (status_code IN (301,302,307,308)),
  active INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Notifications, payments, webhooks --------------------------------------
CREATE TABLE notification_templates (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('sms','email','whatsapp')),
  locale TEXT NOT NULL DEFAULT 'en',
  subject TEXT,
  body TEXT NOT NULL,
  provider_template_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','disabled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (key, channel, locale)
);
CREATE TABLE notification_logs (
  id TEXT PRIMARY KEY,
  template_key TEXT NOT NULL,
  channel TEXT NOT NULL,
  recipient_masked TEXT NOT NULL,
  entity_type TEXT, entity_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued','sent','delivered','read','failed','not_configured','disabled')),
  provider_message_id TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_notif_provider ON notification_logs(provider_message_id);
CREATE INDEX idx_notif_created ON notification_logs(created_at);
CREATE TABLE payment_orders (
  id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created','attempted','paid','failed','expired')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES payment_orders(id),
  provider_payment_id TEXT NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('authorized','captured','failed','refunded','partially_refunded')),
  method TEXT,
  verified_via TEXT NOT NULL CHECK (verified_via IN ('webhook','server_signature')),
  refund_status TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay','whatsapp','msg91','resend')),
  event_id TEXT NOT NULL,
  event_type TEXT,
  payload_sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','processed','ignored','failed')),
  error TEXT,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  processed_at TEXT,
  UNIQUE (provider, event_id)
);

-- Platform ---------------------------------------------------------------
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_label TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  summary TEXT NOT NULL DEFAULT '',
  metadata_json TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE TABLE website_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE feature_flags (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  requires TEXT,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
