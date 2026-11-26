// Appointment engine: availability, atomic booking, lookup, status transitions, reschedule, OPD tokens.
// All functions take a Db so they can be tested against a real (in-memory) MongoDB replica set.
// Capacity is enforced by `appointment_slots.booked`, which only changes inside the same transaction that
// creates, moves or closes an appointment.
import type { ClientSession } from "mongodb";
import type { Db } from "./mongo";
import { findMany, findOne, insert, isDuplicateKey, labelMap, update } from "./mongo";
import { ACTIVE_APPOINTMENT_STATUSES, APPOINTMENT_STATUSES } from "./schema";
import { appointmentReference } from "./crypto";
import { addDays, isValidDate, minutesToTime, nowISO, nowTimeIST, timeToMinutes, todayIST, weekdayOf } from "../time";

export const ACTIVE_STATUSES = ACTIVE_APPOINTMENT_STATUSES;
export const ALL_STATUSES = APPOINTMENT_STATUSES;
export type AppointmentStatus = (typeof ALL_STATUSES)[number];
const isActive = (s: string) => (ACTIVE_STATUSES as readonly string[]).includes(s);
let sequence = 0;
/** Orders history entries written within the same millisecond. */
const nextSeq = () => (sequence = (sequence + 1) % 1_000_000);

export const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  requested: ["pending_confirmation", "confirmed", "cancelled", "rescheduled"],
  pending_confirmation: ["confirmed", "cancelled", "rescheduled", "no_show"],
  confirmed: ["checked_in", "cancelled", "rescheduled", "no_show"],
  rescheduled: ["pending_confirmation", "confirmed", "cancelled", "rescheduled", "no_show"],
  checked_in: ["in_consultation", "completed"],
  in_consultation: ["completed"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export class BookingError extends Error {
  constructor(public code: "invalid_input" | "doctor_unavailable" | "slot_unavailable" | "slot_full" | "duplicate_booking" | "not_found" | "invalid_transition" | "too_late", message?: string) {
    super(message ?? code);
  }
}

export interface Slot {
  session: string;
  start: string;
  end: string;
  capacity: number;
  booked: number;
  remaining: number;
}

export interface BookingRules {
  advanceDays: number;
  minNoticeMinutes: number;
}

/** Normalise an Indian mobile number to E.164 (+91XXXXXXXXXX). Returns null if invalid. */
export function normalizeIndianMobile(input: string): string | null {
  const d = input.replace(/[\s()-]/g, "").replace(/^\+?91/, "").replace(/^0/, "");
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

interface ScheduleRow { session: string; start_time: string; end_time: string; slot_minutes: number | null; capacity: number }
interface ExceptionRow { doctor_id: string | null; kind: "closed" | "leave" | "override"; session: string | null; start_time: string | null; end_time: string | null; capacity: number | null }

type RawSlot = { session: string; start: string; end: string; capacity: number; timed: boolean };
function expand(session: string, start: string, end: string, slotMinutes: number | null, capacity: number): RawSlot[] {
  if (!slotMinutes) return [{ session, start, end, capacity, timed: false }];
  const out: RawSlot[] = [];
  for (let m = timeToMinutes(start); m + slotMinutes <= timeToMinutes(end); m += slotMinutes) {
    out.push({ session, start: minutesToTime(m), end: minutesToTime(m + slotMinutes), capacity, timed: true });
  }
  return out;
}

/** Computes bookable slots for a doctor on a date. Only aggregate counts are returned — never patient data. */
export async function getAvailability(db: Db, doctorId: string, date: string, rules: BookingRules, now = new Date()): Promise<Slot[]> {
  if (!isValidDate(date)) throw new BookingError("invalid_input", "Invalid date");
  const today = todayIST(now);
  if (date < today || date > addDays(today, rules.advanceDays)) return [];

  const doctor = await findOne(db, "doctors", { id: doctorId, status: "active", accepts_online_booking: 1 }, { fields: ["id"] });
  if (!doctor) return [];

  const exceptions = await findMany<ExceptionRow>(db, "availability_exceptions", { date, doctor_id: { $in: [null, doctorId] } });
  if (exceptions.some((e) => e.kind === "closed" && e.doctor_id === null)) return [];
  if (exceptions.some((e) => (e.kind === "leave" || e.kind === "closed") && e.doctor_id === doctorId && !e.session)) return [];
  const blockedSessions = new Set(exceptions.filter((e) => e.kind !== "override" && e.session).map((e) => e.session as string));

  const schedules = await findMany<ScheduleRow>(db, "doctor_schedules", {
    doctor_id: doctorId, weekday: weekdayOf(date), active: 1,
    $and: [{ $or: [{ valid_from: null }, { valid_from: { $lte: date } }] }, { $or: [{ valid_to: null }, { valid_to: { $gte: date } }] }],
  }, { sort: { start_time: 1 } });

  const overrides = exceptions.filter((e) => e.kind === "override" && e.doctor_id === doctorId && e.session && e.start_time && e.end_time);
  let raw: RawSlot[] = [];
  for (const s of schedules) {
    if (blockedSessions.has(s.session)) continue;
    const ov = overrides.find((o) => o.session === s.session);
    if (ov) raw.push(...expand(s.session, ov.start_time!, ov.end_time!, s.slot_minutes, ov.capacity ?? s.capacity));
    else raw.push(...expand(s.session, s.start_time, s.end_time, s.slot_minutes, s.capacity));
  }
  for (const ov of overrides) {
    if (!schedules.some((s) => s.session === ov.session)) raw.push(...expand(ov.session!, ov.start_time!, ov.end_time!, null, ov.capacity ?? 1));
  }

  if (date === today) {
    const cutoff = timeToMinutes(nowTimeIST(now)) + rules.minNoticeMinutes;
    // Session-level requests stay open until (session end - notice); timed slots close (notice) before they start.
    raw = raw.filter((r) => (r.timed ? timeToMinutes(r.start) >= cutoff : timeToMinutes(r.end) > cutoff));
  }

  const counts = await db.c("appointments").aggregate<{ _id: string; n: number }>([
    { $match: { doctor_id: doctorId, appointment_date: date, status: { $in: [...ACTIVE_STATUSES] } } },
    { $group: { _id: "$start_time", n: { $sum: 1 } } },
  ]).toArray();
  const booked = new Map(counts.map((c) => [c._id, Number(c.n)]));

  return raw
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((r) => {
      const b = booked.get(r.start) ?? 0;
      return { session: r.session, start: r.start, end: r.end, capacity: r.capacity, booked: b, remaining: Math.max(0, r.capacity - b) };
    });
}

export interface CreateAppointmentInput {
  idempotencyKey: string;
  doctorId: string;
  specialityId?: string | null;
  treatmentId?: string | null;
  date: string;
  startTime: string;
  name: string;
  phone: string; // E.164
  email?: string | null;
  visitType: "new" | "follow_up";
  locale: "en" | "hi";
  source: "web" | "reception" | "phone" | "whatsapp" | "portal";
  consent: { noticeVersion: string; ipHash?: string | null; userAgent?: string | null };
  feePaise?: number | null;
}

export interface AppointmentSummary {
  id: string;
  reference: string;
  status: AppointmentStatus;
  appointment_date: string;
  start_time: string;
  session: string;
  doctor_id: string;
  doctor_name: string;
  patient_name: string;
  patient_phone: string;
  visit_type: string;
  fee_paise: number | null;
  payment_status: string;
  speciality_name: string | null;
  created_at: string;
}

export interface AppointmentRecord {
  id: string; reference: string; status: AppointmentStatus; appointment_date: string; start_time: string; session: string;
  doctor_id: string; speciality_id: string | null; slot_id: string; patient_id: string; patient_name: string; patient_phone: string;
  visit_type: string; fee_paise: number | null; payment_status: string; created_at: string;
}

/** Adds doctor and speciality names to appointment documents (two lookups for any number of rows). */
export async function withNames<T extends { doctor_id: string; speciality_id?: string | null }>(db: Db, rows: T[]) {
  const [doctors, specialities] = await Promise.all([
    labelMap(db, "doctors", rows.map((r) => r.doctor_id), "full_name"),
    labelMap(db, "specialities", rows.map((r) => r.speciality_id), "name"),
  ]);
  return rows.map((r) => ({ ...r, doctor_name: doctors.get(r.doctor_id) ?? "", speciality_name: r.speciality_id ? (specialities.get(r.speciality_id) ?? null) : null }));
}

const SUMMARY_FIELDS = ["id", "reference", "status", "appointment_date", "start_time", "session", "doctor_id", "speciality_id", "patient_name", "patient_phone", "visit_type", "fee_paise", "payment_status", "created_at"];

async function summaryWhere(db: Db, filter: Record<string, unknown>): Promise<AppointmentSummary | null> {
  const row = await findOne<AppointmentRecord>(db, "appointments", filter, { fields: SUMMARY_FIELDS });
  return row ? (await withNames(db, [row]))[0]! : null;
}

export const getAppointmentById = (db: Db, id: string) => summaryWhere(db, { id });

/** Creates or refreshes the slot document for a doctor, date and start time. */
async function ensureSlot(db: Db, doctorId: string, date: string, slot: Slot): Promise<string> {
  const id = `${doctorId}|${date}|${slot.start}`;
  for (let attempt = 0; ; attempt++) {
    try {
      await db.c("appointment_slots").updateOne(
        { _id: id },
        { $set: { capacity: slot.capacity, end_time: slot.end, session: slot.session }, $setOnInsert: { id, doctor_id: doctorId, date, start_time: slot.start, booked: 0, created_at: nowISO() } },
        { upsert: true },
      );
      return id;
    } catch (e) {
      if (attempt >= 2 || !isDuplicateKey(e)) throw e; // two first bookings created the slot at the same moment
    }
  }
}

/** Takes one place if there is one left. The condition and the increment are a single atomic operation. */
async function claimPlace(db: Db, slotId: string, session: ClientSession): Promise<boolean> {
  const r = await db.c("appointment_slots").updateOne({ _id: slotId, $expr: { $lt: ["$booked", "$capacity"] } }, { $inc: { booked: 1 } }, { session });
  return r.modifiedCount === 1;
}

async function releasePlace(db: Db, slotId: string, session: ClientSession): Promise<void> {
  await db.c("appointment_slots").updateOne({ _id: slotId, booked: { $gt: 0 } }, { $inc: { booked: -1 } }, { session });
}

async function upsertPatient(db: Db, input: CreateAppointmentInput, ts: string): Promise<string> {
  const id = crypto.randomUUID();
  for (let attempt = 0; ; attempt++) {
    try {
      const doc = await db.c("patients").findOneAndUpdate(
        { phone: input.phone, full_name: input.name },
        {
          $set: { preferred_language: input.locale, updated_at: ts, ...(input.email ? { email: input.email } : {}) },
          $setOnInsert: { _id: id, id, notify_sms: 1, notify_whatsapp: 0, notify_email: 0, created_at: ts, ...(input.email ? {} : { email: null }) },
        },
        { upsert: true, returnDocument: "after" },
      );
      if (!doc) throw new Error("Failed to upsert patient");
      return doc._id;
    } catch (e) {
      if (attempt >= 2 || !isDuplicateKey(e)) throw e;
    }
  }
}

/** Creates an appointment request atomically. Idempotent per idempotencyKey. */
export async function createAppointment(db: Db, input: CreateAppointmentInput, rules: BookingRules, now = new Date()): Promise<{ appointment: AppointmentSummary; replay: boolean }> {
  const replayOf = async () => {
    const found = await summaryWhere(db, { idempotency_key: input.idempotencyKey });
    return found ? { appointment: found, replay: true } : null;
  };
  const existing = await replayOf();
  if (existing) return existing;

  const slots = await getAvailability(db, input.doctorId, input.date, rules, now);
  if (slots.length === 0) throw new BookingError("doctor_unavailable", "The doctor is not available on this date");
  const slot = slots.find((s) => s.start === input.startTime);
  if (!slot) throw new BookingError("slot_unavailable", "The selected time is not available");
  if (slot.remaining <= 0) throw new BookingError("slot_full", "The selected session is fully booked");

  const ts = nowISO();
  const patientId = await upsertPatient(db, input, ts);
  const slotId = await ensureSlot(db, input.doctorId, input.date, slot);

  const apptId = crypto.randomUUID();
  const consentId = crypto.randomUUID();
  const reference = appointmentReference(todayIST(now));

  try {
    await db.tx(async (session) => {
      if (!(await claimPlace(db, slotId, session))) throw new BookingError("slot_full", "The selected session was just fully booked");
      await insert(db, "appointments", {
        id: apptId, reference, patient_id: patientId, patient_name: input.name, patient_phone: input.phone, doctor_id: input.doctorId,
        speciality_id: input.specialityId ?? null, treatment_id: input.treatmentId ?? null, slot_id: slotId, appointment_date: input.date,
        start_time: slot.start, session: slot.session, visit_type: input.visitType, status: "requested", source: input.source,
        idempotency_key: input.idempotencyKey, consent_id: consentId, fee_paise: input.feePaise ?? null, payment_status: "not_required",
        locale: input.locale, created_at: ts, updated_at: ts,
      }, session);
      await insert(db, "consent_records", {
        id: consentId, purpose: "appointment", notice_version: input.consent.noticeVersion, granted: 1, patient_id: patientId, subject_ref: apptId,
        ip_hash: input.consent.ipHash ?? null, user_agent: (input.consent.userAgent ?? "").slice(0, 200), created_at: ts,
      }, session);
      await insert(db, "appointment_status_history", {
        appointment_id: apptId, from_status: null, to_status: "requested", actor: input.source === "web" || input.source === "portal" ? "patient" : "staff",
        note: `Created via ${input.source}`, created_at: ts, seq: nextSeq(),
      }, session);
    });
  } catch (e) {
    // A repeated submission of the same request must get its original answer, even if the session filled up meanwhile.
    if (isDuplicateKey(e, "idempotency_key") || (e instanceof BookingError && e.code === "slot_full")) {
      const again = await replayOf();
      if (again) return again;
    }
    if (isDuplicateKey(e, "patient_phone")) throw new BookingError("duplicate_booking", "An active appointment already exists for this mobile number with this doctor on this date");
    throw e;
  }
  return { appointment: (await getAppointmentById(db, apptId))!, replay: false };
}

/** Public lookup requires both the reference and the mobile number (prevents enumeration / IDOR). */
export async function lookupAppointment(db: Db, reference: string, phone: string): Promise<AppointmentSummary | null> {
  return summaryWhere(db, { reference: String(reference).trim().toUpperCase(), patient_phone: String(phone) });
}

export async function transitionStatus(db: Db, id: string, to: AppointmentStatus, actor: { type: "patient" | "staff" | "system"; userId?: string | null }, note?: string | null, extra?: { cancelReason?: string | null }): Promise<AppointmentSummary> {
  const appt = await findOne<AppointmentRecord>(db, "appointments", { id });
  if (!appt) throw new BookingError("not_found");
  if (!TRANSITIONS[appt.status].includes(to)) throw new BookingError("invalid_transition", `Cannot change status from ${appt.status} to ${to}`);
  const ts = nowISO();
  await db.tx(async (session) => {
    const matched = await update(db, "appointments", { id, status: appt.status, slot_id: appt.slot_id }, { status: to, updated_at: ts, ...(extra?.cancelReason ? { cancel_reason: extra.cancelReason } : {}) }, session);
    if (matched !== 1) throw new BookingError("invalid_transition", "The appointment was changed by someone else; reload and try again");
    if (isActive(appt.status) && !isActive(to)) await releasePlace(db, appt.slot_id, session);
    await insert(db, "appointment_status_history", { appointment_id: id, from_status: appt.status, to_status: to, actor: actor.type, user_id: actor.userId ?? null, note: note ?? null, created_at: ts, seq: nextSeq() }, session);
  });
  return (await getAppointmentById(db, id))!;
}

/** Patient-initiated cancellation honours the cancellation cut-off. */
export async function cancelByPatient(db: Db, reference: string, phone: string, cutoffMinutes: number, now = new Date()): Promise<AppointmentSummary> {
  const appt = await lookupAppointment(db, reference, phone);
  if (!appt) throw new BookingError("not_found");
  const today = todayIST(now);
  if (appt.appointment_date < today || (appt.appointment_date === today && timeToMinutes(appt.start_time) - timeToMinutes(nowTimeIST(now)) < cutoffMinutes)) {
    throw new BookingError("too_late", "Online cancellation is closed for this appointment; please call the hospital");
  }
  return transitionStatus(db, appt.id, "cancelled", { type: "patient" }, "Cancelled online by patient", { cancelReason: "patient_request" });
}

/** Moves an appointment to a new slot atomically (capacity checked in a single UPDATE). */
export async function rescheduleAppointment(db: Db, id: string, newDate: string, newStart: string, rules: BookingRules, actor: { type: "patient" | "staff"; userId?: string | null }, now = new Date()): Promise<AppointmentSummary> {
  const appt = await findOne<AppointmentRecord>(db, "appointments", { id });
  if (!appt) throw new BookingError("not_found");
  if (!TRANSITIONS[appt.status].includes("rescheduled")) throw new BookingError("invalid_transition", `Cannot reschedule an appointment that is ${appt.status}`);
  const slots = await getAvailability(db, appt.doctor_id, newDate, rules, now);
  const slot = slots.find((s) => s.start === newStart);
  if (!slot) throw new BookingError("slot_unavailable");
  const slotId = await ensureSlot(db, appt.doctor_id, newDate, slot);
  if (slot.remaining <= 0 && slotId !== appt.slot_id) throw new BookingError("slot_full");
  const ts = nowISO();
  try {
    await db.tx(async (session) => {
      if (slotId !== appt.slot_id) {
        if (!(await claimPlace(db, slotId, session))) throw new BookingError("slot_full");
        await releasePlace(db, appt.slot_id, session);
      }
      const matched = await update(db, "appointments", { id, status: appt.status, slot_id: appt.slot_id }, { slot_id: slotId, appointment_date: newDate, start_time: slot.start, session: slot.session, status: "rescheduled", updated_at: ts }, session);
      if (matched !== 1) throw new BookingError("invalid_transition", "The appointment was changed by someone else; reload and try again");
      await insert(db, "appointment_status_history", { appointment_id: id, from_status: appt.status, to_status: "rescheduled", actor: actor.type, user_id: actor.userId ?? null, note: `Moved from ${appt.appointment_date} ${appt.start_time} to ${newDate} ${slot.start}`, created_at: ts, seq: nextSeq() }, session);
    });
  } catch (e) {
    if (isDuplicateKey(e, "patient_phone")) throw new BookingError("duplicate_booking");
    throw e;
  }
  return (await getAppointmentById(db, id))!;
}

/** Reception check-in: marks the appointment checked_in and issues a date/doctor-specific token atomically. */
export async function checkInWithToken(db: Db, id: string, userId: string | null, now = new Date()): Promise<{ appointment: AppointmentSummary; token: number }> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  if (appt.appointment_date !== todayIST(now)) throw new BookingError("invalid_transition", "Check-in is only possible on the appointment date");
  const issued = () => findOne<{ token_number: number }>(db, "opd_tokens", { appointment_id: id }, { fields: ["token_number"] });
  const existing = await issued();
  if (existing) return { appointment: appt, token: existing.token_number };
  if (!TRANSITIONS[appt.status].includes("checked_in")) throw new BookingError("invalid_transition", `Cannot check in an appointment that is ${appt.status}`);
  const ts = nowISO();
  const counterId = `token|${appt.doctor_id}|${appt.appointment_date}`;
  // The counter changes in the same transaction as the token, so numbers stay sequential without gaps.
  await db.c("counters").updateOne({ _id: counterId }, { $setOnInsert: { id: counterId, n: 0 } }, { upsert: true }).catch((e) => { if (!isDuplicateKey(e)) throw e; });
  try {
    await db.tx(async (session) => {
      const counter = await db.c("counters").findOneAndUpdate({ _id: counterId }, { $inc: { n: 1 } }, { returnDocument: "after", session });
      await insert(db, "opd_tokens", { appointment_id: id, doctor_id: appt.doctor_id, token_date: appt.appointment_date, token_number: Number(counter!.n), status: "waiting", checked_in_at: ts }, session);
      const matched = await update(db, "appointments", { id, status: appt.status }, { status: "checked_in", updated_at: ts }, session);
      if (matched !== 1) throw new BookingError("invalid_transition", "The appointment was changed by someone else; reload and try again");
      await insert(db, "appointment_status_history", { appointment_id: id, from_status: appt.status, to_status: "checked_in", actor: "staff", user_id: userId, note: "Checked in at reception", created_at: ts, seq: nextSeq() }, session);
    });
  } catch (e) {
    // Someone else checked this patient in at the same moment: return their token.
    if (!(await issued())) throw e;
  }
  const token = await issued();
  return { appointment: (await getAppointmentById(db, id))!, token: token!.token_number };
}

export async function updateTokenStatus(db: Db, appointmentId: string, to: "in_consultation" | "completed" | "skipped", userId: string | null): Promise<void> {
  const ts = nowISO();
  const changed = await update(db, "opd_tokens", { appointment_id: appointmentId }, { status: to, ...(to === "in_consultation" ? { called_at: ts } : { completed_at: ts }) });
  if (changed !== 1) throw new BookingError("not_found");
  if (to === "in_consultation") await transitionStatus(db, appointmentId, "in_consultation", { type: "staff", userId });
  if (to === "completed") {
    const a = await getAppointmentById(db, appointmentId);
    if (a && a.status !== "completed") await transitionStatus(db, appointmentId, "completed", { type: "staff", userId });
  }
}

/** Public queue: token numbers and states only — no names or phone numbers. */
export async function publicQueue(db: Db, date: string) {
  const tokens = await findMany<{ doctor_id: string; token_number: number; status: string }>(db, "opd_tokens", { token_date: date }, { fields: ["doctor_id", "token_number", "status"] });
  if (!tokens.length) return [];
  const doctors = await findMany<{ id: string; full_name: string; sort_order: number }>(db, "doctors", { id: { $in: [...new Set(tokens.map((t) => t.doctor_id))] } }, { fields: ["id", "full_name", "sort_order"] });
  const byId = new Map(doctors.map((d) => [d.id, d]));
  return tokens
    .sort((a, b) => (byId.get(a.doctor_id)?.sort_order ?? 0) - (byId.get(b.doctor_id)?.sort_order ?? 0) || a.token_number - b.token_number)
    .map((t) => ({ doctor_id: t.doctor_id, doctor_name: byId.get(t.doctor_id)?.full_name ?? "", token_number: t.token_number, status: t.status }));
}
