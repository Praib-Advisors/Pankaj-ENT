# Deployment data sheet (Cloudflare)

Deployment ke waqt jo bhi data bharna hai, wo sab is sheet me hai. Kramwaar chalein: **A → H**.
Commands ka technical detail [deployment-guide.md](deployment-guide.md) me hai.

> **Khabardar:** asli secret values (keys, tokens, passwords) is file me ya Git me **kabhi na likhein**. Unhe password manager me rakhein. Is sheet me sirf non-secret values bharein, aur secret ke liye "set ho gaya ✔" mark karein.

---

## A. Accounts jo pehle chahiye

| # | Cheez | Zaroori? | Note | Owner / email (bharein) |
|---|---|---|---|---|
| A1 | Cloudflare account (**hospital ke naam par**) | Haan | Developer ke personal account par production na rakhein | |
| A2 | **Workers Paid plan** (kam se kam $5/month) | Haan | Free plan me har request ke liye sirf 10 ms CPU milta hai. Is app me sirf login ka password check hi developer PC par lagbhag 50 ms leta hai, isliye Free plan par login aur pages fail ho sakte hain | |
| A3 | R2 storage account me enable | Haan | Photo uploads ke liye. Enable karte waqt Cloudflare billing details maang sakta hai | |
| A4 | Domain ka DNS access (`pankajent.com`) | Cut-over ke liye | Custom domain jodne ke liye domain Cloudflare par hona chahiye. Purani website tab tak chalti rahegi | |
| A5 | Node.js 22+ (apne PC par) ya GitHub Actions | Haan | | |

Plan aur price live page par check karein: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).

---

## B. Cloudflare resources banana → `wrangler.jsonc`

`npx wrangler login` ke baad (ye commands Cloudflare par asli resources banati hain):

```bash
npx wrangler d1 create pankaj-ent-staging
npx wrangler d1 create pankaj-ent-production
npx wrangler r2 bucket create pankaj-ent-media-staging
npx wrangler r2 bucket create pankaj-ent-private-staging
npx wrangler r2 bucket create pankaj-ent-media-production
npx wrangler r2 bucket create pankaj-ent-private-production
```

`wrangler.jsonc` me ye values bharni hain:

| # | Field | Abhi kya hai | Kya bharna hai | Staging value | Production value |
|---|---|---|---|---|---|
| B1 | `d1_databases[0].database_id` | `REPLACE_WITH_…_D1_ID` | `d1 create` ke output wali ID | | |
| B2 | `vars.SITE_URL` | `https://staging.pankajent.com` / `https://pankajent.com` | Wahi address jo visitor sach me kholega. Domain judne se pehle `https://<worker-name>.<account-subdomain>.workers.dev` daalein | | |
| B3 | `vars.APP_ENV` | `staging` / `production` | Badalna nahi hai. `production` par hi Google indexing on hoti hai | ✔ | ✔ |
| B4 | `routes` (sirf cut-over par) | nahi hai | `[{ "pattern": "pankajent.com", "custom_domain": true }]`, hospital ki approval ke baad | — | |

R2 bucket ke naam pehle se bhare hain. Agar naam alag rakhein to wahi `wrangler.jsonc` me badlein. `PRIVATE_FILES` bucket abhi use nahi hota (report-management ke liye reserved hai), lekin binding ke liye bana hona chahiye.

Check karein (jab tak ID nahi bharenge, ye aur `npm run deploy:*` dono ruk jayenge):

```bash
npm run deploy:check -- staging
npm run deploy:check -- production
```

---

## C. Secrets (har environment ke liye alag value)

Set karne ka tareeka (value prompt par paste karein, command line me na likhein):

```bash
npx wrangler secret put SESSION_SECRET --env staging
npx wrangler secret list --env staging
```

Pehli baar Wrangler Worker banane ke liye puch sakta hai, to **yes** karein.

### C1. Zaroori

| Secret | Kahan se milega | Na dene par | Staging ✔ | Prod ✔ |
|---|---|---|---|---|
| `SESSION_SECRET` | Khud banayein: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` | Login, booking aur forms **error** denge | | |

### C2. Zor dekar recommended

| Secret | Kahan se milega | Na dene par | Staging ✔ | Prod ✔ |
|---|---|---|---|---|
| `TURNSTILE_SITE_KEY` | Cloudflare dashboard → Turnstile → Add widget (apna domain daalein) | Forms par bot-check nahi hoga. Sirf rate limit aur honeypot rahenge | | |
| `TURNSTILE_SECRET_KEY` | Usi widget se | Upar jaisa. **Dono keys saath set karein.** Ek hi key ho to check band rehta hai | | |
| `CRON_SECRET` | `SESSION_SECRET` jaisi random string | Purana data apne aap delete karne wala job band rahega (section G) | | |

### C3. Optional: jo feature chahiye, uski hi keys

Keys na hon to feature "available nahi" dikhata hai. Jhootha success kahin nahi dikhta.

| Feature | Secrets | Kahan se milega | Staging ✔ | Prod ✔ |
|---|---|---|---|---|
| Email | `RESEND_API_KEY`, `EMAIL_FROM` | resend.com. Pehle domain verify karein (DNS records). `EMAIL_FROM` usi domain ka address ho | | |
| Reception alerts | `RECEPTION_EMAIL` | Hospital jis inbox me nayi request ki soochna chahta hai | | |
| SMS + patient portal OTP | `MSG91_AUTH_KEY` | MSG91 account. DLT registration zaroori hai. Template IDs **admin panel** me bharte hain (section F5), secrets me nahi | | |
| WhatsApp | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | Meta Business → WhatsApp Cloud API. `VERIFY_TOKEN` khud banayein | | |
| Online payment | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay dashboard. Staging me sirf **test** keys. Webhook secret khud banayein aur Razorpay me bhi wahi daalein | | |
| AI assistant | `AI_PROVIDER` (= `anthropic`), `AI_API_KEY`, `AI_MODEL` (optional) | Sirf privacy approval ke baad. Iske bina offline FAQ assistant chalta hai | | |

**Deployed environment me ye kabhi set na karein:** `OTP_DEV_ECHO` (sirf local development). `ADMIN_PASSWORD` aur `PANKAJ_ASSETS_DIR` Cloudflare secrets nahi hain. Ye sirf aapke PC par scripts ke liye hain.

---

## D. GitHub Actions se deploy karna ho to

Windows par Cloudflare build chal gaya, lekin tool khud "fully compatible nahi" ki warning deta hai. Isliye deploy GitHub Actions (Linux) se karna behtar hai.

GitHub → repo → Settings → Secrets and variables → Actions:

| Secret | Kahan se milega | ✔ |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens. "Edit Cloudflare Workers" template lein aur **D1: Edit** permission bhi jodein. Custom domain ke liye us zone ki access bhi dein | |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard (Workers overview) | |

Phir **Actions → Deploy to Cloudflare → Run workflow** → environment chunein. Production ke liye confirm box me `deploy-production` likhna zaroori hai. Workflow ye sab karta hai: config check → tests → build → migrations → deploy → smoke test.

Settings → Environments me `production` banakar "Required reviewers" bhi laga sakte hain. Private repo me ye option aapke GitHub plan par depend karta hai.

Apne PC se karna ho to:

```bash
npm ci
npm run db:migrate:staging
npm run deploy:staging
npm run smoke -- https://<staging-address>
```

Production me smoke command ke aage `--production` lagayein.

---

## E. Pehla admin account

App me koi default login nahi hai. Migrations ke baad apne PC se banayein:

| Field | Value (bharein) |
|---|---|
| E1 Email | |
| E2 Naam | |
| E3 Role | `super_admin` (pehla account) |

PowerShell:

```powershell
npm run admin:create -- --email <email> --name "<naam>" --role super_admin --remote --env production
```

`ADMIN_PASSWORD` set na karein. Script ek random temporary password **sirf ek baar** dikhayegi, aur pehle login par use badalna zaroori hoga.

Baaki staff admin panel → **Staff & roles** se banayein. Roles: `super_admin`, `hospital_manager`, `receptionist`, `doctor` (doctor profile link karna zaroori), `content_editor`.

| Staff naam | Email | Role |
|---|---|---|
| | | |
| | | |
| | | |

---

## F. Deploy ke baad admin panel me bharne wala data

Address: `<SITE_URL>/admin/`.

> Production database me **na koi OPD schedule hota hai, na fee, na user**. Jab tak F1 nahi bharenge, **booking me koi slot nahi dikhega**.

### F1. Doctor schedules (OPD), sabse zaroori
Admin → **Doctor schedules (OPD)** → New. Har din aur har session ki alag entry.

| Field | Format |
|---|---|
| Doctor | list se chunein |
| Weekday | 0 = Sunday, 1 = Monday … 6 = Saturday |
| Session | morning / afternoon / evening |
| Start / End | 24-ghante `HH:MM` |
| Slot minutes | **khali** = poore session ki request (reception confirm karta hai). Number (jaise 15) = fixed time slots |
| Capacity | khali slot minutes ho to har session ki maximum requests; warna har slot ke maximum patients |
| Active | ✔ |

Hospital se confirm karke bharein:

| Din | Subah (time, capacity) | Sham (time, capacity) |
|---|---|---|
| Monday | | |
| Tuesday | | |
| Wednesday | | |
| Thursday | | |
| Friday | | |
| Saturday | | |
| Sunday | | |

Chhutti aur leave: Admin → **Holidays, leave & overrides**.

### F2. Settings & features → Website settings
Har value JSON hai. **"Verified by the hospital"** par tick tabhi karein jab hospital ne likhit me confirm kiya ho.

| Key | Kya bharna hai | Confirmed value (bharein) |
|---|---|---|
| `hospital` | Neeche di gayi details check karein, khaaskar **address**: abhi do alag address publish hain | |
| `opd_hours` | `{"verified": true, "en": "<English timings>", "hi": "<Hindi timings>"}`. Header me timings tabhi dikhti hain jab JSON ke andar `verified` true ho | |
| `consultation_fee_paise` | Fee **paise** me: rupaye × 100. Tay na ho to `null` | |
| `emergency` | `show_24x7` ko `true` sirf likhit approval par karein. `en`/`hi` me approved emergency message | |
| `booking` | `mode`: `session` ya `timed`; `advance_days` (1–180); `min_notice_minutes`; `cancel_cutoff_minutes`; `max_requests_per_phone_per_day`. Default: session, 30, 120, 120, 3 | |
| `director_message` | `{"verified": true, "en": "…", "hi": "…"}`, hospital ke apne shabd | |
| `accreditation` | Abhi `display: false`. Record me NABH certificate ki validity **31 May 2026** ko khatam ho chuki hai. Naya certificate aane par number aur dates badlein, phir `display: true` | |
| `retention` | Kitne din data rakhna hai. Default: appointments 180, enquiries 180, notification logs 90, audit logs 730 | |
| `privacy_notice_version` | Legal approval ke baad naya version naam | |

Abhi `hospital` me ye bhara hai. Sahi hai ya nahi, mark karein:

| Field | Abhi ki value | Sahi? / nayi value |
|---|---|---|
| Mobile | +91 86048 32357 | |
| WhatsApp | 918604832357 | |
| Landline | 0522-4010637, 0522-4071220 | |
| Email | info@pankajent.com | |
| Address | 56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Lucknow 226005 | |
| Landmark | Near Puran Nagar Chauraha | |
| Google Maps link | https://maps.app.goo.gl/R5QhmUrmXgFtfi856 | |
| Facebook / Instagram | facebook.com/pankajent, instagram.com/drpankajsrivastavaentlucknow | |

### F3. Doctors
Admin → **Doctors**. Dr. Pankaj Srivastava ki profile bhari hai, lekin **registration council aur number khali** hain. Dr. Ayush Agrawal **draft** me hain aur public nahi dikhte, kyunki unki details publish nahi mili.

| Field | Dr. Pankaj Srivastava | Dr. Ayush Agrawal | Naya doctor |
|---|---|---|---|
| Registration council (SMC/NMC) | | | |
| Registration number | | | |
| Qualifications | (check karein) | | |
| Designation | (check karein) | | |
| Languages | (check karein) | | |
| Consultation fee (₹, yahan **rupaye** me) | | | |
| Approved photo | | | |
| Online booking lena hai? | | | |

### F4. Insurance, equipment aur content

| Kya | Admin section | Kya chahiye |
|---|---|---|
| Insurer / TPA list | Insurers & TPAs | Likhit confirm list: naam, type, cashless haan/nahi, phir status `published` |
| Ayushman Bharat status | Content | Hospital ka likhit status |
| Equipment | Equipment | Make/model confirm karke **Confirmed by hospital** tick |
| Treatment pages, articles | Treatments / Articles | Clinical reviewer ka naam aur review date |
| Legal pages | — | Privacy, Terms, Cancellation aur Consent abhi **draft** hain. Legal review ke bina production par live na jayein |
| Homepage banners, announcements, gallery | Banners / Announcements / Media | Sirf hospital ki asli aur approved photos |

Poori approval list: [client-requirements-pending.md](client-requirements-pending.md).

### F5. Notification templates (email / SMS / WhatsApp use karna ho to)
Admin → **Notification templates**. Message tabhi jata hai jab template `approved` ho **aur** us channel ki key set ho.

| Template key | Channel | `Provider template id` me kya | ID (bharein) |
|---|---|---|---|
| `appointment_requested` | SMS | MSG91 ka DLT template id | |
| `appointment_requested` | Email | zaroorat nahi, sirf approve karein | — |
| `appointment_confirmed` | SMS | MSG91 DLT template id | |
| `appointment_confirmed` | WhatsApp | Meta approved template **naam** | |
| `appointment_reminder` | WhatsApp | Meta approved template naam | |
| `appointment_cancelled` | SMS | MSG91 DLT template id | |
| `patient_login_otp` | SMS | MSG91 DLT template id (patient portal ke liye zaroori) | |
| `reception_new_request` | Email | zaroorat nahi, sirf approve karein | — |
| `reception_new_enquiry` | Email | zaroorat nahi, sirf approve karein | — |

### F6. Feature flags
Admin → Settings & features. Credentials ke bina `online_payment` aur `whatsapp_automation` on nahi honge.

| Flag | Default | Kab badlein |
|---|---|---|
| `online_booking` | On | F1 bharne se pehle chahein to off rakhein |
| `opd_tokens` | On | Reception token queue use na kare to off |
| `patient_portal` | On | SMS OTP set na ho to portal "available nahi" bolta hai. Chahein to off kar dein |
| `hindi_site` | On | Hindi review pending ho to hospital tay kare |
| `hearing_questionnaire` | On | Clinical review ke hisaab se |
| `hearing_audio_screening` | **Off** | Clinical approval aur calibration ke bina on na karein |
| `testimonials_public` | **Off** | Patient consent aur NMC review ke baad |
| `online_payment` | **Off** | Razorpay keys, webhook aur refund policy approval ke baad |
| `whatsapp_automation` | **Off** | Meta approval, templates aur consent ke baad |
| `assistant_llm` | **Off** | AI key aur privacy framework ke baad |
| `notifications_email` / `notifications_sms` | On | Provider set hone par hi message jata hai |

---

## G. Bahar ke dashboards me bharne wali values

`<SITE_URL>` ki jagah apna address daalein. Webhook URLs ke **aakhir ka `/` zaroori hai**.

| Provider | Field | Value |
|---|---|---|
| Razorpay → Webhooks | URL | `<SITE_URL>/api/webhooks/razorpay/` |
| | Events | `payment.captured`, `payment.failed`, `order.paid`, `refund.*` |
| | Secret | wahi jo `RAZORPAY_WEBHOOK_SECRET` me hai |
| Meta → WhatsApp → Configuration | Callback URL | `<SITE_URL>/api/webhooks/whatsapp/` |
| | Verify token | wahi jo `WHATSAPP_VERIFY_TOKEN` me hai |
| | Subscribe | `messages` |
| Turnstile widget | Hostnames | aapka staging aur production domain |
| Resend | Domain | DNS records verify karein |
| Scheduler (data retention, roz ek baar) | Request | `POST <SITE_URL>/api/internal/retention/` header `Authorization: Bearer <CRON_SECRET>`. Retention days hospital ke approve karne ke **baad** hi lagayein, kyunki ye data **delete** karta hai |
| Google Search Console | Sitemap | `<SITE_URL>/sitemap.xml` (sirf production cut-over ke baad) |

---

## H. Production cut-over se pehle aakhri checklist

- [ ] Staging par `npm run smoke -- <staging-url>` poora pass
- [ ] Staging par ek test booking → admin me confirm → status page par check
- [ ] Production me **dev seed (`seed/dev-seed.sql`) nahi chalaya**
- [ ] F1 schedules, F2 settings aur F3 doctors bhare aur hospital ne verify kiye
- [ ] Legal pages aur medical content approve hue
- [ ] Har staff ka alag account, temporary password badle gaye
- [ ] Database backup tay: `npx wrangler d1 export DB --env production --remote --output backup.sql` (file hospital ki apni secure storage me rakhein, isme patient data hota hai)
- [ ] Purani WordPress website band **nahi** ki (rollback ke liye DNS wapas point kar sakein)
- [ ] Hospital ne cut-over ki likhit approval di
