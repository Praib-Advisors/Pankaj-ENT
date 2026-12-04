import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, type SqliteDb } from "../helpers/sqlite-db";
import {
  createAppointment, getAppointmentById, getMonthAvailability, getDayAvailability, sweepExpiredHolds, confirmAfterPayment, switchToPayAtHospital,
  rescheduleAppointment, transitionStatus, affectedAppointments, type CreateAppointmentInput,
} from "../../src/lib/server/booking";
import { appointmentAccessToken, findForPatient, statusUrl } from "../../src/lib/server/appointment-access";
import { createOrder, recordCapturedPayment, recordFailedPayment, claimWebhookEvent, verifyCheckoutSignature, verifyWebhookSignature, fetchVerifiedPayment } from "../../src/lib/server/payments";
import { applyProviderRefund, receiptsFor, startRefund, financialYear } from "../../src/lib/server/receipts";
import { consultationFee, paymentChoices } from "../../src/lib/server/booking-config";
import { loadSettings } from "../../src/lib/server/settings";
import { hmacSha256Hex } from "../../src/lib/server/crypto";
import { addDays, todayIST, weekdayOf } from "../../src/lib/time";

const DOC = "doc-dr-pankaj-srivastava";
const NOW = new Date("2026-12-04T03:30:00Z"); // Friday 09:00 IST
const RULES = { advanceDays: 30, minNoticeMinutes: 60 };
const STAFF = { advanceDays: 90, minNoticeMinutes: -30 };
const next = (wd: number) => { let d = addDays(todayIST(NOW), 1); while (weekdayOf(d) !== wd) d = addDays(d, 1); return d; };
const MON = next(1), SUN = next(0);
let db: SqliteDb; let n = 0;

const input = (over: Partial<CreateAppointmentInput> = {}): CreateAppointmentInput => ({
  idempotencyKey: `k-${++n}-${Math.random()}`, doctorId: DOC, date: MON, startTime: "10:00", name: `Patient ${n}`, phone: `+9190000${String(10000 + n).slice(-5)}`,
  age: 30, visitType: "new", locale: "en", source: "web", consent: { noticeVersion: "t" }, feePaise: 80000, confirm: { paymentMethod: "hospital" }, ...over,
});
const count = (sql: string) => (db.raw.prepare(sql).get() as { c: number }).c;

beforeEach(() => {
  db = createTestDb({ devSeed: true });
  // Weekly availability as staff enter it: Mon–Sat 10:00–13:00 in 15-minute slots, one patient per slot.
  db.raw.exec(`DELETE FROM doctor_schedules; ${[1, 2, 3, 4, 5, 6].map((w) => `INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity) VALUES ('s${w}', '${DOC}', ${w}, 'morning', '10:00', '13:00', 15, 1);`).join("")}`);
});

describe("doctor availability calendar", () => {
  it("repeats the weekly schedule and leaves unchecked weekdays unavailable", async () => {
    const days = await getMonthAvailability(db, DOC, MON.slice(0, 7), RULES, NOW);
    const by = Object.fromEntries(days.map((d) => [d.date, d.state]));
    expect(by[MON]).toBe("available");
    if (SUN.startsWith(MON.slice(0, 7))) expect(by[SUN]).toBe("unavailable");
    expect(days.filter((d) => d.date < todayIST(NOW)).every((d) => d.state === "past")).toBe(true);
    const slots = (await getDayAvailability(db, DOC, MON, RULES, NOW)).slots;
    expect(slots).toHaveLength(12);
    expect(slots[0]).toMatchObject({ start: "10:00", end: "10:15", remaining: 1 });
  });

  it("applies holidays, doctor leave, session leave and date-specific hours (which replace the weekly hours)", async () => {
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind, reason) VALUES ('h', NULL, '${MON}', 'closed', 'Holiday')`);
    expect((await getDayAvailability(db, DOC, MON, RULES, NOW)).state).toBe("holiday");
    db.raw.exec(`DELETE FROM availability_exceptions; INSERT INTO availability_exceptions (id, doctor_id, date, kind, reason) VALUES ('l', '${DOC}', '${MON}', 'leave', 'Emergency leave')`);
    expect((await getDayAvailability(db, DOC, MON, RULES, NOW)).state).toBe("leave");
    db.raw.exec(`DELETE FROM availability_exceptions; INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes) VALUES ('o', '${DOC}', '${MON}', 'override', 'evening', '17:00', '18:00', 2, 20)`);
    expect((await getDayAvailability(db, DOC, MON, RULES, NOW)).slots.map((s) => [s.start, s.capacity])).toEqual([["17:00", 2], ["17:20", 2], ["17:40", 2]]);
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time) VALUES ('x', '${DOC}', '${SUN}', 'override', 'morning', '09:00', '10:00')`);
    expect((await getDayAvailability(db, DOC, SUN, RULES, NOW)).slots.map((s) => s.start)).toEqual(["09:00", "09:15", "09:30", "09:45"]);
  });

  it("shows a date as full once every slot is taken", async () => {
    db.raw.exec("UPDATE doctor_schedules SET end_time = '10:30'");
    await createAppointment(db, input({ startTime: "10:00" }), RULES, NOW);
    await createAppointment(db, input({ startTime: "10:15" }), RULES, NOW);
    expect((await getDayAvailability(db, DOC, MON, RULES, NOW)).state).toBe("full");
  });
});

describe("automatic confirmation", () => {
  it("confirms a Pay-at-Hospital booking at once, unpaid, with history", async () => {
    const { appointment: a } = await createAppointment(db, input(), RULES, NOW);
    expect(a).toMatchObject({ status: "confirmed", payment_method: "hospital", payment_status: "not_required", hold_expires_at: null, end_time: "10:15" });
    expect(a.confirmed_at).toBeTruthy();
    expect(db.raw.prepare("SELECT to_status, note FROM appointment_status_history WHERE appointment_id = ?").get(a.id)).toMatchObject({ to_status: "confirmed", note: "Confirmed automatically (via web)" });
  });

  it("lets exactly one of many simultaneous bookings take a one-patient slot", async () => {
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => createAppointment(db, input({ startTime: "11:00" }), RULES, NOW)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(count(`SELECT COUNT(*) c FROM appointments WHERE start_time = '11:00'`)).toBe(1);
  });

  it("holds a slot for online payment, releases it on expiry, and never over-books", async () => {
    const { appointment: a } = await createAppointment(db, input({ confirm: { paymentMethod: "online", holdMinutes: 15 } }), RULES, NOW);
    expect(a).toMatchObject({ status: "pending_confirmation", payment_status: "pending", payment_method: "online" });
    expect(a.hold_expires_at).toBe(new Date(NOW.getTime() + 15 * 60_000).toISOString());
    await expect(createAppointment(db, input(), RULES, NOW)).rejects.toMatchObject({ code: "slot_full" });
    const later = new Date(NOW.getTime() + 16 * 60_000);
    expect(await sweepExpiredHolds(db, later)).toBe(1);
    expect(await getAppointmentById(db, a.id)).toMatchObject({ status: "cancelled", cancel_reason: "reservation_expired" });
    await expect(createAppointment(db, input(), RULES, later)).resolves.toBeTruthy();
  });

  it("confirms after a verified payment, and handles a payment that arrives after the hold expired", async () => {
    const { appointment: a } = await createAppointment(db, input({ confirm: { paymentMethod: "online" } }), RULES, NOW);
    expect(await confirmAfterPayment(db, a.id, NOW)).toBe("confirmed");
    expect(await confirmAfterPayment(db, a.id, NOW)).toBe("already");
    // Late payment, slot still free → the same slot is confirmed.
    const { appointment: b } = await createAppointment(db, input({ startTime: "10:30", confirm: { paymentMethod: "online" } }), RULES, NOW);
    const late = new Date(NOW.getTime() + 20 * 60_000);
    await sweepExpiredHolds(db, late);
    expect(await confirmAfterPayment(db, b.id, late)).toBe("restored");
    expect((await getAppointmentById(db, b.id))!.status).toBe("confirmed");
    // Late payment, slot taken meanwhile → flagged for staff, never double-booked; staff can then move it.
    const { appointment: c } = await createAppointment(db, input({ startTime: "10:45", confirm: { paymentMethod: "online" } }), RULES, NOW);
    await sweepExpiredHolds(db, late);
    await createAppointment(db, input({ startTime: "10:45" }), RULES, late);
    expect(await confirmAfterPayment(db, c.id, late)).toBe("needs_attention");
    expect(await getAppointmentById(db, c.id)).toMatchObject({ status: "cancelled", attention: "paid_after_expiry" });
    const moved = await rescheduleAppointment(db, c.id, MON, "12:00", STAFF, { type: "staff" }, late);
    expect(moved).toMatchObject({ status: "rescheduled", attention: null, start_time: "12:00" });
  });

  it("switches an unpaid online booking to Pay at Hospital (during the hold, or after it if the slot is still free)", async () => {
    const { appointment: a } = await createAppointment(db, input({ confirm: { paymentMethod: "online" } }), RULES, NOW);
    expect(await switchToPayAtHospital(db, a.id, NOW)).toMatchObject({ status: "confirmed", payment_method: "hospital", payment_status: "not_required" });
    const { appointment: b } = await createAppointment(db, input({ startTime: "11:15", confirm: { paymentMethod: "online" } }), RULES, NOW);
    const late = new Date(NOW.getTime() + 30 * 60_000);
    expect(await switchToPayAtHospital(db, b.id, late)).toMatchObject({ status: "confirmed" });
    const { appointment: c } = await createAppointment(db, input({ startTime: "11:30", confirm: { paymentMethod: "online" } }), RULES, NOW);
    await sweepExpiredHolds(db, late);
    await createAppointment(db, input({ startTime: "11:30" }), RULES, late);
    await expect(switchToPayAtHospital(db, c.id, late)).rejects.toMatchObject({ code: "hold_expired" });
  });

  it("lets reception book a walk-in into the slot that has just started, with the same capacity checks", async () => {
    const today = todayIST(NOW);
    const at = new Date(`${today}T04:40:00Z`); // 10:10 IST
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes) VALUES ('t', '${DOC}', '${today}', 'override', 'morning', '10:00', '11:00', 1, 15)`);
    await expect(createAppointment(db, input({ date: today, startTime: "10:00" }), RULES, at)).rejects.toMatchObject({ code: "doctor_unavailable" }); // online: today's remaining slots are inside the notice period
    const { appointment } = await createAppointment(db, input({ date: today, startTime: "10:00", source: "reception" }), STAFF, at);
    expect(appointment).toMatchObject({ status: "confirmed", source: "reception" });
    await expect(createAppointment(db, input({ date: today, startTime: "10:00", source: "reception" }), STAFF, at)).rejects.toMatchObject({ code: "slot_full" });
  });

  it("marks completed, frees capacity on cancellation, and lists bookings affected by new leave", async () => {
    const { appointment: a } = await createAppointment(db, input(), RULES, NOW);
    const { appointment: b } = await createAppointment(db, input({ startTime: "10:15" }), RULES, NOW);
    expect((await transitionStatus(db, a.id, "completed", { type: "staff" })).status).toBe("completed");
    await transitionStatus(db, b.id, "cancelled", { type: "staff" });
    await expect(createAppointment(db, input({ startTime: "10:15" }), RULES, NOW)).resolves.toBeTruthy();
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind, reason) VALUES ('lv', '${DOC}', '${MON}', 'leave', 'Emergency leave')`);
    const hit = await affectedAppointments(db, todayIST(NOW));
    expect(hit.map((h) => h.start_time)).toEqual(["10:15"]); // the completed one is not active; confirmed ones are never cancelled silently
    expect(hit[0]).toMatchObject({ status: "confirmed", reason: "Emergency leave" });
  });
});

describe("secure patient access", () => {
  it("needs the booking number with the mobile number or the secret token", async () => {
    const { appointment: a } = await createAppointment(db, input({ phone: "+919812300001" }), RULES, NOW);
    const token = await appointmentAccessToken("s3cret", a.id);
    expect(token).toMatch(/^[a-f0-9]{32}$/);
    expect(await findForPatient(db, "s3cret", a.reference, { token })).toMatchObject({ id: a.id });
    expect(await findForPatient(db, "s3cret", a.reference, { phone: "+919812300001" })).toMatchObject({ id: a.id });
    expect(await findForPatient(db, "s3cret", a.reference, {})).toBeNull();
    expect(await findForPatient(db, "s3cret", a.reference, { token: "0".repeat(32) })).toBeNull();
    expect(await findForPatient(db, "other", a.reference, { token })).toBeNull();
    const url = await statusUrl("https://pankajent.com/", "s3cret", a, "hi");
    expect(url).toBe(`https://pankajent.com/hi/appointment-status/?ref=${a.reference}&t=${token}`);
    expect(url).not.toMatch(/Patient|9812300001/);
  });
});

describe("fees and payment choices", () => {
  it("uses doctor fees, then hospital defaults; follow-up falls back to the new-patient fee", async () => {
    const s = await loadSettings(db);
    expect(await consultationFee(db, s, DOC, "new")).toBe(80000); // dev seed default
    db.raw.exec(`UPDATE doctors SET consultation_fee_paise = 100000, follow_up_fee_paise = 50000 WHERE id = '${DOC}'`);
    expect(await consultationFee(db, s, DOC, "follow_up")).toBe(50000);
    db.raw.exec(`UPDATE doctors SET follow_up_fee_paise = NULL WHERE id = '${DOC}'`);
    expect(await consultationFee(db, s, DOC, "follow_up")).toBe(100000);
    expect(paymentChoices(s, {}, 80000)).toEqual({ online: false, hospital: true });
    const on = { ...s, flags: { ...s.flags, online_payment: true } };
    expect(paymentChoices(on, { RAZORPAY_KEY_ID: "k", RAZORPAY_KEY_SECRET: "s", RAZORPAY_WEBHOOK_SECRET: "w" }, 80000)).toEqual({ online: true, hospital: true });
    expect(paymentChoices(on, { RAZORPAY_KEY_ID: "k", RAZORPAY_KEY_SECRET: "s", RAZORPAY_WEBHOOK_SECRET: "w" }, null)).toEqual({ online: false, hospital: true });
  });
});

describe("online payments", () => {
  const creds = { keyId: "rzp_test_x", keySecret: "secret_x", webhookSecret: "wh_x", apiBase: "https://api.example.test/v1" };
  async function held() {
    const { appointment } = await createAppointment(db, input({ confirm: { paymentMethod: "online" } }), RULES, NOW);
    return appointment;
  }
  const orderApi = (id: string, amount = 80000) => (async () => new Response(JSON.stringify({ id, amount }), { status: 200 })) as unknown as typeof fetch;

  it("rejects invalid signatures and ignores duplicate webhook events", async () => {
    expect(await verifyCheckoutSignature(creds.keySecret, "order_1", "pay_1", await hmacSha256Hex(creds.keySecret, "order_1|pay_1"))).toBe(true);
    expect(await verifyCheckoutSignature(creds.keySecret, "order_1", "pay_1", await hmacSha256Hex("wrong", "order_1|pay_1"))).toBe(false);
    expect(await verifyWebhookSignature(creds.webhookSecret, "{}", await hmacSha256Hex(creds.webhookSecret, "{}"))).toBe(true);
    expect(await verifyWebhookSignature(creds.webhookSecret, "{}", "bad")).toBe(false);
    expect(await claimWebhookEvent(db, "razorpay", "evt_A", "payment.captured", "{}")).toBe(true);
    expect(await claimWebhookEvent(db, "razorpay", "evt_A", "payment.captured", "{}")).toBe(false);
  });

  it("charges the stored fee, confirms on capture, issues one receipt, and refuses a second order", async () => {
    const a = await held();
    const o = await createOrder(db, creds, a, orderApi("order_A"));
    expect(o).toMatchObject({ orderId: "order_A", amountPaise: 80000 });
    expect(await recordCapturedPayment(db, { providerOrderId: "order_A", providerPaymentId: "pay_A", amountPaise: 79999, via: "webhook" }, NOW)).toBe("amount_mismatch");
    expect((await getAppointmentById(db, a.id))!.status).toBe("pending_confirmation");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_A", providerPaymentId: "pay_A", amountPaise: 80000, method: "card", via: "server_signature" }, NOW)).toBe("recorded");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_A", providerPaymentId: "pay_A", amountPaise: 80000, method: "card", via: "webhook" }, NOW)).toBe("duplicate");
    expect(await getAppointmentById(db, a.id)).toMatchObject({ status: "confirmed", payment_status: "paid" });
    const r = await receiptsFor(db, a.id);
    expect(r).toHaveLength(1);
    expect(r[0]!.receipt_number).toBe(`RCT-${financialYear(todayIST(NOW))}-000001`);
    await expect(createOrder(db, creds, (await getAppointmentById(db, a.id))!, orderApi("order_B"))).rejects.toMatchObject({ code: "already_paid" });
  });

  it("records a failed payment and allows a retry with the same open order", async () => {
    const a = await held();
    await createOrder(db, creds, a, orderApi("order_F"));
    await recordFailedPayment(db, "order_F", "pay_F1", 80000);
    expect((await getAppointmentById(db, a.id))!.payment_status).toBe("failed");
    const retry = await createOrder(db, creds, (await getAppointmentById(db, a.id))!, orderApi("order_F2"));
    expect(retry.orderId).toBe("order_F2");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_F2", providerPaymentId: "pay_F2", amountPaise: 80000, via: "webhook" }, NOW)).toBe("recorded");
    expect((await getAppointmentById(db, a.id))!.payment_status).toBe("paid");
  });

  it("captures an authorised payment through the API only when the amount matches", async () => {
    const calls: string[] = [];
    const api = (async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`);
      if (url.endsWith("/capture")) return new Response(JSON.stringify({ status: "captured", amount: 80000, order_id: "order_C" }));
      return new Response(JSON.stringify({ status: "authorized", amount: 80000, order_id: "order_C", method: "upi" }));
    }) as unknown as typeof fetch;
    expect(await fetchVerifiedPayment(creds, "pay_C", { orderId: "order_C", amountPaise: 80000 }, api)).toMatchObject({ status: "captured", amount: 80000 });
    expect(calls).toEqual(["GET https://api.example.test/v1/payments/pay_C", "POST https://api.example.test/v1/payments/pay_C/capture"]);
    expect(await fetchVerifiedPayment(creds, "pay_C", { orderId: "order_OTHER", amountPaise: 80000 }, api)).toBeNull();
  });

  it("refunds through the provider and records the refund receipt once, even if the webhook repeats", async () => {
    const a = await held();
    await createOrder(db, creds, a, orderApi("order_R"));
    await recordCapturedPayment(db, { providerOrderId: "order_R", providerPaymentId: "pay_R", amountPaise: 80000, via: "webhook" }, NOW);
    await startRefund(db, a.id, { amountPaise: 80000, reason: "Doctor unavailable", userId: null, userName: "Manager" }, async () => ({ id: "rfnd_1", status: "pending" }), NOW);
    expect((await getAppointmentById(db, a.id))!.payment_status).toBe("paid"); // pending until the provider confirms
    for (let i = 0; i < 2; i++) await applyProviderRefund(db, { refundId: "rfnd_1", paymentId: "pay_R", amountPaise: 80000, status: "processed" }, NOW);
    expect((await getAppointmentById(db, a.id))!.payment_status).toBe("refunded");
    expect((await receiptsFor(db, a.id)).map((r) => r.kind)).toEqual(["payment", "refund"]);
    expect(await applyProviderRefund(db, { refundId: "rfnd_unknown", paymentId: "pay_nope", amountPaise: 100, status: "processed" }, NOW)).toBe("unknown_payment");
  });
});
