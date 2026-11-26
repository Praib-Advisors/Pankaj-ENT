# API documentation

All endpoints are JSON, `Cache-Control: no-store`, and served with a trailing slash (e.g. `/api/public/appointments/`). Mutating public endpoints require a same-origin `Origin`/`Sec-Fetch-Site` (CSRF defence), are rate-limited per hashed IP, validate with Zod, and reject a filled honeypot field `website`. Errors: `{ "error": { "code", "message", "issues?": [{ "path", "message" }] } }`.

## Public
| Method & path | Purpose | Key rules |
|---|---|---|
| `GET /api/public/availability/?doctor=<id>&date=YYYY-MM-DD` | Sessions/slots with remaining places | aggregate counts only — **never patient data**; closed days/holidays/leave/overrides honoured; IST; same-day notice window; 120 req/5 min/IP |
| `POST /api/public/appointments/` | Create an appointment **request** | body: `idempotencyKey, doctorId, specialityId?, treatmentId?, date, startTime, name, phone, email?, visitType, consent:true, locale, website:""`. `201` new · `200` idempotent replay · `409 slot_full / duplicate_booking` · `422` validation · `429` rate/phone limit · `503 booking_closed`. Atomic capacity enforcement. Returns `reference` (`PEH-YYMMDD-XXXXX`), status `requested` |
| `POST /api/public/appointments/lookup/` | Status by `{reference, phone}` | **both required**; `404` otherwise (no enumeration); returns token if checked in, `payable` flag |
| `POST /api/public/appointments/cancel/` | Patient cancellation `{reference, phone}` | cut-off from settings (default 120 min) → `409 too_late` |
| `POST /api/public/appointments/reschedule/` | `{reference, phone, date, startTime}` | atomic capacity check; status becomes `rescheduled` (reception re-confirms) |
| `POST /api/public/enquiries/` | contact / callback / insurance / ayushman / hearing_care | consent mandatory; optional email; insurance extras |
| `GET /api/public/opd-queue/` | Today's token numbers per doctor | `{doctor, nowServing, waiting[], completed}`; **no names/phones**; no wait-time estimate |
| `POST /api/assistant/` | Information assistant `{message ≤ 500, lang}` | offline FAQ retrieval; emergency → 112; medical-advice requests refused; optional LLM only if flag + key; chat text never stored |

## Patient portal
| `POST /api/portal/otp/request/` | `{phone, consent:true}` | `503 unavailable` unless SMS provider + approved `patient_login_otp` template are configured (dev echo only when `APP_ENV=development` and `OTP_DEV_ECHO=1`); generic response for unknown numbers; 3/hour/phone |
|---|---|---|
| `POST /api/portal/otp/verify/` | `{phone, code}` | 5 attempts/challenge, 10-min expiry, single use; sets `HttpOnly; SameSite=Strict` portal cookie (8 h) |

## Payments (disabled until flag + credentials)
| `POST /api/payments/order/` | `{reference, phone}` | **amount from `appointments.fee_paise` only**; reuses an open order; `503` if unavailable |
|---|---|---|
| `POST /api/payments/verify/` | + `razorpay_order_id/payment_id/signature` | HMAC check **and** server-to-server fetch of the payment (must be `captured`, order matches); amount re-validated; idempotent |
| `POST /api/webhooks/razorpay/` | Razorpay events | `X-Razorpay-Signature` HMAC; `X-Razorpay-Event-Id` idempotency; handles `payment.captured`, `order.paid`, `payment.failed`, `refund.*` |

## Webhooks
| `GET/POST /api/webhooks/whatsapp/` | Meta WhatsApp Cloud API | GET verify-token handshake; POST `X-Hub-Signature-256` HMAC over the raw body; idempotent per message/status id; updates delivery status; opt-out (`STOP`)/opt-in (`START`); interactive menu (timings, insurance, book, reception handoff). `503` until credentials + `whatsapp_automation` flag |
|---|---|---|
| `POST /api/internal/retention/` | scheduler hook | `Authorization: Bearer $CRON_SECRET`; `503` when `CRON_SECRET` unset; runs retention purge |

## Admin (cookie session; not a public API)
Server Actions under `/admin/*` (login, resource save/delete, appointment transitions, reschedule, check-in, tokens, notes, users, settings, flags, media). Route handler: `GET /admin/appointments/export` (CSV; `appointments.export`; formula-injection safe; audited). Unauthenticated → login redirect / `401`; insufficient role → `/admin/forbidden/` / `403`.

## Status model
`requested → pending_confirmation → confirmed → checked_in → in_consultation → completed`; branches `cancelled`, `rescheduled` (→ confirmed again), `no_show`. Allowed transitions are defined in `TRANSITIONS` (`src/lib/server/booking.ts`) and enforced server-side with optimistic status check.
