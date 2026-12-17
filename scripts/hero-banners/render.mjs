// Renders the home-hero banner artwork: slide 1 (hospital building) in four variants, and slide 2 (team) on phones:
//   desktop-en / desktop-hi (1920×800)  — light-blue panel with the hospital name, headline and buttons on the left,
//                                         the hospital building on the right behind a curved edge
//   mobile-en / mobile-hi  (1086×1448)  — text panel on top, wave, the building below
// The building photograph (building.webp, supplied by the hospital) is always shown whole: it is scaled to fit and the
// curved edge stops short of the building. The English name pill is the designer's own lettering (title-en.png); the
// headline is the client-approved heading (Dec 2026), set in Poppins (English) and Noto Sans Devanagari (Hindi). The rendered positions of the two buttons are
// measured and written to src/content/hero-banners.json, so the clickable links sit exactly over the painted buttons.
//   node scripts/hero-banners/render.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { chromium } from "@playwright/test";

const HERE = path.resolve("scripts/hero-banners");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "hero-banners-"));
const url = (f) => pathToFileURL(path.join(HERE, f)).href;

const T = {
  en: { book: "Book Appointment", explore: "Explore Specialities", font: "'Poppins'" },
  hi: { pill: "पंकज नाक, कान एवं गला अस्पताल", h1: ["पंकज ईएनटी अस्पताल,", "लखनऊ में", "आपका स्वागत है"], book: "अपॉइंटमेंट बुक करें", explore: "डिपार्टमेंट देखें", font: "'Noto Sans Devanagari','Poppins'" },
};
// Slide 2 (team), phone artwork: drawn with the same template, fonts, heading style and buttons as slide 1.
const TEAM = {
  en: { h: ["Experienced Doctors &amp;", "Dedicated Team"], d: "Committed to compassionate ENT care with expertise, trust and personalised treatment.", book: "Book Appointment", explore: "Explore Specialities", font: T.en.font },
  hi: { h: ["अनुभवी डॉक्टर और", "समर्पित मेडिकल टीम"], d: "अनुभव, भरोसे और हर मरीज़ पर ध्यान के साथ कान, नाक और गले की देखभाल।", book: "अपॉइंटमेंट बुक करें", explore: "हमारी टीम से मिलें", font: T.hi.font },
};
const EN_TITLE = "Pankaj Ear, Nose &amp; Throat Hospital";
const EN_H1 = ["Welcome to", "Pankaj ENT Hospital,", "Lucknow"];

// Desktop: the 4:3 photograph at full banner height takes the right 1067px; the panel and its text use the rest.
const PHOTO_W = 1067, MID = 406;
// Mobile canvas matches the phone artwork of the second slide; the photograph spans the full width.
const MW = 1086, MH = 1448, PH = 815, WAVE = 130;

const ARROW = `<svg viewBox="0 0 48 24" width="50" height="26"><path d="M2 12h40M32 3l10 9-10 9" fill="none" stroke="#0b1530" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@500;600;700&family=Poppins:wght@500;600;700&display=block">`;
const BASE_CSS = `*{box-sizing:border-box;margin:0}body{overflow:hidden;-webkit-font-smoothing:antialiased;position:relative}
.pill{display:flex;align-items:center;justify-content:center;white-space:nowrap;color:#fff;border-radius:999px;border:3px solid #eafaf5;
 background:linear-gradient(180deg,#63b7a3 0%,#3f9784 48%,#2a6f62 100%);box-shadow:0 12px 20px -6px rgba(16,64,58,.45),inset 0 1px 0 rgba(255,255,255,.35)}
.h{color:#1b2a97;font-weight:700;line-height:1.16}
.rule{height:3px;background:#2f8f8a;border-radius:2px}
.btns{display:flex;flex-direction:column}
.btn{display:flex;align-items:center;gap:10px}
.lbl{display:flex;align-items:center;justify-content:center;white-space:nowrap;border-radius:999px;font-weight:600;letter-spacing:.01em;border:2px solid #1d2c8f}
.solid .lbl{background:linear-gradient(180deg,#2a3cb8 0%,#1a2690 55%,#121c74 100%);color:#fff;border-color:#1d2c8f;box-shadow:0 12px 22px -8px rgba(14,23,106,.7),inset 0 2px 0 rgba(255,255,255,.22)}
.outline .lbl{color:#1a2890;background:#fff;box-shadow:0 10px 20px -10px rgba(14,23,106,.55)}
.arr{display:grid;place-items:center;border-radius:999px;background:linear-gradient(180deg,#45e0c4,#22c3a6);border:2px solid #17a88f;box-shadow:0 10px 18px -8px rgba(10,110,95,.65)}`;

const buttons = (t) => `<div class="btns"><a class="btn solid" id="b1"><span class="lbl">${t.book}</span><span class="arr">${ARROW}</span></a>
<a class="btn outline" id="b2"><span class="lbl">${t.explore}</span><span class="arr">${ARROW}</span></a></div>`;

// The curved edge between panel and photograph. It starts wider over the open sky and tightens towards the ground,
// where the building reaches the edge of the photograph.
const EDGE = "M0 0H912C884 100 860 190 857 320C854 480 855 660 855 800H0Z";
const LINE = "M912 0C884 100 860 190 857 320C854 480 855 660 855 800";

function desktopHtml(t, hi) {
  const title = hi ? `<div class="pill" style="height:112px;padding:0 40px;font-size:47px;font-weight:700">${t.pill}</div>`
    : `<img src="${url("title-en.png")}" alt="${EN_TITLE}" style="width:736px;filter:drop-shadow(0 10px 10px rgba(16,64,58,.32))">`;
  const lines = hi ? t.h1 : EN_H1;
  const headline = `<div style="text-align:center"><div class="h" style="font-size:66px;line-height:1.17">${lines.join("<br>")}</div><div class="rule" style="width:180px;margin:16px auto 0"></div></div>`;
  const at = (top) => `position:absolute;left:${MID}px;top:${top}px;transform:translateX(-50%);white-space:nowrap`;
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body{width:1920px;height:800px;font-family:${t.font},sans-serif}
.lbl{height:58px;padding:${hi ? "5px 28px 0" : "0 28px"};min-width:${hi ? 330 : 350}px;font-size:28px}
.btns{gap:16px}.arr{width:84px;height:58px}.arr svg{width:42px;height:22px}
</style></head><body>
<img src="${url("building.webp")}" style="position:absolute;right:0;top:0;width:${PHOTO_W}px;height:800px">
<svg width="1920" height="800" style="position:absolute;inset:0">
 <defs>
  <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0f6fb"/><stop offset=".55" stop-color="#e9f1fb"/><stop offset="1" stop-color="#e7eefd"/></linearGradient>
  <linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a9ae8"/><stop offset=".6" stop-color="#5ab4f5"/><stop offset="1" stop-color="#1f93e8"/></linearGradient>
  <clipPath id="in"><path d="${EDGE}"/></clipPath>
 </defs>
 <path d="${EDGE}" fill="url(#panel)"/>
 <g clip-path="url(#in)">
  <circle cx="0" cy="42" r="114" fill="#d0e7f8"/><circle cx="112" cy="-72" r="182" fill="#a5d7f8"/>
  <circle cx="-10" cy="786" r="98" fill="#d0e7f8"/><circle cx="96" cy="882" r="124" fill="#a5d7f8"/><ellipse cx="708" cy="880" rx="168" ry="146" fill="#a5d7f8"/>
  <path d="${LINE}" fill="none" stroke="#c9e5fa" stroke-width="86"/>
  <path d="${LINE}" fill="none" stroke="url(#band)" stroke-width="40"/>
 </g>
 <g fill="#b9dbf8"><rect x="737" y="30" width="28" height="100" rx="4"/><rect x="701" y="66" width="100" height="28" rx="4"/></g>
</svg>
<div style="${at(118)}">${title}</div>
<div style="${at(262)}">${headline}</div>
<div style="${at(548)}">${buttons(t)}</div></body></html>`;
}

function mobileHtml(t, hi, team = null) {
  const title = hi ? `<div class="pill" style="height:80px;padding:0 32px;font-size:40px;font-weight:700">${t.pill}</div>`
    : `<div class="pill" style="height:80px;padding:0 32px;font-size:38px;font-weight:600">${EN_TITLE}</div>`;
  const h1 = ((hi ? t.h1 : EN_H1) ?? []).join("<br>");
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body{width:${MW}px;height:${MH}px;background:linear-gradient(180deg,#f2f7ff 0%,#e8f0fd 30%,#dfeafb 100%);font-family:${t.font},sans-serif}
.c{position:absolute;border-radius:50%;background:#cfe3fb}
.plus{position:absolute;right:92px;top:22px;width:90px;height:90px;opacity:.9}
.plus:before,.plus:after{content:"";position:absolute;background:#bcd8f6;border-radius:4px}
.plus:before{left:30px;top:0;width:30px;height:90px}.plus:after{left:0;top:30px;width:90px;height:30px}
.wave{position:absolute;left:0;top:${MH - PH - 40}px;width:${MW}px;height:${WAVE}px}
.col{position:absolute;left:0;right:0;top:44px;display:flex;flex-direction:column;align-items:center;text-align:center}
.pill{position:relative}
.h{position:relative;margin-top:24px;font-size:62px;line-height:1.14}
.rule{position:relative;margin-top:16px;width:200px}
.btns{position:relative;margin-top:22px;gap:16px;align-items:center}
/* Mobile: each button is one wide pill with the arrow circle inside (bigger tap target, cleaner on phones). */
.btn{width:700px;height:82px;border-radius:999px;justify-content:space-between;padding:0 12px 0 40px;gap:0}
.solid{background:linear-gradient(180deg,#2a3cb8 0%,#1a2690 55%,#121c74 100%);border:2px solid #1d2c8f;box-shadow:0 14px 26px -10px rgba(14,23,106,.75),inset 0 2px 0 rgba(255,255,255,.22)}
.outline{background:#fff;border:2px solid #1d2c8f;box-shadow:0 12px 24px -12px rgba(14,23,106,.6)}
.btn .lbl{background:none;border:0 !important;box-shadow:none;flex:1;font-size:${hi ? 34 : 36}px;padding-top:${hi ? 5 : 0}px}
.solid .lbl{color:#fff}.outline .lbl{color:#1a2890}
.arr{width:62px;height:62px;flex:none}.arr svg{width:40px;height:21px}
.d{position:relative;margin-top:18px;max-width:900px;text-wrap:balance;color:#3b4763;font-size:${hi ? 31 : 30}px;font-weight:500;line-height:1.45}
</style></head><body>
<div class="c" style="left:-120px;top:-150px;width:420px;height:300px"></div>
<div class="c" style="left:-140px;top:360px;width:300px;height:200px;opacity:.8"></div>
<div class="plus"></div>
<img src="${url(team ? "team.webp" : "building.webp")}" style="position:absolute;left:0;bottom:0;width:${MW}px;height:${PH}px;object-fit:cover;object-position:50% 30%">
<svg class="wave" viewBox="0 0 1086 130" preserveAspectRatio="none">
  <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7effd"/><stop offset="1" stop-color="#e0eafb"/></linearGradient></defs>
  <path d="M0 0H1086V14C1000 24 900 54 780 80C640 108 470 114 320 90C200 70 100 54 0 50Z" fill="url(#w)"/>
  <path d="M1086 14C1000 24 900 54 780 80C640 108 470 114 320 90C200 70 100 54 0 50" fill="none" stroke="#4f9cf0" stroke-width="11"/>
</svg>
${team ? `<div class="col" style="top:0;height:${MH - PH - 40}px;justify-content:center"><div class="h" style="margin-top:0;font-size:58px">${team.h.join("<br>")}</div><div class="rule"></div><p class="d">${team.d}</p>${buttons(t)}</div>`
  : `<div class="col">${title}<div class="h">${h1}</div><div class="rule"></div>${buttons(t)}</div>`}</body></html>`;
}

// Slide 1 files are banner-hero-<variant>; the team slide keeps its existing names banner-team-mobile-<lang>.
const fileName = (name) => (name.startsWith("team-") ? `banner-${name}` : `banner-hero-${name}`);
const browser = await chromium.launch();
const results = {};
async function render(name, html, w, h) {
  const file = path.join(TMP, `${name}.html`);
  fs.writeFileSync(file, html);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(file).href, { waitUntil: "networkidle" });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  const boxes = await page.evaluate(([W, H]) => ["b1", "b2"].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); const f = (v, d) => Math.round((v / d) * 1000) / 1000; return [f(r.left - 4, W), f(r.top - 4, H), f(r.width + 8, W), f(r.height + 8, H)]; }), [w, h]);
  // Exact boxes of the painted teal arrow pills, so the site can lay an animated arrow over them.
  const arrows = await page.evaluate(([W, H]) => ["b1", "b2"].map((id) => { const r = document.querySelector(`#${id} .arr`).getBoundingClientRect(); const f = (v, d) => Math.round((v / d) * 10000) / 10000; return [f(r.left, W), f(r.top, H), f(r.width, W), f(r.height, H)]; }), [w, h]);
  const png = path.join(TMP, `${name}.png`);
  await page.screenshot({ path: png });
  await page.close();
  results[name] = { width: w, height: h, src: `/media/${fileName(name)}.webp`, boxes, arrows };
  return png;
}
const outputs = {
  "desktop-en": await render("desktop-en", desktopHtml(T.en, false), 1920, 800),
  "desktop-hi": await render("desktop-hi", desktopHtml(T.hi, true), 1920, 800),
  "mobile-en": await render("mobile-en", mobileHtml(T.en, false), MW, MH),
  "mobile-hi": await render("mobile-hi", mobileHtml(T.hi, true), MW, MH),
  "team-mobile-en": await render("team-mobile-en", mobileHtml(TEAM.en, false, TEAM.en), MW, MH),
  "team-mobile-hi": await render("team-mobile-hi", mobileHtml(TEAM.hi, true, TEAM.hi), MW, MH),
};
await browser.close();

for (const [name, png] of Object.entries(outputs)) {
  const meta = await sharp(png).metadata();
  for (const w of [480, 828, 1200, 1920]) {
    await sharp(png).resize({ width: Math.min(w, meta.width), kernel: "lanczos3" }).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(path.resolve(`public/media/w${w}/${fileName(name)}.webp`));
  }
  if (process.env.HERO_PREVIEW_DIR) fs.copyFileSync(png, path.join(process.env.HERO_PREVIEW_DIR, `${fileName(name)}.png`));
  console.log(name, `${meta.width}×${meta.height}`, JSON.stringify(results[name].boxes));
}
fs.writeFileSync(path.resolve("src/content/hero-banners.json"), JSON.stringify(results, null, 2) + "\n");
console.log("wrote src/content/hero-banners.json");
