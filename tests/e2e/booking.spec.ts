import { test, expect, type Page } from "@playwright/test";
import { ACCOUNTS, E2E_PASSWORD, clearRateLimits } from "./global-setup";

const ORIGIN = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000").origin;
const SHOTS = "test-results/booking-screens";
const day = (offset: number) => new Date(Date.now() + 330 * 60_000 + offset * 86_400_000).toISOString().slice(0, 10);
let seq = 0;
const phoneNo = () => `9${String(Date.now()).slice(-7)}${String(++seq % 100).padStart(2, "0")}`;
const collectErrors = (page: Page) => { const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) errs.push(m.text()); }); return errs; };
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const form = (page: Page) => page.locator("form").filter({ has: page.locator("#bk-speciality") });
const selected = (page: Page, id: string) => page.locator(`#${id} option:checked`).textContent();

test.beforeEach(() => clearRateLimits());

async function login(page: Page) {
  await page.goto("/admin/login/");
  await page.getByLabel("Email").fill(ACCOUNTS.admin); await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
}

for (const lang of ["en", "hi"] as const) {
  for (const [device, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]] as const) {
    test(`booking works end to end (${lang}, ${device})`, async ({ page }) => {
      const hi = lang === "hi";
      const errs = collectErrors(page);
      await page.setViewportSize({ width, height });
      await page.goto(`${hi ? "/hi" : ""}/book-appointment/`);
      await page.waitForLoadState("networkidle");
      await noOverflow(page);
      // 4 departments + 18 services + General ENT Consultation
      await expect(page.locator("#bk-speciality option")).toHaveCount(23);
      await expect(page.locator("#bk-speciality optgroup")).toHaveCount(4);
      await expect(page.locator("#bk-doctor option")).toHaveCount(2); // any + the one verified active doctor
      const submit = form(page).locator('button[type="submit"]');
      await expect(submit).toBeEnabled(); // enabled only after the form has hydrated
      await page.screenshot({ path: `${SHOTS}/${lang}-${device}-1-form.png`, fullPage: true, caret: "initial" });

      await submit.click();
      await expect(page.locator("#bk-name-e")).toBeVisible();
      await expect(page.locator("#bk-age-e")).toBeVisible();
      await expect(page.locator("#bk-consent-e")).toBeVisible();
      await page.screenshot({ path: `${SHOTS}/${lang}-${device}-2-validation.png`, fullPage: true });

      await page.selectOption("#bk-speciality", "trt:trt-audiometry-in-lucknow");
      await page.selectOption("#bk-date", day(3));
      const morning = form(page).getByText(hi ? "सुबह" : "Morning", { exact: true });
      await morning.click();
      await page.fill("#bk-name", hi ? "आशा वर्मा" : "Asha Verma");
      await page.fill("#bk-age", "34");
      await page.fill("#bk-phone", "12345");
      await submit.click();
      await expect(page.locator("#bk-phone-e")).toBeVisible();
      const phone = phoneNo();
      await page.fill("#bk-phone", phone);
      await form(page).getByText(hi ? "डॉक्टर, विज़िट का प्रकार, संदेश (वैकल्पिक)" : "Doctor, visit type, message (optional)").click();
      await form(page).getByText(hi ? "फॉलो-अप विज़िट" : "Follow-up visit").click();
      await page.fill("#bk-message", "PRIVATE-NOTE-ear-pain");
      await form(page).locator('input[type="checkbox"]').check();
      await submit.click();

      const done = page.getByTestId("booking-confirmation");
      await expect(done).toBeVisible();
      const ref = (await page.getByTestId("reference").textContent())!.trim();
      expect(ref).toMatch(/^PEH-\d{6}-[A-Z2-9]{5}$/);
      await expect(done).toContainText(hi ? "लंबित: अस्पताल की पुष्टि बाकी" : "Pending: awaiting hospital confirmation");
      await expect(done).toContainText(hi ? "ऑडियोमेट्री" : "Audiometry");
      const href = (await page.getByTestId("wa-continue").getAttribute("href"))!;
      expect(href.startsWith("https://wa.me/918604832357?text=")).toBe(true);
      const text = decodeURIComponent(href.split("text=")[1]!);
      expect(text).toBe(await page.getByTestId("wa-preview").textContent());
      expect(text).toContain(ref);
      expect(text).not.toContain(phone);
      expect(text).not.toMatch(/PRIVATE-NOTE|Audiometry|ऑडियोमेट्री|34/);
      await noOverflow(page);
      await page.screenshot({ path: `${SHOTS}/${lang}-${device}-3-confirmation.png`, fullPage: true });

      // persisted: the status page reads it back from the database
      await page.goto(`${hi ? "/hi" : ""}/appointment-status/?ref=${ref}`);
      await page.locator("#st-ref").fill(ref);
      await page.locator("#st-phone").fill(phone);
      await page.locator('form button[type="submit"]').first().click();
      await expect(page.getByText(hi ? "लंबित" : "Pending", { exact: true })).toBeVisible();
      expect(errs).toEqual([]);
    });
  }
}

test("every booking button preselects the speciality or doctor it came from", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/audiometry-in-lucknow/");
  await page.getByRole("main").getByRole("link", { name: "Book Appointment" }).first().click();
  await expect(page).toHaveURL(/book-appointment\/\?/);
  await expect.poll(() => selected(page, "bk-speciality")).toBe("Audiometry");

  await page.goto("/specialities/nose-sinus/");
  await page.getByRole("main").getByRole("link", { name: "Book Appointment" }).first().click();
  await expect.poll(() => selected(page, "bk-speciality")).toBe("Nose & Sinus (any service)");

  await page.goto("/doctors/dr-pankaj-srivastava/");
  await page.getByRole("main").getByRole("link", { name: "Book Appointment" }).first().click();
  await expect.poll(() => selected(page, "bk-doctor")).toBe("Dr. Pankaj Srivastava");

  // mobile sticky button and mobile menu on a Hindi speciality page
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/hi/cochlear-implant-surgery-in-lucknow/");
  await page.getByRole("navigation", { name: /Quick actions/ }).getByRole("link", { name: "बुक" }).click();
  await expect(page).toHaveURL(/\/hi\/book-appointment\/\?from=mobile-bar&page=/);
  await expect.poll(() => selected(page, "bk-speciality")).toBe("कॉक्लियर इम्प्लांट");
  await page.goto("/hearing-aids/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Book Appointment", exact: true }).last().click();
  await expect(page).toHaveURL(/from=mobile-menu/);
  await expect.poll(() => selected(page, "bk-speciality")).toBe("Hearing Aids");
});

test("homepage booking form and footer reach the same system", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#bk-speciality")).toHaveCount(1);
  await expect(page.getByRole("contentinfo").locator('a[href="/book-appointment/?from=footer"]')).toHaveCount(1);
  await noOverflow(page);
});

test("server validation, duplicate protection and cross-site blocking", async ({ request }) => {
  const headers = { Origin: ORIGIN };
  const phone = phoneNo();
  const body = (key: string, over: object = {}) => ({ idempotencyKey: key, doctorId: "any", date: day(4), window: "evening", name: "Dup Check", age: 50, phone, visitType: "new", consent: true, locale: "en", ...over });
  for (const bad of [{ age: 200 }, { age: undefined }, { consent: false }, { phone: "123" }, { window: "midnight" }, { window: undefined }, { message: "x".repeat(501) }, { treatmentId: "trt-nope" }]) {
    const r = await request.post("/api/public/appointments", { headers, data: body(`bad-${Date.now()}-${Math.random()}-xxxx`.slice(0, 60), bad) });
    expect(r.status(), JSON.stringify(bad).slice(0, 60)).toBe(422);
    clearRateLimits();
  }
  const key = `dup-${Date.now()}-aaaaaaaaaaaa`;
  const first = await request.post("/api/public/appointments", { headers, data: body(key) });
  expect(first.status()).toBe(201);
  const replay = await request.post("/api/public/appointments", { headers, data: body(key) });
  expect(replay.status()).toBe(200);
  expect((await replay.json()).reference).toBe((await first.json()).reference);
  const second = await request.post("/api/public/appointments", { headers, data: body(`dup-${Date.now()}-bbbbbbbbbbbb`) });
  expect(second.status()).toBe(409);
  expect((await request.post("/api/public/appointments", { headers: { Origin: "https://evil.example" }, data: body(`x-${Date.now()}-cccccccccccc`) })).status()).toBe(403);
  const avail = await (await request.get(`/api/public/availability?for=booking&doctor=any&date=${day(4)}`)).json();
  expect(avail.mode).toBe("preference");
  expect(JSON.stringify(avail)).not.toMatch(/patient|phone|"name"|"reference"|remaining|capacity/i);
});

test("admin: manage a request, holidays block dates, live slots follow the flag", async ({ page, request }) => {
  const headers = { Origin: ORIGIN };
  const phone = phoneNo();
  const made = await (await request.post("/api/public/appointments", { headers, data: { idempotencyKey: `adm-${Date.now()}-dddddddddddd`, doctorId: "any", date: day(5), window: "morning", name: "Admin Flow", age: 8, message: "Please call", phone, visitType: "new", consent: true, locale: "en", treatmentId: "trt-endoscopy", entryPoint: "footer" } })).json();
  expect(made.status).toBe("requested");
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await page.screenshot({ path: `${SHOTS}/admin-1-dashboard.png`, fullPage: true });
  await page.goto(`/admin/appointments/?view=pending&service=trt-endoscopy&doctor=doc-dr-pankaj-srivastava&from=${day(5)}&to=${day(5)}&q=${phone}`);
  await expect(page.getByRole("link", { name: made.reference })).toBeVisible();
  await expect(page.getByRole("link", { name: "WhatsApp Admin Flow" })).toHaveAttribute("href", new RegExp(`wa\\.me/91${phone}`));
  await expect(page.getByRole("link", { name: "Call Admin Flow" })).toHaveAttribute("href", `tel:+91${phone}`);
  await page.screenshot({ path: `${SHOTS}/admin-2-list.png`, fullPage: true });
  await page.getByRole("link", { name: made.reference }).click();
  const badge = page.locator("span.rounded-full.bg-navy");
  await expect(badge).toHaveText("Pending");
  await expect(page.getByText("Please call", { exact: true })).toBeVisible();
  await page.getByText("More details").click();
  await expect(page.getByText("footer", { exact: true })).toBeVisible();
  await page.locator("#confirmed-time").fill("11:15");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(badge).toHaveText("Confirmed");
  await expect(page.getByText("Morning · 11:15 AM")).toBeVisible();
  await page.getByText("Reschedule and other actions").click();
  await page.locator("#rs-d").fill(day(6)); await page.locator("#rs-w").selectOption("evening");
  await page.getByRole("button", { name: "Reschedule" }).click();
  await expect(badge).toHaveText("Rescheduled");
  await page.getByText("Notes and history").click();
  await expect(page.getByRole("heading", { name: "Appointment history" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/admin-3-detail.png`, fullPage: true });

  // a hospital holiday entered in the admin panel closes the date on the public form
  const holiday = day(20);
  await page.goto("/admin/r/exceptions/new/");
  await page.getByLabel(/^Date/).fill(holiday);
  await page.getByLabel(/^Kind/).selectOption("closed");
  await page.getByLabel(/^Reason/).fill("E2E holiday");
  await page.getByRole("button", { name: /Create|Save/ }).first().click();
  await expect.poll(async () => ((await (await request.get(`/api/public/availability?for=booking&doctor=any&date=${holiday}`)).json()).windows as { available: boolean }[]).some((w) => w.available)).toBe(false);

  // live slot booking is off by default; switching it on shows real schedule slots for the doctor
  const live = () => request.get(`/api/public/availability?for=booking&doctor=doc-dr-pankaj-srivastava&date=${day(5)}`).then((r) => r.json());
  expect((await live()).mode).toBe("preference");
  await page.goto("/admin/settings/");
  const row = page.locator("li", { hasText: "live_slot_booking" }).first();
  await row.getByRole("button", { name: /Off — click to turn on/ }).click();
  await expect.poll(async () => (await live()).mode).toBe("slot");
  await page.goto("/admin/settings/");
  await page.locator("li", { hasText: "live_slot_booking" }).first().getByRole("button", { name: /On — click to turn off/ }).click();
  await expect.poll(async () => (await live()).mode).toBe("preference");
});
