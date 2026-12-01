import { test, expect, type Page } from "@playwright/test";

const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const collectErrors = (page: Page) => { const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) errs.push(m.text()); }); return errs; };
const nextWorkingDay = () => { const d = new Date(Date.now() + 330 * 60_000 + 86_400_000); while (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
// Starts with 7: numbers beginning "91" are currently mis-read as a country code by the phone normaliser (reported separately).
const uniquePhone = () => `7${String(Date.now()).slice(-9)}`;

test.describe("homepage", () => {
  test("renders all sections without console errors or horizontal overflow (desktop)", async ({ page }) => {
    const errs = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page).toHaveTitle(/Pankaj ENT Hospital/);
    await expect(page.locator("h1:visible")).toHaveCount(1);
    for (const heading of [/Specialised ENT Care/, /Dedicated Ear, Nose/, /Specialised Care for Ear/, /Not sure which department/, /Complete ENT Care/, /Diagnostics & Operation Theatre/, /Your ENT Specialist/, /Explore the Ear, Nose/, /From Hearing Tests/, /What Guides Our Care/, /Cashless, TPA/, /Answers to Common/, /Request an Appointment/]) await expect(page.getByRole("heading", { name: heading }).first()).toBeAttached();
    await noOverflow(page);
    expect(errs).toEqual([]);
  });
  for (const w of [320, 360, 390, 430, 768, 1024, 1280, 1920]) {
    test(`no horizontal overflow at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto("/"); await page.waitForLoadState("networkidle");
      await noOverflow(page);
    });
  }
  test("hero slider: second slide shows the medical team with working buttons (EN/HI)", async ({ page }) => {
    for (const [path, heading, team, book, url] of [["/", /Dedicated Team/, "Meet Our Team", "Book Appointment", /\/doctors\/$/], ["/hi/", /समर्पित चिकित्सा टीम/, "हमारी टीम से मिलें", "अपॉइंटमेंट बुक करें", /\/hi\/doctors\/$/]] as const) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      await page.getByRole("button", { name: path === "/" ? "Next slide" : "अगली स्लाइड" }).click();
      const slide = page.locator('[data-slide="team"]');
      await expect(slide.getByRole("heading", { level: 2, name: heading }).first()).toBeVisible();
      await expect(slide.getByRole("link", { name: book }).first()).toBeVisible();
      await slide.getByRole("link", { name: team }).first().click();
      await expect(page).toHaveURL(url);
    }
  });
  test("hero: desktop and mobile banners in English and Hindi with working buttons", async ({ page }) => {
    // One exposed H1 (screen-reader only; the visible title is part of the artwork).
    const heading = page.getByRole("heading", { level: 1 });
    for (const [w, h, sel] of [[1440, 900, '[data-slide="banner"] > div >> nth=0'], [390, 844, '[data-slide="banner"] > div >> nth=1']] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/");
      await expect(heading).toHaveCount(1);
      await expect(heading).toHaveText(/Dedicated ENT Hospital/);
      const art = page.locator(sel);
      await expect(art).toBeVisible();
      await expect(art.locator("img")).toHaveAttribute("fetchpriority", "high");
      await art.getByRole("link", { name: "Book Appointment" }).click();
      await expect(page).toHaveURL(/\/book-appointment\/$/);
      await page.goto("/");
      await art.getByRole("link", { name: "Explore Specialities" }).click();
      await expect(page).toHaveURL(/\/specialities\/$/);
    }
    // Hindi: its own banner artwork, Hindi heading and working links to the Hindi pages.
    for (const [w, h, sel] of [[1440, 900, '[data-slide="banner"] > div >> nth=0'], [390, 844, '[data-slide="banner"] > div >> nth=1']] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/hi/");
      await expect(heading).toHaveText(/समर्पित ईएनटी अस्पताल/);
      const art = page.locator(sel);
      await expect(art.locator("img")).toHaveAttribute("src", /banner-hero-(desktop|mobile)-hi/);
      await art.getByRole("link", { name: "अपॉइंटमेंट बुक करें" }).click();
      await expect(page).toHaveURL(/\/hi\/book-appointment\/$/);
    }
  });
  test("desktop dropdown menus open and navigate", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Specialities submenu" }).first().click();
    await page.getByRole("link", { name: "Cochlear Implant", exact: true }).first().click();
    await expect(page).toHaveURL(/cochlear-implant-surgery-in-lucknow/);
  });
  test("sticky navy header appears after scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect(page.locator('div.fixed.inset-x-0.top-0').first()).toHaveAttribute("aria-hidden", "false");
  });
  test("mobile menu: opens, expands nested items, navigates, closes with Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const dlg = page.getByRole("dialog", { name: "Menu" });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: "Patient Care submenu" }).click();
    await expect(dlg.getByRole("link", { name: "Insurance & TPA" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Contact Us" }).click();
    await expect(page).toHaveURL(/contact-us/);
  });
  test("mobile quick-action bar has call, WhatsApp, directions and book", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const bar = page.getByRole("navigation", { name: "Quick actions" });
    await expect(bar.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+918604832357");
    await expect(bar.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /wa\.me\/918604832357/);
    await expect(bar.getByRole("link", { name: "Map" })).toHaveAttribute("href", /maps\.app\.goo\.gl/);
    await expect(bar.getByRole("link", { name: "Book" })).toHaveAttribute("href", "/book-appointment/");
  });
  test("language switch goes to Hindi, sets lang and shows Devanagari", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: "हिन्दी" }).first().click();
    await expect(page).toHaveURL(/\/hi\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByText("अपॉइंटमेंट का अनुरोध करें").first()).toBeVisible();
    await page.goto("/hi/about-us/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("हमारे बारे में");
  });
});

test.describe("content & SEO", () => {
  test("legacy URLs redirect permanently; unknown URLs 404", async ({ page, request }) => {
    for (const [from, to] of [["/case-details/", "/facilities-diagnostics/"], ["/blog/", "/health-education/"], ["/tympanoplasty-in-lucknow/", "/ear-surgery-in-lucknow/"], ["/thyroidectomy-in-lucknow/", "/neck-cancer-surgery-in-lucknow/"]] as [string, string][]) {
      const r = await request.get(from, { maxRedirects: 0 });
      expect([301, 308]).toContain(r.status());
      expect(r.headers().location).toContain(to);
    }
    expect((await page.goto("/definitely-not-a-page/"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /Page not found/ })).toBeVisible();
  });
  test("all eight confirmed treatment pages exist with H1, breadcrumb, FAQ and CTA", async ({ page }) => {
    for (const s of ["ear-surgery-in-lucknow", "nose-surgery-in-lucknow", "throat-surgery-in-lucknow", "laser-surgery-in-lucknow", "neck-cancer-surgery-in-lucknow", "sialendoscopy-in-lucknow", "audiometry-in-lucknow", "cochlear-implant-surgery-in-lucknow"]) {
      const r = await page.goto(`/${s}/`);
      expect(r?.status(), s).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
      await expect(page.getByRole("heading", { name: /Frequently asked questions/ })).toBeVisible();
      await expect(page.getByRole("link", { name: "Book Appointment" }).first()).toBeVisible();
      await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
    }
  });
  test("clinic and diagnostic pages exist (vertigo, voice, hearing aids, speech, allergy, endoscopy)", async ({ page }) => {
    for (const s of ["vertigo-clinic", "voice-clinic", "hearing-aids", "speech-therapy", "allergy-clinic", "endoscopy"]) expect((await page.goto(`/${s}/`))?.status(), s).toBe(200);
  });
  test("structured data contains no fabricated ratings and no 24x7 hours", async ({ page }) => {
    await page.goto("/");
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(" ");
    expect(ld).toContain("Hospital"); expect(ld).not.toMatch(/aggregateRating|ratingValue|reviewCount|openingHours|"opens"/);
  });
  test("sitemap, robots, manifest and offline page are served; dev is noindex", async ({ request }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm).toContain("/ear-surgery-in-lucknow/"); expect(sm).toContain("hreflang");
    expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \//);
    const mf = await (await request.get("/manifest.webmanifest")).json();
    expect(mf.short_name).toBe("Pankaj ENT"); expect(mf.icons.length).toBeGreaterThanOrEqual(2);
    expect((await request.get("/sw.js")).status()).toBe(200);
    expect((await request.get("/offline/")).status()).toBe(200);
  });
  test("security headers are present", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["x-content-type-options"]).toBe("nosniff"); expect(h["content-security-policy"]).toContain("frame-ancestors"); expect(h["referrer-policy"]).toBeTruthy(); expect(h["x-frame-options"]).toBe("SAMEORIGIN");
    expect((await request.get("/admin/login/")).headers()["x-robots-tag"]).toContain("noindex");
  });
});

test.describe("interactive features", () => {
  test("symptom finder suggests a department and shows emergency guidance", async ({ page }) => {
    await page.goto("/symptom-guide/");
    await expect(page.getByText(/Call 112/).first()).toBeVisible();
    await page.getByRole("radio", { name: "Dizziness / vertigo" }).click();
    await expect(page.getByRole("heading", { name: "Ear, Hearing & Balance" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Vertigo Clinic" }).first()).toBeVisible();
    await expect(page.getByText(/does not diagnose/)).toBeVisible();
  });
  test("anatomy explorer switches organs and regions and has a text alternative", async ({ page }) => {
    await page.goto("/ent-anatomy/");
    await page.getByRole("tab", { name: "Nose" }).click();
    await page.getByRole("button", { name: "Paranasal sinuses" }).last().click();
    await expect(page.getByRole("heading", { name: "Paranasal sinuses" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "All parts at a glance" })).toBeVisible();
  });
  test("gallery filter and lightbox (keyboard accessible)", async ({ page }) => {
    await page.goto("/gallery/");
    await page.getByRole("tab", { name: "Operation theatre" }).click();
    const first = page.getByRole("button", { name: /Open image/ }).first();
    await first.click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
  });
  test("hearing questionnaire gives no score and keeps audio screening disabled", async ({ page }) => {
    await page.goto("/hearing-check/");
    await expect(page.getByText(/not a clinical hearing test/i).first()).toBeVisible();
    await expect(page.getByText(/currently disabled/)).toBeVisible();
    for (let i = 0; i < 8; i++) await page.getByRole("group").nth(i).getByText("Yes").click();
    await page.getByRole("button", { name: "See guidance" }).click();
    await expect(page.getByRole("heading", { name: /professional hearing test/ })).toBeVisible();
    await expect(page.getByText(/score|%|\/\s?\d+/i)).toHaveCount(0);
  });
  test("information assistant answers, refuses medical advice and escalates emergencies", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /information assistant/i }).click();
    const panel = page.getByRole("region", { name: "Information assistant" });
    await expect(panel.getByText(/not medical advice/)).toBeVisible();
    await panel.getByRole("button", { name: "Hospital address" }).click();
    await expect(panel.getByText(/Singar Nagar/)).toBeVisible();
    const input = panel.getByLabel("Type your question");
    await input.fill("which tablet should I take for ear pain"); await input.press("Enter");
    await expect(panel.getByText(/can't diagnose/)).toBeVisible();
    await input.fill("I cannot breathe"); await input.press("Enter");
    await expect(panel.getByText(/call 112/i).first()).toBeVisible();
  });
  test("OPD token board renders without personal data", async ({ page }) => {
    await page.goto("/opd-queue/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("OPD Token Queue");
    await expect(page.getByText(/Token numbers only/)).toBeVisible();
  });
});

test.describe("appointment booking (end to end)", () => {
  test("book via UI → reference shown → status lookup → cancel", async ({ page }) => {
    const phone = uniquePhone();
    await page.goto("/book-appointment/");
    await page.getByLabel("Ear, Hearing & Balance").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: /Dr. Pankaj Srivastava/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Or pick a date:").fill(nextWorkingDay());
    await page.getByRole("radio", { name: /Morning/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    // validation first
    await page.getByLabel(/Patient's full name/).fill("Test Patient");
    await page.getByLabel(/Mobile number/).fill("12345");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/valid 10-digit/)).toBeVisible();
    await page.getByLabel(/Mobile number/).fill(phone);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Submit request" }).click();
    await expect(page.getByText(/Please confirm consent/)).toBeVisible();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit request" }).click();
    await expect(page.getByRole("heading", { name: "Appointment request received" })).toBeVisible();
    const ref = (await page.locator("p.font-mono").first().textContent())!.trim();
    expect(ref).toMatch(/^PEH-\d{6}-[A-Z2-9]{5}$/);
    await expect(page.getByText("Requested — awaiting confirmation")).toBeVisible();

    await page.goto(`/appointment-status/?reference=${ref}`);
    await page.getByLabel("Mobile number used for booking").fill(`8${phone.slice(1)}`);
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/No appointment matches/);
    await page.getByLabel("Mobile number used for booking").fill(phone);
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.getByText("Requested", { exact: true })).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Cancel appointment" }).click();
    await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  });
  test("duplicate submissions and concurrent requests never over-book", async ({ request }) => {
    // Pick an available local session so repeated runs do not depend on prior test bookings.
    let date = nextWorkingDay();
    let remaining = 0;
    for (let day = 0; day < 25; day++) {
      const candidate = new Date(`${date}T00:00:00Z`);
      candidate.setUTCDate(candidate.getUTCDate() + day);
      const candidateDate = candidate.toISOString().slice(0, 10);
      const response = await request.get(`/api/public/availability?doctor=doc-dr-pankaj-srivastava&date=${candidateDate}`);
      const availability = await response.json();
      const slot = availability.slots?.find((s: { session: string; remaining: number }) => s.session === "evening" && s.remaining > 0);
      if (slot) { date = candidateDate; remaining = slot.remaining; break; }
    }
    expect(remaining).toBeGreaterThan(0);
    const phoneBase = Date.now() % 1_000_000;
    const make = (i: number, key: string) => ({ idempotencyKey: key, doctorId: "doc-dr-pankaj-srivastava", date, startTime: "17:00", name: "Concurrent Test", phone: `98${String(phoneBase + i).padStart(8, "0")}`, visitType: "new", consent: true, locale: "en" });
    const headers = { Origin: "http://localhost:3000" };
    const key = `idem-${Date.now()}-aaaaaaaa`;
    const a = await request.post("/api/public/appointments", { data: make(0, key), headers }); const b = await request.post("/api/public/appointments", { data: make(0, key), headers });
    expect(a.status()).toBe(201); expect(b.status()).toBe(200);
    expect((await a.json()).reference).toBe((await b.json()).reference);
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => request.post("/api/public/appointments", { data: make(i + 1, `idem-${Date.now()}-${i}-bbbbbbbb`), headers })));
    for (const r of results) expect([201, 409, 429]).toContain(r.status());
    expect(1 + results.filter((r) => r.status() === 201).length).toBeLessThanOrEqual(remaining);
    const avail = await (await request.get(`/api/public/availability?doctor=doc-dr-pankaj-srivastava&date=${date}`)).json();
    const evening = avail.slots.find((s: { session: string }) => s.session === "evening");
    expect(evening.remaining).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify(avail)).not.toMatch(/phone|name|reference/i); // availability never exposes patient data
  });
  test("contact enquiry form validates and submits", async ({ page }) => {
    await page.goto("/contact-us/");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByText(/Enter your full name/)).toBeVisible();
    await page.getByLabel(/Full name/).fill("Test Enquirer"); await page.getByLabel(/Mobile number/).fill(uniquePhone());
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByText(/your enquiry has been received/)).toBeVisible();
  });
  test("insurance page: directory shows honest pending state and form works", async ({ page }) => {
    await page.goto("/insurance-tpa/");
    await expect(page.getByText(/Approval, eligibility and the amount covered are decided by your insurer/)).toBeVisible();
    await expect(page.getByText(/Listed on the hospital's TPA board/)).toBeVisible();
    await expect(page.getByText(/Empanelments change from time to time/)).toBeVisible();
    await page.goto("/ayushman-bharat/");
    await expect(page.getByText(/Ayushman Card Accepted/).first()).toBeVisible();
  });
  test("patient portal is honest when OTP provider is not configured", async ({ page }) => {
    await page.goto("/portal/");
    await page.getByLabel(/Mobile number/).fill("9876543210");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByText(/Sign-in by mobile code is not available yet/)).toBeVisible();
  });
});

test.describe("accessibility basics", () => {
  for (const p of ["/", "/book-appointment/", "/contact-us/", "/doctors/dr-pankaj-srivastava/", "/ear-surgery-in-lucknow/"]) {
    test(`${p}: landmarks, skip link, alt text and labelled form controls`, async ({ page }) => {
      await page.goto(p);
      await expect(page.locator("main#main")).toHaveCount(1);
      await expect(page.getByRole("link", { name: "Skip to main content" })).toBeAttached();
      expect(await page.locator("img:not([alt])").count()).toBe(0);
      const unlabeled = await page.evaluate(() => [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea")].filter((e) => { const el = e as HTMLInputElement; return el.offsetParent !== null && !el.labels?.length && !el.getAttribute("aria-label") && !el.closest("label") && !el.hasAttribute("aria-hidden") && !el.closest("[aria-hidden=true]"); }).length);
      expect(unlabeled).toBe(0);
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement?.textContent)).toContain("Skip to main content");
    });
  }
});
