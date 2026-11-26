# Deployment guide (Cloudflare Workers + MongoDB Atlas + Cloudinary)

**Values to fill in at deployment time are in [deployment-data-sheet.md](deployment-data-sheet.md)** (Hinglish). A Cloudflare **Workers Paid** plan is required in practice: on the Free plan the staging site returned `exceededCpu` errors under repeated requests.

> Do not deploy over `pankajent.com` until section H of the data sheet is complete and the hospital has approved cut-over.

## Local development
`.env` with `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET` → `npm install` → `npm run db:seed:dev` → `npm run admin:create -- --email … --role super_admin` → `npm run dev`.

## Per environment
1. **Atlas:** database user limited to that database; network access `0.0.0.0/0` (Workers have no fixed IP); region close to users.
2. **Database:** `MONGODB_DB=<name> npm run db:seed` creates the indexes (uniqueness rules live there) and adds missing content. It never overwrites existing documents. Never run `db:seed:dev` on staging or production.
3. **Worker secrets:** `npx wrangler secret put NAME --env staging|production` for `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`, plus any optional integrations (`.env.example` lists the names). Set BOTH Turnstile keys or neither.
4. **Deploy:** `npm run deploy:staging` (config check → `scripts/cf-build.mjs` → deploy), then `npm run smoke -- <url>` (`--production` for production). The manual GitHub Actions workflow `.github/workflows/deploy.yml` runs the same steps.
5. **First account:** `MONGODB_DB=<name> npm run admin:create -- --email … --role super_admin` (prints a one-time password).

## Why the build goes through `scripts/cf-build.mjs`
OpenNext copies local `.env` files into its output. The script removes those copies and fails if any local secret value is still present. Do not deploy the output of a plain `opennextjs-cloudflare build` from a machine that has a `.env` file.

## MongoDB on Workers
Workers cannot reuse a socket across requests, so each request opens its own client (shared by all of that request's queries) and closes it after the response. This costs a connection handshake per dynamic request.

## Provider wiring
| Provider | Configure |
|---|---|
| **Cloudinary** | `CLOUDINARY_*` secrets. Uploads are public files: hospital photographs and public documents only |
| **Razorpay** | webhook `https://<host>/api/webhooks/razorpay/` (trailing slash), events `payment.captured, payment.failed, order.paid, refund.*`; then enable `online_payment` |
| **Meta WhatsApp** | callback `https://<host>/api/webhooks/whatsapp/` + verify token; approved templates; then enable `whatsapp_automation` |
| **MSG91 / Resend** | verified sender and templates; template ids go into Admin → Notification templates |
| **Turnstile** | widget for the deployed hostname; both keys |
| **AI assistant** | `AI_PROVIDER` (`groq` or `anthropic`), `AI_API_KEY`; enable `assistant_llm` only with a privacy approval |
| **Retention job** | daily `POST https://<host>/api/internal/retention/` with `Authorization: Bearer $CRON_SECRET` (it deletes data: agree the periods first) |

## Operations
Backups: Atlas backups or a daily `mongodump` to hospital-owned storage (it contains patient data); rehearse a restore. Roll-back of a bad release: `npx wrangler rollback --env <env>`.
