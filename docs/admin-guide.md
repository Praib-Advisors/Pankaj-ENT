# Admin guide

Address: `/admin/` (staff only; every action is logged in **Audit log**). Times are IST. If a menu item is missing, your role does not include it.

## Roles
| Role | Can do | Cannot do |
|---|---|---|
| **Super Admin** | everything incl. staff accounts, settings, feature flags | — |
| **Hospital Manager** | all operations + content publishing, settings, flags, audit | create/modify staff accounts |
| **Receptionist** | appointments (confirm/cancel/reschedule/check-in/complete, notes, export), OPD tokens, patients index, enquiries | content, doctors, settings, staff, audit |
| **Doctor** | own appointments (linked doctor profile), notes, OPD token calls | other doctors' appointments, patient directory, export |
| **Content Editor** | draft website content, media, insurance list, testimonials review, SEO | publish, patient data, settings, staff |
(Full matrix: **Staff & roles → Role permissions**.)

## First sign-in
Accounts are created by a Super Admin (**Staff & roles → Add staff account**, or `npm run admin:create` for the very first one). A temporary password must be changed at first sign-in. Passwords: ≥ 12 characters with upper-case, lower-case and a number. Five wrong attempts lock the account for 15 minutes. Disable leavers immediately (their sessions are revoked).

## Daily reception workflow
1. **Dashboard** → "Pending requests" (live counts).
2. **Appointments** → filter by status/doctor/date → open a request.
3. Call the patient; click **Confirm** (or **Cancel** with a reason; **Reschedule** with a new date + session start time such as `10:00` or `17:00`).
4. On the visit day: **Check in & issue OPD token** (only on the appointment date). The doctor/reception then use **Call in** and **Complete consultation**. Public token board shows numbers only.
5. **Internal notes** — never record clinical details.
6. **Export CSV** (receptionist/manager) respects current filters; exports are audited.
Notifications (SMS/WhatsApp/email) are attempted only if configured **and** the template is *approved*; check **Notification logs** for the real outcome (`not configured` / `disabled` = nothing was sent).

## Doctors, schedules and holidays
* **Doctors** → keep a doctor `draft` until qualifications and registration number are verified; set status `active` to publish. Upload the doctor's own approved photo in **Media**, then paste its URL.
* **Doctor schedules** → one row per weekday + session. Leave *slot minutes* empty for "request a session" mode (capacity = requests per session). Set a validity range for temporary changes.
* **Holidays, leave & overrides** → *closed* (empty doctor = whole hospital), *leave* (pick doctor; optionally one session), *override* (replace a session's time/capacity for a date).
* Public availability updates immediately; existing appointments are **not** moved automatically — reschedule them.

## Content (draft → publish)
Every content type supports **draft / in review / published**. Editors save drafts; a Manager/Super Admin publishes. Rules enforced by the system:
* Clinical **articles** need a named *clinical reviewer* and *review date* to be published (patient-guide articles excepted).
* **Treatment pages** show a "clinical review pending" notice until a reviewer is recorded.
* **Testimonials** need "consent recorded by/where" before approve/publish and are never public unless the `testimonials_public` flag is on.
* **Insurers** stay hidden until published; publish only what the hospital confirmed in writing.
* **Equipment**: tick *Confirmed by hospital* only after the make/model is verified.
* Do not change a published treatment *slug* without adding a redirect (**URL redirects**).
* Hindi fields are optional; leave blank to fall back to English.

## Media
Upload JPEG/PNG/WebP ≤ 6 MB (resized in the browser to ≤ 1920 px WebP). Add alt text. Use only the hospital's own images; flag stock/representative images; never upload patient photographs or identifiable clinical images. **Replace file** keeps the URL (same type only). Deleting is blocked while the image is in use.

## Settings & feature flags
* **Website settings** are JSON; tick *Verified* only after hospital confirmation (OPD hours, emergency wording, fee in paise, accreditation, privacy notice version, director's message). The accreditation badge never shows unless `display=true` **and** the certificate is still valid.
* **Feature flags**: `online_payment`, `whatsapp_automation`, `assistant_llm` cannot be turned on without credentials. `hearing_audio_screening` and `testimonials_public` stay off until clinical/legal review.

## Troubleshooting
| Symptom | Check |
|---|---|
| Patients see "No online availability" | Doctor status = active · schedule row exists for that weekday · no hospital/doctor closure that day · within advance window (default 30 days) |
| "You can save drafts, but publishing needs…" | sign in as Manager/Super Admin |
| OTP "not available yet" | SMS provider + approved `patient_login_otp` template not configured (by design) |
| No emails/SMS received | Notification logs → status; templates must be *approved*; secrets configured |
