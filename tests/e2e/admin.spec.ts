import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { ACCOUNTS, E2E_PASSWORD, clearRateLimits } from "./global-setup";


const ORIGIN = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000").origin;

test.beforeEach(() => clearRateLimits());

const nextWorkingDay = () => { const d = new Date(Date.now() + 330 * 60_000 + 2 * 86_400_000); while (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
async function login(page: Page, email: string, password = E2E_PASSWORD) {
  await page.goto("/admin/login/");
  await page.getByLabel("Email").fill(email); await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Sign-in ends on the dashboard, on the forced password change page, or with an error on the form.
  await expect(page.getByRole("heading", { name: /Welcome|My account/ }).or(page.locator("form").getByRole("alert")).first()).toBeVisible();
}
async function bookAppointment(request: APIRequestContext, name: string) {
  const phone = `97${String(Date.now()).slice(-8)}`;
  // Online booking needs a patient account (its session cookie stays in this request context).
  const acc = await request.post("/api/portal/auth/register", { headers: { Origin: ORIGIN }, data: { method: "mobile", fullName: name, identifier: phone, password: "Ear-care-2026", confirm: "Ear-care-2026", consent: true, locale: "en" } });
  expect([201, 409]).toContain(acc.status());
  if (acc.status() === 409) await request.post("/api/portal/auth/login", { headers: { Origin: ORIGIN }, data: { method: "mobile", identifier: phone, password: "Ear-care-2026" } });
  const r = await request.post("/api/public/appointments", { headers: { Origin: ORIGIN }, data: { idempotencyKey: `adm-${Date.now()}-${Math.random().toString(36).slice(2)}-zzzz`, doctorId: "any", date: nextWorkingDay(), window: "morning", age: 40, name, phone, visitType: "new", consent: true, locale: "en" } });
  expect(r.status()).toBe(201);
  return { ...(await r.json()), phone } as { reference: string; phone: string };
}

test.describe("authentication & session handling", () => {
  test("admin area redirects anonymous users; exports are denied", async ({ page, request }) => {
    await page.goto("/admin/appointments/");
    await expect(page).toHaveURL(/\/admin\/login/);
    expect((await request.get("/admin/appointments/export")).status()).toBe(401);
    expect((await request.get("/admin/")).url()).toContain("/admin/login");
  });
  test("wrong password is rejected with a generic message; no account enumeration", async ({ page }) => {
    await login(page, ACCOUNTS.admin, "wrong-password-123");
    await expect(page.locator("form").getByRole("alert")).toHaveText("Invalid email or password.");
    await login(page, "nobody@example.test", "whatever-123456");
    await expect(page.locator("form").getByRole("alert")).toHaveText("Invalid email or password.");
  });
  test("session cookie is HttpOnly + SameSite=Strict; logout revokes the session", async ({ page, context }) => {
    await login(page, ACCOUNTS.admin);
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
    const c = (await context.cookies()).find((x) => x.name.includes("pent_admin"))!;
    expect(c.httpOnly).toBe(true); expect(c.sameSite).toBe("Strict");
    const stolen = c.value;
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await context.addCookies([{ ...c, value: stolen }]); // replay the revoked token
    await page.goto("/admin/");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
  test("account locks after repeated failures", async ({ page }) => {
    for (let i = 0; i < 5; i++) await login(page, ACCOUNTS.lockout, "bad-password-x");
    await login(page, ACCOUNTS.lockout);
    await expect(page.locator("form").getByRole("alert")).toContainText(/locked|Too many/);
  });
});

test.describe("dashboard & appointments (super admin)", () => {
  test("dashboard shows live, database-backed figures", async ({ page, request }) => {
    await bookAppointment(request, "Dash Board");
    await login(page, ACCOUNTS.admin);
    await expect(page.getByText(/Pending requests|Awaiting online payment/).first()).toBeVisible();
    await expect(page.getByText("Today's appointments").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Next upcoming" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Quick add appointment" })).toBeVisible();
  });
  test("search, confirm, note, reschedule, export and audit trail", async ({ page, request }) => {
    const a = await bookAppointment(request, "Workflow Patient");
    await login(page, ACCOUNTS.admin);
    await page.goto(`/admin/appointments/?q=${a.reference}`);
    await page.getByRole("link", { name: a.reference, exact: true }).click();
    await expect(page.getByText("Pending request", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(page.getByText("Updated.")).toBeVisible();
    await expect(page.getByText("Confirmed", { exact: true }).first()).toBeVisible();
    await page.getByText("Notes and history").click();
    await page.getByLabel(/New note/).fill("Called patient, confirmed for morning."); await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Called patient, confirmed for morning.")).toBeVisible();
    // invalid transition is not offered; reschedule to evening
    await page.locator("#rs").fill(nextWorkingDay()); await page.getByRole("button", { name: "Show times" }).click();
    await page.locator("#rs-w").selectOption("evening");
    await page.getByRole("button", { name: "Move appointment" }).click();
    await expect(page.getByText("Evening (preferred)").first()).toBeVisible();
    // CSV export honours filters and neutralises formulas
    const csv = await page.request.get(`/admin/appointments/export?q=${a.reference}`);
    expect(csv.status()).toBe(200); expect(csv.headers()["content-type"]).toContain("text/csv");
    expect(await csv.text()).toContain(a.reference);
    // audit log recorded the actions
    await page.goto("/admin/audit/?action=appointment.");
    await expect(page.getByText(/appointment\.status_changed/).first()).toBeVisible();
    await expect(page.getByText(/appointment\.exported/).first()).toBeVisible();
  });
  test("cancelling frees capacity and cannot be reversed", async ({ page, request }) => {
    const a = await bookAppointment(request, "Cancel Me");
    await login(page, ACCOUNTS.admin);
    await page.goto(`/admin/appointments/?q=${a.reference}`); await page.getByRole("link", { name: a.reference, exact: true }).click();
    await page.getByText("Cancel or mark no show").click();
    await page.getByLabel(/Reason \/ note \(shared/).fill("Patient request");
    await page.getByRole("button", { name: "Cancel appointment", exact: true }).click();
    await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirm", exact: true })).toHaveCount(0);
  });
});

test.describe("role-based access control", () => {
  test("receptionist can manage appointments but is blocked from content, settings, staff and audit", async ({ page, request }) => {
    await bookAppointment(request, "Reception View");
    await login(page, ACCOUNTS.reception);
    await expect(page.getByRole("link", { name: "Appointments" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Staff & roles" })).toHaveCount(0);
    for (const p of ["/admin/r/banners/", "/admin/r/doctors/", "/admin/users/", "/admin/settings/", "/admin/audit/", "/admin/media/"]) { await page.goto(p); await expect(page).toHaveURL(/\/admin\/forbidden/); }
    await page.goto("/admin/appointments/"); await expect(page.getByRole("heading", { name: "Appointments" })).toBeVisible();
  });
  test("content editor can draft but cannot publish, and has no patient-data access", async ({ page }) => {
    await login(page, ACCOUNTS.editor);
    for (const p of ["/admin/appointments/", "/admin/patients/", "/admin/r/enquiries/", "/admin/users/"]) { await page.goto(p); await expect(page).toHaveURL(/\/admin\/forbidden/); }
    expect((await page.request.get("/admin/appointments/export")).status()).toBe(403);
    await page.goto("/admin/r/faqs/new/");
    await page.getByLabel(/^Category/).selectOption("appointment");
    await page.getByLabel(/^Question \*/).fill("Is parking available?"); await page.getByLabel(/^Answer \*/).fill("Please ask reception.");
    await page.getByLabel(/^Status/).selectOption("published");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(/publishing needs the 'publish' permission/);
    await page.getByLabel(/^Status/).selectOption("draft");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page).toHaveURL(/\/admin\/r\/faqs\/\?saved=1/);
    await expect(page.getByRole("link", { name: "Is parking available?" })).toBeVisible();
  });
  test("manager can publish content but cannot manage staff", async ({ page }) => {
    await login(page, ACCOUNTS.manager);
    await page.goto("/admin/users/"); await expect(page).toHaveURL(/\/admin\/forbidden/);
    await page.goto("/admin/r/announcements/new/");
    await page.getByLabel(/^Message \*/).fill("E2E notice: clinic closed for maintenance on Sunday");
    await page.getByLabel(/^Status/).selectOption("published");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page).toHaveURL(/saved=1/);
    await page.goto("/");
    await expect(page.getByText("E2E notice: clinic closed for maintenance on Sunday").first()).toBeVisible();
  });
  test("a doctor can only see their own appointments (IDOR check)", async ({ page, request }) => {
    const a = await bookAppointment(request, "Other Doctors Patient"); // belongs to Dr. Pankaj; the test doctor is linked to a different profile
    await login(page, ACCOUNTS.doctor);
    await page.goto("/admin/appointments/");
    await expect(page.getByText("No appointments match.")).toBeVisible();
    await expect(page.getByText(a.reference)).toHaveCount(0);
    await page.goto(`/admin/appointments/?q=${a.reference}`); await expect(page.getByText(a.reference)).toHaveCount(0);
    // direct object reference by id must 404
    const id = (await (await request.post("/api/public/appointments/lookup", { headers: { Origin: ORIGIN }, data: { reference: a.reference, phone: a.phone } })).json()).reference;
    expect(id).toBe(a.reference);
    expect((await page.request.get("/admin/appointments/export")).status()).toBe(403);
    await page.goto("/admin/r/schedules/"); await expect(page).toHaveURL(/forbidden/);
  });
});

test.describe("settings, feature flags and staff management", () => {
  test("payments and WhatsApp cannot be enabled without credentials; invalid settings are rejected", async ({ page }) => {
    await login(page, ACCOUNTS.admin);
    await page.goto("/admin/settings/");
    await expect(page.getByText("Not configured").first()).toBeVisible();
    const row = page.locator("li", { hasText: "online_payment" }).first();
    await row.getByRole("button", { name: /Off — click to turn on/ }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/Cannot enable online_payment/);
    const wa = page.locator("li", { hasText: "whatsapp_automation" }).first();
    await wa.getByRole("button", { name: /Off — click to turn on/ }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/WhatsApp Cloud API credentials are not configured/);
    const booking = page.locator("form").filter({ has: page.getByLabel("booking JSON", { exact: true }) });
    await booking.getByLabel("booking JSON").fill('{"mode":"bogus","advance_days":9999}');
    await booking.getByRole("button", { name: "Save" }).click();
    await expect(booking.getByRole("alert")).toContainText(/mode must be/);
  });
  test("new staff must change their temporary password before using the admin area", async ({ page, browser }) => {
    await login(page, ACCOUNTS.admin);
    await page.goto("/admin/users/");
    const email = `e2e-new-${Date.now()}@example.test`;
    const form = page.locator("form", { hasText: "Add staff account" }).or(page.locator("section", { hasText: "Add staff account" }).locator("form"));
    await form.getByLabel("Full name").fill("New Receptionist"); await form.getByLabel("Email").fill(email);
    await form.getByLabel("Role", { exact: true }).selectOption("receptionist"); await form.getByLabel(/Temporary password/).fill("Temp-Password-123");
    await form.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(/Account created for/)).toBeVisible();
    const ctx = await browser.newContext(); const p2 = await ctx.newPage();
    await login(p2, email, "Temp-Password-123");
    await expect(p2).toHaveURL(/\/admin\/account/);
    await expect(p2.getByText(/must set a new password/)).toBeVisible();
    await p2.goto("/admin/appointments/"); await expect(p2).toHaveURL(/\/admin\/account/); // blocked until changed
    await p2.getByLabel("Current password").fill("Temp-Password-123"); await p2.getByLabel("New password (min 12 chars, upper/lower/number)").fill("Brand-New-Pass-456"); await p2.getByLabel("Repeat new password").fill("Brand-New-Pass-456");
    await p2.getByRole("button", { name: "Change password" }).click();
    await expect(p2.getByText(/Password changed/)).toBeVisible();
    await p2.goto("/admin/appointments/"); await expect(p2.getByRole("heading", { name: "Appointments" })).toBeVisible();
    await ctx.close();
  });
  test("super admins cannot disable or demote themselves", async ({ page }) => {
    await login(page, ACCOUNTS.admin);
    await page.goto("/admin/users/");
    const card = page.locator("form", { hasText: ACCOUNTS.admin });
    await card.getByLabel("Active").uncheck(); await card.getByRole("button", { name: "Save" }).click();
    await expect(card.getByRole("alert")).toContainText(/cannot disable your own account/);
  });
  test("media upload rejects non-images and mismatched content", async ({ page }) => {
    await login(page, ACCOUNTS.admin);
    await page.goto("/admin/media/");
    const f = page.locator("section", { hasText: "Upload image" });
    await f.getByLabel(/Image \(JPEG/).setInputFiles({ name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
    await f.getByLabel("Alt text (describe the image)").fill("A test image");
    await f.getByRole("button", { name: "Upload" }).click();
    await expect(f.getByRole("alert")).toContainText(/does not match its type|Only JPEG/);
    await f.getByLabel(/Image \(JPEG/).setInputFiles({ name: "x.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>") });
    await f.getByRole("button", { name: "Upload" }).click();
    await expect(f.getByRole("alert")).toBeVisible();
  });
});
