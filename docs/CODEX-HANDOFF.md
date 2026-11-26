# Handoff for the next coding agent (Codex)

Project: Pankaj ENT Hospital website + appointment platform. Workspace: this repository (Next.js 16, React 19, TS strict, Tailwind 4, Cloudflare D1/R2 via OpenNext). Client assets (read-only, never modify): kept outside the repository (`PANKAJ_ASSETS_DIR`). Read `README.md`, `docs/architecture.md`, `docs/requirements-traceability.md` first.

## State at handoff (verified)
- `npx tsc --noEmit` clean, `npx eslint src` clean, `npx vitest run` = 91/91 pass.
- Dev server: `npm run dev` (port 3000). All ~35 public routes return 200, legacy redirects 308, admin gated, APIs verified with curl (booking, idempotent replay, duplicate 409, CSRF 403, honeypot, assistant safety, OTP/payment/webhooks return honest 503).
- Playwright E2E (`npx playwright test`, 52 tests: `tests/e2e/public.spec.ts` 37 + `admin.spec.ts` 15) was started last; a first public run had 30/37 pass. Fixed since: header overflow at 1280px (desktop nav now from 1360px), dropdown closing itself, client name validation mismatch, dev overlay (`devIndicators:false`), several test selectors. **Result of the full re-run is not yet recorded** (log: `test-results-e2e-full.log`; JSON: `test-results/e2e-results.json`). The admin spec has never been executed to completion.
- Docs written (all in `docs/`): everything required EXCEPT `visual-qa-report.md`, `testing-report.md`, `production-readiness.md`.
- Windows/Git-Bash gotchas: use `export MSYS_NO_PATHCONV=1` for URLs starting with `/`; Playwright needs `PLAYWRIGHT_CHROMIUM="$LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"`; heredocs containing `rm` words can be blocked, use file-writing tools.

## Remaining work (in order)
1. **Run and fix E2E.** `npx playwright test --reporter=line`. Fix real app bugs (not by weakening tests). Re-run until green; keep results for the testing report.
2. **Production build check.** `npx next build` must pass. Then try `npx opennextjs-cloudflare build` (native Windows is unsupported, use WSL2 or note failure honestly). Do NOT deploy; do not create Cloudflare resources.
3. **Lighthouse** (mobile + desktop) on `/`, `/ear-surgery-in-lucknow/`, `/book-appointment/` against a production-mode run (`opennextjs-cloudflare preview` if the build works, else say dev-mode numbers are not representative). Report measured numbers only. Targets: A11y >= 90, SEO >= 95, BP >= 90, Perf >= 70 (mobile). Fix cheap wins (image sizes/priorities, CLS, contrast, labels).
4. **Visual QA.** Capture with `node scripts/screenshots.mjs research/local-final http://localhost:3000 / /about-us/ /specialities/ /doctors/dr-pankaj-srivastava/ /ear-surgery-in-lucknow/ /book-appointment/ /contact-us/ /hi/ --widths=1440,390 --sections`. Compare against IMCH captures in `research/imch/` (header, hero, spacing, buttons, footer, mobile bottom bar). Fix visual defects (overlaps, clipped text, doctor name colour on navy, gallery gaps, hero text legibility, mobile hero/CTA). Check doctor photo faces are not cropped. Save finals under `research/local-final/`.
5. **Write the 3 missing docs** with real measured results: `docs/visual-qa-report.md`, `docs/testing-report.md` (every pass/fail/blocked; include `npm audit`: 3 moderate advisories, transitive `glob`/`minimatch` via `@opennextjs/cloudflare`, build-time only, no safe fix without downgrading the adapter), `docs/production-readiness.md` (criterion-by-criterion against brief section 30; distinguish completed / tested / partial / disabled-pending-config / blocked).
6. **Final delivery report** in chat following brief section 31 (22 items), including local URLs (`http://localhost:3000`, admin `/admin/`), secure setup steps, known limitations, required credentials, pending client approvals (`docs/client-requirements-pending.md`), file lists.

## Hard rules (do not break)
- Never invent doctors, fees, OPD timings, accreditation, insurers, testimonials, ratings, counters, "best"/24x7 claims. Unverified = "to be confirmed". `tests/integration/content-compliance.test.ts` enforces this.
- Never fake integration success (OTP, SMS, WhatsApp, payments, email). Unconfigured = honest "unavailable" + logged status.
- No real secrets in repo; `.env.example` has names only. No default admin accounts; E2E accounts are local-only.
- Dev seed (`seed/dev-seed.sql`) is development-only, never staging/production.
- Do not modify client originals or the live pankajent.com site.

## Known open items (not bugs to hide)
No staff 2FA; legal pages are drafts; Hindi clinical text is English-with-notice; insurer list unpublished pending hospital confirmation; NABH badge hidden (certificate expired 31 May 2026); logo source is only 239x62 px; OpenNext build on Windows unverified; WhatsApp/Razorpay/LLM paths never exercised against live providers.
