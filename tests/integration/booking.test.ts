import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../helpers/mongo-db";
import { findMany, insert, type Db } from "../../src/lib/server/mongo";
import {
  getAvailability, createAppointment, lookupAppointment, transitionStatus, cancelByPatient, rescheduleAppointment,
  checkInWithToken, publicQueue, BookingError, normalizeIndianMobile, type CreateAppointmentInput,
} from "../../src/lib/server/booking";
import { addDays, todayIST, weekdayOf } from "../../src/lib/time";

const DOC = "doc-dr-pankaj-srivastava";
const RULES = { advanceDays: 30, minNoticeMinutes: 120 };
// 2026-12-01 03:30Z = 09:00 IST
const NOW = new Date("2026-12-01T03:30:00Z");
const nextWeekday = (from: string, wd: number) => { let d = addDays(from, 1); while (weekdayOf(d) !== wd) d = addDays(d, 1); return d; };
const TUE = nextWeekday(todayIST(NOW), 2);
const SUN = nextWeekday(todayIST(NOW), 0);

let db: Db;
let n = 0;
const input = (over: Partial<CreateAppointmentInput> = {}): CreateAppointmentInput => ({
  idempotencyKey: `key-${++n}-${Math.random()}`,
  doctorId: DOC, date: TUE, startTime: "10:00", name: `Test Patient ${n}`, phone: `+9198765${String(10000 + n).slice(-5)}`,
  visitType: "new", locale: "en", source: "web", consent: { noticeVersion: "test" }, ...over,
});

beforeEach(async () => { db = await createTestDb({ devSeed: true }); });

const rows = (name: Parameters<Db["c"]>[0], filter: Record<string, unknown> = {}) => db.c(name).countDocuments(filter);
const setCapacity = (session: string, capacity: number, more: Record<string, unknown> = {}) => db.c("doctor_schedules").updateMany({ session }, { $set: { capacity, ...more } });
const exception = async (values: Record<string, unknown>) => { await db.c("availability_exceptions").deleteMany({}); await insert(db, "availability_exceptions", { date: TUE, ...values }); };
/** The slot counter must always equal the number of active appointments in that slot. */
async function expectCountersToMatch() {
  for (const slot of await findMany<{ id: string; booked: number }>(db, "appointment_slots")) {
    expect(slot.booked, slot.id).toBe(await rows("appointments", { slot_id: slot.id, status: { $in: ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "rescheduled"] } }));
  }
}

describe("phone normalisation", () => {
  it("accepts Indian mobiles in common formats", () => {
    expect(normalizeIndianMobile("98765 43210")).toBe("+919876543210");
    expect(normalizeIndianMobile("+91-9876543210")).toBe("+919876543210");
    expect(normalizeIndianMobile("09876543210")).toBe("+919876543210");
  });
  it("rejects invalid numbers", () => {
    expect(normalizeIndianMobile("12345")).toBeNull();
    expect(normalizeIndianMobile("5876543210")).toBeNull();
  });
});

describe("availability", () => {
  it("returns morning and evening sessions on a working day", async () => {
    const slots = await getAvailability(db, DOC, TUE, RULES, NOW);
    expect(slots.map((s) => s.session)).toEqual(["morning", "evening"]);
    expect(slots[0]).toMatchObject({ start: "10:00", capacity: 20, remaining: 20 });
  });
  it("returns nothing on Sunday, past dates, beyond the advance window, or for draft doctors", async () => {
    expect(await getAvailability(db, DOC, SUN, RULES, NOW)).toEqual([]);
    expect(await getAvailability(db, DOC, addDays(todayIST(NOW), -1), RULES, NOW)).toEqual([]);
    expect(await getAvailability(db, DOC, addDays(todayIST(NOW), 45), RULES, NOW)).toEqual([]);
    expect(await getAvailability(db, "doc-dr-ayush-agrawal", TUE, RULES, NOW)).toEqual([]);
  });
  it("honours hospital holidays, doctor leave and session overrides", async () => {
    await exception({ doctor_id: null, kind: "closed" });
    expect(await getAvailability(db, DOC, TUE, RULES, NOW)).toEqual([]);
    await exception({ doctor_id: DOC, kind: "leave", session: "evening" });
    expect((await getAvailability(db, DOC, TUE, RULES, NOW)).map((s) => s.session)).toEqual(["morning"]);
    await exception({ doctor_id: DOC, kind: "override", session: "morning", start_time: "11:00", end_time: "13:00", capacity: 5 });
    expect((await getAvailability(db, DOC, TUE, RULES, NOW))[0]).toMatchObject({ start: "11:00", capacity: 5 });
  });
  it("closes same-day sessions within the minimum notice window", async () => {
    const today = todayIST(NOW);
    if (weekdayOf(today) === 0) return;
    const late = new Date(`${today}T07:00:00Z`); // 12:30 IST: morning ends 14:00 (<120 min left)
    expect((await getAvailability(db, DOC, today, RULES, late)).map((s) => s.session)).toEqual(["evening"]);
  });
  it("expands timed schedules into individual slots", async () => {
    await setCapacity("morning", 2, { slot_minutes: 30 });
    const slots = await getAvailability(db, DOC, TUE, RULES, NOW);
    expect(slots.filter((s) => s.session === "morning").map((s) => s.start)).toEqual(["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30"]);
  });
});

describe("booking", () => {
  it("creates a request with reference, consent record and status history", async () => {
    const { appointment, replay } = await createAppointment(db, input(), RULES, NOW);
    expect(replay).toBe(false);
    expect(appointment.reference).toMatch(/^PEH-\d{6}-[A-Z2-9]{5}$/);
    expect(appointment.status).toBe("requested");
    expect(await findMany(db, "consent_records", {}, { fields: ["purpose", "granted"] })).toEqual([{ purpose: "appointment", granted: 1 }]);
    expect(await rows("appointment_status_history")).toBe(1);
  });

  it("is idempotent for the same idempotency key", async () => {
    const i = input();
    const a = await createAppointment(db, i, RULES, NOW);
    const b = await createAppointment(db, i, RULES, NOW);
    expect(b.replay).toBe(true);
    expect(b.appointment.id).toBe(a.appointment.id);
    expect(await rows("appointments")).toBe(1);
    await expectCountersToMatch();
  });

  it("answers simultaneous submissions of one request with the same appointment", async () => {
    await setCapacity("morning", 1);
    const i = input();
    const results = await Promise.all(Array.from({ length: 4 }, () => createAppointment(db, i, RULES, NOW)));
    expect(new Set(results.map((r) => r.appointment.id)).size).toBe(1);
    expect(await rows("appointments")).toBe(1);
    await expectCountersToMatch();
  });

  it("prevents duplicate active bookings for the same mobile, doctor and date", async () => {
    await createAppointment(db, input({ phone: "+919999900001" }), RULES, NOW);
    await expect(createAppointment(db, input({ phone: "+919999900001", startTime: "17:00" }), RULES, NOW)).rejects.toMatchObject({ code: "duplicate_booking" });
  });

  it("never exceeds capacity under concurrent requests", async () => {
    await setCapacity("morning", 2);
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => createAppointment(db, input(), RULES, NOW)));
    const ok = results.filter((r) => r.status === "fulfilled");
    const full = results.filter((r) => r.status === "rejected" && (r.reason as BookingError).code === "slot_full");
    expect(ok).toHaveLength(2);
    expect(full).toHaveLength(4);
    expect(await rows("appointments", { appointment_date: TUE, start_time: "10:00" })).toBe(2);
    // failed attempts leave no orphan consent or history rows
    expect(await rows("consent_records")).toBe(2);
    expect(await rows("appointment_status_history")).toBe(2);
    await expectCountersToMatch();
  });

  it("frees capacity when an appointment is cancelled", async () => {
    await setCapacity("morning", 1);
    const { appointment } = await createAppointment(db, input(), RULES, NOW);
    await expect(createAppointment(db, input(), RULES, NOW)).rejects.toMatchObject({ code: "slot_full" });
    await transitionStatus(db, appointment.id, "cancelled", { type: "staff" });
    await expect(createAppointment(db, input(), RULES, NOW)).resolves.toBeTruthy();
    await expectCountersToMatch();
  });

  it("rejects unknown times", async () => {
    await expect(createAppointment(db, input({ startTime: "08:00" }), RULES, NOW)).rejects.toMatchObject({ code: "slot_unavailable" });
  });
});

describe("lookup, transitions and reschedule", () => {
  it("requires both reference and mobile number", async () => {
    const { appointment } = await createAppointment(db, input({ phone: "+919811111111" }), RULES, NOW);
    expect(await lookupAppointment(db, appointment.reference, "+919811111111")).toMatchObject({ id: appointment.id });
    expect(await lookupAppointment(db, appointment.reference, "+919822222222")).toBeNull();
    expect(await lookupAppointment(db, appointment.reference.toLowerCase(), "+919811111111")).toMatchObject({ id: appointment.id });
  });

  it("enforces the status transition graph and records history", async () => {
    const { appointment } = await createAppointment(db, input(), RULES, NOW);
    await transitionStatus(db, appointment.id, "confirmed", { type: "staff", userId: null });
    await expect(transitionStatus(db, appointment.id, "completed", { type: "staff" })).rejects.toMatchObject({ code: "invalid_transition" });
    await transitionStatus(db, appointment.id, "cancelled", { type: "staff" });
    await expect(transitionStatus(db, appointment.id, "confirmed", { type: "staff" })).rejects.toMatchObject({ code: "invalid_transition" });
    const h = await findMany<{ to_status: string }>(db, "appointment_status_history", { appointment_id: appointment.id }, { sort: { created_at: 1, seq: 1 } });
    expect(h.map((x) => x.to_status)).toEqual(["requested", "confirmed", "cancelled"]);
  });

  it("lets patients cancel via reference + mobile", async () => {
    const { appointment } = await createAppointment(db, input({ phone: "+919833333333" }), RULES, NOW);
    const c = await cancelByPatient(db, appointment.reference, "+919833333333", 120, NOW);
    expect(c.status).toBe("cancelled");
    await expect(cancelByPatient(db, appointment.reference, "+919800000000", 120, NOW)).rejects.toMatchObject({ code: "not_found" });
  });

  it("reschedules atomically and respects target capacity", async () => {
    await setCapacity("evening", 1);
    const a = await createAppointment(db, input(), RULES, NOW);
    const b = await createAppointment(db, input(), RULES, NOW);
    const moved = await rescheduleAppointment(db, a.appointment.id, TUE, "17:00", RULES, { type: "staff" }, NOW);
    expect(moved).toMatchObject({ start_time: "17:00", session: "evening", status: "rescheduled" });
    await expect(rescheduleAppointment(db, b.appointment.id, TUE, "17:00", RULES, { type: "staff" }, NOW)).rejects.toMatchObject({ code: "slot_full" });
    await expectCountersToMatch();
  });
});

describe("OPD tokens", () => {
  it("issues sequential per-doctor tokens on check-in and exposes no personal data publicly", async () => {
    const today = todayIST(NOW);
    if (weekdayOf(today) === 0) return;
    const early = new Date(`${today}T02:00:00Z`); // 07:30 IST
    const a = await createAppointment(db, input({ date: today }), RULES, early);
    const b = await createAppointment(db, input({ date: today }), RULES, early);
    await transitionStatus(db, a.appointment.id, "confirmed", { type: "staff" });
    await transitionStatus(db, b.appointment.id, "confirmed", { type: "staff" });
    const t1 = await checkInWithToken(db, a.appointment.id, null, early);
    const t2 = await checkInWithToken(db, b.appointment.id, null, early);
    const again = await checkInWithToken(db, a.appointment.id, null, early);
    expect([t1.token, t2.token, again.token]).toEqual([1, 2, 1]);
    const q = await publicQueue(db, today);
    expect(q).toHaveLength(2);
    expect(Object.keys(q[0]!)).toEqual(["doctor_id", "doctor_name", "token_number", "status"]);
  });
});
