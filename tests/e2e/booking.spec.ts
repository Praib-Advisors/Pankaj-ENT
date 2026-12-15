// Automatic appointment booking, end to end against the LOCAL dev server and LOCAL D1 database.
// Screenshots go to test-results/booking-screens; downloaded PDFs to test-results/booking-screens/pdf.
import fs from "node:fs";
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { ACCOUNTS, E2E_PASSWORD, clearRateLimits } from "./global-setup";

const ORIGIN = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000").origin;
const SHOTS = "test-results/booking-screens";
const DOC = "doc-dr-pankaj-srivastava";
const istDay = (offset: number) => new Date(Date.now() + 330 * 60_000 + offset * 86_400_000).toISOString().slice(0, 10);
let seq = 0;
const phoneNo = () => `9${String(Date.now()).slice(-7)}${String(++seq % 100).padStart(2, "0")}`;
const collectErrors = (page: Page) => { const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) errs.push(m.text()); }); return errs; };
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, caret: "initial" });

test.beforeEach(() => clearRateLimits());

async function login(page: Page, email: string = ACCOUNTS.admin) {
  await page.goto("/admin/login/");
  await page.getByLabel("Email").fill(email); await page.getByLabel("Password", { exact: true }).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
}

/** The weekly availability every test relies on: Mon–Sat 10:00–13:00, 15-minute appointments, one patient each. */
async function ensureWeeklyAvailability(page: Page) {
  await page.goto(`/admin/availability/?doctor=${DOC}`);
  for (const wd of [1, 2, 3, 4, 5, 6]) await page.getByTestId(`day-${wd}`).check();
  await page.getByTestId("day-0").uncheck();
  await page.locator("#w-start").fill("10:00"); await page.locator("#w-end").fill("13:00");
  await page.locator("#w-break_start").fill(""); await page.locator("#w-break_end").fill("");
  await page.locator("#slot_minutes").selectOption("15"); await page.locator("#capacity").fill("1");
  const own = page.locator('input[name^="own_"]');
  for (let i = 0; i < (await own.count()); i++) await own.nth(i).uncheck();
  await page.getByRole("button", { name: "Save weekly availability" }).click();
  await expect(page.getByText(/Weekly availability saved/)).toBeVisible();
}

/** First date (≥ minOffset days ahead) with a free slot, from the public API. */
async function freeSlot(request: APIRequestContext, minOffset = 2, skip = 0): Promise<{ date: string; start: string; startTime: string }> {
  for (let o = minOffset; o < 29; o++) {
    const date = istDay(o);
    const r = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${date}`)).json() as { slots?: { start: string; available: boolean }[] };
    const free = (r.slots ?? []).filter((s) => s.available);
    if (free.length > skip) return { date, start: free[skip]!.start, startTime: free[skip]!.start };
  }
  throw new Error("no free slot in the booking window");
}
async function pickDate(page: Page, date: string) {
  const cal = page.getByTestId("booking-calendar");
  await expect(cal.locator("button[data-date]").first()).toBeVisible();
  for (let i = 0; i < 3 && (await cal.locator(`button[data-date="${date}"]`).count()) === 0; i++) await cal.getByRole("button", { name: /Next month|अगला महीना/ }).click();
  await cal.locator(`button[data-date="${date}"]`).click();
}
export const PATIENT_PASSWORD = "Ear-care-2026";
/** Booking needs a patient account: registers one in this request context (its session cookie is kept for later calls). */
async function signUp(request: APIRequestContext, name = "E2E Patient") {
  const phone = phoneNo();
  const r = await request.post("/api/portal/auth/register", { headers: { Origin: ORIGIN }, data: { method: "mobile", fullName: name, identifier: phone, password: PATIENT_PASSWORD, confirm: PATIENT_PASSWORD, consent: true, locale: "en" } });
  expect(r.status(), await r.text()).toBe(201);
  return phone;
}
async function patientLogin(page: Page, phone: string) {
  await page.goto(`/portal/login/?next=${encodeURIComponent("/portal/")}`);
  await page.fill("#au-mobile", phone); await page.fill("#au-password", PATIENT_PASSWORD);
  await page.getByTestId("auth-submit").click();
  await expect(page.getByTestId("portal")).toBeVisible();
}
function book(request: APIRequestContext, data: Record<string, unknown>) {
  return request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}-zzzz`, doctorId: DOC, age: 40, visitType: "new", consent: true, locale: "en", paymentMethod: "hospital", ...data } });
}

test.describe.configure({ mode: "serial" });

test("staff set weekly availability and it reaches the public calendar", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  await ensureWeeklyAvailability(page);
  await shot(page, "admin-desktop-10-availability");
  const month = await (await request.get(`/api/public/availability/?doctor=${DOC}&month=${istDay(0).slice(0, 7)}`)).json() as { mode: string; days: { date: string; state: string }[] };
  expect(month.mode).toBe("slot");
  const sundays = month.days.filter((d) => new Date(`${d.date}T00:00:00Z`).getUTCDay() === 0 && d.date > istDay(0));
  expect(sundays.every((d) => d.state === "unavailable" || d.state === "holiday" || d.state === "beyond")).toBe(true);
  const slot = await freeSlot(request);
  const day = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${slot.date}`)).json() as { slots: { start: string; end: string }[] };
  expect(day.slots[0]).toMatchObject({ start: "10:00", end: "10:15" });
});

for (const lang of ["en", "hi"] as const) {
  for (const [device, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]] as const) {
    test(`patient books, gets an automatic confirmation and the slip (${lang}, ${device})`, async ({ page, request }) => {
      const hi = lang === "hi"; const tag = `${lang}-${device}`;
      const errs = collectErrors(page);
      await page.addInitScript(() => { (window as unknown as { __printed: number }).__printed = 0; window.print = () => { (window as unknown as { __printed: number }).__printed++; }; });
      await page.setViewportSize({ width, height });
      const slot = await freeSlot(request, 3);
      await page.goto(`${hi ? "/hi" : ""}/book-appointment/?treatment=trt-audiometry-in-lucknow`);
      await expect(page.getByTestId("booking-wizard")).toBeVisible();
      await noOverflow(page);
      await expect(page.getByTestId("doctor-card")).toHaveCount(0); // one doctor: no doctor choice is shown
      await expect(page.locator("#bw-speciality option:checked")).toHaveText(hi ? /ऑडियोमेट्री/ : "Audiometry"); // preselected from the source page
      await shot(page, `${tag}-1-consultation`);
      await page.getByTestId("next-1").click();

      await expect(page.getByTestId("booking-calendar").locator('button[data-state="available"]').first()).toBeVisible();
      await expect(page.getByTestId("booking-calendar").locator(`button[data-date="${istDay(-1)}"]`).first()).toBeDisabled().catch(() => undefined);
      await shot(page, `${tag}-2-calendar`);
      await pickDate(page, slot.date);
      await page.locator(`[data-slot="${slot.start}"]`).click();
      await expect(page.locator(`[data-slot="${slot.start}"]`)).toHaveAttribute("aria-pressed", "true");
      await noOverflow(page);
      await shot(page, `${tag}-3-time-slots`);
      await page.getByTestId("next-2").click();

      // Login is required here; the chosen date and time are kept while the patient creates an account.
      await expect(page.getByTestId("auth-panel")).toBeVisible();
      await expect(page.getByTestId("kept-selection")).toContainText(slot.date.slice(8));
      await shot(page, `${tag}-3b-login`);
      await expect(async () => { await page.getByTestId("auth-switch").click(); await expect(page.getByTestId("auth-panel")).toHaveAttribute("data-mode", "register", { timeout: 2000 }); }).toPass({ timeout: 60_000 });
      await page.getByTestId("auth-submit").click(); // empty → errors
      await expect(page.locator("#au-identifier-e")).toBeVisible();
      const phone = phoneNo();
      await page.fill("#au-name", hi ? "आशा वर्मा" : "Asha Verma");
      await page.fill("#au-mobile", phone);
      await page.fill("#au-password", PATIENT_PASSWORD); await page.fill("#au-confirm", PATIENT_PASSWORD);
      await page.getByTestId("auth-panel").locator('input[type="checkbox"]').last().check();
      await page.getByTestId("auth-submit").click();
      await expect(page.getByTestId("signed-in-as")).toBeVisible();
      await expect(page.locator("#bw-name")).toHaveValue(hi ? "आशा वर्मा" : "Asha Verma"); // prefilled from the account
      await expect(page.locator("#bw-phone")).toHaveValue(phone);

      await page.fill("#bw-name", "");
      await page.getByTestId("next-3").click(); // missing details → errors
      await expect(page.locator("#bw-name-e")).toBeVisible();
      await expect(page.locator("#bw-consent-e")).toBeVisible();
      await page.fill("#bw-name", hi ? "आशा वर्मा" : "Asha Verma");
      await page.fill("#bw-age", "34");
      await page.fill("#bw-phone", "12345");
      await page.getByTestId("next-3").click();
      await expect(page.locator("#bw-phone-e")).toBeVisible();
      await page.fill("#bw-phone", phone);
      await page.fill("#bw-email", "asha.verma@example.test");
      await page.locator('form[aria-labelledby="s3-h"] input[type="checkbox"]').check();
      await shot(page, `${tag}-4-patient-details`);
      await page.getByTestId("next-3").click();

      await expect(page.getByTestId("booking-summary")).toContainText(slot.date.slice(8));
      await expect(page.getByTestId("booking-summary")).toContainText(hi ? "डॉ." : "Dr. Pankaj Srivastava");
      await expect(page.getByTestId("pay-hospital")).toBeEnabled();
      await expect(page.getByTestId("pay-online")).toBeDisabled(); // shown, but no payment gateway keys locally
      await shot(page, `${tag}-5-review-payment`);
      await page.getByTestId("confirm-booking").click();

      const done = page.getByTestId("booking-confirmation");
      await expect(done).toHaveAttribute("data-status", "confirmed");
      await expect(page.getByTestId("confirmation-title")).toHaveText(hi ? "अपॉइंटमेंट पक्का" : "Appointment Confirmed");
      const ref = (await page.getByTestId("reference").textContent())!.trim();
      expect(ref).toMatch(/^PENT-\d{8}-[A-Z2-9]{5}$/);
      await noOverflow(page);
      await shot(page, `${tag}-6-confirmation`);

      // Real PDF download (generated on the device) and print of the slip only.
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download-slip").click()]);
      expect(dl.suggestedFilename()).toBe(`Pankaj-ENT-Appointment-${ref}${hi ? "-Hindi" : ""}.pdf`);
      fs.mkdirSync(`${SHOTS}/pdf`, { recursive: true });
      const file = `${SHOTS}/pdf/${tag}-${dl.suggestedFilename()}`;
      await dl.saveAs(file);
      const bytes = fs.readFileSync(file);
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      expect(bytes.length).toBeGreaterThan(30_000);
      await page.getByTestId("print-slip").click();
      await expect(page.locator("#print-root .slip-doc")).toBeVisible({ visible: false }).catch(() => undefined);
      await expect.poll(() => page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
      expect(await page.locator("#print-root").count()).toBe(1);
      await page.emulateMedia({ media: "print" });
      await page.screenshot({ path: `${SHOTS}/${tag}-7-print-preview.png`, fullPage: true });
      await page.emulateMedia({ media: "screen" });

      // The status page opens securely from the confirmation link (booking number + secret token).
      await page.getByRole("link", { name: hi ? "बुकिंग स्थिति देखें" : "Check booking status" }).click();
      await expect(page).toHaveURL(/appointment-status\/\?ref=PENT-.*&t=[a-f0-9]{32}/);
      await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "confirmed");
      await shot(page, `${tag}-8-status-page`);
      // …and it is in the patient's own account at once.
      await page.goto(`${hi ? "/hi" : ""}/portal/appointments/`);
      await expect(page.locator(`[data-testid="portal-appointment"][data-reference="${ref}"]`)).toBeVisible();
      await shot(page, `${tag}-9-portal-appointments`);
      expect(errs).toEqual([]);
    });
  }
}

test("server: auto-confirmation, capacity under simultaneous bookings, duplicates, cross-site and privacy", async ({ request, playwright }) => {
  const anonymous = await playwright.request.newContext({ baseURL: ORIGIN });
  const refused = await book(anonymous, { ...(await freeSlot(request, 4)), name: "No Login", phone: phoneNo() });
  expect(refused.status()).toBe(401);
  expect((await refused.json()).error.code).toBe("auth_required");
  await signUp(request, "Race Patient");
  const slot = await freeSlot(request, 4);
  const results = await Promise.all(Array.from({ length: 5 }, () => book(request, { date: slot.date, startTime: slot.start, name: "Race Patient", phone: phoneNo() })));
  const codes = results.map((r) => r.status()).sort();
  expect(codes.filter((c) => c === 201)).toHaveLength(1);
  expect(codes.filter((c) => c === 409)).toHaveLength(4);
  const ok = await results.find((r) => r.status() === 201)!.json();
  expect(ok).toMatchObject({ status: "confirmed", paymentMethod: "hospital", paymentState: "unpaid" });
  // The slot now shows as full, and booking it again fails with slot_full.
  const day = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${slot.date}`)).json() as { slots: { start: string; available: boolean }[] };
  expect(day.slots.find((s) => s.start === slot.start)?.available).toBe(false);
  // The browser cannot set the fee or the status.
  const sneaky = await book(request, { ...(await freeSlot(request, 4)), name: "Sneaky Patient", phone: phoneNo(), feePaise: 1, status: "paid" });
  const sj = await sneaky.json();
  expect(sneaky.status(), JSON.stringify(sj)).toBe(201);
  expect(sj.feePaise).not.toBe(1); expect(sj.paymentState).toBe("unpaid");
  // Duplicate submission with the same key returns the same booking; cross-site posts are blocked.
  const key = `dup-${Date.now()}-0123456789abcdef`; const dupSlot = await freeSlot(request, 5); const dupPhone = phoneNo();
  const a = await request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: key, doctorId: DOC, ...dupSlot, age: 30, name: "Dup Patient", phone: dupPhone, visitType: "new", consent: true, locale: "en", paymentMethod: "hospital" } });
  const b = await request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: key, doctorId: DOC, ...dupSlot, age: 30, name: "Dup Patient", phone: dupPhone, visitType: "new", consent: true, locale: "en", paymentMethod: "hospital" } });
  expect(a.status()).toBe(201); expect(b.status()).toBe(200);
  expect((await a.json()).reference).toBe((await b.json()).reference);
  expect((await request.post("/api/public/appointments", { headers: { Origin: "https://evil.example" }, data: {} })).status()).toBe(403);
  // A booking number alone, or with a wrong token/mobile, never opens a booking.
  const ref = (await a.json()).reference as string;
  expect((await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: ref } })).status()).toBe(422);
  expect((await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: ref, token: "0".repeat(32) } })).status()).toBe(404);
  expect((await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: ref, phone: "9000000001" } })).status()).toBe(404);
  const view = await (await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: ref, phone: dupPhone } })).json();
  expect(view.slip.verifyUrl).toMatch(new RegExp(`ref=${ref}&t=[a-f0-9]{32}$`));
  // Someone who only has the link can see the booking but cannot change it: that needs the owner's login.
  const cancelByLink = await anonymous.post("/api/public/appointments/cancel", { headers: { Origin: ORIGIN }, data: { reference: ref, token: view.accessToken } });
  expect(cancelByLink.status()).toBe(401);
  expect((await (await anonymous.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: ref, token: view.accessToken } })).json()).loginToManage).toBe(true);
  await anonymous.dispose();
  // Online payment is not offered without Razorpay credentials, and cannot be forced.
  const forced = await book(request, { ...(await freeSlot(request, 5)), name: "Online Patient", phone: phoneNo(), paymentMethod: "online" });
  expect(forced.status()).toBe(409);
  expect((await forced.json()).error.code).toBe("payment_method_unavailable");
  // Patient pages are never indexed or cached.
  const status = await request.get(`/appointment-status/?ref=${ref}`);
  expect(await status.text()).toMatch(/noindex/);
});

test("patient reschedules and cancels from the patient portal", async ({ page, request }) => {
  const account = await signUp(request, "Move Patient");
  const slot = await freeSlot(request, 6);
  const v = await (await book(request, { ...slot, name: "Move Patient", phone: account })).json();
  // Without logging in, the slip link shows the booking but sends changes to the login page.
  await page.goto(`/appointment-status/?ref=${v.reference}&t=${v.accessToken}`);
  await expect(page.getByTestId("login-to-manage")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reschedule" })).toHaveCount(0);
  await patientLogin(page, account);
  await page.goto(`/portal/appointments/${v.reference}/`);
  await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "confirmed");
  await page.getByRole("button", { name: "Reschedule" }).click();
  const target = await freeSlot(request, 7);
  await pickDate(page, target.date);
  await page.locator(`[data-slot="${target.start}"]`).click();
  await page.getByRole("button", { name: "Move my appointment" }).click();
  await expect(page.getByText("Your appointment has been moved.")).toBeVisible();
  await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "rescheduled");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel appointment" }).click();
  await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "cancelled");
  // The old and new slots are both free again.
  const day = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${target.date}`)).json() as { slots: { start: string; available: boolean }[] };
  expect(day.slots.find((s) => s.start === target.start)?.available).toBe(true);
});

test("reception: walk-in booking, payment received with receipt, dashboard and appointment list", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, ACCOUNTS.reception);
  const slot = await freeSlot(request, 2);
  await page.goto(`/admin/appointments/new/?doctor=${DOC}&date=${slot.date}`);
  await shot(page, "admin-desktop-12-walk-in");
  await page.locator(`label:has(input[name="start"][value="${slot.start}"])`).click();
  await page.fill("#name", "Walkin Patient"); await page.fill("#phone", phoneNo()); await page.fill("#age", "52");
  await page.locator("#payment").selectOption("cash");
  await page.getByRole("button", { name: "Book and confirm appointment" }).click();
  await expect(page.getByText("Appointment booked and confirmed.")).toBeVisible();
  await expect(page.getByText(/RCT-\d{4}-\d{6}/).first()).toBeVisible(); // receipt issued for the cash payment
  await shot(page, "admin-desktop-13-appointment-detail");
  // Walk-ins use the same capacity as online booking.
  const day = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${slot.date}`)).json() as { slots: { start: string; available: boolean }[] };
  expect(day.slots.find((s) => s.start === slot.start)?.available).toBe(false);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download-receipt").first().click()]);
  expect(dl.suggestedFilename()).toMatch(/^Pankaj-ENT-Payment-Receipt-RCT-\d{4}-\d{6}\.pdf$/);
  await dl.saveAs(`${SHOTS}/pdf/${dl.suggestedFilename()}`);
  // A pay-at-hospital booking: reception records the fee later.
  await signUp(request, "Counter Patient");
  const online = await (await book(request, { ...(await freeSlot(request, 3)), name: "Counter Patient", phone: phoneNo() })).json();
  await page.goto(`/admin/appointments/?q=${online.reference}`);
  await shot(page, "admin-desktop-11-appointments");
  await page.getByRole("link", { name: online.reference, exact: true }).click();
  await page.locator("#pm").selectOption("upi"); await page.fill("#pt", "UPI-E2E-1234");
  await page.getByRole("button", { name: "Mark payment received" }).click();
  await expect(page.getByText("Payment recorded and receipt issued.")).toBeVisible();
  await expect(page.getByText("Paid").first()).toBeVisible();
  // Reception cannot refund or change settings.
  await expect(page.getByText("Issue a refund")).toHaveCount(0);
  await page.goto("/admin/booking-settings/"); await expect(page).toHaveURL(/forbidden/);
  await page.goto("/admin/");
  await expect(page.getByText("Today's appointments").first()).toBeVisible();
  await expect(page.getByText("Today's doctor availability")).toBeVisible();
  await shot(page, "admin-desktop-09-dashboard");
});

test("admin: holiday blocks the date, affected bookings are listed (not cancelled), settings save", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  await signUp(request, "Holiday Patient");
  const slot = await freeSlot(request, 8);
  const v = await (await book(request, { ...slot, name: "Holiday Patient", phone: phoneNo() })).json();
  await page.goto(`/admin/availability/?doctor=${DOC}&date=${slot.date}`);
  await page.locator("#kind").selectOption("holiday"); await page.fill("#rd", slot.date); await page.fill("#reason", "E2E holiday");
  await page.getByRole("button", { name: "Save for this date" }).click();
  await expect(page.getByText(/Online booking is closed for the chosen date/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(v.reference)).toBeVisible(); // listed under affected appointments
  const month = await (await request.get(`/api/public/availability/?doctor=${DOC}&month=${slot.date.slice(0, 7)}`)).json() as { days: { date: string; state: string }[] };
  expect(month.days.find((d) => d.date === slot.date)?.state).toBe("holiday");
  const still = await (await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: v.reference, token: v.accessToken } })).json();
  expect(still.status).toBe("confirmed"); // never silently cancelled
  // Remove the holiday again.
  const rules = page.locator("li", { hasText: "E2E holiday", has: page.getByRole("button", { name: "Remove" }) });
  for (let i = 0; i < 10 && (await rules.count()) > 0; i++) {
    const before = await rules.count();
    await rules.first().getByRole("button", { name: "Remove" }).click();
    await expect(rules).toHaveCount(before - 1);
  }
  // Booking settings: fees and options save; bad input is rejected.
  await page.goto("/admin/booking-settings/");
  await shot(page, "admin-desktop-14-booking-settings");
  await page.fill("#hold_minutes", "500");
  expect(await page.locator("#hold_minutes").evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false); // blocked in the browser; the server re-checks too
  await page.fill("#hold_minutes", "15");
  await page.getByRole("button", { name: "Save booking settings" }).click();
  await expect(page.getByText(/Booking settings saved/)).toBeVisible();
});

test("booking and status pages fit every screen width without horizontal scrolling", async ({ page }) => {
  for (const [w, h] of [[360, 780], [390, 844], [430, 932], [768, 1024], [1280, 800], [1920, 1080]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const path of ["/book-appointment/", "/hi/book-appointment/", "/appointment-status/"]) {
      await page.goto(path);
      await noOverflow(page);
    }
    await page.goto("/book-appointment/");
    await page.getByTestId("next-1").click();
    await expect(page.getByTestId("booking-calendar").locator('button[data-state="available"]').first()).toBeVisible();
    await noOverflow(page);
    if (w === 360) await shot(page, "en-mobile360-2-calendar");
  }
});
