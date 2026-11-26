# Security & privacy

> Healthcare-adjacent system. **No legal compliance (DPDP Act 2023/Rules 2025, IT Act, NMC advertising guideline, ABDM) is claimed as certified.** The controls below are engineering measures; counsel and the hospital must review them (see `client-requirements-pending.md`).

## Implemented controls (and where)
| Area | Control | Evidence |
|---|---|---|
| Passwords | PBKDF2-HMAC-SHA256, 100 000 iterations (Workers maximum), 16-byte random salt, constant-time verify; min 12 chars + complexity; dummy-hash timing equalisation for unknown users | `crypto.ts`, `auth.ts`, unit tests |
| Brute force | per-IP and per-account rate limits + 5-strike 15-min lockout; generic error text | `auth.ts`, E2E "locks after repeated failures" |
| Sessions | 256-bit opaque token; only SHA-256 stored; `HttpOnly`, `Secure` (prod), `SameSite=Strict`, `__Host-` prefix in prod; 12 h absolute / 2 h idle; logout + password change revoke; disabled user = instant loss of access | `auth.ts`; tests incl. revoked-token replay |
| CSRF | Server Actions (Origin checked by Next); JSON endpoints require same-origin `Origin`/`Sec-Fetch-Site`; cookies are SameSite=Strict | `context.ts: isSameOrigin`, E2E |
| Authorization | explicit permission lists per role; every page/action/handler checks server-side; doctors scoped to own records (404 on foreign ids); content editors have **no** patient-data permissions | `rbac.ts`, E2E RBAC suite |
| Forced password change | `requireStaff` redirects until changed (cannot be bypassed via direct action calls) | `auth.ts`, E2E |
| Input validation | Zod schemas on every public input; admin forms validated per field type with whitelisted columns (no mass assignment); parameterised SQL throughout | `validation.ts`, `admin-resources.ts`, tests |
| Output encoding | React escaping; Markdown renderer builds elements (no HTML injection); JSON-LD escapes `<` | `markdown.tsx`, `blocks.tsx` |
| Rate limiting | D1 fixed-window limiter on booking, lookup, cancel, reschedule, enquiries, OTP, assistant, payments, login | `rate-limit.ts` |
| Bot defence | honeypot field + optional Cloudflare Turnstile (enabled when `TURNSTILE_SECRET_KEY` set) | `api.ts` |
| Upload safety | allowlist JPEG/PNG/WebP, ≤ 6 MB, **magic-byte verification**, random object keys, no SVG, `nosniff`, served only from `uploads/<uuid>.<ext>` | `actions.ts`, `media/uploads` route, E2E |
| Webhooks | HMAC signature verification (Razorpay, Meta) with constant-time compare; idempotency by event id; 503 until configured | `payments.ts`, `webhooks/*` |
| Payments | amount from DB only; server-to-server verification; amount re-check; refunds tracked; frontend callback never sufficient | `payments.ts` |
| Secrets | none in repo (scan test); `.env.example` lists names only; Workers secrets via `wrangler secret put`; `SESSION_SECRET` mandatory outside development | tests, `.env.example` |
| Headers | CSP (self + Turnstile/Razorpay/Google Maps), HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; admin/portal/API `no-store` + `noindex` | `next.config.ts`, E2E |
| Data minimisation | forms collect name, mobile, optional email, doctor/date/session, visit type; **no medical reports, no free-text medical history fields**; IPs stored only as keyed hashes | schema, forms |
| Consent | `consent_records` per submission (purpose, notice version, time, hashed IP, UA); WhatsApp opt-in/out honoured | booking/enquiry APIs |
| Retention | configurable (default 180 days appointments/enquiries, 90 days notification logs, 730 days audit) purge incl. expired sessions/OTP; payments' appointments retained | `retention.ts`, tests |
| Audit | sign-ins/failures/lockouts, appointment status changes, views of appointment & patient records, exports, content publish, settings/flags, user changes, media; metadata sanitised (no passwords/OTP/tokens) | `audit.ts`, E2E |
| Logging | no PII in console logs; recipients masked; chat text never stored | code review |
| Patient report access | **not implemented**; no public report URLs exist; PRIVATE_FILES bucket reserved for an approved workflow | by design |
| PWA | service worker never caches `/admin`, `/api`, `/portal`, `/appointment-status`, `/opd-queue`, `/book-appointment`, non-GET or `no-store` responses | `public/sw.js` |

## Known gaps / residual risks (honest list)
1. **No 2FA for staff** (PDF-B mentions 2FA). Recommended before go-live: Cloudflare Access in front of `/admin/*` (SSO/OTP) or TOTP implementation.
2. **Password hashing cost is capped at 100k iterations by the Workers runtime**; use long passwords/Cloudflare Access.
3. No malware scanning on uploads beyond type/size/magic checks.
4. D1 is not encrypted with customer-managed keys; Cloudflare manages encryption at rest.
5. Rate limiting is D1-based (per-region eventual consistency not an issue for D1 single-writer, but a WAF rate-limit rule in front is advisable).
6. CSP allows `'unsafe-inline'` for scripts/styles (required by Next inline bootstrap without a nonce pipeline); consider nonce-based CSP.
7. Chat assistant LLM mode sends masked text to Anthropic; **must not be enabled** without an approved privacy framework and DPA.
8. Hospital-grade audit retention, DPO/grievance workflow, breach-notification procedure and Data Principal request handling are **organisational** tasks not covered by software.
9. DPDP Rules obligations begin 13 May 2027 (PDF-A) — a gap analysis by counsel is required.

## DPDP-oriented design notes (not a compliance claim)
Notice + purpose at collection ✔ · consent record ✔ · minimal fields ✔ · withdrawal path (contact hospital) ◐ (manual) · retention limits ✔ · security safeguards ✔ · access restricted ✔ · children's data (hearing/speech pathways involve minors): collect through a parent/guardian — wording to be approved ◐ · breach process ✘ (organisational).
