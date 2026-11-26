# Reference component mapping (IMCH pattern → Pankaj ENT implementation)

| IMCH component | Pankaj ENT component / file | Content source | Notes |
|---|---|---|---|
| Loader (`.pxl-loader`) | `#site-loader` in `app/[lang]/layout.tsx` + `client-effects.tsx` | original logo | CSS-only auto-hide ≤ 1.4 s; removed on hydration; never blocks cached/loaded pages |
| Top bar | `components/site/header.tsx` (top block) | hospital settings | OPD note instead of 24×7; language switch; announcements (CMS) |
| Header card + nav + phone pill + Appointment pill | `header.tsx` | `lib/nav.ts` | mega-menu for Specialities (grouped), dropdowns for others, keyboard accessible |
| Sticky navy header | `header.tsx` (fixed bar, `inert` when hidden) | — | appears after 240 px scroll |
| Mobile bottom tab bar | `components/site/mobile-bar.tsx` | — | Home · Call · raised Book · WhatsApp · Map (PDF-A #9) |
| Mobile menu | `header.tsx` drawer | `lib/nav.ts` | focus trap, Esc, nested accordions (44 px targets) |
| Hero slide + split buttons | `components/features/hero-slider.tsx` (Embla) | `homepage_banners` (CMS) | autoplay + pause, swipe, arrows, dots, reduced-motion stop, real photos |
| Teal tag, avatar strip | hero chip + doctor credential strip | banner eyebrow; doctor record | no patient counts |
| About card with stat tile | `app/[lang]/page.tsx` §06 | hospital photo + director data | tile shows qualification instead of years/patients |
| Department icon-disc grid | home §07 grid + `speciality-explorer.tsx` | `specialities`, `treatments` | tabs (4 specialities) → 14 service rows with links |
| "Advanced medical care" lavender panel | home §05 highlights | verified highlights | 6 tiles (no 24×7 claim) |
| Orbit "Why choose" | home "Why Pankaj ENT" | documented facilities | animated orbit (`animate-orbit`) |
| Care-process steps | home process section | PDF-B workflow | request → confirm → consult → follow-up |
| Gallery grid + Load more | `features/gallery.tsx` | `media_assets` | category tabs, lightbox (focus moves in, Esc closes, focus restored), video items |
| Mission/Vision/Values tabs | `features/mission-tabs.tsx` | about-us text | 3 tabs (Mission/Approach/Values) |
| Doctors cards | home §10 + `/doctors` | `doctors`, `doctor_schedules` | single-doctor showcase + OPD table |
| Testimonial slider | home §16 (hidden unless flag + consented rows) | `testimonials` | off by default |
| Footer | `components/site/footer.tsx` | settings | adds policies, specialities, WhatsApp |
| Inner-page banner + breadcrumb pill | `components/site/blocks.tsx` (`PageBanner`) | per page | real photograph panel, teal breadcrumb pill |
| Floating WhatsApp + booking buttons | `features/assistant.tsx` | settings | WhatsApp (desktop) + information-assistant toggle; moved clear of the mobile bar |
| Contact form (CF7) | `features/enquiry-form.tsx` | — | consent, honeypot/Turnstile, rate limit |
| Doctor detail / FAQ pages | `/doctors/[slug]`, `/faqs` | CMS | accordions, structured data |
| 404 page | `[lang]/not-found.tsx` | — | bilingual, links to key pages |

Pankaj-ENT-only components with no IMCH equivalent: symptom finder, anatomy explorer, hearing questionnaire, booking flow, status lookup, OPD board, information assistant, insurance directory, equipment detail cards, treatment page template.
