-- Run once on the real database (not a migration: weekly schedules are live booking data managed in Admin, Availability).
--   npx wrangler d1 execute DB --remote --env <staging|production> --file=scripts/data/opd-timetable-2026-12-22.sql
-- 22 Dec 2026: OPD timetable confirmed by the hospital.
--   Dr. Pankaj Srivastava: Monday to Saturday, 11:00 AM to 6:00 PM (no Sunday OPD).
--   Dr. Rishi Bhargav, Dr. Sunny Kumar, Dr. Kavita Sahu, Dr. Gargi Shukla: Monday to Saturday 11:00 AM to 9:00 PM, Sunday 11:00 AM to 2:00 PM.
-- Replaces the earlier weekly rows of these doctors (the public pages showed only Monday and Tuesday for Dr. Pankaj Srivastava).
-- Online booking still uses 15-minute slots for Dr. Pankaj Srivastava; the other doctors do not take online bookings
-- (accepts_online_booking = 0), so their rows are shown as OPD timings only. Slot length and capacity can be changed in Admin, Availability.
DELETE FROM doctor_schedules WHERE doctor_id IN ('doc-dr-pankaj-srivastava', 'doc-dr-rishi-bhargav', 'doc-dr-sunny-kumar', 'doc-dr-kavita-sahu', 'doc-dr-gargi-shukla');
INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity, active) VALUES
('sch-pankaj-srivastava-1', 'doc-dr-pankaj-srivastava', 1, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-pankaj-srivastava-2', 'doc-dr-pankaj-srivastava', 2, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-pankaj-srivastava-3', 'doc-dr-pankaj-srivastava', 3, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-pankaj-srivastava-4', 'doc-dr-pankaj-srivastava', 4, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-pankaj-srivastava-5', 'doc-dr-pankaj-srivastava', 5, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-pankaj-srivastava-6', 'doc-dr-pankaj-srivastava', 6, 'morning', '11:00', '18:00', 15, 1, 1),
('sch-rishi-bhargav-1', 'doc-dr-rishi-bhargav', 1, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-2', 'doc-dr-rishi-bhargav', 2, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-3', 'doc-dr-rishi-bhargav', 3, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-4', 'doc-dr-rishi-bhargav', 4, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-5', 'doc-dr-rishi-bhargav', 5, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-6', 'doc-dr-rishi-bhargav', 6, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-rishi-bhargav-0', 'doc-dr-rishi-bhargav', 0, 'morning', '11:00', '14:00', 15, 1, 1),
('sch-sunny-kumar-1', 'doc-dr-sunny-kumar', 1, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-2', 'doc-dr-sunny-kumar', 2, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-3', 'doc-dr-sunny-kumar', 3, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-4', 'doc-dr-sunny-kumar', 4, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-5', 'doc-dr-sunny-kumar', 5, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-6', 'doc-dr-sunny-kumar', 6, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-sunny-kumar-0', 'doc-dr-sunny-kumar', 0, 'morning', '11:00', '14:00', 15, 1, 1),
('sch-kavita-sahu-1', 'doc-dr-kavita-sahu', 1, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-2', 'doc-dr-kavita-sahu', 2, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-3', 'doc-dr-kavita-sahu', 3, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-4', 'doc-dr-kavita-sahu', 4, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-5', 'doc-dr-kavita-sahu', 5, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-6', 'doc-dr-kavita-sahu', 6, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-kavita-sahu-0', 'doc-dr-kavita-sahu', 0, 'morning', '11:00', '14:00', 15, 1, 1),
('sch-gargi-shukla-1', 'doc-dr-gargi-shukla', 1, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-2', 'doc-dr-gargi-shukla', 2, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-3', 'doc-dr-gargi-shukla', 3, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-4', 'doc-dr-gargi-shukla', 4, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-5', 'doc-dr-gargi-shukla', 5, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-6', 'doc-dr-gargi-shukla', 6, 'morning', '11:00', '21:00', 15, 1, 1),
('sch-gargi-shukla-0', 'doc-dr-gargi-shukla', 0, 'morning', '11:00', '14:00', 15, 1, 1);
