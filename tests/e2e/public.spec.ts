import { test, expect, type Page } from "@playwright/test";

const ORIGIN = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000").origin;

const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const collectErrors = (page: Page) => { const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) errs.push(m.text()); }); return errs; };
const nextWorkingDay = () => { const d = new Date(Date.now() + 330 * 60_000 + 86_400_000); while (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
// Unique 10-digit mobile per run.
const uniquePhone = () => `7${String(Date.now()).slice(-9)}`;

test.describe("homepage", () => {
  test("renders all sections without console errors or horizontal overflow (desktop)", async ({ page }) => {
    const errs = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page).toHaveTitle(/Pankaj ENT Hospital/);
    await expect(page.locator("h1:visible")).toHaveCount(1);
    // Landing-page order (hospital-page brief, 18 Dec 2026): hero, about, location, doctors, specialties, department services,
    // why choose, facilities, specialised clinics, patient services, gallery & achievements, FAQs, callback.
    const order = [/^Pankaj ENT Hospital, Lucknow$/, /About Pankaj ENT Hospital/, /Visit Pankaj ENT Hospital/, /^Diseases & Conditions$/, /Meet Our (ENT Specialist|Doctors)/, /Explore Our ENT Specialties/, /Procedures, Treatments & Diagnostic Services/, /Why Choose Pankaj ENT Hospital\?/, /Hospital Facilities & Advanced Equipment/, /Specialised ENT Clinics/, /Patient Services, Insurance & Ayushman/, /Inside Pankaj ENT Hospital/, /Frequently Asked Questions/, /^Request a Callback$/];
    const tops: number[] = [];
    for (const heading of order) { const el = page.getByRole("heading", { name: heading }).first(); await expect(el).toBeAttached(); tops.push(await el.evaluate((n) => n.getBoundingClientRect().top + window.scrollY)); }
    expect(tops).toEqual([...tops].sort((x, y) => x - y));
    await expect(page.getByRole("heading", { name: "What Our Patients Say" })).toBeAttached();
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
  test("hero: building photograph, hospital details, call and book, Google rating, 24x7 and search (EN/HI)", async ({ page }) => {
    for (const [path, h1, address, call, book, open, directions] of [
      ["/", "Pankaj ENT Hospital, Lucknow", "56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005", "Call +91 86048 32357", "Book Appointment", "Open 24×7 – All Days", "Get Directions"],
      ["/hi/", "पंकज ईएनटी अस्पताल, लखनऊ", "56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग", "कॉल करें +91 86048 32357", "अपॉइंटमेंट बुक करें", "24×7 खुला – सभी दिन", "रास्ता देखें"],
    ] as const) {
      for (const [w, hgt] of [[1440, 900], [390, 844]] as const) {
        await page.setViewportSize({ width: w, height: hgt });
        await page.goto(path);
        const hero = page.locator('section[aria-labelledby="hero-title"]');
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
        // The building photograph is the LCP image.
        const img = hero.locator("img").first();
        await expect(img).toHaveAttribute("fetchpriority", "high");
        await expect(img).toHaveAttribute("src", /hospital-exterior-wide/);
        await expect(hero.locator("address")).toContainText(address);
        await expect(hero.getByRole("link", { name: directions })).toHaveAttribute("href", /^https:\/\/maps\.app\.goo\.gl\//);
        await expect(hero.getByRole("link", { name: "info@pankajent.com" })).toHaveAttribute("href", "mailto:info@pankajent.com");
        await expect(hero.getByText(open)).toBeVisible();
        await expect(hero.getByRole("link", { name: /4\.2 out of 5|5 में से 4\.2/ })).toHaveAttribute("href", /^https:\/\/search\.google\.com\//);
        await expect(hero.getByRole("link", { name: /Share your Feedback|अपना फ़ीडबैक दें/ })).toHaveAttribute("href", /writereview/);
        await expect(hero.getByRole("link", { name: call })).toHaveAttribute("href", "tel:+918604832357");
        const box = hero.getByRole("combobox");
        await box.fill("sinus");
        await expect(hero.getByRole("option").first()).toBeVisible();
        await noOverflow(page);
        await hero.getByRole("link", { name: book }).click();
        await expect(page).toHaveURL(/\/book-appointment\/\?from=hero$/);
      }
    }
  });
  test("header: one white row with four grouped categories and call, WhatsApp, search and language", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("button", { name: /submenu$/ })).toHaveCount(4);
    for (const name of ["Hospital", "Specialities & Treatments", "Patient Services", "Health Library"]) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    const header = page.locator("header");
    await expect(header.getByTestId("header-call")).toHaveAttribute("href", "tel:+918604832357");
    await expect(header.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /wa\.me\/918604832357/);
    await expect(header.getByRole("button", { name: "Search", exact: true })).toBeVisible();
    await expect(header.getByTestId("lang-switch")).toBeVisible();
    // Reference layout: two menus left of the logo and two right of it, logo centred on the page, all in one row.
    const [logo, left, right] = await Promise.all([header.getByRole("link", { name: /Pankaj ENT Hospital, home/ }).boundingBox(), nav.getByRole("link", { name: "Specialities & Treatments", exact: true }).boundingBox(), nav.getByRole("link", { name: "Patient Services", exact: true }).boundingBox()]);
    expect(left!.x + left!.width).toBeLessThan(logo!.x);
    expect(right!.x).toBeGreaterThan(logo!.x + logo!.width);
    expect(Math.abs(logo!.x + logo!.width / 2 - 720)).toBeLessThanOrEqual(2);
    const bar = await page.getByTestId("main-bar").boundingBox();
    expect(bar!.height).toBeLessThanOrEqual(90);
  });
  test("specialties explorer: choosing a specialty shows its photo, procedures, tests and specialist (EN/HI)", async ({ page }) => {
    for (const [path, tabName, nose, proc, diag] of [["/", "ENT specialties", "Nose & Sinus Care", "Procedures & treatments", "Diagnostic services"], ["/hi/", "ईएनटी विशेषताएँ", "नाक और साइनस की देखभाल", "प्रक्रियाएँ और इलाज", "जाँच सेवाएँ"]] as const) {
      for (const w of [1440, 390]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.goto(path);
        const tabs = page.getByRole("tablist", { name: tabName });
        await expect(tabs.getByRole("tab")).toHaveCount(7);
        await tabs.getByRole("tab", { name: nose }).click();
        const panel = page.getByRole("tabpanel", { name: nose });
        await expect(panel).toBeVisible();
        await expect(page.getByRole("tabpanel")).toHaveCount(1); // only the chosen panel is shown
        await expect(panel.locator("img").first()).toHaveAttribute("src", /photo-endoscopy-unit/);
        await expect(panel.getByText(proc)).toBeVisible();
        await expect(panel.getByText(diag)).toBeVisible();
        await expect(panel.getByRole("link", { name: /Pankaj Srivastava|पंकज श्रीवास्तव/ })).toHaveAttribute("href", /\/doctors\/dr-pankaj-srivastava\/$/);
        await tabs.getByRole("tab", { name: nose }).press("ArrowRight");
        await expect(page.getByRole("tabpanel")).not.toHaveAccessibleName(nose);
        await noOverflow(page);
      }
    }
  });
  test("callback section loads the enquiry form near the screen", async ({ page }) => {
    await page.goto("/");
    await page.locator("#callback").scrollIntoViewIfNeeded();
    await expect(page.locator("#callback").getByLabel(/full name|पूरा नाम/i).first()).toBeVisible();
    await expect(page.locator("#callback").getByRole("link", { name: "Book Appointment" })).toHaveAttribute("href", "/book-appointment/?from=home-callback");
  });
  test("desktop mega menus open and navigate", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Specialities & Treatments submenu" }).click();
    // Category list on the left, its links in the middle, Quick Links on the right.
    const menu = page.locator("header");
    await expect(menu.getByRole("complementary", { name: "Quick Links" }).getByRole("link", { name: /Find Doctors/ })).toBeVisible();
    await menu.getByRole("link", { name: "Cochlear Implant", exact: true }).click();
    await expect(page).toHaveURL(/cochlear-implant-surgery-in-lucknow/);
    await page.getByRole("button", { name: "Patient Services submenu" }).click();
    await menu.getByRole("button", { name: "Insurance & schemes" }).hover();
    await menu.getByRole("link", { name: "Insurance & TPA" }).click();
    await expect(page).toHaveURL(/insurance-tpa/);
  });
  test("menus feature every ENT service, including head and neck surgery and rhinoplasty", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Specialities & Treatments submenu" }).click();
    const menu = page.locator("header");
    await menu.getByRole("button", { name: "Nose & Sinus" }).hover();
    await expect(menu.getByRole("link", { name: /Rhinoplasty/ })).toBeVisible();
    await menu.getByRole("button", { name: "Head & Neck" }).hover();
    await expect(menu.getByRole("link", { name: /Head & Neck Surgery/ })).toBeVisible();
  });
  test("header stays at the top while scrolling; the call control shows the verified phone and 24x7", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByTestId("header-call")).toHaveAttribute("href", "tel:+918604832357");
    await expect(page.getByTestId("header-call")).toHaveAttribute("aria-label", /86048 32357/);
    await page.evaluate(() => window.scrollTo(0, 1600));
    await expect.poll(async () => (await page.getByTestId("main-bar").boundingBox())?.y).toBe(0);
  });
  test("search autocomplete suggests real pages and opens the results page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator("header").getByRole("button", { name: "Search", exact: true }).click();
    const box = page.locator("#site-search-panel").getByRole("combobox");
    await box.fill("sinus");
    await expect(page.locator("#site-search-panel").getByRole("option").first()).toBeVisible();
    await box.press("Enter");
    await expect(page).toHaveURL(/\/search\/\?q=sinus/);
    await expect(page.getByRole("heading", { level: 2, name: /Treatments/ })).toBeVisible();
    await page.goto("/search/?q=zzzzqq");
    await expect(page.getByText(/No results for/)).toBeVisible();
  });
  test("mobile menu: opens, expands nested items, navigates, closes with Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const dlg = page.getByRole("dialog", { name: "Menu" });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: "Patient Services submenu" }).click();
    await expect(dlg.getByRole("link", { name: "Insurance & TPA" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Contact Us" }).click();
    await expect(page).toHaveURL(/contact-us/);
  });
  test("mobile quick-action bar has home, call, book, search and the assistant", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const bar = page.getByRole("navigation", { name: "Quick actions" });
    await expect(bar.getByRole("link", { name: /Call/ })).toHaveAttribute("href", "tel:+918604832357");
    await expect(bar.getByRole("link", { name: "Book" })).toHaveAttribute("href", "/book-appointment/?from=mobile-bar");
    await expect(bar.getByRole("link", { name: "Search" })).toHaveAttribute("href", "/search/");
    await bar.getByRole("button", { name: "Open ENT Assistant" }).click();
    await expect(page.getByRole("dialog", { name: "ENT Assistant" })).toBeVisible();
  });
  test("language switch goes to Hindi, sets lang and shows Devanagari", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: "हिन्दी" }).first().click();
    await expect(page).toHaveURL(/\/hi\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { name: /पंकज ईएनटी अस्पताल आएँ/ })).toBeAttached();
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
  test("structured data: no fabricated ratings; hospital hours are the confirmed 24x7, OPD timings kept separate", async ({ page }) => {
    await page.goto("/");
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(" ");
    expect(ld).toContain("Hospital"); expect(ld).not.toMatch(/aggregateRating|ratingValue|reviewCount/);
    // Hospital availability confirmed by the hospital on 11 Dec 2026: open 24x7, all days (emergency ENT care and ambulance).
    const hosp = JSON.parse((await page.locator('script[type="application/ld+json"]').allTextContents()).find((t) => t.includes("#hospital"))!);
    const spec = hosp.openingHoursSpecification as { dayOfWeek: string[]; opens: string; closes: string }[];
    expect(spec).toHaveLength(1);
    expect(spec[0]!.dayOfWeek).toHaveLength(7);
    expect([spec[0]!.opens, spec[0]!.closes]).toEqual(["00:00", "23:59"]);
    // Doctors' OPD timings are not published as hospital hours (no session-shaped hours such as 10:00-14:00).
    expect(JSON.stringify(spec)).not.toMatch(/"(0[1-9]|1\d|2[0-2]):\d\d"/);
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
    // Scoped to the page content: the header's language switch is also a "group".
    const questions = page.getByRole("main").getByRole("group");
    for (let i = 0; i < 8; i++) await questions.nth(i).getByText("Yes").click();
    await page.getByRole("button", { name: "See guidance" }).click();
    await expect(page.getByRole("heading", { name: /professional hearing test/ })).toBeVisible();
    await expect(page.getByText(/score|%|\/\s?\d+/i)).toHaveCount(0);
  });
  test("ENT Assistant launcher: round icon with a nudge that follows the page and can be dismissed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [path, text] of [["/", /Coming to Lucknow for ENT care/], ["/doctors/", /Not sure which doctor to see/], ["/contact-us/", /directions or OPD timings/], ["/dental-care/", /Planning a dental visit/]] as const) {
      await page.goto(path);
      await expect(page.getByRole("status").filter({ hasText: text })).toBeVisible({ timeout: 8000 });
    }
    await page.goto("/");
    await page.getByRole("button", { name: "Dismiss suggestion" }).click();
    await expect(page.getByRole("status").filter({ hasText: /Coming to Lucknow/ })).toHaveCount(0);
    await page.goto("/doctors/"); await page.waitForTimeout(3500);
    await expect(page.getByRole("status").filter({ hasText: /Not sure which doctor/ })).toHaveCount(0);
    await page.locator("button[aria-label=\"Open ENT Assistant\"]:visible").click();
    await expect(page.getByRole("dialog", { name: "ENT Assistant" })).toBeVisible();
  });
  test("conditions finder sits above the doctors: letters and search lead to condition pages (EN/HI)", async ({ page }) => {
    for (const [path, letter, name] of [["/", "S", /Sinusitis/], ["/hi/", "S", /साइनसाइटिस/]] as const) {
      await page.goto(path);
      const finder = page.locator("#cond-title").locator("xpath=ancestor::section");
      const [fy, dy] = await Promise.all([finder.boundingBox(), page.locator("#doc-title").boundingBox()]);
      expect(fy!.y).toBeLessThan(dy!.y);
      await finder.getByRole("button", { name: letter, exact: true }).click();
      await expect(finder.getByRole("link", { name })).toBeVisible();
      await finder.getByRole("button", { name: /^X/ }).click();
      await expect(finder.getByRole("status")).toContainText(/X/);
    }
  });
  test("ENT Assistant answers, refuses medical advice and escalates emergencies", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator('button[aria-label="Open ENT Assistant"]:visible').click();
    const panel = page.getByRole("dialog", { name: "ENT Assistant" });
    const input = panel.getByLabel("Type your question");
    await input.fill("hospital address"); await input.press("Enter");
    await expect(panel.getByText(/Singar Nagar/).first()).toBeVisible();
    await input.fill("which tablet should I take for ear pain"); await input.press("Enter");
    await expect(panel.getByText(/can.t diagnose/).last()).toBeVisible();
    await input.fill("I cannot breathe"); await input.press("Enter");
    await expect(panel.getByText(/call 112/i).first()).toBeVisible();
  });
  test("ENT Assistant books step by step and hands every choice to the booking page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate(() => sessionStorage.clear());
    await page.locator('button[aria-label="Open ENT Assistant"]:visible').click();
    const panel = page.getByRole("dialog", { name: "ENT Assistant" });
    await panel.getByRole("button", { name: "Book Appointment" }).click();
    await panel.getByRole("button", { name: /^Ear, Hearing/ }).click();
    await panel.getByRole("button", { name: "Just a consultation" }).click();
    await panel.getByRole("button", { name: /Dr\. Pankaj Srivastava/ }).click();
    await panel.locator("div.grid.grid-cols-2 button").first().click();
    await panel.locator("div.grid.grid-cols-3 button").first().click();
    const confirm = panel.getByRole("link", { name: "Confirm on the booking page" });
    const href = (await confirm.getAttribute("href"))!;
    expect(href).toMatch(/doctor=doc-dr-pankaj-srivastava&date=\d{4}-\d{2}-\d{2}&time=/);
    await expect(panel.getByRole("link", { name: "Or send on WhatsApp" })).toHaveAttribute("href", /wa\.me/);
    await page.goto(href);
    await expect(page.getByRole("heading", { name: "Choose a date and time" })).toBeVisible();
    // A doctor named in a typed request goes straight to that doctor; doctors without online slots offer WhatsApp and a callback.
    await page.goto("/");
    await page.locator('button[aria-label="Open ENT Assistant"]:visible').click();
    const input = panel.getByLabel("Type your question");
    await input.fill("mujhe dr gargi ko dikhana hai"); await input.press("Enter");
    await expect(panel.getByText(/Dr\. Gargi Shukla's appointments are arranged by the hospital team/)).toBeVisible();
    await expect(panel.getByRole("link", { name: "Request on WhatsApp" })).toBeVisible();
    await panel.getByRole("button", { name: "Our Services" }).click();
    await panel.getByRole("button", { name: /^Nose & Sinus/ }).click();
    await expect(panel.getByRole("link", { name: /Sinusitis & Sinus Surgery/ })).toHaveAttribute("href", "/sinus-surgery-in-lucknow/");
  });
  test("ENT Assistant suggestions follow the page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [path, expected] of [["/", "How can I book an appointment?"], ["/specialities/ear-hearing-balance/", "Explore available hearing services"], ["/sinus-surgery-in-lucknow/", "Learn about available sinus procedures"], ["/doctors/dr-pankaj-srivastava/", "Check consultation availability"], ["/contact-us/", "Get hospital directions"]] as const) {
      await page.goto(path);
      await page.evaluate(() => sessionStorage.clear());
      await page.locator('button[aria-label="Open ENT Assistant"]:visible').click();
      await expect(page.getByRole("dialog", { name: "ENT Assistant" }).getByText(expected)).toBeVisible();
    }
  });
  test("OPD token board renders without personal data", async ({ page }) => {
    await page.goto("/opd-queue/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("OPD Token Queue");
    await expect(page.getByText(/Token numbers only/).first()).toBeVisible();
  });
});

test.describe("appointment booking (end to end)", () => {
  test("book → status lookup rejects the wrong mobile → patient cancels", async ({ page, request }) => {
    const phone = uniquePhone();
    const reg = await request.post("/api/portal/auth/register", { headers: { Origin: ORIGIN }, data: { method: "mobile", fullName: "Test Patient", identifier: phone, password: "Ear-care-2026", confirm: "Ear-care-2026", consent: true, locale: "en" } });
    expect(reg.status()).toBe(201);
    const r = await request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: `pub-${Date.now()}-eeeeeeeeeeee`, doctorId: "any", date: nextWorkingDay(), window: "afternoon", name: "Test Patient", age: 30, phone, visitType: "new", consent: true, locale: "en" } });
    expect(r.status()).toBe(201);
    const ref = (await r.json()).reference as string;
    await page.goto(`/appointment-status/?ref=${ref}`);
    await page.locator("#st-ref").fill(ref);
    await page.getByLabel("Mobile number used for booking").fill(`8${phone.slice(1)}`);
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/No appointment matches/);
    await page.getByLabel("Mobile number used for booking").fill(phone);
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "requested");
    await expect(page.getByText("Afternoon (preferred)").first()).toBeVisible();
    // The booking belongs to the patient's account: this browser is not logged in, so changes need that login.
    await expect(page.getByTestId("login-to-manage")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel appointment" })).toHaveCount(0);
    const c = await request.post("/api/public/appointments/cancel", { headers: { Origin: ORIGIN }, data: { reference: ref, phone } });
    expect(c.status()).toBe(200);
    await page.reload(); await page.locator("#st-ref").fill(ref); await page.getByLabel("Mobile number used for booking").fill(phone); await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "cancelled");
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
  test("insurance page: TPA board list without caution notes, and Ayushman page", async ({ page }) => {
    await page.goto("/insurance-tpa/");
    await expect(page.getByText(/Listed on the hospital's TPA board/)).toBeVisible();
    await expect(page.getByText(/Empanelments change from time to time|For reference only/)).toHaveCount(0);
    await page.goto("/ayushman-bharat/");
    await expect(page.getByText(/Ayushman Card Accepted/).first()).toBeVisible();
  });
  test("patient portal is honest when OTP provider is not configured", async ({ page }) => {
    // The portal signs in with mobile/email and password. The SMS-code option (flag patient_sms_otp) stays hidden
    // until an SMS provider is approved, so patients are never offered a code that cannot be sent.
    await page.goto("/portal/");
    await expect(page).toHaveURL(/\/portal\/login\//);
    await expect(page.getByRole("button", { name: "Log in" }).first()).toBeVisible();
    await expect(page.getByText("SMS code", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Send code" })).toHaveCount(0);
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

test.describe("Dec 2026 client confirmations", () => {
  test("Google reviews section never sticks on loading and keeps working Google buttons (EN/HI)", async ({ page }) => {
    for (const [path, view, write] of [["/", "View All Google Reviews", "Write a Review"], ["/hi/", "सभी गूगल रिव्यू देखें", "रिव्यू लिखें"], ["/patient-testimonials/", "View All Google Reviews", "Write a Review"]] as const) {
      await page.goto(path);
      const viewAll = page.getByRole("link", { name: view }).first();
      await expect(viewAll).toHaveAttribute("href", /^https:\/\/(maps\.app\.goo\.gl|search\.google\.com)\//);
      await expect(page.getByRole("link", { name: write }).first()).toHaveAttribute("href", /^https:\/\/(share\.google|search\.google\.com)\//);
      await expect(page.getByText(/Loading Google reviews|गूगल रिव्यू लोड हो रहे हैं/)).toHaveCount(0);
    }
  });
  test("reviews carousel: dated Google rating snapshot, patient testimonials (not labelled Google), 3 cards, arrows and read more", async ({ page }) => {
    await page.goto("/patient-testimonials/");
    await expect(page.getByText(/Google rating · 545 reviews/)).toBeVisible();
    await expect(page.getByText(/Checked on/)).toHaveCount(0);
    const carousel = page.locator('[aria-roledescription="carousel"][aria-label="Google reviews"]');
    await expect(carousel).toBeVisible();
    await expect(carousel.locator('[aria-roledescription="slide"]')).toHaveCount(4);
    await expect(carousel.locator('[aria-roledescription="slide"]:not([aria-hidden="true"])')).toHaveCount(3);
    await expect(carousel.getByText("Patient testimonial")).toHaveCount(0);
    await expect(carousel.getByText("Posted on Google")).toHaveCount(0);
    await carousel.getByRole("button", { name: "Read more" }).first().click();
    await expect(carousel.getByRole("button", { name: "Read less" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Next reviews" }).click();
    await noOverflow(page);
  });
  test("medical facilities: the five confirmed facilities are listed and linked", async ({ page }) => {
    await page.goto("/facilities-diagnostics/");
    for (const id of ["hearing-aid-trial", "hearing-aid-programming", "sleep-lab", "ear-ct-diagnostics", "ear-nose-piercing"]) await expect(page.locator(`#${id}`)).toBeVisible();
    await page.goto("/");
    // The same names also appear in the department table; the facility list is the one under "Medical facilities".
    for (const name of ["Hearing Aid Trial", "Hearing Aid Programming", "Sleep Lab for Snoring", "Ear CT & Diagnostic Testing", "Ear & Nose Piercing"]) await expect(page.getByRole("link", { name, exact: true }).first()).toBeVisible();
  });
  test("dental care: confirmed treatments, appointment form and FAQs; no pending placeholders (EN/HI)", async ({ page }) => {
    await page.goto("/dental-care/");
    await expect(page.getByRole("heading", { name: "Dental Treatments" })).toBeVisible();
    await expect(page.getByText("Root canal treatment", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Request Dental Appointment" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/being confirmed|once confirmed|is confirming/i);
    await page.goto("/hi/dental-care/");
    await expect(page.getByRole("heading", { name: "दाँतों के इलाज", exact: true })).toBeVisible();
  });
  test("24x7 emergency and ambulance wording and approved legal pages are indexable-ready", async ({ page, request }) => {
    await page.goto("/patient-information/");
    await expect(page.locator("#emergency")).toContainText("24×7");
    const sm = await (await request.get("/sitemap.xml")).text();
    for (const p of ["/privacy-policy/", "/terms/"]) expect(sm).toContain(p);
  });
});

test.describe("14 Dec 2026 contact and 24x7 update", () => {
  for (const [path, open, street] of [["/contact-us/", "Open 24×7 – All Days", "56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005"], ["/hi/contact-us/", "24×7 खुला – सभी दिन", "56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग"]] as const) {
    test(`${path}: three click-to-call numbers, full address and 24x7 in header, page and footer`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      for (const area of [page.locator("main"), page.locator("footer")]) {
        for (const tel of ["+918604832357", "+915224010637", "+915224071220"]) await expect(area.locator(`a[href="tel:${tel}"]`).first()).toBeVisible();
        await expect(area.locator("address").first()).toContainText(street);
        await expect(area.getByText(open).first()).toBeVisible();
      }
      await expect(page.locator("header").getByText(open).first()).toBeVisible();
      const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
      expect(ld).toContain("+915224071220"); expect(ld).toContain("Seth Ghannumal Road");
    });
  }
});
