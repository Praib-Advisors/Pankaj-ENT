# Site map

English URLs are unprefixed; every public page also exists under `/hi/`. ✅ = implemented and returns 200 (smoke-tested); 🔒 = noindex/private; ⚙ = disabled/gated until configuration.

## Public
```
/                                   ✅ Home (19 sections)
├─ /about-us/                       ✅ About the hospital · journey · director · mission/approach/values · accreditation · why choose
├─ /specialities/                   ✅ 4 specialities → all services (+ symptom finder)
│   ├─ /specialities/{ear-hearing-balance,nose-sinus,throat-voice-speech,head-neck}/  ✅ department hubs (Ear / Nose / Throat Care, Head & Neck Surgery) with FAQ digest
│   ├─ /ear-surgery-in-lucknow/                    ✅ (preserved URL)
│   ├─ /audiometry-in-lucknow/                     ✅ (preserved URL)
│   ├─ /cochlear-implant-surgery-in-lucknow/       ✅ (preserved URL)
│   ├─ /hearing-aids/                              ✅ new
│   ├─ /vertigo-clinic/                            ✅ new
│   ├─ /nose-surgery-in-lucknow/                   ✅ (preserved URL)
│   ├─ /allergy-clinic/                            ✅ new
│   ├─ /endoscopy/                                 ✅ new (also under Diagnostics)
│   ├─ /throat-surgery-in-lucknow/                 ✅ (preserved URL)
│   ├─ /laser-surgery-in-lucknow/                  ✅ (preserved URL)
│   ├─ /voice-clinic/                              ✅ new
│   ├─ /speech-therapy/                            ✅ new
│   ├─ /neck-cancer-surgery-in-lucknow/            ✅ (preserved URL; shown as Head & Neck)
│   ├─ /sialendoscopy-in-lucknow/                  ✅ (preserved URL)
│   ├─ /sinus-surgery-in-lucknow/                  ✅ new
│   ├─ /rhinoplasty-in-lucknow/                    ✅ new
│   ├─ /snoring-sleep-apnea-treatment-in-lucknow/  ✅ new
│   └─ /paediatric-ent-in-lucknow/                 ✅ new
├─ /doctors/                        ✅ listing + OPD timetable
│   └─ /doctors/dr-pankaj-srivastava/              ✅ profile (Physician schema)
├─ /facilities-diagnostics/         ✅ (was /case-details/) facilities + per-equipment detail (#equipment, #<slug>)
├─ /ent-diagnostic-services/        ✅ test list · diagnostic facilities · FAQ digest
├─ /patient-testimonials/          ✅
├─ /book-appointment/               ✅ 5-step booking flow
├─ /appointment-status/             🔒 ✅ lookup · cancel · reschedule · pay (⚙)
├─ /opd-queue/                      🔒 ✅ token board
├─ /insurance-tpa/                  ✅ cashless guide · checklist · directory · enquiry
├─ /ayushman-bharat/                ✅ guidance + enquiry
├─ /patient-information/            ✅ visit guide · emergency · ambulance · pharmacy · FAQs
├─ /gallery/                        ✅ categories · lightbox · videos
├─ /health-education/               ✅ articles
│   └─ /health-education/<slug>/                   ✅ (2 published patient guides; 4 drafts)
├─ /faqs/                           ✅ categorised (+ treatment FAQs)
├─ /symptom-guide/                  ✅ navigation aid
├─ /ent-anatomy/                    ✅ SVG explorer + text version
├─ /hearing-check/                  ✅ questionnaire (audio screening ⚙ off)
├─ /contact-us/                     ✅ details · map · enquiry form
├─ /privacy-policy/ /terms/ /cancellation-policy/ /patient-consent/ /medical-disclaimer/   ✅ drafts pending approval (noindex)
├─ /sitemap/                        ✅ human-readable sitemap
├─ /portal/                         🔒 ✅ patient portal (OTP ⚙ needs SMS provider)
├─ /offline/                        ✅ PWA offline fallback
├─ /sitemap.xml  /robots.txt  /manifest.webmanifest  /sw.js             ✅
└─ Legacy redirects: /case-details/ /blog/ /tympanoplasty-in-lucknow/ /thyroidectomy-in-lucknow/ /can-ear-wax-cause-pain/ /is-sinus-curable-without-surgery/ /category/* /author/*
```

## Admin 🔒 (`/admin/…`)
`/admin/login/` · `/admin/` (dashboard) · `/admin/appointments/` (+ `/[id]/`, `/export`) · `/admin/patients/` · `/admin/r/<resource>/` (+ `/new/`, `/[id]/`) for: banners, specialities, treatments, articles, faqs, announcements, facilities, equipment, insurance, testimonials, seo, redirects, templates, enquiries, doctors, schedules, exceptions · `/admin/media/` · `/admin/notifications/` · `/admin/payments/` · `/admin/users/` · `/admin/audit/` · `/admin/settings/` · `/admin/account/` · `/admin/forbidden/`

## API (see api-documentation.md)
`/api/public/{availability,appointments,appointments/lookup,appointments/cancel,appointments/reschedule,enquiries,opd-queue}/` · `/api/assistant/` · `/api/portal/otp/{request,verify}/` · `/api/payments/{order,verify}/` · `/api/webhooks/{razorpay,whatsapp}/` · `/api/internal/retention/`
