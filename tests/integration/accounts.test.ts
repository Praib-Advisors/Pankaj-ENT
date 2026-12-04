import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, type SqliteDb } from "../helpers/sqlite-db";
import {
  registerAccount, authenticate, createSession, accountBySession, revokeAllSessions, createAuthToken, verifyEmail, resetPassword, changePassword,
  requestIdentifierChange, claimVerifiedAppointments, staffVerifyPhone, staffCorrectContact, staffLinkAppointment, setAccountStatus, passwordProblem,
  normalizeEmail, normalizeMobile, getAccount, AccountError, SESSION_LIMITS, TOKEN_MINUTES,
} from "../../src/lib/server/accounts";
import { createAppointment, appointmentsForAccount, type CreateAppointmentInput } from "../../src/lib/server/booking";
import { sendEmail, emailConfigured } from "../../src/lib/server/email";
import { verifyEmailEmail, appointmentEmail } from "../../src/lib/server/email-templates";
import { paymentCreds } from "../../src/lib/server/payments";
import { isPlaceholder } from "../../src/lib/env-values";
import { requestOtp, verifyOtp } from "../../src/lib/server/patient-auth";
import { addDays, todayIST, weekdayOf } from "../../src/lib/time";

const NOW = new Date("2026-12-04T03:30:00Z");
const DOC = "doc-dr-pankaj-srivastava";
let db: SqliteDb; let n = 0;
let MON = addDays(todayIST(NOW), 3); while (weekdayOf(MON) === 0) MON = addDays(MON, 1);
const reg = (o: Partial<Parameters<typeof registerAccount>[1]> = {}) => registerAccount(db, { fullName: "Asha Verma", password: "Ear-care-2026", language: "en", consentVersion: "t", ...o }, NOW);
const book = (o: Partial<CreateAppointmentInput> = {}) => createAppointment(db, {
  idempotencyKey: `acc-${++n}-${Math.random()}`, doctorId: DOC, date: MON, startTime: "10:00", name: "Asha Verma", phone: "+919811100001", age: 34,
  visitType: "new", locale: "en", source: "web", consent: { noticeVersion: "t" }, feePaise: 80000, confirm: { paymentMethod: "hospital" }, ...o,
}, { advanceDays: 30, minNoticeMinutes: 60 }, NOW);
const brand = { base: "https://pankajent.com", name: "Pankaj ENT Hospital", phoneDisplay: "+91 86048 32357", email: "info@pankajent.com", address: "56-C, Singar Nagar, Lucknow 226005" };

beforeEach(() => {
  db = createTestDb({ devSeed: true });
  db.raw.exec("UPDATE doctor_schedules SET slot_minutes = 15, capacity = 1");
});

describe("registration and login", () => {
  it("normalises identifiers and rejects weak passwords", () => {
    expect(normalizeMobile("098115 00001")).toBe("+919811500001");
    expect(normalizeMobile("+91 98115-00001")).toBe("+919811500001");
    expect(normalizeEmail("  Asha.Verma@Example.COM ")).toBe("asha.verma@example.com");
    expect(normalizeEmail("not-an-email")).toBeNull();
    expect(passwordProblem("short1")).toBe("short");
    expect(passwordProblem("onlyletters")).toBe("mix");
    expect(passwordProblem("password123")).toBe("common");
    expect(passwordProblem("Asha9811500001", { phone: "+919811500001" })).toBe("identifier");
    expect(passwordProblem("Ear-care-2026")).toBeNull();
  });

  it("registers with mobile or email, stores only a hash, and prevents duplicates", async () => {
    const m = await reg({ phone: "98115 00001" });
    expect(m).toMatchObject({ phone: "+919811500001", email: null, phone_verified_at: null, has_password: 1 });
    const row = db.raw.prepare("SELECT password_hash FROM patient_accounts WHERE id = ?").get(m.id) as { password_hash: string };
    expect(row.password_hash).toMatch(/^pbkdf2_sha256\$100000\$/);
    expect(row.password_hash).not.toContain("Ear-care-2026");
    await expect(reg({ phone: "+91 9811500001", fullName: "Someone Else" })).rejects.toMatchObject({ code: "account_exists" });
    const e = await reg({ email: "Asha@Example.com" });
    expect(e.email).toBe("asha@example.com");
    await expect(reg({ email: "asha@example.com" })).rejects.toMatchObject({ code: "account_exists" });
    await expect(reg({ phone: "12345" })).rejects.toMatchObject({ code: "invalid_input" });
    await expect(reg({ phone: "9811500002", password: "weak" })).rejects.toMatchObject({ code: "weak_password" });
  });

  it("logs in with either identifier and gives the same result for a wrong password and an unknown account", async () => {
    const a = await reg({ phone: "9811500001" });
    await requestIdentifierChange(db, a.id, "Ear-care-2026", { email: "asha@example.com" }, NOW);
    const t = await createAuthToken(db, a.id, "verify_email", { email: "asha@example.com", minutes: 60 }, NOW);
    await verifyEmail(db, t, NOW);
    expect((await authenticate(db, { phone: "+919811500001" }, "Ear-care-2026"))?.id).toBe(a.id);
    expect((await authenticate(db, { email: "asha@example.com" }, "Ear-care-2026"))?.id).toBe(a.id);
    expect(await authenticate(db, { phone: "+919811500001" }, "wrong-pass-1")).toBeNull();
    expect(await authenticate(db, { phone: "+919999999999" }, "Ear-care-2026")).toBeNull();
    await setAccountStatus(db, a.id, "disabled", NOW);
    expect(await authenticate(db, { phone: "+919811500001" }, "Ear-care-2026")).toBeNull();
  });
});

describe("sessions", () => {
  it("expire after idle time and the absolute limit, and can be revoked", async () => {
    const a = await reg({ phone: "9811500001" });
    const t = await createSession(db, a, {}, NOW);
    expect((await accountBySession(db, t, NOW))?.account.id).toBe(a.id);
    expect(await accountBySession(db, t, new Date(NOW.getTime() + SESSION_LIMITS.standard.idle + 1000))).toBeNull();
    const r = await createSession(db, a, { remember: true }, NOW);
    expect(await accountBySession(db, r, new Date(NOW.getTime() + 3 * 86_400_000))).not.toBeNull(); // still fresh: idle is 14 days with remember me
    expect(await accountBySession(db, r, new Date(NOW.getTime() + SESSION_LIMITS.remember.absolute + 1000))).toBeNull();
    const s = await createSession(db, a, {}, NOW);
    await revokeAllSessions(db, a.id, null, NOW);
    expect(await accountBySession(db, s, NOW)).toBeNull();
    expect(await accountBySession(db, "forged-token", NOW)).toBeNull();
    const stored = db.raw.prepare("SELECT id FROM patient_sessions LIMIT 1").get() as { id: string };
    expect(stored.id).toMatch(/^[0-9a-f]{64}$/); // only the hash of the cookie is stored
  });

  it("changing the password signs out other devices but keeps this one", async () => {
    const a = await reg({ phone: "9811500001" });
    const here = await createSession(db, a, {}, NOW); const other = await createSession(db, a, {}, NOW);
    const hereId = (await accountBySession(db, here, NOW))!.sessionId;
    await expect(changePassword(db, a.id, "wrong-pass-1", "New-pass-2027", hereId, NOW)).rejects.toMatchObject({ code: "wrong_password" });
    await changePassword(db, a.id, "Ear-care-2026", "New-pass-2027", hereId, NOW);
    expect(await accountBySession(db, here, NOW)).not.toBeNull();
    expect(await accountBySession(db, other, NOW)).toBeNull();
    expect(await authenticate(db, { phone: "+919811500001" }, "New-pass-2027")).not.toBeNull();
  });
});

describe("email links", () => {
  it("verify the email once, and expire", async () => {
    const a = await reg({ email: "asha@example.com" });
    const t = await createAuthToken(db, a.id, "verify_email", { email: "asha@example.com", minutes: TOKEN_MINUTES.verify_email }, NOW);
    expect(t.length).toBeGreaterThan(40);
    expect((await verifyEmail(db, t, NOW)).email_verified_at).toBeTruthy();
    await expect(verifyEmail(db, t, NOW)).rejects.toMatchObject({ code: "invalid_link" });
    const late = await createAuthToken(db, a.id, "verify_email", { email: "asha@example.com", minutes: 1 }, NOW);
    await expect(verifyEmail(db, late, new Date(NOW.getTime() + 120_000))).rejects.toMatchObject({ code: "invalid_link" });
    expect(db.raw.prepare("SELECT COUNT(*) AS c FROM patient_auth_tokens WHERE id = ?").get(t)).toMatchObject({ c: 0 }); // stored hashed
  });

  it("reset the password once, sign out every session, and an older link stops working", async () => {
    const a = await reg({ email: "asha@example.com" });
    const session = await createSession(db, a, {}, NOW);
    const old = await createAuthToken(db, a.id, "reset_password", { email: a.email, minutes: 60 }, NOW);
    const t = await createAuthToken(db, a.id, "reset_password", { email: a.email, minutes: 60 }, NOW);
    await expect(resetPassword(db, old, "Brand-new-2027", NOW)).rejects.toMatchObject({ code: "invalid_link" });
    await expect(resetPassword(db, t, "weak", NOW)).rejects.toMatchObject({ code: "weak_password" });
    const after = await resetPassword(db, t, "Brand-new-2027", NOW); // a weak choice did not use up the link
    expect(after.email_verified_at).toBeTruthy(); // using the emailed link proves the address
    await expect(resetPassword(db, t, "Another-new-2028", NOW)).rejects.toMatchObject({ code: "invalid_link" });
    expect(await accountBySession(db, session, NOW)).toBeNull();
    expect(await authenticate(db, { email: "asha@example.com" }, "Brand-new-2027")).not.toBeNull();
  });
});

describe("linking identifiers and bookings (never by name or unverified mobile)", () => {
  it("keeps a new email or mobile pending until ownership is proven", async () => {
    const a = await reg({ phone: "9811500001" });
    await expect(requestIdentifierChange(db, a.id, "wrong-pass-1", { email: "x@example.com" }, NOW)).rejects.toMatchObject({ code: "wrong_password" });
    const p = await requestIdentifierChange(db, a.id, "Ear-care-2026", { email: "x@example.com", phone: "9811500009" }, NOW);
    expect(p).toMatchObject({ email: null, pending_email: "x@example.com", phone: "+919811500001", pending_phone: "+919811500009" });
    expect(await authenticate(db, { email: "x@example.com" }, "Ear-care-2026")).toBeNull();
    const v = await staffVerifyPhone(db, a.id, NOW);
    expect(v).toMatchObject({ phone: "+919811500009", pending_phone: null });
    expect(v.phone_verified_at).toBeTruthy();
  });

  it("brings walk-in bookings into an account only after the mobile is verified, and never moves another account's booking", async () => {
    const walkIn = (await book({ source: "reception", startTime: "10:00" })).appointment;
    const a = await reg({ phone: "9811100001" });
    expect(await claimVerifiedAppointments(db, a.id, NOW)).toBe(0); // unverified mobile: nothing is attached
    expect(await appointmentsForAccount(db, a.id)).toHaveLength(0);
    const sameName = await reg({ email: "other@example.com" }); // same name "Asha Verma", different account
    expect(await claimVerifiedAppointments(db, sameName.id, NOW)).toBe(0);
    await staffVerifyPhone(db, a.id, NOW);
    expect((await appointmentsForAccount(db, a.id)).map((x) => x.id)).toEqual([walkIn.id]);
    const owned = (await book({ phone: "+919811100002", startTime: "10:15", accountId: sameName.id })).appointment;
    await expect(staffLinkAppointment(db, owned.id, a.id, NOW)).rejects.toBeInstanceOf(AccountError);
    expect((await appointmentsForAccount(db, sameName.id)).map((x) => x.id)).toEqual([owned.id]);
  });

  it("keeps each patient's appointments separate", async () => {
    const a = await reg({ phone: "9811100001" }); const b = await reg({ phone: "9811100002", fullName: "Ravi Kumar" });
    const ba = (await book({ accountId: a.id, startTime: "10:30" })).appointment;
    const bb = (await book({ accountId: b.id, phone: "+919811100002", name: "Ravi Kumar", startTime: "10:45" })).appointment;
    expect((await appointmentsForAccount(db, a.id)).map((x) => x.reference)).toEqual([ba.reference]);
    expect((await appointmentsForAccount(db, b.id)).map((x) => x.reference)).toEqual([bb.reference]);
  });

  it("staff contact corrections make a changed identifier unverified and sign the patient out", async () => {
    const a = await reg({ phone: "9811500001" });
    await staffVerifyPhone(db, a.id, NOW);
    const s = await createSession(db, a, {}, NOW);
    const c = await staffCorrectContact(db, a.id, { fullName: "Asha Verma", phone: "9811500005", email: null }, NOW);
    expect(c).toMatchObject({ phone: "+919811500005", phone_verified_at: null });
    expect(await accountBySession(db, s, NOW)).toBeNull();
    await reg({ phone: "9811500006", fullName: "Other Person" });
    await expect(staffCorrectContact(db, a.id, { fullName: "Asha Verma", phone: "9811500006", email: null }, NOW)).rejects.toMatchObject({ code: "identifier_taken" });
  });
});

describe("SMS code sign-in stays off but keeps working once enabled", () => {
  it("verifies the mobile of the account it signs in to", async () => {
    const a = await reg({ phone: "9811500001" });
    const dev = { APP_ENV: "development" as const, OTP_DEV_ECHO: "1" };
    expect((await requestOtp(db, dev, { notifications_sms: true }, "+919811500001", "s", "ip")).ok).toBe(false);
    const r = await requestOtp(db, dev, { patient_sms_otp: true, notifications_sms: true }, "+919811500001", "s", "ip");
    const v = await verifyOtp(db, "+919811500001", (r as { devCode: string }).devCode, "s", "ip");
    expect(v.ok).toBe(true);
    const acc = await getAccount(db, a.id);
    expect(acc?.phone_verified_at).toBeTruthy();
    expect(acc?.has_password).toBe(0); // a password set by whoever registered the unverified number no longer works
  });
});

describe("email delivery is reported truthfully", () => {
  const mail = verifyEmailEmail(brand, "en", "Asha", "https://pankajent.com/portal/verify-email/?t=abc");
  const flags = { notifications_email: true };
  const statuses = () => (db.raw.prepare("SELECT status FROM notification_logs ORDER BY rowid").all() as { status: string }[]).map((x) => x.status);

  it("treats placeholders as not configured; keeps a local test copy only in development", async () => {
    expect(isPlaceholder("re_PASTE_YOUR_KEY_HERE")).toBe(true);
    expect(emailConfigured({ RESEND_API_KEY: "re_PASTE_YOUR_KEY_HERE", EMAIL_FROM: "x@y.z" })).toBe(false);
    expect(paymentCreds({ RAZORPAY_KEY_ID: "rzp_test_PASTE_YOUR_KEY_ID", RAZORPAY_KEY_SECRET: "PASTE_YOUR_KEY_SECRET", RAZORPAY_WEBHOOK_SECRET: "PASTE_ANY_LONG_RANDOM_TEXT" })).toBeNull();
    expect(await sendEmail(db, { APP_ENV: "production" }, flags, "a@example.com", mail)).toBe("not_configured");
    expect(await sendEmail(db, { APP_ENV: "development" }, flags, "a@example.com", mail)).toBe("test_outbox");
    expect(await sendEmail(db, { APP_ENV: "development" }, {}, "a@example.com", mail)).toBe("disabled");
    expect(db.raw.prepare("SELECT COUNT(*) AS c FROM email_test_outbox").get()).toMatchObject({ c: 1 });
    expect(statuses()).toEqual(["not_configured", "not_configured", "disabled"]);
  });

  it("calls Resend with reply-to, text and an idempotency key; logs sent / failed; stops at the daily limit", async () => {
    const calls: { headers: Record<string, string>; body: Record<string, unknown> }[] = [];
    const ok = (async (_u: string, init: RequestInit) => { calls.push({ headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) }); return new Response(JSON.stringify({ id: "em_1" }), { status: 200 }); }) as unknown as typeof fetch;
    const env = { APP_ENV: "production" as const, RESEND_API_KEY: "re_live_key", EMAIL_FROM: "Pankaj ENT Hospital <appointments@pankajent.com>", EMAIL_REPLY_TO: "info@pankajent.com", EMAIL_DAILY_LIMIT: "2" };
    expect(await sendEmail(db, env, flags, "a@example.com", mail, { idempotencyKey: "k1" }, ok)).toBe("sent");
    expect(calls[0]!.headers["Idempotency-Key"]).toBe("k1");
    expect(calls[0]!.body).toMatchObject({ reply_to: "info@pankajent.com", to: ["a@example.com"], subject: "Verify your email address" });
    expect(String(calls[0]!.body.text)).toContain("https://pankajent.com/portal/verify-email/?t=abc");
    const bad = (async () => new Response(JSON.stringify({ name: "validation_error", message: "bad from" }), { status: 422 })) as unknown as typeof fetch;
    expect(await sendEmail(db, env, flags, "a@example.com", mail, {}, bad)).toBe("failed");
    expect(await sendEmail(db, env, flags, "b@example.com", mail, {}, ok)).toBe("sent");
    expect(await sendEmail(db, env, flags, "c@example.com", mail, {}, ok)).toBe("limit");
    const masked = db.raw.prepare("SELECT recipient_masked FROM notification_logs").all() as { recipient_masked: string }[];
    expect(masked.every((m) => !m.recipient_masked.includes("example.com") || m.recipient_masked.includes("•••"))).toBe(true);
  });

  it("appointment emails carry no medical details and link to the login-protected portal", () => {
    const m = appointmentEmail(brand, "hi", "confirmed", { name: "आशा", reference: "PENT-20261207-AB3CD", doctor: "डॉ. पंकज श्रीवास्तव", date: "2026-12-07", time: "10:15", window: null, url: "https://pankajent.com/hi/portal/appointments/PENT-20261207-AB3CD/", payment: "भुगतान बाकी" });
    expect(m.subject).toContain("PENT-20261207-AB3CD");
    expect(m.html).toContain('lang="hi"');
    expect(m.html).toContain("/media/brand/pankaj-ent-logo-hindi.png");
    expect(m.text).toContain("07 दिसंबर 2026");
    expect(m.text).not.toMatch(/Audiometry|age|आयु/i);
  });
});
