-- Mandatory patient accounts (email or mobile + password) and the patient portal. Additive only.
-- The existing patient OTP tables (patient_sessions, otp_challenges) are kept and reused; SMS OTP stays off behind a flag.

CREATE TABLE patient_accounts (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT,                     -- lower-case; a login identifier
  phone TEXT,                     -- +91XXXXXXXXXX; a login identifier
  email_verified_at TEXT,         -- set only after the emailed link is used
  phone_verified_at TEXT,         -- set only by hospital staff after an identity check (or by SMS OTP once enabled)
  pending_email TEXT,             -- a new email waiting for its verification link
  pending_phone TEXT,             -- a new mobile waiting for the hospital to verify it
  password_hash TEXT,             -- PBKDF2-SHA256; NULL only for accounts created by SMS OTP that have not set one
  age INTEGER CHECK (age IS NULL OR age BETWEEN 0 AND 120),
  gender TEXT CHECK (gender IS NULL OR gender IN ('female','male','other')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','hi')),
  notify_email INTEGER NOT NULL DEFAULT 1,
  notify_whatsapp INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  consent_at TEXT,
  consent_version TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);
CREATE UNIQUE INDEX uq_account_email ON patient_accounts(email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX uq_account_phone ON patient_accounts(phone) WHERE phone IS NOT NULL;

-- Single-use, expiring links (email verification, password reset). Only the SHA-256 of the token is stored.
CREATE TABLE patient_auth_tokens (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES patient_accounts(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  email TEXT,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,  -- set when hospital staff issued a recovery link
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_ptoken_account ON patient_auth_tokens(account_id, purpose);

ALTER TABLE patient_sessions ADD COLUMN account_id TEXT REFERENCES patient_accounts(id) ON DELETE CASCADE;
ALTER TABLE patient_sessions ADD COLUMN remember INTEGER NOT NULL DEFAULT 0;
ALTER TABLE patient_sessions ADD COLUMN last_seen_at TEXT;
ALTER TABLE patient_sessions ADD COLUMN ip_hash TEXT;
ALTER TABLE patient_sessions ADD COLUMN user_agent TEXT;
CREATE INDEX idx_psession_account ON patient_sessions(account_id, revoked_at);

-- The account that owns a booking. Walk-in and telephone bookings have none until securely linked.
ALTER TABLE appointments ADD COLUMN account_id TEXT REFERENCES patient_accounts(id) ON DELETE SET NULL;
-- The email entered for THIS booking. (patients.email can be overwritten by anyone booking with the same name and mobile,
-- so it is never used to send appointment emails or to link bookings.)
ALTER TABLE appointments ADD COLUMN contact_email TEXT;
CREATE INDEX idx_appt_account ON appointments(account_id, appointment_date);
CREATE INDEX idx_appt_contact_email ON appointments(contact_email) WHERE account_id IS NULL;

-- LOCAL DEVELOPMENT ONLY: while no email provider is configured, emails are kept here so the flows can be tested.
-- The application writes to it only when APP_ENV=development.
CREATE TABLE email_test_outbox (
  id TEXT PRIMARY KEY,
  template TEXT NOT NULL,
  to_address TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT OR IGNORE INTO feature_flags (key, enabled, description, requires)
VALUES ('patient_sms_otp', 0, 'Sign in with a one-time SMS code. OFF until the hospital approves an SMS budget and provides MSG91 credentials and an approved DLT template.', 'MSG91_AUTH_KEY + approved patient_login_otp template');
UPDATE feature_flags SET description = 'Patient portal pages. Patient accounts are required for online booking.', requires = NULL WHERE key = 'patient_portal';

INSERT OR IGNORE INTO permissions (id, description) VALUES ('patients.account_support', 'Help patients with their online account (verify mobile, correct contact details, issue a recovery link, link bookings)');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('super_admin', 'patients.account_support');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('hospital_manager', 'patients.account_support');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('receptionist', 'patients.account_support');
