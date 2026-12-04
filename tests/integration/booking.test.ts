import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, SqliteDb } from "../helpers/sqlite-db";
import {
  getAvailability, createAppointment, lookupAppointment, transitionStatus, cancelByPatient, rescheduleAppointment,
  checkInWithToken, publicQueue, BookingError, normalizeIndianMobile, windowOptions, bookingMode, defaultDoctorId, type CreateAppointmentInput,
} from "../../src/lib/server/booking";
import { addDays, todayIST, weekdayOf } from "../../src/lib/time";
import { whatsappRequestText, whatsappUrl, timeText } from "../../src/lib/appointments";

const DOC = "doc-dr-pankaj-srivastava";
const RULES = { advanceDays: 30, minNoticeMinutes: 120 };
// 2026-12-01 03:30Z = 09:00 IST
const NOW = new Date("2026-12-01T03:30:00Z");
const nextWeekday = (from: string, wd: number) => { let d = addDays(from, 1); while (weekdayOf(d) !== wd) d = addDays(d, 1); return d; };
const TUE = nextWeekday(todayIST(NOW), 2);
const SUN = nextWeekday(todayIST(NOW), 0);

let db: SqliteDb;
let n = 0;
const input = (over: Partial<CreateAppointmentInput> = {}): CreateAppointmentInput => ({
  idempotencyKey: `key-${++n}-${Math.random()}`,
  doctorId: DOC, date: TUE, startTime: "10:00", name: `Test Patient ${n}`, phone: `+9198765${String(10000 + n).slice(-5)}`,
  visitType: "new", locale: "en", source: "web", consent: { noticeVersion: "test" }, ...over,
});

beforeEach(() => { db = createTestDb({ devSeed: true }); });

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
  it("offers the doctor's usual sessions on a day without a schedule (any open date can be requested)", async () => {
    expect((await getAvailability(db, DOC, SUN, RULES, NOW)).map((s) => [s.session, s.start])).toEqual([["morning", "10:00"], ["evening", "17:00"]]);
    db.raw.exec(`DELETE FROM doctor_schedules WHERE doctor_id = '${DOC}'`);
    expect((await getAvailability(db, DOC, TUE, RULES, NOW)).map((s) => s.session)).toEqual(["morning", "evening"]);
  });
  it("returns nothing on past dates, beyond the advance window, or for draft doctors", async () => {
    expect(await getAvailability(db, DOC, addDays(todayIST(NOW), -1), RULES, NOW)).toEqual([]);
    expect(await getAvailability(db, DOC, addDays(todayIST(NOW), 45), RULES, NOW)).toEqual([]);
    expect(await getAvailability(db, "doc-dr-ayush-agrawal", TUE, RULES, NOW)).toEqual([]);
  });
  it("honours hospital holidays, doctor leave and session overrides", async () => {
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind) VALUES ('h1', NULL, '${TUE}', 'closed')`);
    expect(await getAvailability(db, DOC, TUE, RULES, NOW)).toEqual([]);
    db.raw.exec(`DELETE FROM availability_exceptions; INSERT INTO availability_exceptions (id, doctor_id, date, kind, session) VALUES ('l1', '${DOC}', '${TUE}', 'leave', 'evening')`);
    expect((await getAvailability(db, DOC, TUE, RULES, NOW)).map((s) => s.session)).toEqual(["morning"]);
    db.raw.exec(`DELETE FROM availability_exceptions; INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time, capacity) VALUES ('o1', '${DOC}', '${TUE}', 'override', 'morning', '11:00', '13:00', 5)`);
    expect((await getAvailability(db, DOC, TUE, RULES, NOW))[0]).toMatchObject({ start: "11:00", capacity: 5 });
  });
  it("closes same-day sessions within the minimum notice window", async () => {
    const today = todayIST(NOW);
    if (weekdayOf(today) === 0) return;
    const late = new Date(`${today}T07:00:00Z`); // 12:30 IST: morning ends 14:00 (<120 min left)
    expect((await getAvailability(db, DOC, today, RULES, late)).map((s) => s.session)).toEqual(["evening"]);
  });
  it("expands timed schedules into individual slots", async () => {
    db.raw.exec(`UPDATE doctor_schedules SET slot_minutes = 30, capacity = 2 WHERE session = 'morning'`);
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
    const consent = db.raw.prepare("SELECT purpose, granted FROM consent_records").get() as { purpose: string; granted: number };
    expect(consent).toEqual({ purpose: "appointment", granted: 1 });
    expect((db.raw.prepare("SELECT COUNT(*) c FROM appointment_status_history").get() as { c: number }).c).toBe(1);
  });

  it("is idempotent for the same idempotency key", async () => {
    const i = input();
    const a = await createAppointment(db, i, RULES, NOW);
    const b = await createAppointment(db, i, RULES, NOW);
    expect(b.replay).toBe(true);
    expect(b.appointment.id).toBe(a.appointment.id);
    expect((db.raw.prepare("SELECT COUNT(*) c FROM appointments").get() as { c: number }).c).toBe(1);
  });

  it("prevents duplicate active bookings for the same mobile, doctor and date", async () => {
    await createAppointment(db, input({ phone: "+919999900001" }), RULES, NOW);
    await expect(createAppointment(db, input({ phone: "+919999900001", startTime: "17:00" }), RULES, NOW)).rejects.toMatchObject({ code: "duplicate_booking" });
  });

  it("never exceeds capacity under concurrent requests", async () => {
    db.raw.exec("UPDATE doctor_schedules SET capacity = 2 WHERE session = 'morning'");
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => createAppointment(db, input(), RULES, NOW)));
    const ok = results.filter((r) => r.status === "fulfilled");
    const full = results.filter((r) => r.status === "rejected" && (r.reason as BookingError).code === "slot_full");
    expect(ok).toHaveLength(2);
    expect(full).toHaveLength(4);
    const c = db.raw.prepare(`SELECT COUNT(*) c FROM appointments WHERE appointment_date = '${TUE}' AND start_time = '10:00'`).get() as { c: number };
    expect(c.c).toBe(2);
    // failed attempts leave no orphan consent or history rows
    expect((db.raw.prepare("SELECT COUNT(*) c FROM consent_records").get() as { c: number }).c).toBe(2);
  });

  it("frees capacity when an appointment is cancelled", async () => {
    db.raw.exec("UPDATE doctor_schedules SET capacity = 1 WHERE session = 'morning'");
    const { appointment } = await createAppointment(db, input(), RULES, NOW);
    await expect(createAppointment(db, input(), RULES, NOW)).rejects.toMatchObject({ code: "slot_full" });
    await transitionStatus(db, appointment.id, "cancelled", { type: "staff" });
    await expect(createAppointment(db, input(), RULES, NOW)).resolves.toBeTruthy();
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
    const h = db.raw.prepare("SELECT to_status FROM appointment_status_history WHERE appointment_id = ? ORDER BY created_at, rowid").all(appointment.id) as { to_status: string }[];
    expect(h.map((x) => x.to_status)).toEqual(["requested", "confirmed", "cancelled"]);
  });

  it("lets patients cancel via reference + mobile", async () => {
    const { appointment } = await createAppointment(db, input({ phone: "+919833333333" }), RULES, NOW);
    const c = await cancelByPatient(db, appointment.reference, "+919833333333", 120, NOW);
    expect(c.status).toBe("cancelled");
    await expect(cancelByPatient(db, appointment.reference, "+919800000000", 120, NOW)).rejects.toMatchObject({ code: "not_found" });
  });

  it("reschedules atomically and respects target capacity", async () => {
    db.raw.exec("UPDATE doctor_schedules SET capacity = 1 WHERE session = 'evening'");
    const a = await createAppointment(db, input(), RULES, NOW);
    const b = await createAppointment(db, input(), RULES, NOW);
    const moved = await rescheduleAppointment(db, a.appointment.id, TUE, "17:00", RULES, { type: "staff" }, NOW);
    expect(moved).toMatchObject({ start_time: "17:00", session: "evening", status: "rescheduled" });
    await expect(rescheduleAppointment(db, b.appointment.id, TUE, "17:00", RULES, { type: "staff" }, NOW)).rejects.toMatchObject({ code: "slot_full" });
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

describe("preferred time windows (no confirmed doctor schedule)", () => {
  const pref = (over: Partial<CreateAppointmentInput> = {}) => input({ startTime: undefined, window: "afternoon", age: 41, message: "Call after 3", entryPoint: "footer", ...over });
  const row = (id: string) => db.raw.prepare("SELECT patient_age, patient_message, consent_at, entry_point, request_mode, preferred_window, any_doctor, status, confirmed_time FROM appointments WHERE id = ?").get(id) as Record<string, unknown>;

  it("stores the request as Pending with age, message, consent time and booking source", async () => {
    const { appointment } = await createAppointment(db, pref({ anyDoctor: true, treatmentId: "trt-audiometry-in-lucknow", specialityId: "spec-ear-hearing-balance" }), RULES, NOW);
    expect(appointment).toMatchObject({ status: "requested", request_mode: "preference", preferred_window: "afternoon", session: "afternoon", treatment_name: "Audiometry", any_doctor: 1 });
    expect(row(appointment.id)).toMatchObject({ patient_age: 41, patient_message: "Call after 3", entry_point: "footer", request_mode: "preference" });
    expect(row(appointment.id).consent_at).toBeTruthy();
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM consent_records WHERE subject_ref = ?").get(appointment.id)).toMatchObject({ n: 1 });
  });
  it("is idempotent and blocks a second active request for the same mobile, doctor and date", async () => {
    const first = pref({ idempotencyKey: "same-key-0123456789", phone: "+919876500001" });
    const a = await createAppointment(db, first, RULES, NOW);
    const b = await createAppointment(db, first, RULES, NOW);
    expect(b.replay).toBe(true);
    expect(b.appointment.reference).toBe(a.appointment.reference);
    await expect(createAppointment(db, pref({ phone: "+919876500001", window: "evening" }), RULES, NOW)).rejects.toMatchObject({ code: "duplicate_booking" });
  });
  it("respects hospital holidays, doctor leave, passed windows today and inactive doctors", async () => {
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind, session) VALUES ('w1', '${DOC}', '${TUE}', 'leave', 'afternoon')`);
    expect((await windowOptions(db, DOC, TUE, RULES, NOW)).map((w) => w.available)).toEqual([true, false, true]);
    await expect(createAppointment(db, pref(), RULES, NOW)).rejects.toMatchObject({ code: "slot_unavailable" });
    db.raw.exec(`INSERT INTO availability_exceptions (id, doctor_id, date, kind) VALUES ('w2', NULL, '${TUE}', 'closed')`);
    expect((await windowOptions(db, null, TUE, RULES, NOW)).every((w) => !w.available)).toBe(true);
    const evening = new Date("2026-12-01T11:00:00Z"); // 16:30 IST
    expect((await windowOptions(db, DOC, todayIST(evening), RULES, evening)).map((w) => w.available)).toEqual([false, false, true]);
    await expect(createAppointment(db, pref({ doctorId: "doc-dr-ayush-agrawal", date: SUN }), RULES, NOW)).rejects.toMatchObject({ code: "doctor_unavailable" });
  });
  it("uses live slots only when the flag is on and the doctor has a schedule", async () => {
    expect(await bookingMode(db, {}, DOC)).toBe("preference");
    expect(await bookingMode(db, { live_slot_booking: true }, DOC)).toBe("slot");
    expect(await bookingMode(db, { live_slot_booking: true }, null)).toBe("preference");
    expect(await getAvailability(db, DOC, SUN, { ...RULES, strict: true }, NOW)).toEqual([]);
    db.raw.exec(`DELETE FROM doctor_schedules WHERE doctor_id = '${DOC}'`);
    expect(await bookingMode(db, { live_slot_booking: true }, DOC)).toBe("preference");
    expect(await defaultDoctorId(db)).toBe(DOC);
  });
  it("enforces slot capacity atomically in live mode", async () => {
    db.raw.exec(`UPDATE doctor_schedules SET capacity = 2 WHERE doctor_id = '${DOC}'`);
    const results = await Promise.allSettled([1, 2, 3, 4].map(() => createAppointment(db, input(), { ...RULES, strict: true }, NOW)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  });
  it("lets staff confirm with a time, then reschedule to another window", async () => {
    const { appointment } = await createAppointment(db, pref(), RULES, NOW);
    const confirmed = await transitionStatus(db, appointment.id, "confirmed", { type: "staff" }, null, { confirmedTime: "15:30" });
    expect(confirmed).toMatchObject({ status: "confirmed", confirmed_time: "15:30" });
    const moved = await rescheduleAppointment(db, appointment.id, SUN, "evening", RULES, { type: "staff" }, NOW);
    expect(moved).toMatchObject({ status: "rescheduled", preferred_window: "evening", confirmed_time: null, appointment_date: SUN });
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM appointment_status_history WHERE appointment_id = ?").get(appointment.id)).toMatchObject({ n: 3 });
  });
});

describe("WhatsApp message", () => {
  it("is structured, URL-encoded and carries no phone, age, message or service", () => {
    const text = whatsappRequestText({ reference: "PEH-261201-AB3CD", name: "Asha & Co", doctor: "Any available doctor", date: "Tue, 1 Dec 2026", time: "Morning (preferred)" }, "en");
    const url = whatsappUrl("+91 86048 32357", text);
    expect(url.startsWith("https://wa.me/918604832357?text=")).toBe(true);
    expect(url).not.toMatch(/[ \n]|&Co/);
    expect(decodeURIComponent(url.split("text=")[1]!)).toBe(text);
    expect(text).toContain("PEH-261201-AB3CD");
    expect(text).toMatch(/Please confirm/);
    expect(text).not.toMatch(/Age|Mobile|surgery|confirmed/i);
  });
  it("shows preference windows without inventing a clock time", () => {
    expect(timeText({ request_mode: "preference", session: "morning", start_time: "00:01" })).toBe("Morning (preferred)");
    expect(timeText({ request_mode: "preference", session: "morning", start_time: "00:01", confirmed_time: "11:15" })).toBe("Morning · 11:15 AM");
  });
});
