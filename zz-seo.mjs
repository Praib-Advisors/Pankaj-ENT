import { chromium } from "playwright";
const B = "http://localhost:3100";
const b = await chromium.launch();
const sm = await (await fetch(B + "/sitemap.xml")).text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log("sitemap urls:", urls.length, "| has hreflang alternates:", /hreflang/.test(sm));
const robots = await (await fetch(B + "/robots.txt")).text();
console.log("robots.txt:", robots.replace(/\n/g, " | ").slice(0, 200));
const pages = ["/", "/hi/", "/doctors/", "/doctors/dr-pankaj-srivastava/", "/doctors/dr-sunny-kumar/", "/specialities/", "/specialities/ear-hearing-balance/", "/specialities/nose-sinus/", "/specialities/throat-voice-speech/", "/specialities/head-neck/", "/audiometry-in-lucknow/", "/hearing-aids/", "/vertigo-clinic/", "/voice-clinic/", "/speech-therapy/", "/allergy-clinic/", "/sinus-surgery-in-lucknow/", "/ear-surgery-in-lucknow/", "/throat-surgery-in-lucknow/", "/nose-surgery-in-lucknow/", "/neck-cancer-surgery-in-lucknow/", "/rhinoplasty-in-lucknow/", "/cochlear-implant-surgery-in-lucknow/", "/paediatric-ent-in-lucknow/", "/dental-care/", "/contact-us/", "/about-us/", "/conditions/sinusitis/"];
const titles = new Map();
for (const path of pages) {
  const p = await b.newPage(); await p.goto(B + path, { waitUntil: "load" });
  const r = await p.evaluate(() => ({
    title: document.title, desc: document.querySelector('meta[name=description]')?.content ?? "",
    h1: [...document.querySelectorAll("h1")].map((x) => x.textContent.trim()).join(" / "),
    canon: document.querySelector('link[rel=canonical]')?.href ?? "", alts: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map((x) => x.hreflang).join(","),
    og: !!document.querySelector('meta[property="og:title"]'), robots: document.querySelector('meta[name=robots]')?.content ?? "",
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { try { const j = JSON.parse(s.textContent); return (Array.isArray(j) ? j : [j]).map((x) => x["@type"]); } catch { return ["BAD"]; } }).join(","),
    imgNoAlt: document.querySelectorAll("img:not([alt])").length,
  }));
  titles.set(r.title, (titles.get(r.title) ?? 0) + 1);
  const flags = [];
  if (r.title.length > 65) flags.push(`title ${r.title.length}c`);
  if (r.desc.length < 70 || r.desc.length > 175) flags.push(`desc ${r.desc.length}c`);
  if (!r.canon) flags.push("no canonical"); if (!r.alts) flags.push("no hreflang"); if (!r.og) flags.push("no og");
  console.log(path.padEnd(40), flags.join(" | ") || "ok", "| LD:", r.ld || "none", "| h1:", r.h1.slice(0, 50));
  await p.close();
}
console.log("duplicate titles:", [...titles].filter(([, n]) => n > 1).map(([t]) => t));
const missing = ["/", "/doctors/", "/specialities/", "/audiometry-in-lucknow/", "/dental-care/", "/doctors/dr-sunny-kumar/", "/neck-cancer-surgery-in-lucknow/", "/rhinoplasty-in-lucknow/", "/conditions/sinusitis/", "/hi/"].filter((u) => !urls.some((x) => x.replace(/^https?:\/\/[^/]+/, "") === u));
console.log("not in sitemap:", missing);
await b.close();
