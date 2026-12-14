// Patient accounts and portal, end to end against the LOCAL dev server and LOCAL D1 (emails go to the local test outbox).
import fs from "node:fs";
import { test, expect as baseExpect, type Page, type APIRequestContext } from "@playwright/test";
import { ACCOUNTS, E2E_PASSWORD, clearRateLimits } from "./global-setup";

// Full-page navigations into the portal can take a while on a freshly started dev server (first compile).
const expect = baseExpect.configure({ timeout: 45_000 });
const ORIGIN = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000").origin;
const SHOTS = "test-results/portal-screens";
const DOC = "doc-dr-pankaj-srivastava";
const PW = "Ear-care-2026";
const istDay = (o: number) => new Date(Date.now() + 330 * 60_000 + o * 86_400_000).toISOString().slice(0, 10);
let seq = 0;
const phoneNo = () => `8${String(Date.now()).slice(-7)}${String(++seq % 100).padStart(2, "0")}`;
const emailAddr = () => `patient.${Date.now()}.${++seq}@example.test`;
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const shot = (page: Page, name: string) => { fs.mkdirSync(SHOTS, { recursive: true }); return page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, caret: "initial" }); };

test.beforeEach(() => clearRateLimits());
test.describe.configure({ mode: "serial", timeout: 240_000 });

/** First bookable slot from `minOffset` days ahead, skipping `skipDate` (one patient may hold only one booking per doctor per day). */
async function freeSlot(request: APIRequestContext, minOffset = 3, skipDate?: string): Promise<{ date: string; startTime: string }> {
  for (let o = minOffset; o < 29; o++) {
    const date = istDay(o);
    if (date === skipDate) continue;
    const r = await (await request.get(`/api/public/availability/?doctor=${DOC}&date=${date}`)).json() as { slots?: { start: string; available: boolean }[] };
    const free = (r.slots ?? []).find((s) => s.available);
    if (free) return { date, startTime: free.start };
  }
  throw new Error("no free slot");
}
/** Shows the month that contains `date` (moving back or forward) and selects it. */
async function pickDate(page: Page, date: string) {
  const cal = page.getByTestId("booking-calendar");
  await expect(cal.locator("button[data-date]").first()).toBeVisible();
  for (let i = 0; i < 6 && (await cal.locator(`button[data-date="${date}"]`).count()) === 0; i++) {
    const shown = (await cal.locator("button[data-date]").first().getAttribute("data-date"))!.slice(0, 7);
    await cal.getByRole("button", { name: shown > date.slice(0, 7) ? "Previous month" : "Next month" }).click();
    await expect(cal.locator("button[data-date]").first()).not.toHaveAttribute("data-date", new RegExp(`^${shown}`));
  }
  await cal.locator(`button[data-date="${date}"]`).click();
}
/** Clicks until the page has finished loading its scripts (a click before that does nothing). */
async function clickUntil(page: Page, testId: string, done: () => Promise<void>) {
  await expect(async () => { await page.getByTestId(testId).click(); await done(); }).toPass({ timeout: 90_000, intervals: [1000, 2000, 4000] });
}
const toRegister = (page: Page) => clickUntil(page, "auth-switch", () => baseExpect(page.getByTestId("auth-panel")).toHaveAttribute("data-mode", "register", { timeout: 2000 }));
const toEmailTab = (page: Page) => clickUntil(page, "tab-email", () => baseExpect(page.locator("#au-email")).toBeVisible({ timeout: 2000 }));
async function register(request: APIRequestContext, o: { method: "mobile" | "email"; identifier: string; name?: string }) {
  const r = await request.post("/api/portal/auth/register", { headers: { Origin: ORIGIN }, data: { method: o.method, fullName: o.name ?? "Portal Patient", identifier: o.identifier, password: PW, confirm: PW, consent: true, locale: "en" } });
  expect(r.status(), await r.text()).toBe(201);
  return r.json();
}
async function book(request: APIRequestContext, name: string, phone: string) {
  const slot = await freeSlot(request);
  const r = await request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: `pt-${Date.now()}-${Math.random().toString(36).slice(2)}-zz`, doctorId: DOC, ...slot, age: 41, name, phone, visitType: "new", consent: true, locale: "en", paymentMethod: "hospital" } });
  expect(r.status(), await r.text()).toBe(201);
  return { ...(await r.json() as { reference: string; accessToken: string }), date: slot.date };
}
/** The newest email that would have been sent to this address (local development outbox — nothing is delivered). */
async function lastEmail(request: APIRequestContext, to: string) {
  const r = await (await request.get(`/api/dev/emails?to=${encodeURIComponent(to)}`)).json() as { emails: { template: string; subject: string; text_body: string }[] };
  const mail = r.emails[0];
  if (!mail) throw new Error(`no test email for ${to}`);
  return mail;
}
const linkIn = (text: string) => /(https?:\/\/\S+\?t=[\w-]+)/.exec(text)![1]!.replace(/^https?:\/\/[^/]+/, "");
async function uiLogin(page: Page, method: "mobile" | "email", identifier: string, password = PW) {
  if (method === "email") await toEmailTab(page);
  await page.fill(method === "mobile" ? "#au-mobile" : "#au-email", identifier);
  await page.fill("#au-password", password);
  await page.getByTestId("auth-submit").click();
}

test("register with mobile, log in with password, wrong password and unknown account look the same", async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/portal/");
  await expect(page).toHaveURL(/\/portal\/login\/\?next=/); // the portal requires a login
  await expect(page.getByTestId("account-link-desktop")).toContainText("Patient Login");
  await shot(page, "desktop-1-login");
  await toRegister(page);
  await page.getByTestId("auth-submit").click();
  await expect(page.locator("#au-fullName-e")).toBeVisible();
  const phone = phoneNo();
  await page.fill("#au-name", "Meera Nair"); await page.fill("#au-mobile", phone);
  await page.fill("#au-password", "short"); await page.fill("#au-confirm", "short");
  await page.getByTestId("auth-panel").locator('input[type="checkbox"]').last().check();
  await page.getByTestId("auth-submit").click();
  await expect(page.locator("#au-password-e")).toBeVisible();
  await page.fill("#au-password", PW); await page.fill("#au-confirm", PW);
  await shot(page, "desktop-2-register");
  await page.getByTestId("auth-submit").click();
  await expect(page.getByTestId("portal")).toBeVisible();
  await expect(page.getByTestId("account-link-desktop")).toContainText("My Account");
  await shot(page, "desktop-3-overview-empty");

  // Same number again → not a second account.
  const dup = await request.post("/api/portal/auth/register", { headers: { Origin: ORIGIN }, data: { method: "mobile", fullName: "Someone Else", identifier: phone, password: PW, confirm: PW, consent: true } });
  expect(dup.status()).toBe(409);
  // Wrong password and unknown number give the same generic answer.
  const wrong = await request.post("/api/portal/auth/login", { headers: { Origin: ORIGIN }, data: { method: "mobile", identifier: phone, password: "Wrong-pass-1" } });
  const unknown = await request.post("/api/portal/auth/login", { headers: { Origin: ORIGIN }, data: { method: "mobile", identifier: "7000000001", password: "Wrong-pass-1" } });
  expect([wrong.status(), unknown.status()]).toEqual([401, 401]);
  expect((await wrong.json()).error).toEqual((await unknown.json()).error);

  await page.getByTestId("logout").click();
  await expect(page).toHaveURL(/\/portal\/login\//);
  await uiLogin(page, "mobile", phone, "Wrong-pass-1");
  await expect(page.getByTestId("auth-panel").getByRole("alert")).toContainText("do not match");
  await page.fill("#au-password", PW); await page.getByTestId("auth-submit").click();
  await expect(page.getByTestId("portal")).toBeVisible();
  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === "pent_patient")!;
  expect(session.httpOnly).toBe(true);
  expect(session.sameSite).toBe("Lax");
});

test("register with email, verify through the emailed link, reset a forgotten password", async ({ page, request }) => {
  const email = emailAddr();
  await page.goto("/portal/login/?mode=register");
  await toEmailTab(page);
  await page.fill("#au-name", "Ravi Kumar"); await page.fill("#au-email", email);
  await page.fill("#au-password", PW); await page.fill("#au-confirm", PW);
  await page.getByTestId("auth-panel").locator('input[type="checkbox"]').last().check();
  await page.getByTestId("auth-submit").click();
  await expect(page.getByTestId("portal")).toBeVisible();
  await expect(page.getByText("Please verify your email:")).toBeVisible();

  const verify = await lastEmail(request, email);
  expect(verify.template).toBe("verify_email");
  await page.goto(linkIn(verify.text_body));
  await page.getByTestId("confirm-email").click();
  await expect(page.getByText("Your email is verified.")).toBeVisible();
  await page.getByTestId("confirm-email").count().then((n) => expect(n).toBe(0));
  expect((await lastEmail(request, email)).template).toBe("welcome");
  await page.goto("/portal/profile/");
  await expect(page.getByTestId("identifier-email")).toContainText("Verified");
  await shot(page, "desktop-7-profile");

  // Forgot password → emailed single-use link → new password; old sessions end.
  await page.goto("/portal/forgot-password/");
  await page.fill("#fp", email); await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/If an account uses this email/)).toBeVisible();
  const reset = await lastEmail(request, email);
  expect(reset.template).toBe("reset_password");
  const link = linkIn(reset.text_body);
  await page.goto(link);
  await page.fill("#rp", "New-ear-2027"); await page.fill("#rp2", "New-ear-2027");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText(/Your password is changed/)).toBeVisible();
  await page.goto("/portal/");
  await expect(page).toHaveURL(/\/portal\/login\//); // signed out everywhere
  await uiLogin(page, "email", email, "New-ear-2027");
  await expect(page.getByTestId("portal")).toBeVisible();
  // The reset link cannot be used twice.
  const again = await request.post("/api/portal/auth/reset", { headers: { Origin: ORIGIN }, data: { token: link.split("t=")[1], password: "Third-pass-2028", confirm: "Third-pass-2028" } });
  expect((await again.json()).error.code).toBe("invalid_link");
  // An unknown email gets the same answer (no account enumeration).
  const unknown = await request.post("/api/portal/auth/forgot", { headers: { Origin: ORIGIN }, data: { method: "email", identifier: "nobody@example.test" } });
  expect((await unknown.json()).message).toMatch(/If an account uses this email/);
});

test("booking keeps the chosen slot through login and rechecks it; the portal shows only the patient's own bookings", async ({ page, request, playwright }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const phone = phoneNo();
  await register(request, { method: "mobile", identifier: phone, name: "Kiran Joshi" });
  await request.post("/api/portal/auth/logout", { headers: { Origin: ORIGIN }, data: {} });

  // Choose a time while logged out…
  const slot = await freeSlot(request, 4);
  await page.goto("/book-appointment/");
  await page.getByTestId("next-1").click();
  const cal = page.getByTestId("booking-calendar");
  await pickDate(page, slot.date);
  await page.locator(`[data-slot="${slot.startTime}"]`).click();
  await page.getByTestId("next-2").click();
  await expect(page.getByTestId("auth-panel")).toBeVisible();
  await shot(page, "mobile-4-booking-login-step");

  // …someone else books that exact time meanwhile…
  const other = await playwright.request.newContext({ baseURL: ORIGIN });
  const otherPhone = phoneNo();
  await register(other, { method: "mobile", identifier: otherPhone, name: "Other Patient" });
  const taken = await other.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: `race-${Date.now()}-abcdefghijkl`, doctorId: DOC, ...slot, age: 30, name: "Other Patient", phone: otherPhone, visitType: "new", consent: true, locale: "en", paymentMethod: "hospital" } });
  expect(taken.status()).toBe(201);

  // …so after logging in the patient is asked to choose again, without starting over.
  await uiLogin(page, "mobile", phone);
  await expect(page.getByText(/was booked while you were logging in/)).toBeVisible();
  await expect(page.getByTestId("booking-wizard")).toHaveAttribute("data-step", "2");
  const second = await freeSlot(request, 4);
  await pickDate(page, second.date);
  await page.locator(`[data-slot="${second.startTime}"]`).click();
  await page.getByTestId("next-2").click();
  await expect(page.locator("#bw-name")).toHaveValue("Kiran Joshi");
  await expect(page.locator("#bw-phone")).toHaveValue(phone);
  await page.fill("#bw-age", "29");
  await page.locator('form[aria-labelledby="s3-h"] input[type="checkbox"]').check();
  await page.getByTestId("next-3").click();
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmation")).toHaveAttribute("data-status", "confirmed");
  const ref = (await page.getByTestId("reference").textContent())!.trim();

  // The new booking is in the account at once; the other patient's booking is not visible.
  const otherRef = (await taken.json()).reference as string;
  await page.goto("/portal/");
  await expect(page.getByTestId("stat-upcoming")).toContainText("1");
  await noOverflow(page);
  await shot(page, "mobile-5-overview");
  await page.goto("/portal/appointments/");
  await expect(page.locator(`[data-reference="${ref}"]`)).toBeVisible();
  await expect(page.getByText(otherRef)).toHaveCount(0);
  await noOverflow(page);
  await shot(page, "mobile-6-appointments");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(`[data-reference="${ref}"]`).getByTestId("download-slip").click()]);
  expect(dl.suggestedFilename()).toBe(`Pankaj-ENT-Appointment-${ref}.pdf`);
  expect((await page.goto(`/portal/appointments/${otherRef}/`))?.status()).toBe(404); // someone else's booking number
  expect((await page.goto(`/portal/appointments/${ref}/`))?.status()).toBe(200);
  // The second patient cannot see or change the first patient's booking either.
  const otherCancel = await other.post("/api/public/appointments/cancel", { headers: { Origin: ORIGIN }, data: { reference: ref, phone } });
  expect(otherCancel.status()).toBe(401);
  // Rebooking does not ask for the profile again: name, mobile and age are remembered.
  await page.goto("/book-appointment/");
  await page.getByTestId("next-1").click();
  await expect(cal.locator('button[data-state="available"]').first()).toBeVisible();
  await cal.locator('button[data-state="available"]').first().click();
  await page.locator("[data-slot]:not([disabled])").first().click();
  await page.getByTestId("next-2").click();
  await expect(page.locator("#bw-age")).toHaveValue("29");
  await other.dispose();
});

test("payments page and receipt after the reception records a fee; staff verify the mobile and link a walk-in booking", async ({ page, request, browser }) => {
  const phone = phoneNo();
  await register(request, { method: "mobile", identifier: phone, name: "Lata Singh" });
  const v = await book(request, "Lata Singh", phone);
  // A walk-in booking made at the reception with the same mobile number.
  const staff = await browser.newPage();
  await staff.goto("/admin/login/");
  await staff.getByLabel("Email").fill(ACCOUNTS.reception); await staff.getByLabel("Password", { exact: true }).fill(E2E_PASSWORD);
  await staff.getByRole("button", { name: "Sign in" }).click();
  await expect(staff.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  const ws = await freeSlot(request, 5, v.date); // a different day from the online booking (duplicate rule)
  await staff.goto(`/admin/appointments/new/?doctor=${DOC}&date=${ws.date}`);
  await staff.locator(`label:has(input[name="start"][value="${ws.startTime}"])`).click();
  await staff.fill("#name", "Lata Singh"); await staff.fill("#phone", phone); await staff.fill("#age", "60");
  await staff.getByRole("button", { name: "Book and confirm appointment" }).click();
  await expect(staff.getByText("Appointment booked and confirmed.")).toBeVisible();
  const walkInRef = (await staff.locator("p.font-mono").first().textContent())!.trim();

  await page.goto("/portal/login/");
  await uiLogin(page, "mobile", phone);
  await expect(page.getByTestId("portal")).toBeVisible();
  await page.goto("/portal/appointments/");
  await expect(page.locator(`[data-reference="${v.reference}"]`)).toBeVisible();
  await expect(page.locator(`[data-reference="${walkInRef}"]`)).toHaveCount(0); // not linked: the mobile is not verified yet

  // Reception records the fee for the online booking and verifies the patient's mobile (identity checked in person).
  await staff.goto(`/admin/appointments/?q=${v.reference}`);
  await staff.getByRole("link", { name: v.reference, exact: true }).click();
  await staff.locator("#pm").selectOption("cash");
  await staff.getByRole("button", { name: "Mark payment received" }).click();
  await expect(staff.getByText("Payment recorded and receipt issued.")).toBeVisible();
  await staff.getByRole("link", { name: "Account, history & recovery" }).click();
  await expect(staff.getByText(/Passwords are stored only as one-way hashes/)).toBeVisible();
  await expect(staff.getByText(PW)).toHaveCount(0);
  await staff.getByRole("button", { name: "Mark mobile verified" }).click();
  await expect(staff.locator("main").getByRole("alert").first()).toContainText("Tick the box");
  await staff.locator('input[name="verified"]').first().check();
  await staff.getByRole("button", { name: "Mark mobile verified" }).click();
  await expect(staff.getByText("The mobile number is verified.")).toBeVisible();
  await shot(staff, "admin-1-patient-account");

  await page.goto("/portal/appointments/");
  await expect(page.locator(`[data-reference="${walkInRef}"]`)).toBeVisible(); // brought in by the verified mobile
  await page.goto("/portal/payments/");
  const card = page.locator(`[data-testid="portal-payment"][data-reference="${v.reference}"]`);
  await expect(card).toContainText(/RCT-\d{4}-\d{6}/);
  await expect(card).toContainText("Paid");
  await shot(page, "desktop-6-payments");
  const [dl] = await Promise.all([page.waitForEvent("download"), card.getByTestId("download-receipt").first().click()]);
  expect(dl.suggestedFilename()).toMatch(/^Pankaj-ENT-Payment-Receipt-RCT-\d{4}-\d{6}\.pdf$/);
  await page.goto("/portal/profile/");
  await expect(page.getByTestId("identifier-mobile")).toContainText("Verified");

  // Recovery for a mobile-only account: staff create a one-time link; the patient sets a new password with it.
  await staff.locator('input[name="verified"]').nth(0).check();
  await staff.getByRole("button", { name: "Create password recovery link" }).click();
  const msg = await staff.getByText(/Recovery link/).textContent();
  const link = /(\/portal\/reset-password\/\?t=[\w-]+)/.exec(msg!)![1]!;
  await page.goto(link);
  await page.fill("#rp", "Recovered-2027"); await page.fill("#rp2", "Recovered-2027");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText(/Your password is changed/)).toBeVisible();
  await staff.close();
});

test("Hindi portal and every screen width", async ({ page, request }) => {
  const phone = phoneNo();
  await page.goto("/hi/portal/login/");
  await expect(page.getByRole("heading", { level: 1, name: "पेशेंट लॉगिन" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await register(request, { method: "mobile", identifier: phone, name: "सीमा यादव" });
  await uiLogin(page, "mobile", phone);
  await expect(page.getByTestId("portal")).toContainText("नमस्ते, सीमा यादव");
  for (const [w, h] of [[360, 780], [390, 844], [430, 932], [768, 1024], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const p of ["/hi/portal/", "/hi/portal/appointments/", "/hi/portal/payments/", "/hi/portal/profile/", "/portal/login/"]) {
      await page.goto(p);
      await noOverflow(page);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/hi/portal/");
  await shot(page, "mobile-hi-overview");
  // Portal pages are not indexed or cached.
  const r = await request.get("/portal/login/");
  expect(r.headers()["x-robots-tag"]).toContain("noindex");
  expect(r.headers()["cache-control"]).toContain("no-store");
});
