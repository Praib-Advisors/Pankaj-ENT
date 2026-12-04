# Appointment booking system

Status: built and tested locally, awaiting approval. Not committed, not deployed, production migrations not run.

## How a request flows
1. The patient fills one form at `/book-appointment/` or `/hi/book-appointment/` (the home page has the same form).
2. The server validates it and saves it in the existing D1 database with status **Pending**.
3. The confirmation screen shows the reference, speciality, doctor, date, time and status.
4. The patient may open WhatsApp (`+91 86048 32357`) with a prepared message and send it themselves.
5. The hospital confirms, reschedules or cancels it in the admin panel.

Nothing is ever shown as confirmed because the form was submitted or WhatsApp was opened.

## Preferred time or live slots
- **Default: preferred time window** (Morning / Afternoon / Evening). No hospital-confirmed doctor schedule exists yet, so no availability is claimed. Hospital holidays and doctor leave still close dates. Today's windows close at 12:00, 16:00 and 19:00 IST.
- **Live slots:** turn on the `live_slot_booking` feature (Admin > Settings & features) after entering confirmed schedules under Operations > Doctor schedules. The chosen doctor then shows real sessions with capacity, enforced atomically. "Any available doctor" stays on preferred windows.

## Form choices
- **Speciality:** General ENT Consultation, any service within each of the 4 departments, or one of the 18 services.
- **Doctor:** "Any available doctor", plus doctors with status *active* who accept online booking. Currently only Dr. Pankaj Srivastava. "Any" is assigned internally to the first such doctor and marked, and staff can reassign it.
- No consultation fee is shown.

## Booking buttons and preselection
| Button | Preselects |
|---|---|
| Service page buttons | that service |
| Department page buttons | that department |
| Doctor profile and doctor list | that doctor |
| Navbar, mobile menu, mobile bottom bar | the service, department or doctor of the page you were on |
| Home hero, home sections, footer, page banners | nothing |

Speciality cards have no booking button of their own; they open the service page, whose buttons preselect it.
The source button is stored with each request ("Booked from").

## Privacy and protection
- Same-origin check, per-IP and per-mobile rate limits, hidden honeypot, optional Turnstile.
- Idempotency key per form; one active request per mobile, doctor and date.
- The WhatsApp text holds only reference, name, doctor, date and time window. No age, phone number, message or service.
- Status lookup needs both reference and mobile number.
- Staff access is role based. Doctors see only their own appointments and masked numbers. Views, exports and changes are audit logged.
- The retention purge deletes old appointments including the new fields.

## Admin
Dashboard (today, upcoming, pending), quick views, filters (search, status, doctor, department, speciality, dates), call and WhatsApp buttons, confirm with optional agreed time, cancel with reason, reschedule (date, window or slot, doctor), appointment history, CSV export, doctor schedules and capacity, holidays and leave.

Statuses: Pending, Confirmed, Rescheduled, Completed, Cancelled, No Show. The existing OPD states (checked in, in consultation) are kept.

## Database migration
`migrations/0015_appointment_booking.sql` is additive:
- new `appointments` columns: `patient_age`, `patient_message`, `consent_at`, `entry_point`, `request_mode`, `preferred_window`, `any_doctor`, `confirmed_time`
- index on `(treatment_id, appointment_date)`
- feature flag `live_slot_booking`, off

Production order: `0014_speciality_image_audit.sql` (image audit) and then `0015`. Run migrations **before** deploying the code:
`npm run db:migrate:production`, then `npm run deploy:production`.

## Not included
Online payment, paid SMS and the paid WhatsApp API. The existing notification hooks stay inactive without provider credentials.

## Reference
The layout follows Savior Diagnostic's booking pages (one compact form, pill choices, large button, call and WhatsApp below). Its backend was not copied: Savior uses different storage and server actions, while this project already had a tested booking engine. Unlike Savior's call-back form, requests are saved before WhatsApp is offered.
