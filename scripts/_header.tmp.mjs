// Temporary: checks the new header at several widths in both languages.
import { chromium } from "playwright";
const [out] = process.argv.slice(2);
const browser = await chromium.launch();
for (const lang of ["", "/hi"]) {
  for (const w of [320, 390, 768, 1024, 1280, 1440]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 860 } })).newPage();
    await page.goto(`http://localhost:3000${lang}/`, { waitUntil: "load", timeout: 180000 });
    await page.waitForTimeout(2500);
    const measure = () => page.evaluate(() => {
      const off = [...document.querySelectorAll("header a, header button, header img")].filter((e) => e.offsetParent && !e.closest("[aria-hidden=true],[inert]"))
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30) || e.tagName);
      return { overflow: document.documentElement.scrollWidth - innerWidth, off };
    });
    const top = await measure();
    const tag = `${lang ? "hi" : "en"}-${w}`;
    await page.screenshot({ path: `${out}/${tag}.png`, clip: { x: 0, y: 0, width: w, height: w >= 1024 ? 210 : 90 }, caret: "initial" });
    let sticky = null;
    if (w >= 1024) {
      await page.evaluate(() => window.scrollTo(0, 1400)); await page.waitForTimeout(1200);
      sticky = await page.evaluate(() => {
        const bar = document.querySelector("div.fixed.inset-x-0.top-0");
        const items = [...bar.querySelectorAll("a,button")].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
        return { hidden: bar.getAttribute("aria-hidden"), min: Math.round(Math.min(...items.map((r) => r.left))), max: Math.round(Math.max(...items.map((r) => r.right))), height: Math.round(bar.getBoundingClientRect().height) };
      });
      await page.screenshot({ path: `${out}/${tag}-sticky.png`, clip: { x: 0, y: 0, width: w, height: 80 }, caret: "initial" });
    }
    console.log(tag, JSON.stringify(top), sticky ? JSON.stringify(sticky) : "");
    await page.context().close();
  }
}
await browser.close();
