# Deployment guide (Cloudflare Workers + D1 + R2)

**Values to fill in at deployment time are in [deployment-data-sheet.md](deployment-data-sheet.md).** A Cloudflare **Workers Paid** plan is expected: the Free plan allows 10 ms CPU per request, which password hashing and server rendering can exceed.

> **Nothing has been deployed and no paid/cloud resources were created.** `wrangler.jsonc` contains placeholder database IDs. Do not deploy over `pankajent.com` until the checklist in section H of [deployment-data-sheet.md](deployment-data-sheet.md) is complete and the hospital has approved cut-over.

## 0. Windows development setup
```powershell
# prerequisites: Node 22 LTS, npm 10, Git. (Python only needed for research scripts.)
cd "C:\Users\<you>\Desktop\PR\ENT-Hospital"
npm install
npm run assets                # copies/optimises client media from ...\pr data\pankajent into public/media (originals untouched)
npm run seed:sql              # regenerates migrations/0002_seed_content.sql + seed/dev-seed.sql
npm run db:migrate:local      # creates the local D1 (.wrangler/state)
npm run db:seed:dev           # DEV ONLY: sample OPD schedules + ₹800 fee
$env:ADMIN_PASSWORD="Choose-A-Long-Passw0rd"; npm run admin:create -- --email you@example.com --name "Your Name" --role super_admin
npm run dev                   # http://localhost:3000   (admin: /admin/)
```
Optional local secrets go in a `.env` file (git-ignored, never commit); `.env.example` lists the names. `OTP_DEV_ECHO=1` lets you see OTP codes in the API response **in development only**.
> Windows note: `opennextjs-cloudflare build` completed on native Windows and the result passed local tests in the Workers runtime, but the tool warns that Windows is not fully supported. Deploy from Linux: use the **Deploy to Cloudflare** GitHub Actions workflow (or WSL2).

## 1. Create resources (requires approval — creates billable/cloud objects)
```bash
npx wrangler login
npx wrangler d1 create pankaj-ent-staging       # copy the id into wrangler.jsonc env.staging
npx wrangler d1 create pankaj-ent-production   # copy the id into wrangler.jsonc env.production
npx wrangler r2 bucket create pankaj-ent-media-staging
npx wrangler r2 bucket create pankaj-ent-private-staging
npx wrangler r2 bucket create pankaj-ent-media-production
npx wrangler r2 bucket create pankaj-ent-private-production
```
Separate staging and production resources are mandatory (never point staging at production data).

## 2. Migrate
```bash
npx wrangler d1 migrations apply DB --env staging --remote
# staging only: synthetic OPD data for UAT (NEVER production)
npx wrangler d1 execute DB --env staging --remote --file=seed/dev-seed.sql
```
Production: `npx wrangler d1 migrations apply DB --env production --remote` (verified content only; no schedules/fees/users).

## 3. Secrets (per environment: `--env staging|production`)
```bash
npx wrangler secret put SESSION_SECRET        # 32+ random bytes, e.g. openssl rand -base64 48
npx wrangler secret put TURNSTILE_SITE_KEY    # set BOTH Turnstile keys, or neither (one alone keeps the check off)
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put RESEND_API_KEY ; npx wrangler secret put EMAIL_FROM ; npx wrangler secret put RECEPTION_EMAIL
npx wrangler secret put MSG91_AUTH_KEY        # + approved DLT template ids in Admin → Notification templates
npx wrangler secret put WHATSAPP_ACCESS_TOKEN ; WHATSAPP_PHONE_NUMBER_ID ; WHATSAPP_APP_SECRET ; WHATSAPP_VERIFY_TOKEN
npx wrangler secret put RAZORPAY_KEY_ID ; RAZORPAY_KEY_SECRET ; RAZORPAY_WEBHOOK_SECRET
npx wrangler secret put CRON_SECRET           # for /api/internal/retention/
# optional, only with an approved privacy framework:
npx wrangler secret put AI_PROVIDER (=anthropic) ; AI_API_KEY ; AI_MODEL
```
Variables (`APP_ENV`, `SITE_URL`) live in `wrangler.jsonc`. See `.env.example` for the full name list.

## 4. Build & deploy
`npm run deploy:*` first runs `scripts/check-deploy-config.mjs`, which stops while `wrangler.jsonc` still has placeholders. After deploying, run `npm run smoke -- <url>` (add `--production` for production). The GitHub Actions workflow `.github/workflows/deploy.yml` (manual) runs check, tests, build, migrations, deploy and smoke test.

```bash
npm run test && npm run typecheck && npm run lint
npm run deploy:staging        # opennextjs-cloudflare build && deploy --env staging
```
Create the first staff account against the remote DB:
`ADMIN_PASSWORD=… npm run admin:create -- --email … --role super_admin --remote --env staging`

## 5. Provider wiring
| Provider | Configure |
|---|---|
| **Razorpay** | webhook URL `https://<host>/api/webhooks/razorpay/` (**trailing slash**), events `payment.captured, payment.failed, order.paid, refund.*`; secret = `RAZORPAY_WEBHOOK_SECRET`; then enable `online_payment` flag |
| **Meta WhatsApp** | callback URL `https://<host>/api/webhooks/whatsapp/` + verify token; subscribe to `messages`; create/approve templates, put template names into Admin → Templates (`provider template id`) and set status *approved*; then enable `whatsapp_automation` |
| **MSG91** | register DLT sender + templates; paste template id into the `patient_login_otp` / appointment templates; mark approved |
| **Resend** | verify sending domain; set `EMAIL_FROM`; approve email templates |
| **Turnstile** | create a widget for the deployed hostname; set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`; the booking and enquiry forms then show the widget and the server verifies it |
| **Retention cron** | Cloudflare Cron Trigger or external scheduler: `POST https://<host>/api/internal/retention/` with `Authorization: Bearer $CRON_SECRET` daily |
| **Google Maps** | embed uses the keyless `output=embed` URL; replace with Maps Embed API key if desired |
| **Analytics/Search Console** | not installed by default (needs consent mechanism). Add GA4 snippet only after privacy notice approval |

## 6. Cut-over (production) — summary
1. Staging UAT sign-off; hospital approves content & legal pages.
2. Add domain `pankajent.com` to the Worker (route/custom domain). Lower DNS TTL beforehand; keep the old WordPress host running read-only.
3. Verify every URL in `docs/existing-url-inventory.csv`, redirects, sitemap, robots (production = indexable), headers, forms, admin.
4. Backups: schedule `wrangler d1 export DB --env production --remote --output backup.sql` daily to hospital-owned storage; rehearse restore.
5. Submit sitemap in Search Console; monitor errors for 4 weeks. Roll-back = repoint DNS to the old host.

## 7. Operations
* **Health:** `/` and `/api/public/availability/?doctor=…` return 200; Workers observability enabled in `wrangler.jsonc`.
* **Updates:** `npm audit`, dependency PRs weekly; redeploy staging → production.
* **Cost:** Workers + D1 + R2 usage-based; no always-on servers. Pricing/limits must be reviewed by the hospital before go-live.
