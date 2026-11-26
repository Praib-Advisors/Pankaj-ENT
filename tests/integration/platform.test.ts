import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { createTestDb } from "../helpers/mongo-db";
import { findMany, findOne, insert, type Db } from "../../src/lib/server/mongo";
import { SCHEMA, type CollectionSpec } from "../../src/lib/server/schema";
import { signParams, uploadToCloudinary, deleteFromCloudinary, cloudinaryConfig } from "../../src/lib/server/cloudinary";
import { createHash } from "node:crypto";
import { RESOURCES, saveRow, listRows, parseForm, getRow } from "../../src/lib/server/admin-resources";
import { loadStaffBySessionToken } from "../../src/lib/server/auth";
import { sha256Hex, hmacSha256Hex, hashPassword } from "../../src/lib/server/crypto";
import { rateLimit } from "../../src/lib/server/rate-limit";
import { notify } from "../../src/lib/server/notify";
import { requestOtp, verifyOtp, patientFromToken } from "../../src/lib/server/patient-auth";
import { verifyCheckoutSignature, verifyWebhookSignature, recordCapturedPayment, claimWebhookEvent, createOrder, recordRefund, PaymentError } from "../../src/lib/server/payments";
import { purgeExpired } from "../../src/lib/server/retention";
import { answer } from "../../src/lib/server/assistant";
import { loadSettings } from "../../src/lib/server/settings";

let db: Db;
beforeEach(async () => { db = await createTestDb({ devSeed: true }); });

const rows = (name: Parameters<Db["c"]>[0], filter: Record<string, unknown> = {}) => db.c(name).countDocuments(filter);
/** A minimal booked appointment, for tests that start from existing data. */
async function appointmentFixture(over: Record<string, unknown> = {}) {
  const id = String(over.id ?? "a1");
  await insert(db, "appointments", { id, reference: `PEH-261201-${id}`, patient_id: "p1", patient_name: "A", patient_phone: "+919876543210", doctor_id: "doc-dr-pankaj-srivastava", slot_id: "s1", appointment_date: "2026-12-02", start_time: "10:00", session: "morning", idempotency_key: `k-${id}`, ...over });
}

describe("schema ↔ admin resource configuration", () => {
  it("every configured field is a real column of its collection", () => {
    for (const r of RESOURCES) {
      const cols = new Set(Object.keys((SCHEMA[r.table] as CollectionSpec).columns));
      for (const f of r.fields) expect(cols.has(f.name), `${r.key}.${f.name}`).toBe(true);
      for (const f of r.searchFields) expect(cols.has(f), `${r.key} search ${f}`).toBe(true);
      expect(cols.has("updated_at"), `${r.table}.updated_at`).toBe(true);
    }
  });
  it("rejects values the schema does not allow, including operator objects", async () => {
    await expect(insert(db, "faqs", { category: "nonsense", question: "q", answer: "a" })).rejects.toThrow(/CHECK/);
    await expect(insert(db, "faqs", { category: "appointment", question: "q" })).rejects.toThrow(/NOT NULL/);
    await expect(insert(db, "faqs", { category: "appointment", question: "q", answer: "a", extra: 1 })).rejects.toThrow(/Unknown field/);
    await expect(insert(db, "faqs", { category: "appointment", question: { $gt: "" }, answer: "a" })).rejects.toThrow(/CHECK/);
  });
  it("enforces unique values through database indexes", async () => {
    await insert(db, "users", { email: "x@y.co", name: "X", password_hash: "h" });
    await expect(insert(db, "users", { email: "x@y.co", name: "Y", password_hash: "h" })).rejects.toMatchObject({ code: 11000 });
  });
  it("refuses a reference to a record that does not exist", async () => {
    const schedules = RESOURCES.find((r) => r.key === "schedules")!;
    await expect(saveRow(db, schedules, null, { doctor_id: "nobody", weekday: 1, session: "morning", start_time: "09:00", end_time: "10:00", capacity: 1 })).rejects.toThrow(/FOREIGN KEY/);
  });
  it("can create, list and update every creatable resource with minimal valid input", async () => {
    const samples: Record<string, Record<string, string>> = {
      banners: { title: "T", image_desktop: "/media/x.webp", image_alt: "alt text", status: "draft" },
      specialities: { slug: "new-spec", name: "New", status: "draft" },
      treatments: { slug: "new-t", kind: "treatment", title: "T", short_title: "T", body_json: '{"sections":[]}', status: "draft" },
      articles: { slug: "new-a", title: "T", category: "patient_guide", body_md: "## hi", status: "draft" },
      faqs: { category: "appointment", question: "Q?", answer: "A.", status: "draft" },
      announcements: { message: "Hello", level: "info", status: "draft" },
      facilities: { slug: "fac", name: "F", category: "support", status: "draft" },
      equipment: { slug: "eq", name: "E", status: "draft" },
      insurance: { name: "Test Insurer", type: "insurer", cashless: "unknown", status: "draft" },
      testimonials: { display_name: "A", body: "Great", status: "submitted" },
      seo: { path: "/x/" },
      redirects: { source_path: "/old/", target_path: "/new/", status_code: "301" },
      templates: { key: "k", channel: "sms", locale: "en", body: "b", status: "draft" },
      doctors: { slug: "dr-x", full_name: "Dr X", status: "draft" },
      schedules: { doctor_id: "doc-dr-pankaj-srivastava", weekday: "1", session: "morning", start_time: "09:00", end_time: "10:00", capacity: "5" },
      exceptions: { date: "2026-12-25", kind: "closed" },
    };
    for (const r of RESOURCES.filter((x) => x.canCreate)) {
      const f = new FormData(); for (const [k, v] of Object.entries(samples[r.key]!)) f.set(k, v);
      const { values, errors } = parseForm(r, f, null);
      expect(errors, r.key).toEqual([]);
      const id = await saveRow(db, r, null, values);
      const row = await getRow(db, r, id);
      expect(row, r.key).toBeTruthy();
      await saveRow(db, r, id, values); // update path
      expect((await listRows(db, r, {})).total, r.key).toBeGreaterThan(0);
    }
  });
});

describe("staff sessions", () => {
  async function seedUser(role: string, doctorId: string | null = null) {
    await insert(db, "users", { id: "u1", email: "a@b.co", name: "Alice", password_hash: await hashPassword("Password-1234", 10_000), doctor_id: doctorId, roles: [role] });
  }
  const session = async (token: string, over: Partial<{ created: string; seen: string; expires: string; revoked: string | null }> = {}) => {
    const now = new Date();
    await insert(db, "sessions", { id: await sha256Hex(token), user_id: "u1", created_at: over.created ?? now.toISOString(), last_seen_at: over.seen ?? now.toISOString(), expires_at: over.expires ?? new Date(now.getTime() + 3600_000).toISOString(), revoked_at: over.revoked ?? null });
  };
  it("loads permissions from the role for a valid session", async () => {
    await seedUser("receptionist"); await session("tok");
    const u = await loadStaffBySessionToken(db, "tok");
    expect(u?.permissions.has("appointments.manage")).toBe(true);
    expect(u?.permissions.has("content.manage")).toBe(false);
  });
  it("rejects unknown, revoked, expired and idle sessions", async () => {
    await seedUser("super_admin");
    expect(await loadStaffBySessionToken(db, "missing")).toBeNull();
    await session("rev", { revoked: new Date().toISOString() }); expect(await loadStaffBySessionToken(db, "rev")).toBeNull();
    await session("exp", { expires: new Date(Date.now() - 1000).toISOString() }); expect(await loadStaffBySessionToken(db, "exp")).toBeNull();
    await session("idle", { seen: new Date(Date.now() - 3 * 3600_000).toISOString() }); expect(await loadStaffBySessionToken(db, "idle")).toBeNull();
    expect((await findOne<{ revoked_at: string | null }>(db, "sessions", { id: await sha256Hex("idle") }))?.revoked_at).not.toBeNull();
  });
  it("disabled accounts lose access immediately", async () => {
    await seedUser("super_admin"); await session("tok2");
    await db.c("users").updateMany({}, { $set: { status: "disabled" } });
    expect(await loadStaffBySessionToken(db, "tok2")).toBeNull();
  });
  it("ignores a stored role that does not exist in the role catalogue", async () => {
    await seedUser("super_admin"); await session("tok3");
    await db.c("users").updateMany({}, { $set: { roles: ["owner_of_everything"] } });
    expect((await loadStaffBySessionToken(db, "tok3"))?.permissions.size).toBe(0);
  });
  it("does not store raw session tokens", async () => {
    await seedUser("super_admin"); await session("plain-token-value");
    const ids = (await findMany<{ id: string }>(db, "sessions")).map((r) => r.id);
    expect(ids).not.toContain("plain-token-value");
  });
});

describe("rate limiting", () => {
  it("allows up to the limit within a window, then blocks, then resets", async () => {
    const t = 1_000_000_000_000;
    const res: boolean[] = [];
    for (let i = 0; i < 5; i++) res.push(await rateLimit(db, "k", 3, 60, t));
    expect(res).toEqual([true, true, true, false, false]);
    expect(await rateLimit(db, "k", 3, 60, t + 61_000)).toBe(true);
    expect(await rateLimit(db, "other", 3, 60, t)).toBe(true);
  });
});

describe("notifications are truthful", () => {
  const flags = { notifications_sms: true, notifications_email: true, whatsapp_automation: false };
  const logOf = async () => (await findOne<{ status: string; error: string | null }>(db, "notification_logs", {}, { sort: { $natural: -1 } as unknown as Record<string, 1 | -1> }))!;
  afterEach(() => { vi.unstubAllGlobals(); });

  it("logs 'disabled' for a feature flag that is off and never calls a provider", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    expect(await notify(db, { WHATSAPP_ACCESS_TOKEN: "x" }, flags, { templateKey: "appointment_confirmed", channel: "whatsapp", to: "+919876543210", vars: {} })).toBe("disabled");
    expect(f).not.toHaveBeenCalled();
  });
  it("logs 'disabled' while templates are unapproved (seeded as draft)", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    expect(await notify(db, { MSG91_AUTH_KEY: "k" }, flags, { templateKey: "appointment_confirmed", channel: "sms", to: "+919876543210", vars: {} })).toBe("disabled");
    expect(f).not.toHaveBeenCalled();
    expect((await logOf()).error).toMatch(/not approved/);
  });
  it("logs 'not_configured' when an approved template has no provider credentials", async () => {
    await db.c("notification_templates").updateMany({ key: "appointment_confirmed", channel: "sms" }, { $set: { status: "approved", provider_template_id: "T1" } });
    expect(await notify(db, {}, flags, { templateKey: "appointment_confirmed", channel: "sms", to: "+919876543210", vars: {} })).toBe("not_configured");
  });
  it("records 'sent' only when the provider accepts, and 'failed' otherwise", async () => {
    await db.c("notification_templates").updateMany({ key: "appointment_requested", channel: "email" }, { $set: { status: "approved" } });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: "re_123" }), { status: 200 })));
    expect(await notify(db, { RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, flags, { templateKey: "appointment_requested", channel: "email", to: "p@q.co", vars: { reference: "R" } })).toBe("sent");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "bad key" }), { status: 401 })));
    expect(await notify(db, { RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, flags, { templateKey: "appointment_requested", channel: "email", to: "p@q.co", vars: {} })).toBe("failed");
    expect((await logOf()).error).toMatch(/401/);
  });
  it("never writes full recipient addresses to the log", async () => {
    await notify(db, {}, flags, { templateKey: "appointment_requested", channel: "email", to: "patient.name@example.com", vars: {} });
    const logs = await findMany<{ recipient_masked: string }>(db, "notification_logs");
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.every((r) => !r.recipient_masked.includes("patient.name"))).toBe(true);
  });
});

describe("patient OTP", () => {
  const SECRET = "test-secret";
  const flags = { patient_portal: true, notifications_sms: true };
  beforeEach(async () => { await insert(db, "patients", { id: "p1", full_name: "Asha", phone: "+919876543210" }); });

  it("is honestly unavailable when no SMS provider/template is configured (no fake success)", async () => {
    const r = await requestOtp(db, { APP_ENV: "production" }, flags, "+919876543210", SECRET, "ip");
    expect(r).toMatchObject({ ok: false, code: "unavailable" });
    expect(await rows("otp_challenges")).toBe(0);
  });
  it("gives unregistered numbers the same unavailable reply when SMS is not configured", async () => {
    const known = await requestOtp(db, { APP_ENV: "production" }, flags, "+919876543210", SECRET, "ip-a");
    const unknown = await requestOtp(db, { APP_ENV: "production" }, flags, "+911234567890", SECRET, "ip-b");
    expect(unknown).toMatchObject({ ok: false, code: "unavailable" });
    expect(unknown).toEqual(known);
  });
  it("does not reveal whether a number is registered", async () => {
    const dev = { APP_ENV: "development" as const, OTP_DEV_ECHO: "1" };
    expect(await requestOtp(db, dev, flags, "+911234567890", SECRET, "ip2")).toEqual({ ok: true });
  });
  it("dev echo works only in development and the code verifies once", async () => {
    expect((await requestOtp(db, { APP_ENV: "production", OTP_DEV_ECHO: "1" }, flags, "+919876543210", SECRET, "ip3")).ok).toBe(false);
    const r = await requestOtp(db, { APP_ENV: "development", OTP_DEV_ECHO: "1" }, flags, "+919876543210", SECRET, "ip4");
    expect(r.ok && r.devCode).toMatch(/^\d{6}$/);
    const code = (r as { devCode: string }).devCode;
    expect(await verifyOtp(db, "+919876543210", "000000" === code ? "111111" : "000000", SECRET, "ip")).toEqual({ ok: false });
    const ok = await verifyOtp(db, "+919876543210", code, SECRET, "ip");
    expect(ok.ok).toBe(true);
    expect(await verifyOtp(db, "+919876543210", code, SECRET, "ip")).toEqual({ ok: false }); // single use
    const p = await patientFromToken(db, (ok as { token: string }).token);
    expect(p?.phone).toBe("+919876543210");
    expect(await patientFromToken(db, "forged")).toBeNull();
  });
  it("locks a challenge after too many wrong attempts", async () => {
    const r = await requestOtp(db, { APP_ENV: "development", OTP_DEV_ECHO: "1" }, flags, "+919876543210", SECRET, "ip5");
    const good = (r as { devCode: string }).devCode;
    const wrong = good === "123456" ? "654321" : "123456";
    for (let i = 0; i < 5; i++) await verifyOtp(db, "+919876543210", wrong, SECRET, "ip");
    expect(await verifyOtp(db, "+919876543210", good, SECRET, "ip")).toEqual({ ok: false });
  });
  it("stores only hashes, never the code or the phone number", async () => {
    await requestOtp(db, { APP_ENV: "development", OTP_DEV_ECHO: "1" }, flags, "+919876543210", SECRET, "ip6");
    const row = (await findOne<{ destination_hash: string; code_hash: string }>(db, "otp_challenges", {}))!;
    expect(row.destination_hash).not.toContain("9876543210");
    expect(row.code_hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("payments", () => {
  const creds = { keyId: "rzp_test_x", keySecret: "sec", webhookSecret: "whsec" };
  let apptId: string;
  beforeEach(async () => {
    await insert(db, "patients", { id: "p1", full_name: "A", phone: "+919876543210" });
    await appointmentFixture({ id: "a1", fee_paise: 80000 });
    apptId = "a1";
  });
  const paymentStatus = async () => (await findOne<{ payment_status: string }>(db, "appointments", { id: "a1" }))!.payment_status;
  it("verifies checkout and webhook signatures (and rejects tampering)", async () => {
    const sig = await hmacSha256Hex("sec", "order_1|pay_1");
    expect(await verifyCheckoutSignature("sec", "order_1", "pay_1", sig)).toBe(true);
    expect(await verifyCheckoutSignature("sec", "order_1", "pay_2", sig)).toBe(false);
    const body = '{"event":"payment.captured"}';
    expect(await verifyWebhookSignature("whsec", body, await hmacSha256Hex("whsec", body))).toBe(true);
    expect(await verifyWebhookSignature("whsec", body + " ", await hmacSha256Hex("whsec", body))).toBe(false);
    expect(await verifyWebhookSignature("whsec", body, null)).toBe(false);
  });
  it("creates orders using the stored fee, never a client amount, and reuses open orders", async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => new Response(JSON.stringify({ id: "order_X", amount: JSON.parse(String(init?.body)).amount }), { status: 200 })) as unknown as typeof fetch;
    const a = { id: apptId, reference: "PEH-261201-AAAAA", fee_paise: 80000, payment_status: "not_required" };
    const o1 = await createOrder(db, creds, a, fetchImpl);
    expect(o1.amountPaise).toBe(80000);
    expect(JSON.parse(String((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![1]!.body)).amount).toBe(80000);
    const o2 = await createOrder(db, creds, a, fetchImpl);
    expect(o2.orderId).toBe(o1.orderId);
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
    await expect(createOrder(db, creds, { ...a, fee_paise: null }, fetchImpl)).rejects.toBeInstanceOf(PaymentError);
    await expect(createOrder(db, creds, { ...a, payment_status: "paid" }, fetchImpl)).rejects.toMatchObject({ code: "already_paid" });
  });
  it("records a capture once (idempotent) and rejects amount mismatches", async () => {
    await createOrder(db, creds, { id: apptId, reference: "R", fee_paise: 80000, payment_status: "not_required" }, (async () => new Response(JSON.stringify({ id: "order_Y" }), { status: 200 })) as unknown as typeof fetch);
    expect(await recordCapturedPayment(db, { providerOrderId: "order_Y", providerPaymentId: "pay_1", amountPaise: 50000, via: "webhook" })).toBe("amount_mismatch");
    expect(await paymentStatus()).toBe("pending");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_Y", providerPaymentId: "pay_1", amountPaise: 80000, via: "webhook" })).toBe("recorded");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_Y", providerPaymentId: "pay_1", amountPaise: 80000, via: "webhook" })).toBe("duplicate");
    expect(await recordCapturedPayment(db, { providerOrderId: "nope", providerPaymentId: "pay_9", amountPaise: 1, via: "webhook" })).toBe("unknown_order");
    expect(await paymentStatus()).toBe("paid");
    await recordRefund(db, "pay_1", "processed", true);
    expect(await paymentStatus()).toBe("refunded");
  });
  it("webhook events are processed at most once", async () => {
    expect(await claimWebhookEvent(db, "razorpay", "evt_1", "payment.captured", "{}")).toBe(true);
    expect(await claimWebhookEvent(db, "razorpay", "evt_1", "payment.captured", "{}")).toBe(false);
    expect(await claimWebhookEvent(db, "whatsapp", "evt_1", "x", "{}")).toBe(true);
  });
});

describe("data retention", () => {
  const POLICY = { appointment_days: 180, enquiry_days: 180, notification_log_days: 90, audit_log_days: 730 };
  const OLD = "2025-01-01T00:00:00.000Z";
  it("deletes old finished appointments/enquiries/logs but keeps recent and active ones", async () => {
    await insert(db, "patients", { id: "p1", full_name: "Old", phone: "+911111111111", created_at: OLD });
    await insert(db, "patients", { id: "p2", full_name: "New", phone: "+922222222222" });
    await appointmentFixture({ id: "old", patient_id: "p1", patient_phone: "+911111111111", appointment_date: "2025-01-02", status: "completed" });
    await appointmentFixture({ id: "future", patient_id: "p2", patient_phone: "+922222222222", appointment_date: "2026-12-30", status: "confirmed" });
    await insert(db, "appointment_status_history", { appointment_id: "old", to_status: "completed", actor: "staff" });
    await insert(db, "enquiries", { id: "e1", type: "contact", name: "X", phone: "+911", status: "closed", updated_at: OLD });
    await insert(db, "enquiries", { id: "e2", type: "contact", name: "Y", phone: "+912", status: "new", updated_at: OLD });
    await insert(db, "notification_logs", { template_key: "k", channel: "sms", recipient_masked: "•••", status: "sent", created_at: OLD });
    const out = await purgeExpired(db, POLICY, new Date("2026-11-25T00:00:00Z"));
    expect(out.appointments).toBe(1); expect(out.enquiries).toBe(1); expect(out.notification_logs).toBe(1); expect(out.patients).toBe(1);
    expect(await rows("appointments")).toBe(1);
    expect(await rows("appointment_status_history", { appointment_id: "old" })).toBe(0);
    expect((await findMany<{ id: string }>(db, "enquiries")).map((e) => e.id)).toEqual(["e2"]); // open enquiries are kept
  });
  it("keeps appointments that have payment records", async () => {
    await insert(db, "patients", { id: "p1", full_name: "A", phone: "+911" });
    await appointmentFixture({ id: "a", appointment_date: "2025-01-02", status: "completed" });
    await insert(db, "payment_orders", { id: "o", appointment_id: "a", amount_paise: 100, provider_order_id: "ord", idempotency_key: "ik" });
    const out = await purgeExpired(db, POLICY, new Date("2026-11-25T00:00:00Z"));
    expect(out.appointments).toBe(0);
  });
});

describe("Cloudinary uploads", () => {
  const cloud = { cloudName: "demo", apiKey: "key-123", apiSecret: "very-secret-value" };
  const bytes = new Uint8Array([1, 2, 3]);
  it("signs parameters sorted by name followed by the secret (SHA-1)", async () => {
    const expected = createHash("sha1").update("public_id=sample&timestamp=1315060510abcd").digest("hex");
    expect(await signParams({ timestamp: "1315060510", public_id: "sample" }, "abcd")).toBe(expected);
  });
  it("is unavailable until all three values are configured", () => {
    expect(cloudinaryConfig({ CLOUDINARY_CLOUD_NAME: "a", CLOUDINARY_API_KEY: "b" })).toBeNull();
  });
  it("never sends the API secret and succeeds only when Cloudinary accepts the file", async () => {
    let sent: FormData | undefined;
    const ok = (async (_u: unknown, init?: RequestInit) => { sent = init!.body as FormData; return new Response(JSON.stringify({ secure_url: "https://res.cloudinary.com/demo/x.webp", public_id: "x", bytes: 3 }), { status: 200 }); }) as unknown as typeof fetch;
    expect(await uploadToCloudinary(cloud, { bytes, mime: "image/webp", publicId: "x", resourceType: "image" }, ok)).toMatchObject({ publicId: "x" });
    expect([...sent!.values()].map(String)).not.toContain(cloud.apiSecret);
    expect(String(sent!.get("signature"))).toMatch(/^[0-9a-f]{40}$/);
    const rejected = (async () => new Response(JSON.stringify({ error: { message: "Invalid Signature" } }), { status: 401 })) as unknown as typeof fetch;
    await expect(uploadToCloudinary(cloud, { bytes, mime: "image/webp", publicId: "x", resourceType: "image" }, rejected)).rejects.toThrow(/401/);
  });
  it("reports a deletion only when Cloudinary confirms it", async () => {
    const answer = (result: string, status = 200) => (async () => new Response(JSON.stringify({ result }), { status })) as unknown as typeof fetch;
    expect(await deleteFromCloudinary(cloud, "x", "image", answer("ok"))).toBe(true);
    expect(await deleteFromCloudinary(cloud, "x", "image", answer("error"))).toBe(false);
    expect(await deleteFromCloudinary(cloud, "x", "image", answer("ok", 500))).toBe(false);
  });
});

describe("information assistant safety", () => {
  const ask = async (m: string, lang: "en" | "hi" = "en") => answer(db, await loadSettings(db), m, lang, {});
  it("routes emergencies to 112 without further advice", async () => { const r = await ask("I cannot breathe and my throat is closing"); expect(r.kind).toBe("emergency"); expect(r.answer).toMatch(/112/); });
  it("refuses diagnosis, medicines and report interpretation", async () => {
    for (const q of ["which medicine should I take for ear pain", "what dose of antibiotic", "do I have cancer", "interpret my report", "mujhe konsi dawai leni chahiye? दवा"]) expect((await ask(q)).kind, q).toBe("safety");
  });
  it("answers from verified FAQs and never invents timings or fees", async () => {
    const t = await ask("What are the OPD timings?");
    expect(t.answer).toMatch(/being confirmed|call/i);
    const f = await ask("how much is the consultation fee?");
    expect(f.answer).not.toMatch(/₹|Rs\.?\s?\d|\b800\b/);
  });
  it("falls back to the hospital team when it has no answer", async () => {
    const r = await ask("Can you tell me about the weather on Mars");
    expect(r.kind).toBe("fallback"); expect(r.links.some((l) => l.href.startsWith("tel:"))).toBe(true);
  });
  it("supports Hindi replies", async () => { const r = await ask("अपॉइंटमेंट कैसे बुक करें", "hi"); expect(r.answer).toMatch(/अपॉइंटमेंट|अनुरोध/); });
});
