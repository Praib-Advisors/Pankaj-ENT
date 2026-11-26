-- DEVELOPMENT-ONLY SYNTHETIC DATA. Never apply to staging or production.
-- OPD timings are NOT verified; these schedules exist only so the booking engine can be exercised locally.
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-1', 'doc-dr-pankaj-srivastava', 1, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-1', 'doc-dr-pankaj-srivastava', 1, 'evening', '17:00', '19:00', NULL, 10);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-2', 'doc-dr-pankaj-srivastava', 2, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-2', 'doc-dr-pankaj-srivastava', 2, 'evening', '17:00', '19:00', NULL, 10);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-3', 'doc-dr-pankaj-srivastava', 3, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-3', 'doc-dr-pankaj-srivastava', 3, 'evening', '17:00', '19:00', NULL, 10);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-4', 'doc-dr-pankaj-srivastava', 4, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-4', 'doc-dr-pankaj-srivastava', 4, 'evening', '17:00', '19:00', NULL, 10);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-5', 'doc-dr-pankaj-srivastava', 5, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-5', 'doc-dr-pankaj-srivastava', 5, 'evening', '17:00', '19:00', NULL, 10);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-m-6', 'doc-dr-pankaj-srivastava', 6, 'morning', '10:00', '14:00', NULL, 20);
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('dev-sch-e-6', 'doc-dr-pankaj-srivastava', 6, 'evening', '17:00', '19:00', NULL, 10);
UPDATE website_settings SET value_json = '80000', description = description || ' [DEV: INR 800 per client brief, unverified]' WHERE key = 'consultation_fee_paise';
UPDATE website_settings SET value_json = '{"verified":false,"en":"DEVELOPMENT DATA — OPD timings not yet confirmed by the hospital.","hi":"विकास डेटा — ओपीडी समय की पुष्टि नहीं हुई है।","schedule_text":[]}' WHERE key = 'opd_hours';
