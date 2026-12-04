-- Single-page appointment booking (Dec 2026). Additive only: no existing column or row is changed.
-- request_mode 'preference': the patient chose a preferred time window; no live availability is claimed.
-- request_mode 'slot': a real schedule slot was chosen (only when the live_slot_booking flag is on).
ALTER TABLE appointments ADD COLUMN patient_age INTEGER CHECK (patient_age IS NULL OR patient_age BETWEEN 0 AND 120);
ALTER TABLE appointments ADD COLUMN patient_message TEXT;
ALTER TABLE appointments ADD COLUMN consent_at TEXT;
ALTER TABLE appointments ADD COLUMN entry_point TEXT;
ALTER TABLE appointments ADD COLUMN request_mode TEXT NOT NULL DEFAULT 'slot' CHECK (request_mode IN ('slot','preference'));
ALTER TABLE appointments ADD COLUMN preferred_window TEXT CHECK (preferred_window IS NULL OR preferred_window IN ('morning','afternoon','evening'));
ALTER TABLE appointments ADD COLUMN any_doctor INTEGER NOT NULL DEFAULT 0 CHECK (any_doctor IN (0,1));
ALTER TABLE appointments ADD COLUMN confirmed_time TEXT;
CREATE INDEX idx_appt_treatment ON appointments(treatment_id, appointment_date);

INSERT OR IGNORE INTO feature_flags (key, enabled, description, requires)
VALUES ('live_slot_booking', 0, 'Show real appointment slots with capacity. When off, patients pick a preferred time window and reception confirms.', 'Hospital-confirmed doctor schedules entered under Operations > Doctor schedules');
