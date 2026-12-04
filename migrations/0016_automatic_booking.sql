-- Automatic appointment booking, payments and receipts (Dec 2026). Additive only: no existing column, row or constraint is changed
-- except turning on the existing live_slot_booking flag (see the note at the end).
--
-- Statuses keep their existing stored values (a CHECK constraint cannot be changed without rebuilding the table, which would
-- cascade-delete appointment history in D1):
--   * an appointment booked against an open slot is stored as 'confirmed' at once;
--   * a slot held while the patient pays online is 'pending_confirmation' with hold_expires_at set ("Awaiting payment");
--     an unpaid hold that expires becomes 'cancelled' with cancel_reason 'reservation_expired' and frees the slot.
--   * payment_status 'not_required' is shown as "Unpaid"; "Refund pending" is derived from the refunds table.

ALTER TABLE appointments ADD COLUMN payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('online','hospital'));
ALTER TABLE appointments ADD COLUMN hold_expires_at TEXT;
ALTER TABLE appointments ADD COLUMN patient_gender TEXT CHECK (patient_gender IS NULL OR patient_gender IN ('female','male','other'));
ALTER TABLE appointments ADD COLUMN confirmed_at TEXT;
-- Set when something needs a person: 'paid_after_expiry' = a payment arrived after the held slot was released and the slot is gone.
ALTER TABLE appointments ADD COLUMN attention TEXT;
CREATE INDEX idx_appt_hold ON appointments(status, hold_expires_at);

ALTER TABLE doctors ADD COLUMN follow_up_fee_paise INTEGER CHECK (follow_up_fee_paise IS NULL OR follow_up_fee_paise >= 0);
-- Date-specific working hours ("override" rows) may use their own slot length.
ALTER TABLE availability_exceptions ADD COLUMN slot_minutes INTEGER CHECK (slot_minutes IS NULL OR slot_minutes BETWEEN 5 AND 240);

-- Financial documents. One row per receipt; rows are never updated or deleted (a refund adds a new 'refund' row that points
-- at the original receipt). Numbers are sequential per Indian financial year: RCT-2627-000001.
CREATE TABLE payment_receipts (
  id TEXT PRIMARY KEY,
  receipt_number TEXT NOT NULL UNIQUE,
  fy TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK (seq > 0),
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  kind TEXT NOT NULL CHECK (kind IN ('payment','refund')),
  method TEXT NOT NULL CHECK (method IN ('online','cash','upi','card','other')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  provider_payment_id TEXT,
  provider_refund_id TEXT,
  provider_method TEXT,
  transaction_ref TEXT,
  original_receipt_id TEXT REFERENCES payment_receipts(id),
  recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  recorded_by_name TEXT,
  note TEXT,
  issued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (fy, seq)
);
-- A verified online payment can produce only one receipt, however many times the webhook or the browser reports it.
CREATE UNIQUE INDEX uq_receipt_online_payment ON payment_receipts(provider_payment_id) WHERE kind = 'payment' AND provider_payment_id IS NOT NULL;
CREATE UNIQUE INDEX uq_receipt_refund ON payment_receipts(provider_refund_id) WHERE provider_refund_id IS NOT NULL;
-- At most one payment receipt per appointment (the consultation fee is collected once).
CREATE UNIQUE INDEX uq_receipt_one_payment ON payment_receipts(appointment_id) WHERE kind = 'payment';
CREATE INDEX idx_receipts_appt ON payment_receipts(appointment_id, issued_at);

CREATE TABLE refunds (
  id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  receipt_id TEXT NOT NULL REFERENCES payment_receipts(id),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  method TEXT NOT NULL CHECK (method IN ('online','cash','upi','card','other')),
  provider_refund_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processed','failed')),
  reason TEXT,
  requested_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  refund_receipt_id TEXT REFERENCES payment_receipts(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  processed_at TEXT
);
CREATE INDEX idx_refunds_appt ON refunds(appointment_id, status);

-- Hospital-editable booking settings (Admin > Booking settings). Nothing here is a hospital fact: fees stay empty,
-- reporting time and room stay unset until the hospital enters them. The instructions are generic and editable.
INSERT OR IGNORE INTO website_settings (key, value_json, description, verified) VALUES ('appointment_settings', '{"pay_at_hospital":true,"hold_minutes":15,"collect_gender":false,"follow_up_fee_paise":null,"reporting_minutes_before":null,"consultation_room":"","instructions":{"en":["Please show this appointment slip (printed or on your phone) at the reception.","Please bring your previous prescriptions, medical reports and test results, if any.","Please bring a valid photo ID."],"hi":["कृपया यह अपॉइंटमेंट पर्ची (प्रिंट या फ़ोन पर) रिसेप्शन पर दिखाएँ।","कृपया अपने पिछले पर्चे, मेडिकल रिपोर्ट और जाँच के परिणाम (यदि हों) साथ लाएँ।","कृपया एक मान्य फ़ोटो पहचान पत्र साथ लाएँ।"]},"cancellation_text":{"en":"","hi":""},"reschedule_text":{"en":"","hi":""},"receipt_footer":{"en":"","hi":""}}', 'Appointment booking: payment options, reservation time, fees for follow-up visits, reporting time and the instructions printed on the appointment slip.', 0);

-- Permissions: reception records fees received at the counter and manages doctor availability; refunds stay with managers.
INSERT OR IGNORE INTO permissions (id, description) VALUES ('payments.record', 'Record consultation fees received at the hospital (issues a receipt)');
INSERT OR IGNORE INTO permissions (id, description) VALUES ('payments.refund', 'Issue refunds (online through Razorpay, or at the hospital counter)');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('super_admin', 'payments.record');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('super_admin', 'payments.refund');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('hospital_manager', 'payments.record');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('hospital_manager', 'payments.refund');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('receptionist', 'payments.record');
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES ('receptionist', 'schedules.manage');

UPDATE feature_flags
SET enabled = 1,
    description = 'Automatic booking: a doctor with weekly availability shows real dates and time slots, and a booking is confirmed at once. A doctor without availability still takes preferred-time requests that reception confirms.',
    requires = 'Doctor availability entered under Doctor Availability'
WHERE key = 'live_slot_booking';
-- The flag change is safe before any availability exists: doctors without a weekly schedule keep the existing request form.
