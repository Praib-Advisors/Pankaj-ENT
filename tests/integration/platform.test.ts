import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { createTestDb, SqliteDb } from "../helpers/sqlite-db";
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
import { PERMISSIONS } from "../../src/lib/rbac";

let db: SqliteDb;
beforeEach(() => { db = createTestDb({ devSeed: true }); });

describe("schema ↔ admin resource configuration", () => {
  it("every configured field is a real column of its table", () => {
    for (const r of RESOURCES) {
      const cols = new Set((db.raw.prepare(`PRAGMA table_info(${r.table})`).all() as { name: string }[]).map((c) => c.name));
      for (const f of r.fields) expect(cols.has(f.name), `${r.key}.${f.name}`).toBe(true);
      for (const s of r.searchFields) expect(cols.has(s), `${r.key} search ${s}`).toBe(true);
      expect(cols.has("updated_at"), `${r.table}.updated_at`).toBe(true);
    }
  });
  it("seeded permissions in D1 match the code catalogue", () => {
    const ids = (db.raw.prepare("SELECT id FROM permissions").all() as { id: string }[]).map((r) => r.id).sort();
    expect(ids).toEqual(Object.keys(PERMISSIONS).sort());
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
    await db.prepare("INSERT INTO users (id, email, name, password_hash, doctor_id) VALUES ('u1', 'a@b.co', 'Alice', ?, ?)").bind(await hashPassword("Password-1234", 10_000), doctorId).run();
    await db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES ('u1', ?)").bind(role).run();
  }
  const session = async (token: string, over: Partial<{ created: string; seen: string; expires: string; revoked: string | null }> = {}) => {
    const now = new Date();
    await db.prepare("INSERT INTO sessions (id, user_id, created_at, last_seen_at, expires_at, revoked_at) VALUES (?, 'u1', ?, ?, ?, ?)")
      .bind(await sha256Hex(token), over.created ?? now.toISOString(), over.seen ?? now.toISOString(), over.expires ?? new Date(now.getTime() + 3600_000).toISOString(), over.revoked ?? null).run();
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
    expect((db.raw.prepare("SELECT revoked_at FROM sessions WHERE id = ?").get(await sha256Hex("idle")) as { revoked_at: string | null }).revoked_at).not.toBeNull();
  });
  it("disabled accounts lose access immediately", async () => {
    await seedUser("super_admin"); await session("tok2");
    db.raw.exec("UPDATE users SET status = 'disabled'");
    expect(await loadStaffBySessionToken(db, "tok2")).toBeNull();
  });
  it("does not store raw session tokens", async () => {
    await seedUser("super_admin"); await session("plain-token-value");
    const ids = (db.raw.prepare("SELECT id FROM sessions").all() as { id: string }[]).map((r) => r.id);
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
  const logOf = () => db.raw.prepare("SELECT status, error FROM notification_logs ORDER BY created_at DESC, rowid DESC LIMIT 1").get() as { status: string; error: string | null };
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
    expect(logOf().error).toMatch(/not approved/);
  });
  it("logs 'not_configured' when an approved template has no provider credentials", async () => {
    db.raw.exec("UPDATE notification_templates SET status = 'approved', provider_template_id = 'T1' WHERE key = 'appointment_confirmed' AND channel = 'sms'");
    expect(await notify(db, {}, flags, { templateKey: "appointment_confirmed", channel: "sms", to: "+919876543210", vars: {} })).toBe("not_configured");
  });
  it("records 'sent' only when the provider accepts, and 'failed' otherwise", async () => {
    db.raw.exec("UPDATE notification_templates SET status = 'approved' WHERE key = 'appointment_requested' AND channel = 'email'");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: "re_123" }), { status: 200 })));
    expect(await notify(db, { RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, flags, { templateKey: "appointment_requested", channel: "email", to: "p@q.co", vars: { reference: "R" } })).toBe("sent");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "bad key" }), { status: 401 })));
    expect(await notify(db, { RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, flags, { templateKey: "appointment_requested", channel: "email", to: "p@q.co", vars: {} })).toBe("failed");
    expect(logOf().error).toMatch(/401/);
  });
  it("never writes full recipient addresses to the log", async () => {
    await notify(db, {}, flags, { templateKey: "appointment_requested", channel: "email", to: "patient.name@example.com", vars: {} });
    const rows = db.raw.prepare("SELECT recipient_masked FROM notification_logs").all() as { recipient_masked: string }[];
    expect(rows.every((r) => !r.recipient_masked.includes("patient.name"))).toBe(true);
  });
});

describe("patient OTP (kept for later; off by default)", () => {
  const SECRET = "test-secret";
  const flags = { patient_sms_otp: true, notifications_sms: true };
  beforeEach(() => { db.raw.exec("INSERT INTO patients (id, full_name, phone) VALUES ('p1', 'Asha', '+919876543210')"); });

  it("is disabled until the hospital turns it on", async () => {
    expect(await requestOtp(db, { APP_ENV: "development", OTP_DEV_ECHO: "1" }, { notifications_sms: true }, "+919876543210", SECRET, "ip0")).toMatchObject({ ok: false, code: "unavailable" });
    expect((db.raw.prepare("SELECT enabled FROM feature_flags WHERE key = 'patient_sms_otp'").get() as { enabled: number }).enabled).toBe(0);
  });
  it("is honestly unavailable when no SMS provider/template is configured (no fake success)", async () => {
    const r = await requestOtp(db, { APP_ENV: "production" }, flags, "+919876543210", SECRET, "ip");
    expect(r).toMatchObject({ ok: false, code: "unavailable" });
    expect((db.raw.prepare("SELECT COUNT(*) c FROM otp_challenges").get() as { c: number }).c).toBe(0);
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
    const row = db.raw.prepare("SELECT destination_hash, code_hash FROM otp_challenges").get() as { destination_hash: string; code_hash: string };
    expect(row.destination_hash).not.toContain("9876543210");
    expect(row.code_hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("payments", () => {
  const creds = { keyId: "rzp_test_x", keySecret: "sec", webhookSecret: "whsec" };
  let apptId: string;
  beforeEach(() => {
    db.raw.exec(`INSERT INTO patients (id, full_name, phone) VALUES ('p1','A','+919876543210');
      INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES ('s1','doc-dr-pankaj-srivastava','2026-12-02','morning','10:00','14:00',5);
      INSERT INTO appointments (id, reference, patient_id, patient_name, patient_phone, doctor_id, slot_id, appointment_date, start_time, session, idempotency_key, fee_paise)
      VALUES ('a1','PEH-261201-AAAAA','p1','A','+919876543210','doc-dr-pankaj-srivastava','s1','2026-12-02','10:00','morning','k1',80000)`);
    apptId = "a1";
  });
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
    expect((db.raw.prepare("SELECT payment_status FROM appointments WHERE id = 'a1'").get() as { payment_status: string }).payment_status).toBe("pending");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_Y", providerPaymentId: "pay_1", amountPaise: 80000, via: "webhook" })).toBe("recorded");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_Y", providerPaymentId: "pay_1", amountPaise: 80000, via: "webhook" })).toBe("duplicate");
    expect(await recordCapturedPayment(db, { providerOrderId: "nope", providerPaymentId: "pay_9", amountPaise: 1, via: "webhook" })).toBe("unknown_order");
    expect((db.raw.prepare("SELECT payment_status FROM appointments WHERE id = 'a1'").get() as { payment_status: string }).payment_status).toBe("paid");
    await recordRefund(db, "pay_1", "processed", true);
    expect((db.raw.prepare("SELECT payment_status FROM appointments WHERE id = 'a1'").get() as { payment_status: string }).payment_status).toBe("refunded");
  });
  it("webhook events are processed at most once", async () => {
    expect(await claimWebhookEvent(db, "razorpay", "evt_1", "payment.captured", "{}")).toBe(true);
    expect(await claimWebhookEvent(db, "razorpay", "evt_1", "payment.captured", "{}")).toBe(false);
    expect(await claimWebhookEvent(db, "whatsapp", "evt_1", "x", "{}")).toBe(true);
  });
});

describe("data retention", () => {
  it("deletes old finished appointments/enquiries/logs but keeps recent and active ones", async () => {
    db.raw.exec(`INSERT INTO patients (id, full_name, phone, created_at) VALUES ('p1','Old','+911111111111','2025-01-01T00:00:00Z'), ('p2','New','+922222222222', strftime('%Y-%m-%dT%H:%M:%fZ','now'));
      INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES ('s1','doc-dr-pankaj-srivastava','2025-01-02','morning','10:00','14:00',5), ('s2','doc-dr-pankaj-srivastava','2026-12-30','morning','10:00','14:00',5);
      INSERT INTO appointments (id, reference, patient_id, patient_name, patient_phone, doctor_id, slot_id, appointment_date, start_time, session, idempotency_key, status)
        VALUES ('old','PEH-250102-AAAAA','p1','Old','+911111111111','doc-dr-pankaj-srivastava','s1','2025-01-02','10:00','morning','k1','completed'),
               ('future','PEH-261230-AAAAA','p2','New','+922222222222','doc-dr-pankaj-srivastava','s2','2026-12-30','10:00','morning','k2','confirmed');
      INSERT INTO enquiries (id, type, name, phone, status, updated_at) VALUES ('e1','contact','X','+911','closed','2025-01-01T00:00:00Z'), ('e2','contact','Y','+912','new','2025-01-01T00:00:00Z');
      INSERT INTO notification_logs (id, template_key, channel, recipient_masked, status, created_at) VALUES ('n1','k','sms','•••','sent','2025-01-01T00:00:00Z');`);
    const out = await purgeExpired(db, { appointment_days: 180, enquiry_days: 180, notification_log_days: 90, audit_log_days: 730 }, new Date("2026-11-25T00:00:00Z"));
    expect(out.appointments).toBe(1); expect(out.enquiries).toBe(1); expect(out.notification_logs).toBe(1); expect(out.patients).toBe(1);
    expect((db.raw.prepare("SELECT COUNT(*) c FROM appointments").get() as { c: number }).c).toBe(1);
    expect((db.raw.prepare("SELECT id FROM enquiries").get() as { id: string }).id).toBe("e2"); // open enquiries are kept
  });
  it("keeps appointments that have payment records", async () => {
    db.raw.exec(`INSERT INTO patients (id, full_name, phone) VALUES ('p1','A','+911'); INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES ('s1','doc-dr-pankaj-srivastava','2025-01-02','morning','10:00','14:00',5);
      INSERT INTO appointments (id, reference, patient_id, patient_name, patient_phone, doctor_id, slot_id, appointment_date, start_time, session, idempotency_key, status) VALUES ('a','PEH-250102-AAAAA','p1','A','+911','doc-dr-pankaj-srivastava','s1','2025-01-02','10:00','morning','k','completed');
      INSERT INTO payment_orders (id, appointment_id, amount_paise, provider_order_id, idempotency_key) VALUES ('o','a',100,'ord','ik');`);
    const out = await purgeExpired(db, { appointment_days: 180, enquiry_days: 180, notification_log_days: 90, audit_log_days: 730 }, new Date("2026-11-25T00:00:00Z"));
    expect(out.appointments).toBe(0);
  });
});

describe("information assistant safety", () => {
  const ask = async (m: string, lang: "en" | "hi" = "en") => answer(db, await loadSettings(db), m, lang, {});
  it("matches services by whole words and lets a close cochlear implant FAQ answer", async () => {
    const q = async (m: string) => (await ask(m)).answer;
    expect(await q("Tell me about cochlear implant")).toMatch(/^Cochlear Implant:/);
    expect(await q("Ear surgery")).toMatch(/^Ear Surgery:/);
    expect(await q("Can I have an MRI scan with a cochlear implant?")).toMatch(/implant model/);
    expect(await q("Are cochlear implant processors waterproof?")).toMatch(/depends on the model/);
    expect(await q("How much does cochlear implant treatment cost?")).toMatch(/written estimate/);
    expect(await q("Will a cochlear implant restore normal hearing?")).toMatch(/^No\./);
    expect((await ask("कॉक्लियर इम्प्लांट के बाद मशीन कब चालू होती है?", "hi")).answer).toMatch(/मशीन चालू|ऑपरेशन के कुछ हफ़्ते/);
  });
  it("gives the AI provider the cochlear implant FAQs that match the question", async () => {
    const sent: string[] = []; const real = globalThis.fetch;
    globalThis.fetch = (async (_u: unknown, init?: RequestInit) => { sent.push(String(init?.body)); return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] })); }) as typeof fetch;
    try {
      const s = await loadSettings(db);
      for (const m of ["Is a cochlear implant processor waterproof?", "कॉक्लियर इम्प्लांट के बाद मशीन कब चालू होती है?"]) await answer(db, { ...s, flags: { ...s.flags, assistant_llm: true } }, m, "en", { AI_PROVIDER: "groq", AI_API_KEY: "test" });
    } finally { globalThis.fetch = real; }
    expect(sent[0]).toContain("water-resistant"); expect(sent[1]).toContain("after activation");
  });
  it("answers the quick-reply topics in English, Hindi and Hinglish without diagnosing", async () => {
    const ay = await ask("Ayushman Bharat (PM-JAY)"); expect(ay.answer).toMatch(/accepts Ayushman/); expect(ay.links.some((l) => l.href.endsWith("/ayushman-bharat/"))).toBe(true);
    expect((await ask("Child hearing test (OAE/BERA)")).answer).toMatch(/OAE and BERA/);
    expect((await ask("bacche ki sunne ki jaanch")).answer).toMatch(/OAE and BERA/);
    const fb = await ask("coin fas gaya naak me"); expect(fb.answer).toMatch(/do not try to remove it at home/); expect(fb.links.some((l) => l.href === "tel:112")).toBe(true);
    expect((await ask("Hospital location & hours")).answer).toMatch(/Seth Ghannumal Road/);
    const sym = await ask("Ear, nose or throat symptoms"); expect(sym.answer).toMatch(/can.t diagnose/); expect(sym.links.map((l) => l.href).join(" ")).toMatch(/ear-hearing-balance.*nose-sinus.*throat-voice-speech/);
    expect((await ask("kaan me dard hai")).links[0]!.href).toMatch(/ear-hearing-balance/);
    expect((await ask("gala kharab hai")).links[0]!.href).toMatch(/throat-voice-speech/);
    expect((await ask("आयुष्मान कार्ड चलता है?", "hi")).answer).toMatch(/आयुष्मान भारत/);
    // A named service still gets its own page answer.
    expect((await ask("Sinus surgery")).answer).toMatch(/^Sinusitis & Sinus Surgery:|^Sinus/);
  });
  it("routes emergencies to 112 without further advice", async () => { const r = await ask("I cannot breathe and my throat is closing"); expect(r.kind).toBe("emergency"); expect(r.answer).toMatch(/112/); });
  it("refuses diagnosis, medicines and report interpretation", async () => {
    for (const q of ["which medicine should I take for ear pain", "what dose of antibiotic", "do I have cancer", "interpret my report", "mujhe konsi dawai leni chahiye? दवा"]) expect((await ask(q)).kind, q).toBe("safety");
  });
  it("answers from verified FAQs and never invents timings or fees", async () => {
    const t = await ask("What are the OPD timings?");
    expect(t.answer).toMatch(/11:00 AM to 6:00 PM/); expect(t.answer).toMatch(/9:00 PM/); expect(t.answer).toMatch(/Sunday/); expect(t.answer).toMatch(/24×7/);
    const f = await ask("how much is the consultation fee?");
    expect(f.answer).not.toMatch(/₹|Rs\.?\s?\d|\b800\b/);
  });
  it("falls back to the hospital team when it has no answer", async () => {
    const r = await ask("Can you tell me about the weather on Mars");
    expect(r.kind).toBe("fallback"); expect(r.links.some((l) => l.href.startsWith("tel:"))).toBe(true);
  });
  it("supports Hindi replies", async () => { const r = await ask("अपॉइंटमेंट कैसे बुक करें", "hi"); expect(r.answer).toMatch(/अपॉइंटमेंट|अनुरोध/); });
});
