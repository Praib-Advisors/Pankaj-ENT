// Visual QA capture: node scripts/screenshots.mjs <outDir> <baseUrl> <path1> [path2 ...] [--widths=1440,390] [--sections]
// Uses PLAYWRIGHT_CHROMIUM (or the default Playwright Chromium).
import { chromium } from "playwright";
import fs from "node:fs";

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v] = a.slice(2).split("="); return [k, v ?? "1"]; }));
const [out, base, ...paths] = args.filter((a) => !a.startsWith("--"));
const widths = (flags.widths ?? "1440,390").split(",").map(Number);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {});
const report = [];
for (const p of paths) {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, isMobile: w < 768, hasTouch: w < 768, reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 200)));
    const resp = await page.goto(base + p, { waitUntil: "networkidle", timeout: 120000 }).catch((e) => ({ status: () => "ERR " + e.message }));
    await page.waitForTimeout(1200);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(600);
    const slug = (p.replace(/\/+$/, "").replace(/^\//, "").replace(/\//g, "_") || "home") + `-${w}`;
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.screenshot({ path: `${out}/${slug}-full.png`, fullPage: true });
    if (flags.sections) {
      const H = await page.evaluate(() => document.body.scrollHeight);
      const vh = w < 768 ? 844 : 900;
      for (let y = 0, i = 0; y < H && i < 16; y += vh, i++) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(450); await page.screenshot({ path: `${out}/${slug}-s${String(i).padStart(2, "0")}.png` }); }
    }
    report.push({ path: p, width: w, status: typeof resp?.status === "function" ? resp.status() : "?", horizontalOverflowPx: overflow, consoleErrors: errors });
    await ctx.close();
  }
}
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report.map((r) => `${r.path}@${r.width}: ${r.status} overflow=${r.horizontalOverflowPx} errors=${r.consoleErrors.length}`), null, 0));
await browser.close();
