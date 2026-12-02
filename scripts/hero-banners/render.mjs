// Renders the home-hero banner artwork variants in the same design as the supplied English desktop banner:
//   desktop-hi  (1920×800)  — the English artwork with its text removed (clean-plate.mjs), re-lettered in Hindi
//   mobile-en / mobile-hi (1086×1448) — portrait layout: text panel on top, wave, the banner's building photo below
//   (photo tall enough that the whole building, top floors included, shows below the wave)
// The building photograph is taken from the supplied banner (correct signage). Text is set in Poppins / Noto Sans
// Devanagari. For every variant the rendered positions of the two buttons are measured and written to
// src/content/hero-banners.json, so the clickable links on the site sit exactly over the painted buttons.
//   node scripts/hero-banners/render.mjs <english-desktop-banner>
//   node scripts/hero-banners/render.mjs public/media/w1920/banner-hero-desktop-en.webp --mobile-only
//     re-renders only the two mobile banners (the photo side of the rendered desktop banner is untouched artwork)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { chromium } from "@playwright/test";

const SRC = process.argv[2];
if (!SRC || !fs.existsSync(SRC)) { console.error("Usage: node scripts/hero-banners/render.mjs <english-desktop-banner> [--mobile-only]"); process.exit(1); }
const MOBILE_ONLY = process.argv.includes("--mobile-only");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "hero-banners-"));
// Hindi: all English text removed. English: only the buttons and director line removed (designer's pill and headline kept).
// The director line is not re-drawn (removed at the hospital's request, Dec 2026).
const plate = path.join(TMP, "plate.png");
const plateBtn = path.join(TMP, "plate-buttons.png");
if (!MOBILE_ONLY) {
  execFileSync(process.execPath, [path.resolve("scripts/hero-banners/clean-plate.mjs"), SRC, plate, "full"], { stdio: "inherit" });
  execFileSync(process.execPath, [path.resolve("scripts/hero-banners/clean-plate.mjs"), SRC, plateBtn, "buttons"], { stdio: "inherit" });
}
// Building photograph for the portrait layout: the photo side of the desktop banner (right of the wave).
const photo = path.join(TMP, "photo.png");
await sharp(SRC).extract({ left: 1066, top: 0, width: 854, height: 800 }).png().toFile(photo);
const url = (f) => "file:///" + f.replace(/\\/g, "/");

const T = {
  en: { pill: "Pankaj Ear, Nose &amp; Throat Hospital", h1: ["Dedicated ENT Hospital", "in Alambagh, Lucknow"], book: "Book Appointment", explore: "Explore Specialities", dr: "Dr. Pankaj Srivastava", quals: "M.B.B.S., M.S. (ENT) · Director", font: "'Poppins'" },
  hi: { pill: "पंकज नाक, कान एवं गला अस्पताल", h1: ["आलमबाग, लखनऊ में", "समर्पित ईएनटी अस्पताल"], book: "अपॉइंटमेंट बुक करें", explore: "विभाग देखें", dr: "डॉ. पंकज श्रीवास्तव", quals: "M.B.B.S., M.S. (ENT) · निदेशक", font: "'Noto Sans Devanagari','Poppins'" },
};
// Mobile canvas and photo heights (px). 1086×1448 matches the supplied phone artwork of the second (team) slide, so
// both slides are the same height; the copy is compact so the photo still shows the whole building below the wave.
const MH = 1448, PH = 960, WAVE = 130;
const ARROW = `<svg viewBox="0 0 48 24" width="50" height="26"><path d="M2 12h40M32 3l10 9-10 9" fill="none" stroke="#0b1530" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@500;600;700&family=Poppins:wght@500;600;700&display=block">`;
const BASE_CSS = `*{box-sizing:border-box;margin:0}body{overflow:hidden;-webkit-font-smoothing:antialiased}
.pill{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;color:#fff;border-radius:999px;border:3px solid #eafaf5;
 background:linear-gradient(180deg,#63b7a3 0%,#3f9784 48%,#2a6f62 100%);box-shadow:0 12px 20px -6px rgba(16,64,58,.45),inset 0 1px 0 rgba(255,255,255,.35)}
.h{position:absolute;color:#1b2a97;font-weight:700;line-height:1.16}
.rule{position:absolute;height:3px;background:#2f8f8a;border-radius:2px}
.btns{position:absolute;display:flex}
.btn{display:flex;align-items:center;gap:10px}
.lbl{display:flex;align-items:center;white-space:nowrap;border-radius:999px}
.lbl{justify-content:center;font-weight:600;letter-spacing:.005em}
.solid .lbl{background:linear-gradient(180deg,#2a3cb8 0%,#1a2690 55%,#121c74 100%);color:#fff;border:2px solid #0e176a;box-shadow:0 12px 22px -8px rgba(14,23,106,.7),inset 0 2px 0 rgba(255,255,255,.22)}
.outline .lbl{border:3px solid #1d2c8f;color:#1a2890;background:#fff;box-shadow:0 10px 20px -10px rgba(14,23,106,.55)}
.arr{display:grid;place-items:center;border-radius:999px;background:linear-gradient(180deg,#45e0c4,#22c3a6);border:2px solid #17a88f;box-shadow:0 10px 18px -8px rgba(10,110,95,.65)}
.dr{position:absolute;border-left:3px solid #2bbf9f;color:#151515}
.dr b{display:block;font-weight:700}`;

function desktopHtml(t, bg, withHeadline) {
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body{width:1920px;height:800px;background:url('${url(bg)}') 0 0/1920px 800px no-repeat;font-family:${t.font},sans-serif}
.pill{left:48px;top:158px;height:117px;padding:0 44px;font-size:52px;font-weight:700}
.h{left:212px;top:322px;font-size:60px}
.rule{left:212px;top:470px;width:180px}
.btns{left:212px;top:494px;flex-direction:column;gap:18px}
.lbl{height:68px;padding:0 34px;min-width:${t === T.hi ? 400 : 430}px;font-size:33px}
.arr{width:98px;height:62px}
.dr{left:54px;top:672px;padding-left:10px;font-size:25px;line-height:1.3}
</style></head><body>
${withHeadline ? `<div class="pill">${t.pill}</div><div class="h">${t.h1.join("<br>")}</div><div class="rule"></div>` : ""}
<div class="btns"><a class="btn solid" id="b1"><span class="lbl">${t.book}</span><span class="arr">${ARROW}</span></a>
<a class="btn outline" id="b2"><span class="lbl">${t.explore}</span><span class="arr">${ARROW}</span></a></div></body></html>`;
}

function mobileHtml(t) {
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body.m{position:relative;width:1086px;height:${MH}px;background:linear-gradient(180deg,#f2f7ff 0%,#e8f0fd 55%,#dfeafb 100%);font-family:${t.font},sans-serif}
.c{position:absolute;border-radius:50%;background:#cfe3fb}
.plus{position:absolute;right:92px;top:22px;width:90px;height:90px;opacity:.9}
.plus:before,.plus:after{content:"";position:absolute;background:#bcd8f6;border-radius:4px}
.plus:before{left:30px;top:0;width:30px;height:90px}.plus:after{left:0;top:30px;width:90px;height:30px}
.photo{position:absolute;left:0;right:0;bottom:0;height:${PH}px;background:url('${url(photo)}') 50% 100%/cover no-repeat}
.wave{position:absolute;left:0;top:${MH - PH - 26}px;width:1086px;height:${WAVE}px}
.col{position:absolute;left:0;right:0;top:46px;display:flex;flex-direction:column;align-items:center;text-align:center}
.pill{position:relative;height:80px;padding:0 32px;font-size:${t === T.hi ? 40 : 38}px;font-weight:${t === T.hi ? 700 : 600}}
.h{position:relative;margin-top:20px;font-size:54px}
.rule{position:relative;margin-top:16px;width:200px}
.btns{position:relative;margin-top:24px;flex-direction:column;gap:14px;align-items:center}
/* Mobile: each button is one wide pill with the arrow circle inside (bigger tap target, cleaner on phones). */
.m .btn{width:780px;height:92px;border-radius:999px;justify-content:space-between;padding:0 14px 0 48px;gap:0}
.m .solid{background:linear-gradient(180deg,#2a3cb8 0%,#1a2690 55%,#121c74 100%);border:2px solid #0e176a;box-shadow:0 14px 26px -10px rgba(14,23,106,.75),inset 0 2px 0 rgba(255,255,255,.22)}
.m .outline{background:#fff;border:4px solid #1d2c8f;box-shadow:0 12px 24px -12px rgba(14,23,106,.6)}
.m .btn .lbl{background:none;border:0;box-shadow:none;height:auto;padding:0;min-width:0;flex:1;justify-content:center;font-size:${t === T.hi ? 40 : 42}px}
.m .solid .lbl{color:#fff}.m .outline .lbl{color:#1a2890}
.m .arr{width:70px;height:70px;flex:none}
.dr{position:relative;margin-top:26px;padding-left:16px;font-size:30px;line-height:1.3;text-align:left}
</style></head><body class="m">
<div class="c" style="left:-120px;top:-150px;width:420px;height:300px"></div>
<div class="c" style="left:-140px;top:420px;width:300px;height:240px;opacity:.8"></div>
<div class="plus"></div>
<div class="photo"></div>
<svg class="wave" viewBox="0 0 1086 170" preserveAspectRatio="none">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6eefc"/><stop offset="1" stop-color="#dfeafb"/></linearGradient></defs>
  <path d="M0 0H1086V18C1000 30 900 70 780 104C640 142 470 150 320 118C200 92 100 70 0 66Z" fill="url(#g)"/>
  <path d="M1086 18C1000 30 900 70 780 104C640 142 470 150 320 118" fill="none" stroke="#4f9cf0" stroke-width="12" stroke-linecap="round"/>
</svg>
<div class="col"><div class="pill">${t.pill}</div><div class="h">${t.h1.join("<br>")}</div><div class="rule"></div>
<div class="btns"><a class="btn solid" id="b1"><span class="lbl">${t.book}</span><span class="arr">${ARROW}</span></a>
<a class="btn outline" id="b2"><span class="lbl">${t.explore}</span><span class="arr">${ARROW}</span></a></div></div></body></html>`;
}

const browser = await chromium.launch();
const results = {};
async function render(name, html, w, h) {
  const file = path.join(TMP, `${name}.html`);
  fs.writeFileSync(file, html);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(url(file), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const boxes = await page.evaluate(([W, H]) => ["b1", "b2"].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); const f = (v, d) => Math.round((v / d) * 1000) / 1000; return [f(r.left - 4, W), f(r.top - 4, H), f(r.width + 8, W), f(r.height + 8, H)]; }), [w, h]);
  // Exact boxes of the painted teal arrow pills, so the site can lay an animated arrow over them.
  const arrows = await page.evaluate(([W, H]) => ["b1", "b2"].map((id) => { const r = document.querySelector(`#${id} .arr`).getBoundingClientRect(); const f = (v, d) => Math.round((v / d) * 10000) / 10000; return [f(r.left, W), f(r.top, H), f(r.width, W), f(r.height, H)]; }), [w, h]);
  const png = path.join(TMP, `${name}.png`);
  await page.screenshot({ path: png });
  await page.close();
  results[name] = { width: w, height: h, src: `/media/banner-hero-${name}.webp`, boxes, arrows };
  return png;
}
const outputs = {
  ...(MOBILE_ONLY ? {} : {
    "desktop-en": await render("desktop-en", desktopHtml(T.en, plateBtn, false), 1920, 800),
    "desktop-hi": await render("desktop-hi", desktopHtml(T.hi, plate, true), 1920, 800),
  }),
  "mobile-en": await render("mobile-en", mobileHtml(T.en), 1086, MH),
  "mobile-hi": await render("mobile-hi", mobileHtml(T.hi), 1086, MH),
};
await browser.close();

for (const [name, png] of Object.entries(outputs)) {
  const meta = await sharp(png).metadata();
  for (const w of [480, 828, 1200, 1920]) {
    await sharp(png).resize({ width: Math.min(w, meta.width), kernel: "lanczos3" }).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(path.resolve(`public/media/w${w}/banner-hero-${name}.webp`));
  }
  fs.copyFileSync(png, path.join(process.env.HERO_PREVIEW_DIR ?? TMP, `banner-hero-${name}.png`));
  console.log(name, `${meta.width}×${meta.height}`, JSON.stringify(results[name].boxes));
}
const jsonPath = path.resolve("src/content/hero-banners.json");
const merged = MOBILE_ONLY ? { ...JSON.parse(fs.readFileSync(jsonPath, "utf8")), ...results } : results;
fs.writeFileSync(jsonPath, JSON.stringify(merged, null, 2) + "\n");
console.log("wrote src/content/hero-banners.json; previews in", process.env.HERO_PREVIEW_DIR ?? TMP);
