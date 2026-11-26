# Reference UI audit — imchpatna.com (visual design reference only)

**Role of this document.** IMCH Patna is used **only** for visual language, layout patterns and interaction ideas. No IMCH text, medical content, photographs, logos, department list or theme code was copied; Pankaj ENT content/branding is used throughout. The IMCH site is a WordPress/Elementor build on the commercial **"Mediverse"** theme (Case-Themes `pxl-*` classes); this project re-implements the *look* independently in Tailwind/React.

**Method.** Real Chromium (Playwright) at 1440×900, 768×1024 and 390×844; the site shows a ~5 s "Checking your browser" interstitial that was waited out; viewport-by-viewport screenshots (`research/imch/home-*-s00…s13.png`, plus Our-Doctors, Gallery, Contact, FAQ, Doctor-Detail pages) and **computed styles** from the live DOM (`research/imch/computed-styles*.json`). Where Elementor containers did not expose a computed value (section padding) the measure is taken from the screenshots and is marked *(≈ from screenshot)*.

## 1. Page anatomy (homepage, top → bottom)
1. **Loader** — full-screen white (`.pxl-loader`, `transition: .6s cubic-bezier(.645,.045,.355,1)`), centred three-dot "bounce" spinner in teal `#1accbf`; hidden once loaded (`.is-loaded`).
2. **Top bar** — navy rounded bar inset 15 px, height ≈ 42 px: "Working Hour: 24 Hours / 7 Days a Week | Email: hello@imchpatna.com", social icons (teal) right.
3. **Header card** — white card, radius ≈ 16 px, height ≈ 103 px: logo left, uppercase nav (HOME · DEPARTMENTS · ABOUT US · GALLERY · CONTACT), then a **gradient-blue phone pill with white circular icon** and an **outlined "Appointment →" pill**.
4. **Sticky header** (`is-sticky pxl-header-show`, 84 px): after scrolling, the header becomes a **navy bar with rounded bottom corners (≈ 30 px)**, logo on a white tile, white uppercase nav, white "Appointment →" pill and a **red circular "+" button** (`#d71215`, 55 px).
5. **Hero** — rounded (≈ 20 px) full-width photo panel; left white-to-transparent wash; teal gradient tag ("IMCH Hospital — Trusted Since 1995"); H1 70 px / 800 navy `#1f2f8c`; paragraph 20 px on translucent white line-bands; two **split buttons** (blue gradient label + separate teal arrow tile; outline variant); avatar stack + stars ("Trusted by 1000+ patients"); floating WhatsApp (green) and booking (teal, pulsing ring) buttons bottom-left.
6. **About** — white card: large doctor portrait left with **teal gradient stat tile ("11+ years")** overlapping bottom-right; right: small eyebrow, H2 45 px/400, grey paragraph, 2×2 teal-tick list, split button.
7. **Departments grid** — centred heading + intro; 5-column grid of **pastel circular icon discs (≈ 68 px) with captions**.
8. **"Advanced Medical Care & Emergency Services" panel** — lavender `#e4e7f9` rounded panel with molecule line-art; heading left; 2×4 white rows (teal icon, label, arrow).
9. **"Why thousands of patients trust IMCH"** — centred heading; 3-column layout around a **rotating concentric orbit graphic** (navy dots, gradient ring, caduceus medallion) with 3 + 3 icon-disc feature blocks (blue-soft `#618afb` discs with halo).
10. **Care process** — 4 steps: teal rounded-square icon tiles (≈ 85 px) joined by dashed lines; "Step n" caption; titles 20 px/400.
11. **Gallery** — "IMCH Hospital Gallery" eyebrow + H2, 4-column grid of rounded photos (radius ≈ 12) with soft shadow, green "LOAD MORE" pill (`#0f6e63`).
12. **Mission / Vision / Values** — deep-navy panel (`#192273`) with wave line-art; three **equal tab buttons** (active = teal fill); text left (19–21 px, white), photo right.
13. **Doctors** — "Meet our doctors" dark section with doctor cards (name 18 px/700 white).
14. **Testimonials** — heading with teal highlighted word, arrows (white squares), white quote card with 5 gold stars, avatar, quote glyph.
15. **Footer** — navy, wave art; logo tile, social circles, "Our Services" (green BOOK APPOINTMENT button), "Useful Link", "Contact Us" with outline icons; bottom bar with legal links.
16. **Mobile** — header with logo + hamburger; hero stacks (image darkened, text white); **fixed bottom tab bar** (Home · About · **raised round "Appointment" button** · Location · Call).

## 2. Interaction & motion language
* Scroll reveal: WOW/animate.css `fadeInUp` (titles, blocks), `fadeInRight`/`fadeInLeft` (buttons, orbit columns), `PXLZoom`, `skewIn` (images), counters (`flashstyle1`).
* Hover: nav colour transition `0.3s ease-in-out`; split-button arrow tile slides; cards lift.
* Sliders: Swiper 8/11; tabs "slide" effect; orbit rotates continuously; pulsing ring on floating booking button.
* Libraries seen: jQuery, GSAP, Swiper, Isotope, jarallax, Elementor e-gallery, magnific-popup, waypoints.

## 3. Differences deliberately made for Pankaj ENT
| IMCH pattern | Pankaj ENT adaptation | Why |
|---|---|---|
| "Trusted by 1000+ patients", stars, "11+ years" stat tiles | Credential strip with the doctor's real qualification (M.S. (ENT)); stat tile shows qualification/year | PDF-A #4, NMC: no counters/ratings |
| 24 Hours / 7 Days bar | "OPD timings: please call to confirm" + "Emergency: call 112" | 24×7 not approved |
| 20+ generic hospital departments | 4 ENT specialities → 14 services/clinics/diagnostics (explorer + disc grid) | ENT-only hospital |
| Testimonial carousel | consent-gated module, off by default | NMC testimonial rules |
| Orbit "Why choose" graphic | kept, populated with documented facilities only | factual |
| Red "+" sticky button | kept (as Call button in teal in sticky bar) — emergency red reserved for the 112 notice | avoid implying emergency service |
| Three-tab Mission/Vision/Values | Mission / Approach / Values (hospital-sourced text); Vision shown as "requested from hospital" on About | no invented vision statement |
