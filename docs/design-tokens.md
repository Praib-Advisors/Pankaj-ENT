# Design tokens

Values marked **[computed]** were read from IMCH's live DOM with `getComputedStyle` (Chromium, 1440 px). Values marked **[screenshot]** are measured from rendered screenshots because Elementor did not expose them. Implementation: `src/app/globals.css` (`@theme` block). Hex conversions are exact from the `rgb()` readings.

## Colour
| Token | Hex | Source reading | Used for |
|---|---|---|---|
| `--color-navy` | `#192273` | rgb(25,34,115) — 215 uses, header/top bar/footer/outline buttons/link text **[computed]** | sticky header, top bar, footer, outline button border/text, mission panel |
| `--color-hero` | `#1f2f8c` | rgb(31,47,140) — H1 **[computed]** | hero H1 |
| `--color-blue-1` → `--color-blue-2` | `#3441b8` → `#475ecd` | `linear-gradient(90deg, rgb(52,65,184), rgb(71,94,205))` — primary button **[computed]** | primary buttons, phone pill |
| `--color-blue-soft` | `#618afb` | rgb(97,138,251) **[computed]** | "why choose" icon discs |
| `--color-teal` | `#1accbf` | rgb(26,204,191) — active nav, arrows, ticks, loader **[computed]** | accents, arrow tiles, step icons, ticks |
| `--color-teal-deep` | `#0f6e63` | rgb(15,110,99) — "Load more" **[computed]** | gallery button, breadcrumb pill, footer CTA |
| `--color-teal-strong` | `#0f8f86` | darker teal chosen so teal **text** on white/lavender meets 4.5:1 | small teal text/labels |
| `--color-page` | `#f3f3ff` | body background rgb(243,243,255) **[computed]** | page background |
| `--color-lavender` / `-2` | `#e4e7f9` / `#d3ddff` | rgb(228,231,249), rgb(211,221,255) **[computed]** | panels, borders, hovers |
| `--color-ink` | `#1a1a1a` | rgb(26,26,26) **[computed]** | headings |
| `--color-body` | `#5f5f66` | IMCH body is `#6e6e6e` **[computed]**; darkened ≈ 8 % to reach AA (4.9:1) on `#f3f3ff` | body copy |
| `--color-muted` | `#7a8899` | rgb(122,136,153) **[computed]** | captions (large/non-essential only) |
| `--color-star` | `#fec42d` | rgb(254,196,45) **[computed]** | *(not used — no ratings)* |
| `--color-alert` | `#d71215` | rgb(215,18,21) — red "+" **[computed]** | emergency notice, destructive actions |
| `--color-whatsapp` | `#25d366` | brand green | WhatsApp |
| Pastel discs | `#dfe7ff #d8f5f2 #fde7ef #ece4fb #fff1db #e3f2fd` | from the department-grid icon tints **[screenshot]** | service icon discs |

## Typography
| Role | Value | Source |
|---|---|---|
| Family (Latin) | **Poppins** (400/500/600/700/800), body fallback system-ui | body `font-family: Poppins` **[computed]** (IMCH also loads *Teachers* and *Wix Madefor Text* for small elements — not adopted) |
| Family (Devanagari) | **Noto Sans Devanagari** | required for Hindi; same weight steps |
| Body | 15 px / 25 px line-height, weight 400, colour `#6e6e6e` | **[computed]**. This build uses **16 px / 1.66** (PDF-A: body ≥ 16 px) |
| H1 (hero) | 70 px / lh 80 px, **800**, capitalize, `#1f2f8c` | **[computed]** → `clamp(2.1rem, 1.1rem + 4.4vw, 4.4rem)` (70.4 px at ≥ 1440) |
| H2 (section) | 45 px / lh 52 px, **400**, capitalize, `#000` | **[computed]** → `clamp(1.75rem, 1.2rem + 2.2vw, 2.8rem)` (≈ 45 px at 1440) |
| H3 (feature) | 25 px / lh 36 px, 600 | **[computed]** |
| H4 (names) | 18 px, 700 | **[computed]** |
| H5 (steps) | 20 px / lh 30 px, 400 | **[computed]** |
| Hero paragraph | 20 px / lh 30 px, `#222` on `rgba(255,255,255,.72)` band | **[computed]** |
| Nav | 15 px, 600, UPPERCASE, `transition .3s ease-in-out` | **[computed]** → 13.5 px at ≤ 1536 px so 8 items fit |
| Eyebrow | ≈ 20 px, 400/500, navy | **[screenshot]** |
| Button label | 15 px, 500 | **[computed]** |

## Shape, spacing, elevation
| Token | Value | Source |
|---|---|---|
| Pill radius | 27 px (nav pill), 27.5 px (appointment pill), 55 px (round "+") | **[computed]** |
| Small button radius | 10 px (red CTA), 4 px (arrow-tile inner corners) | **[computed]/[screenshot]** |
| Card radius | 10 px (images 10 px; gallery ≈ 12) | **[computed]** |
| Panel radius | ≈ 16–20 px (header card, hero, tinted panels); sticky header bottom ≈ 30 px | **[screenshot]** |
| Page inset | 15 px each side for header, top bar, hero & panels at 1440 | **[screenshot]** |
| Content container | ≈ 1290–1310 px (about card x = 65 → 1375) | **[screenshot]** → `max-width: 1290px; padding-inline: 16/24px` |
| Header heights | top bar 42, header card ≈ 103, sticky 84, buttons 55–57 | **[computed]/[screenshot]** |
| Primary button | height 56, padding `5px 29px 5px 5px` (phone pill) / `0 20px 0 10px` (outline) | **[computed]** |
| Section rhythm | ≈ 96–130 px between sections at 1440 | **[screenshot]** → `mt-24 md:mt-32` |
| Shadow (card) | very soft navy-tinted, `0 10px 30px -12px rgb(25 34 115 / .18)` | approximated **[screenshot]** |
| Loader | white overlay; 3 teal bounce dots; ease `cubic-bezier(.645,.045,.355,1)` over .6 s | **[computed]** |
| Motion | fade-up 0.8 s `cubic-bezier(.2,.7,.2,1)`; orbit 40 s linear; reduced-motion disables all | WOW defaults + accessibility |

## Breakpoints used
`sm 640 · md 768 · lg 1024 · xl 1280 (desktop nav) · 2xl 1536`. Verified widths: 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920.
