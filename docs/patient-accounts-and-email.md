# Patient accounts, patient portal and email (Resend)

Status: built and tested locally. Not deployed; staging and production migrations not run.

## What patients get
- **Login is required to book online.** Patients can look at doctors, dates and free times without an account. At step 3 of the booking they log in or create an account; the chosen doctor, date and time are kept, and the time is checked again after login (if it was taken meanwhile, the patient picks another without starting over).
- **Two ways to sign in, same account:** mobile number + password, or email + password. A patient can add the other one later in My Profile.
- **No SMS needed.** SMS one-time codes are kept in the code but switched off (`patient_sms_otp` feature, off). Turning it on later needs only MSG91 credentials and an approved DLT template.
- **Patient portal** (`/portal/`, `/hi/portal/`): Overview · My Appointments · Payments & Receipts · My Profile. Slip and receipt download/print, pay online or at the hospital, reschedule or cancel within the hospital's rules.
- Header shows **Patient Login** (or **My Account** when signed in) on desktop, mobile and in the menu.

## Rules that protect patients
| Rule | How |
|---|---|
| Passwords | PBKDF2-SHA256, 100,000 iterations, random salt (the strongest hash available in Cloudflare Workers; Argon2 is not available there). At least 8 characters with a letter and a number; common passwords and the patient's own mobile/email are refused. Staff never see passwords. |
| Sessions | Random 256-bit token in an HttpOnly cookie; only its SHA-256 is stored. 12 h (2 h idle), or 30 days (14 days idle) with *Remember me*. Changing or resetting a password signs out other devices. |
| Login attempts | 8 per identifier per 15 min and 30 per network address; the same message for a wrong password and an unknown account. |
| Links | Email verification (24 h) and password reset (60 min; staff recovery link 30 min) are single-use; only their hash is stored; a newer link cancels an older one. |
| Ownership | A booking made online belongs to the signed-in account. Changing it (pay, reschedule, cancel) needs that login. The QR/slip link still shows the booking but cannot change it. |
| Linking old bookings | Walk-in and phone bookings join an account **only** through a verified identifier: a verified mobile (staff check) or a verified email. Never by name, never by an unverified mobile. Staff can also link one booking after checking identity. |
| New email or mobile | Needs the password again and stays *pending* until proven (email link, or the hospital verifying the mobile). |
| Isolation | Every portal page and endpoint loads data only for the signed-in account; another patient's booking number gives "not found". |
| Indexing | Portal pages send `noindex`, `no-store` and `no-referrer`; the service worker never caches them; robots.txt disallows them. |

## Staff (admin panel, no new menu)
Open any appointment → **Patient account** box:
- Link an unlinked booking to an account (after checking identity).
- **Account, history & recovery** page: verify mobile, correct contact details (with reason; audited), create a one-time password recovery link for the patient, sign out all devices, disable/enable the account, appointment and payment history.
- Walk-in and telephone bookings still need no patient account.
- New permission `patients.account_support` (Super Admin, Hospital Manager, Receptionist).

## Database migration
`migrations/0017_patient_accounts.sql` — additive only:
- tables `patient_accounts`, `patient_auth_tokens`, `email_test_outbox` (local development only)
- `patient_sessions`: + `account_id`, `remember`, `last_seen_at`, `ip_hash`, `user_agent`
- `appointments`: + `account_id`, `contact_email` (+ indexes)
- feature flag `patient_sms_otp` (off); permission `patients.account_support`

Run order on a database: `0016` then `0017`, before deploying the code.

## Email with Resend
Emails: welcome, verify email, password reset, appointment confirmed / rescheduled / cancelled, payment received, and "your slip and receipt" (link to the portal; login required). HTML in the hospital colours with the original logo, plus a plain-text version, English and Hindi. No medical details and no passwords are ever emailed.

The site never claims an email was delivered unless Resend accepted it. Without a key:
- **development:** the email is kept in a local test outbox (`/api/dev/emails`, localhost only) and the screen says "test mode, nothing was delivered";
- **staging/production:** logged as *not configured*; mobile + password login works without email; password reset is done with the hospital's help.

Free Resend plan limits: **100 emails per day, 3,000 per month**, 10 API requests per second. The site counts emails sent today and stops at `EMAIL_DAILY_LIMIT` (default 100) instead of failing at Resend.

### Environment variables
| Name | Where | Value |
|---|---|---|
| `RESEND_API_KEY` | secret | key from Resend → API Keys (sending access) |
| `EMAIL_FROM` | secret/var | `Pankaj ENT Hospital <appointments@pankajent.com>` |
| `EMAIL_REPLY_TO` | var | `info@pankajent.com` (replies reach the hospital mailbox) |
| `APP_BASE_URL` | var | public address used in email links; defaults to `SITE_URL` |
| `EMAIL_DAILY_LIMIT` | var | `100` on the free plan |

Local: put them in `.env` (placeholders are already there; a placeholder counts as "not configured"). Restart `npm run dev` after changing `.env`.
Deployed: `npx wrangler secret put RESEND_API_KEY --env staging` (and `production`); the others as secrets or `vars` in `wrangler.jsonc`.

### DNS for pankajent.com
Checked on 5 Dec 2026 (public DNS):
- Name servers: `artemis.dns-parking.com`, `hermes.dns-parking.com` → DNS is managed at **Hostinger** (hPanel → Domains → DNS / Nameservers).
- `MX`: `mx1.hostinger.in`, `mx2.hostinger.in` — the hospital's mailbox (info@) is on Hostinger. **Do not change these.**
- `TXT` (SPF on the root): `v=spf1 include:_spf.mail.hostinger.com ~all` — keep it.
- No DMARC record, no Resend records yet.

Steps:
1. Resend → **Domains → Add domain** → `pankajent.com`, region close to India (e.g. `ap-northeast-1` Tokyo or as offered).
2. Resend shows the exact records to add. They are normally:
   - `TXT` at `resend._domainkey` — the DKIM public key (copy exactly);
   - `MX` at `send` → `feedback-smtp.<region>.amazonses.com`, priority 10 (bounce/return path);
   - `TXT` at `send` → `v=spf1 include:amazonses.com ~all`.
   These sit on the `send.` sub-domain, so they **do not touch** the root MX or SPF used by the Hostinger mailbox.
3. Add DMARC (recommended by Resend; start in monitoring mode): `TXT` at `_dmarc` → `v=DMARC1; p=none; rua=mailto:info@pankajent.com;`
4. Wait for "Verified" in Resend (usually under 15 minutes, up to 72 hours), then create an API key and set the variables above.
5. Test: register with your own email on staging → the verification email should arrive; check Admin → Notification logs shows "sent".

Do not use a sending address on a domain that is not verified; Resend will reject it and the log will show "failed".

## Pending outside configuration
| Item | Needed from | Effect until done |
|---|---|---|
| Resend API key + verified `pankajent.com` | hospital / site team | emails not delivered (honestly reported); email password reset unavailable → hospital-assisted recovery |
| DMARC record | DNS owner (Hostinger) | emails may land in spam more often |
| Razorpay keys | hospital | Pay Now shown but disabled |
| MSG91 + DLT templates + budget (optional) | hospital | SMS code login stays off |
| Privacy notice update to mention patient accounts | hospital legal | current draft notice is linked at registration |

## Tests
- `tests/integration/accounts.test.ts` — registration, duplicates, weak passwords, login (same answer for wrong/unknown), session idle/absolute expiry and revocation, single-use and expiring links, reset signs out everywhere, pending identifiers, linking only by verified identifiers, cross-account isolation, staff corrections, SMS-code path, truthful email delivery (placeholder, test outbox, sent, failed, daily limit).
- `tests/e2e/portal.spec.ts` — browser: mobile and email registration, email verification and password reset through the emailed links, mandatory login in booking with the slot kept and re-checked, portal pages, cross-patient access, receipt download, staff mobile verification, linking a walk-in booking, staff recovery link, Hindi, screen widths 360–1280 px, no-index headers.
