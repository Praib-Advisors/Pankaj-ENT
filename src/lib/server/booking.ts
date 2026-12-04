// Appointment engine: availability, atomic booking, automatic confirmation, payment holds, lookup, status transitions,
// reschedule, OPD tokens. All functions take a Db (D1 or the node:sqlite test adapter) so they are unit/integration testable.
import type { Db } from "./db";
import { appointmentReference } from "./crypto";
import { addDays, isValidDate, minutesToTime, nowISO, nowTimeIST, timeToMinutes, todayIST, weekdayOf } from "../time";
import { WINDOWS, WINDOW_CLOSES_HOUR, WINDOW_KEY, type TimeWindow } from "../appointments";

export const ACTIVE_STATUSES = ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "rescheduled"] as const;
export const ALL_STATUSES = ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "completed", "cancelled", "rescheduled", "no_show"] as const;
export type AppointmentStatus = (typeof ALL_STATUSES)[number];
const ACTIVE_SQL = ACTIVE_STATUSES.map((s) => `'${s}'`).join(",");

export const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  requested: ["pending_confirmation", "confirmed", "cancelled", "rescheduled"],
  pending_confirmation: ["confirmed", "cancelled", "rescheduled", "no_show"],
  confirmed: ["checked_in", "completed", "cancelled", "rescheduled", "no_show"],
  rescheduled: ["pending_confirmation", "confirmed", "checked_in", "completed", "cancelled", "rescheduled", "no_show"],
  checked_in: ["in_consultation", "completed"],
  in_consultation: ["completed"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export class BookingError extends Error {
  constructor(public code: "invalid_input" | "doctor_unavailable" | "slot_unavailable" | "slot_full" | "duplicate_booking" | "not_found" | "invalid_transition" | "too_late" | "hold_expired", message?: string) {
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
  /** Minutes before a timed slot starts after which it can no longer be booked. Staff use a negative value to allow the current slot. */
  minNoticeMinutes: number;
  /** Kept for callers of the earlier API; availability is always computed from the entered schedule only. */
  strict?: boolean;
}

export type BookingMode = "preference" | "slot";
/** Preference windows share one large internal pool per doctor and date; no availability is claimed to patients. */
const WINDOW_POOL = 500;

/** Real slots are offered only when the hospital enabled the flag AND entered a schedule for the chosen doctor. */
export async function bookingMode(db: Db, flags: Record<string, boolean>, doctorId: string | null): Promise<BookingMode> {
  if (!flags.live_slot_booking || !doctorId) return "preference";
  const row = await db.prepare("SELECT 1 AS x FROM doctor_schedules WHERE doctor_id = ? AND active = 1 LIMIT 1").bind(doctorId).first();
  return row ? "slot" : "preference";
}

/** "Any available doctor": the first active doctor accepting online requests; staff can reassign. */
export async function defaultDoctorId(db: Db): Promise<string | null> {
  return (await db.prepare("SELECT id FROM doctors WHERE status = 'active' AND accepts_online_booking = 1 ORDER BY sort_order, id LIMIT 1").first<{ id: string }>())?.id ?? null;
}

/** Preferred time windows that may be requested on a date. Closures and leave entered by staff block them. */
export async function windowOptions(db: Db, doctorId: string | null, date: string, rules: BookingRules, now = new Date()): Promise<{ key: TimeWindow; available: boolean }[]> {
  if (!isValidDate(date)) throw new BookingError("invalid_input", "Invalid date");
  const today = todayIST(now);
  if (date < today || date > addDays(today, rules.advanceDays)) return WINDOWS.map((key) => ({ key, available: false }));
  const ex = (await db.prepare("SELECT doctor_id, kind, session FROM availability_exceptions WHERE date = ? AND kind IN ('closed','leave') AND (doctor_id IS NULL OR doctor_id = ?)")
    .bind(date, doctorId ?? "").all<{ doctor_id: string | null; kind: string; session: string | null }>()).results;
  const nowMin = timeToMinutes(nowTimeIST(now));
  return WINDOWS.map((key) => ({
    key,
    available: !ex.some((e) => !e.session || e.session === key) && (date !== today || nowMin < WINDOW_CLOSES_HOUR[key] * 60),
  }));
}

/** Normalise an Indian mobile number to E.164 (+91XXXXXXXXXX). Returns null if invalid. */
export function normalizeIndianMobile(input: string): string | null {
  const d = input.replace(/[\s()-]/g, "").replace(/^\+?91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

// ───────── availability (pure computation + loaders) ─────────
export interface ScheduleRow { weekday: number; session: string; start_time: string; end_time: string; slot_minutes: number | null; capacity: number; valid_from: string | null; valid_to: string | null }
export interface ExceptionRow { doctor_id: string | null; date: string; kind: "closed" | "leave" | "override"; session: string | null; start_time: string | null; end_time: string | null; capacity: number | null; slot_minutes: number | null }
export type DayState = "available" | "full" | "unavailable" | "holiday" | "leave" | "past" | "beyond";

type RawSlot = { session: string; start: string; end: string; capacity: number; timed: boolean };
function expand(session: string, start: string, end: string, slotMinutes: number | null, capacity: number): RawSlot[] {
  if (!slotMinutes) return [{ session, start, end, capacity, timed: false }];
  const out: RawSlot[] = [];
  for (let m = timeToMinutes(start); m + slotMinutes <= timeToMinutes(end); m += slotMinutes) {
    out.push({ session, start: minutesToTime(m), end: minutesToTime(m + slotMinutes), capacity, timed: true });
  }
  return out;
}

/** Session name for a block of working hours, from its start time. */
export function sessionOf(start: string): "morning" | "afternoon" | "evening" {
  const m = timeToMinutes(start);
  return m < 12 * 60 ? "morning" : m < 16 * 60 ? "afternoon" : "evening";
}

/**
 * Slots for one doctor and date from already-loaded rows. Rules, in order:
 * past / beyond the booking window → nothing; hospital holiday or full-day doctor leave → nothing;
 * date-specific working hours ("override" rows) REPLACE the weekly schedule for that date; otherwise the weekly schedule applies;
 * session leave removes that session; today's slots close `minNoticeMinutes` before they start.
 */
export function computeDay(doctorId: string, date: string, schedules: ScheduleRow[], exceptions: ExceptionRow[], booked: Map<string, number>, rules: BookingRules, now = new Date()): { state: DayState; slots: Slot[] } {
  const today = todayIST(now);
  if (date < today) return { state: "past", slots: [] };
  if (date > addDays(today, rules.advanceDays)) return { state: "beyond", slots: [] };
  const ex = exceptions.filter((e) => e.date === date && (e.doctor_id === null || e.doctor_id === doctorId));
  if (ex.some((e) => e.kind === "closed" && e.doctor_id === null && !e.session)) return { state: "holiday", slots: [] };
  if (ex.some((e) => (e.kind === "leave" || e.kind === "closed") && e.doctor_id === doctorId && !e.session)) return { state: "leave", slots: [] };
  const blocked = new Set(ex.filter((e) => e.kind !== "override" && e.session).map((e) => e.session as string));

  const overrides = ex.filter((e) => e.kind === "override" && e.doctor_id === doctorId && e.start_time && e.end_time && e.end_time > e.start_time);
  const weekly = schedules.filter((s) => s.weekday === weekdayOf(date) && (!s.valid_from || s.valid_from <= date) && (!s.valid_to || s.valid_to >= date));
  // Length and capacity of a date-specific block default to the doctor's usual weekly values.
  const usual = schedules.find((s) => s.slot_minutes) ?? schedules[0];
  const blocks = overrides.length
    ? overrides.map((o) => ({ session: o.session ?? sessionOf(o.start_time!), start: o.start_time!, end: o.end_time!, slot: o.slot_minutes ?? usual?.slot_minutes ?? null, capacity: o.capacity ?? usual?.capacity ?? 1 }))
    : weekly.map((s) => ({ session: s.session, start: s.start_time, end: s.end_time, slot: s.slot_minutes, capacity: s.capacity }));

  let raw: RawSlot[] = [];
  for (const b of blocks) if (!blocked.has(b.session) && b.capacity > 0) raw.push(...expand(b.session, b.start, b.end, b.slot, b.capacity));
  if (raw.length === 0) return { state: "unavailable", slots: [] };
  if (date === today) {
    const cutoff = timeToMinutes(nowTimeIST(now)) + rules.minNoticeMinutes;
    // Session-level pools stay open until (session end - notice); timed slots close (notice) before they start.
    raw = raw.filter((r) => (r.timed ? timeToMinutes(r.start) >= cutoff : timeToMinutes(r.end) > cutoff));
    if (raw.length === 0) return { state: "unavailable", slots: [] };
  }
  const seen = new Set<string>();
  const slots = raw
    .sort((a, b) => a.start.localeCompare(b.start))
    .filter((r) => (seen.has(r.start) ? false : (seen.add(r.start), true)))
    .map((r) => {
      const n = booked.get(r.start) ?? 0;
      return { session: r.session, start: r.start, end: r.end, capacity: r.capacity, booked: n, remaining: Math.max(0, r.capacity - n) };
    });
  return { state: slots.some((s) => s.remaining > 0) ? "available" : "full", slots };
}

const SCHEDULE_COLS = "weekday, session, start_time, end_time, slot_minutes, capacity, valid_from, valid_to";
const EXCEPTION_COLS = "doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes";

async function loadRange(db: Db, doctorId: string, from: string, to: string) {
  const [schedules, exceptions, counts] = await Promise.all([
    db.prepare(`SELECT ${SCHEDULE_COLS} FROM doctor_schedules WHERE doctor_id = ? AND active = 1 ORDER BY weekday, start_time`).bind(doctorId).all<ScheduleRow>(),
    db.prepare(`SELECT ${EXCEPTION_COLS} FROM availability_exceptions WHERE date BETWEEN ? AND ? AND (doctor_id IS NULL OR doctor_id = ?)`).bind(from, to, doctorId).all<ExceptionRow>(),
    db.prepare(`SELECT appointment_date AS d, start_time AS t, COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND appointment_date BETWEEN ? AND ? AND status IN (${ACTIVE_SQL}) GROUP BY appointment_date, start_time`).bind(doctorId, from, to).all<{ d: string; t: string; n: number }>(),
  ]);
  const byDate = new Map<string, Map<string, number>>();
  for (const c of counts.results) { if (!byDate.has(c.d)) byDate.set(c.d, new Map()); byDate.get(c.d)!.set(c.t, Number(c.n)); }
  return { schedules: schedules.results, exceptions: exceptions.results, byDate };
}

async function doctorBookable(db: Db, doctorId: string) {
  return Boolean(await db.prepare("SELECT 1 AS x FROM doctors WHERE id = ? AND status = 'active' AND accepts_online_booking = 1").bind(doctorId).first());
}

/** Computes bookable slots for a doctor on a date. Only aggregate counts are returned — never patient data. */
export async function getAvailability(db: Db, doctorId: string, date: string, rules: BookingRules, now = new Date()): Promise<Slot[]> {
  return (await getDayAvailability(db, doctorId, date, rules, now)).slots;
}

export async function getDayAvailability(db: Db, doctorId: string, date: string, rules: BookingRules, now = new Date()): Promise<{ state: DayState; slots: Slot[] }> {
  if (!isValidDate(date)) throw new BookingError("invalid_input", "Invalid date");
  if (!(await doctorBookable(db, doctorId))) return { state: "unavailable", slots: [] };
  await sweepExpiredHolds(db, now);
  const r = await loadRange(db, doctorId, date, date);
  return computeDay(doctorId, date, r.schedules, r.exceptions, r.byDate.get(date) ?? new Map(), rules, now);
}

/** Per-date availability for a calendar month (YYYY-MM): a state for every date, computed with three queries. */
export async function getMonthAvailability(db: Db, doctorId: string, month: string, rules: BookingRules, now = new Date()): Promise<{ date: string; state: DayState; remaining: number }[]> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BookingError("invalid_input", "Invalid month");
  const first = `${month}-01`;
  const days: string[] = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  if (!(await doctorBookable(db, doctorId))) return days.map((date) => ({ date, state: date < todayIST(now) ? "past" : "unavailable", remaining: 0 }));
  await sweepExpiredHolds(db, now);
  const r = await loadRange(db, doctorId, first, days[days.length - 1]!);
  return days.map((date) => {
    const day = computeDay(doctorId, date, r.schedules, r.exceptions, r.byDate.get(date) ?? new Map(), rules, now);
    return { date, state: day.state, remaining: day.slots.reduce((n, s) => n + s.remaining, 0) };
  });
}

// ───────── payment holds ─────────
/** Releases unpaid online-payment holds whose time ran out. Safe to call often (one indexed UPDATE). */
export async function sweepExpiredHolds(db: Db, now = new Date()): Promise<number> {
  const ts = now.toISOString();
  const cond = "status = 'pending_confirmation' AND hold_expires_at IS NOT NULL AND hold_expires_at < ? AND payment_status <> 'paid'";
  const res = await db.batch([
    db.prepare(`INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, note, created_at)
                SELECT lower(hex(randomblob(16))), id, status, 'cancelled', 'system', 'Online payment not completed in time; slot released', ? FROM appointments WHERE ${cond}`).bind(ts, ts),
    db.prepare(`UPDATE appointments SET status = 'cancelled', cancel_reason = 'reservation_expired', updated_at = ? WHERE ${cond}`).bind(ts, ts),
  ]);
  return res[1]?.meta.changes ?? 0;
}

// ───────── appointments ─────────
export interface CreateAppointmentInput {
  idempotencyKey: string;
  doctorId: string;
  specialityId?: string | null;
  treatmentId?: string | null;
  date: string;
  startTime?: string;
  /** Preferred time window; when set the request does not claim a live slot. */
  window?: TimeWindow;
  anyDoctor?: boolean;
  age?: number | null;
  gender?: "female" | "male" | "other" | null;
  message?: string | null;
  entryPoint?: string | null;
  name: string;
  phone: string; // E.164
  email?: string | null;
  visitType: "new" | "follow_up";
  locale: "en" | "hi";
  /** The patient account that owns an online booking; empty for walk-in and telephone bookings. */
  accountId?: string | null;
  source: "web" | "reception" | "phone" | "whatsapp" | "portal";
  consent: { noticeVersion: string; ipHash?: string | null; userAgent?: string | null };
  feePaise?: number | null;
  /**
   * Automatic confirmation of a slot booking: 'hospital' confirms at once (pay at the hospital);
   * 'online' holds the slot for `holdMinutes` until the payment is verified. Omitted = a request reception confirms.
   */
  confirm?: { paymentMethod: "hospital" | "online"; holdMinutes?: number };
}

export interface AppointmentSummary {
  id: string;
  reference: string;
  status: AppointmentStatus;
  appointment_date: string;
  start_time: string;
  end_time: string | null;
  session: string;
  doctor_id: string;
  doctor_name: string;
  doctor_name_hi: string | null;
  doctor_designation: string | null;
  doctor_designation_hi: string | null;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  account_id: string | null;
  patient_gender: string | null;
  visit_type: string;
  fee_paise: number | null;
  payment_status: string;
  payment_method: "online" | "hospital" | null;
  hold_expires_at: string | null;
  confirmed_at: string | null;
  attention: string | null;
  cancel_reason: string | null;
  source: string;
  locale: string;
  speciality_id: string | null;
  speciality_name: string | null;
  speciality_name_hi: string | null;
  treatment_id: string | null;
  treatment_name: string | null;
  treatment_name_hi: string | null;
  patient_age: number | null;
  request_mode: BookingMode;
  preferred_window: TimeWindow | null;
  any_doctor: number;
  confirmed_time: string | null;
  created_at: string;
}

const SUMMARY_SQL = `SELECT a.id, a.reference, a.status, a.appointment_date, a.start_time, sl.end_time, a.session, a.doctor_id, d.full_name AS doctor_name,
  d.full_name_hi AS doctor_name_hi, d.designation AS doctor_designation, d.designation_hi AS doctor_designation_hi,
  a.patient_name, a.patient_phone, a.contact_email AS patient_email, a.account_id, a.patient_gender, a.visit_type, a.fee_paise, a.payment_status, a.payment_method,
  a.hold_expires_at, a.confirmed_at, a.attention, a.cancel_reason, a.source, a.locale,
  a.speciality_id, s.name AS speciality_name, s.name_hi AS speciality_name_hi,
  a.treatment_id, t.short_title AS treatment_name, t.short_title_hi AS treatment_name_hi,
  a.patient_age, a.request_mode, a.preferred_window, a.any_doctor, a.confirmed_time, a.created_at
  FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN appointment_slots sl ON sl.id = a.slot_id
  LEFT JOIN specialities s ON s.id = a.speciality_id LEFT JOIN treatments t ON t.id = a.treatment_id`;

export async function getAppointmentById(db: Db, id: string): Promise<AppointmentSummary | null> {
  return db.prepare(`${SUMMARY_SQL} WHERE a.id = ?`).bind(id).first<AppointmentSummary>();
}
export async function getAppointmentByReference(db: Db, reference: string): Promise<AppointmentSummary | null> {
  return db.prepare(`${SUMMARY_SQL} WHERE a.reference = ?`).bind(reference.trim().toUpperCase()).first<AppointmentSummary>();
}

/** One account's appointments, newest appointment first. */
export async function appointmentsForAccount(db: Db, accountId: string): Promise<AppointmentSummary[]> {
  return (await db.prepare(`${SUMMARY_SQL} WHERE a.account_id = ? ORDER BY a.appointment_date DESC, a.start_time DESC, a.created_at DESC LIMIT 100`).bind(accountId).all<AppointmentSummary>()).results;
}

/** True while an online-payment hold is open (the slot is reserved but not yet confirmed). */
export const isAwaitingPayment = (a: Pick<AppointmentSummary, "status" | "hold_expires_at">) => a.status === "pending_confirmation" && Boolean(a.hold_expires_at);

/** Creates an appointment atomically. Idempotent per idempotencyKey. */
export async function createAppointment(db: Db, input: CreateAppointmentInput, rules: BookingRules, now = new Date()): Promise<{ appointment: AppointmentSummary; replay: boolean }> {
  const existing = await db.prepare("SELECT id FROM appointments WHERE idempotency_key = ?").bind(input.idempotencyKey).first<{ id: string }>();
  if (existing) return { appointment: (await getAppointmentById(db, existing.id))!, replay: true };
  await sweepExpiredHolds(db, now);

  const mode: BookingMode = input.window ? "preference" : "slot";
  let slot: { session: string; start: string; end: string; capacity: number };
  if (input.window) {
    if (!(await doctorBookable(db, input.doctorId))) throw new BookingError("doctor_unavailable", "This doctor is not accepting online requests");
    const open = (await windowOptions(db, input.doctorId, input.date, rules, now)).find((w) => w.key === input.window);
    if (!open?.available) throw new BookingError("slot_unavailable", "That time is not open on this date. Please choose another.");
    slot = { session: input.window, start: WINDOW_KEY[input.window], end: WINDOW_KEY[input.window], capacity: WINDOW_POOL };
  } else {
    const slots = await getAvailability(db, input.doctorId, input.date, rules, now);
    if (slots.length === 0) throw new BookingError("doctor_unavailable", "The doctor is not available on this date");
    const found = slots.find((s) => s.start === input.startTime);
    if (!found) throw new BookingError("slot_unavailable", "The selected time is not available");
    if (found.remaining <= 0) throw new BookingError("slot_full", "The selected time is fully booked");
    slot = found;
  }

  // Status and payment fields for the three kinds of booking.
  const confirm = mode === "slot" ? input.confirm : undefined;
  const online = confirm?.paymentMethod === "online";
  const status: AppointmentStatus = !confirm ? "requested" : online ? "pending_confirmation" : "confirmed";
  const ts = now.toISOString();
  const holdUntil = online ? new Date(now.getTime() + Math.max(5, Math.min(60, confirm!.holdMinutes ?? 15)) * 60_000).toISOString() : null;
  const paymentStatus = online ? "pending" : "not_required";
  const paymentMethod = confirm?.paymentMethod ?? (mode === "preference" ? "hospital" : null);
  const historyNote = !confirm ? `Created via ${input.source}` : online ? `Slot held for online payment (via ${input.source})` : `Confirmed automatically (via ${input.source})`;

  const patient = await db
    .prepare(`INSERT INTO patients (id, full_name, phone, email, preferred_language, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(phone, full_name) DO UPDATE SET email = COALESCE(excluded.email, patients.email), preferred_language = excluded.preferred_language, updated_at = excluded.updated_at
              RETURNING id`)
    .bind(crypto.randomUUID(), input.name, input.phone, input.email ?? null, input.locale, ts, ts)
    .first<{ id: string }>();
  if (!patient) throw new Error("Failed to upsert patient");

  const slotRow = await db
    .prepare(`INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(doctor_id, date, start_time) DO UPDATE SET capacity = excluded.capacity, end_time = excluded.end_time, session = excluded.session
              RETURNING id`)
    .bind(crypto.randomUUID(), input.doctorId, input.date, slot.session, slot.start, slot.end, slot.capacity)
    .first<{ id: string }>();
  if (!slotRow) throw new Error("Failed to materialise slot");

  for (let attempt = 0; ; attempt++) {
    const apptId = crypto.randomUUID();
    const consentId = crypto.randomUUID();
    const reference = appointmentReference(todayIST(now));
    // Single conditional INSERT = atomic capacity check (SQLite/D1 serialise writes).
    const insertAppt = db
      .prepare(`INSERT INTO appointments (id, reference, patient_id, patient_name, patient_phone, doctor_id, speciality_id, treatment_id, slot_id,
                  appointment_date, start_time, session, visit_type, status, source, idempotency_key, fee_paise, payment_status, locale, created_at, updated_at,
                  patient_age, patient_message, consent_at, entry_point, request_mode, preferred_window, any_doctor, payment_method, hold_expires_at, patient_gender, confirmed_at, account_id, contact_email)
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                WHERE (SELECT COUNT(*) FROM appointments WHERE slot_id = ? AND status IN (${ACTIVE_SQL})) < (SELECT capacity FROM appointment_slots WHERE id = ?)`)
      .bind(apptId, reference, patient.id, input.name, input.phone, input.doctorId, input.specialityId ?? null, input.treatmentId ?? null, slotRow.id,
        input.date, slot.start, slot.session, input.visitType, status, input.source, input.idempotencyKey, input.feePaise ?? null, paymentStatus, input.locale, ts, ts,
        input.age ?? null, input.message ?? null, ts, input.entryPoint ?? null, mode, input.window ?? null, input.anyDoctor ? 1 : 0,
        paymentMethod, holdUntil, input.gender ?? null, status === "confirmed" ? ts : null, input.accountId ?? null, input.email ?? null, slotRow.id, slotRow.id);
    const insertConsent = db
      .prepare(`INSERT INTO consent_records (id, purpose, notice_version, granted, patient_id, subject_ref, ip_hash, user_agent, created_at)
                SELECT ?, 'appointment', ?, 1, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`)
      .bind(consentId, input.consent.noticeVersion, patient.id, apptId, input.consent.ipHash ?? null, (input.consent.userAgent ?? "").slice(0, 200), ts, apptId);
    const linkConsent = db.prepare("UPDATE appointments SET consent_id = ? WHERE id = ? AND EXISTS (SELECT 1 FROM consent_records WHERE id = ?)").bind(consentId, apptId, consentId);
    const history = db
      .prepare(`INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, note, created_at)
                SELECT ?, ?, NULL, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`)
      .bind(crypto.randomUUID(), apptId, status, input.source === "web" || input.source === "portal" ? "patient" : "staff", historyNote, ts, apptId);

    let results;
    try {
      results = await db.batch([insertAppt, insertConsent, linkConsent, history]);
    } catch (e) {
      const msg = String((e as Error).message ?? e);
      if (msg.includes("idempotency_key")) {
        const again = await db.prepare("SELECT id FROM appointments WHERE idempotency_key = ?").bind(input.idempotencyKey).first<{ id: string }>();
        if (again) return { appointment: (await getAppointmentById(db, again.id))!, replay: true };
      }
      if (msg.includes("UNIQUE") && msg.includes("patient_phone")) throw new BookingError("duplicate_booking", "An active appointment already exists for this mobile number with this doctor on this date");
      if (msg.includes("UNIQUE") && msg.includes("reference") && attempt < 3) continue; // random reference collided: draw another
      throw e;
    }
    if ((results[0]?.meta.changes ?? 0) !== 1) throw new BookingError("slot_full", "The selected time was just fully booked");
    return { appointment: (await getAppointmentById(db, apptId))!, replay: false };
  }
}

/** Public lookup requires both the reference and the mobile number (prevents enumeration / IDOR). */
export async function lookupAppointment(db: Db, reference: string, phone: string): Promise<AppointmentSummary | null> {
  return db.prepare(`${SUMMARY_SQL} WHERE a.reference = ? AND a.patient_phone = ?`).bind(reference.trim().toUpperCase(), phone).first<AppointmentSummary>();
}

export async function transitionStatus(db: Db, id: string, to: AppointmentStatus, actor: { type: "patient" | "staff" | "system"; userId?: string | null }, note?: string | null, extra?: { cancelReason?: string | null; confirmedTime?: string | null }): Promise<AppointmentSummary> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  if (!TRANSITIONS[appt.status].includes(to)) throw new BookingError("invalid_transition", `Cannot change status from ${appt.status} to ${to}`);
  const ts = nowISO();
  const res = await db.batch([
    db.prepare(`UPDATE appointments SET status = ?, cancel_reason = COALESCE(?, cancel_reason), confirmed_time = COALESCE(?, confirmed_time),
                confirmed_at = CASE WHEN ? = 'confirmed' AND confirmed_at IS NULL THEN ? ELSE confirmed_at END,
                hold_expires_at = CASE WHEN ? IN ('confirmed','cancelled') THEN NULL ELSE hold_expires_at END, updated_at = ? WHERE id = ? AND status = ?`)
      .bind(to, extra?.cancelReason ?? null, extra?.confirmedTime ?? null, to, ts, to, ts, id, appt.status),
    db.prepare("INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, user_id, note, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1")
      .bind(crypto.randomUUID(), id, appt.status, to, actor.type, actor.userId ?? null, note ?? null, ts),
  ]);
  if ((res[0]?.meta.changes ?? 0) !== 1) throw new BookingError("invalid_transition", "The appointment was changed by someone else; reload and try again");
  return (await getAppointmentById(db, id))!;
}

/** Patient-initiated cancellation honours the cancellation cut-off. */
export async function cancelByPatient(db: Db, reference: string, phone: string, cutoffMinutes: number, now = new Date()): Promise<AppointmentSummary> {
  const appt = await lookupAppointment(db, reference, phone);
  if (!appt) throw new BookingError("not_found");
  return cancelAppointmentForPatient(db, appt, cutoffMinutes, now);
}

export async function cancelAppointmentForPatient(db: Db, appt: AppointmentSummary, cutoffMinutes: number, now = new Date()): Promise<AppointmentSummary> {
  const today = todayIST(now);
  const timed = appt.request_mode === "slot";
  if (appt.appointment_date < today || (appt.appointment_date === today && timed && timeToMinutes(appt.start_time) - timeToMinutes(nowTimeIST(now)) < cutoffMinutes)) {
    throw new BookingError("too_late", "Online cancellation is closed for this appointment; please call the hospital");
  }
  return transitionStatus(db, appt.id, "cancelled", { type: "patient" }, "Cancelled online by patient", { cancelReason: "patient_request" });
}

/** Moves an appointment to a new slot or preferred window atomically (capacity checked in a single UPDATE).
    `when` is either a slot start time (HH:MM) or a preferred window name. Staff may also reassign the doctor, and may move an
    appointment whose payment arrived after its held slot was released (attention = 'paid_after_expiry'). */
export async function rescheduleAppointment(db: Db, id: string, newDate: string, when: string, rules: BookingRules, actor: { type: "patient" | "staff"; userId?: string | null }, now = new Date(), opts: { doctorId?: string | null } = {}): Promise<AppointmentSummary> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  const recovering = actor.type === "staff" && appt.status === "cancelled" && appt.attention === "paid_after_expiry";
  if (!recovering && !TRANSITIONS[appt.status].includes("rescheduled")) throw new BookingError("invalid_transition", `Cannot reschedule an appointment that is ${appt.status}`);
  if (isAwaitingPayment(appt)) throw new BookingError("invalid_transition", "This booking is waiting for payment. Complete the payment or choose Pay at Hospital first.");
  await sweepExpiredHolds(db, now);
  const doctorId = opts.doctorId || appt.doctor_id;
  const window = (WINDOWS as readonly string[]).includes(when) ? (when as TimeWindow) : null;
  let slot: { session: string; start: string; end: string; capacity: number };
  if (window) {
    const open = (await windowOptions(db, doctorId, newDate, rules, now)).find((w) => w.key === window);
    if (!open?.available) throw new BookingError("slot_unavailable", "That time is not open on this date");
    slot = { session: window, start: WINDOW_KEY[window], end: WINDOW_KEY[window], capacity: WINDOW_POOL };
  } else {
    const found = (await getAvailability(db, doctorId, newDate, rules, now)).find((s) => s.start === when);
    if (!found) throw new BookingError("slot_unavailable", "That time is not available");
    if (found.remaining <= 0) throw new BookingError("slot_full", "That time is fully booked");
    slot = found;
  }
  const slotRow = await db
    .prepare(`INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(doctor_id, date, start_time) DO UPDATE SET capacity = excluded.capacity, end_time = excluded.end_time RETURNING id`)
    .bind(crypto.randomUUID(), doctorId, newDate, slot.session, slot.start, slot.end, slot.capacity)
    .first<{ id: string }>();
  const ts = nowISO();
  const from = `${appt.appointment_date} ${appt.preferred_window ?? appt.start_time}`;
  let res;
  try {
    res = await db.batch([
      db.prepare(`UPDATE appointments SET slot_id = ?, doctor_id = ?, any_doctor = CASE WHEN ? = doctor_id THEN any_doctor ELSE 0 END, appointment_date = ?, start_time = ?, session = ?,
                    request_mode = ?, preferred_window = ?, confirmed_time = NULL, status = 'rescheduled', cancel_reason = NULL, attention = NULL, updated_at = ?
                  WHERE id = ? AND status = ? AND (SELECT COUNT(*) FROM appointments WHERE slot_id = ? AND status IN (${ACTIVE_SQL}) AND id <> ?) < (SELECT capacity FROM appointment_slots WHERE id = ?)`)
        .bind(slotRow!.id, doctorId, doctorId, newDate, slot.start, slot.session, window ? "preference" : "slot", window, ts, id, appt.status, slotRow!.id, id, slotRow!.id),
      db.prepare("INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, user_id, note, created_at) SELECT ?, ?, ?, 'rescheduled', ?, ?, ?, ? WHERE changes() = 1")
        .bind(crypto.randomUUID(), id, appt.status, actor.type, actor.userId ?? null, `Moved from ${from} to ${newDate} ${window ?? slot.start}${doctorId !== appt.doctor_id ? " (doctor changed)" : ""}`, ts),
    ]);
  } catch (e) {
    if (String((e as Error).message).includes("patient_phone")) throw new BookingError("duplicate_booking", "This mobile number already has an active appointment with that doctor on that date");
    throw e;
  }
  if ((res[0]?.meta.changes ?? 0) !== 1) throw new BookingError("slot_full");
  return (await getAppointmentById(db, id))!;
}

/**
 * Confirms an appointment after its payment was verified on the server. Handles a payment that arrives late:
 * if the hold already expired, the same slot is taken again when it still has room; otherwise the appointment stays
 * cancelled and is flagged 'paid_after_expiry' so staff reschedule or refund it. Never confirms a slot that is full.
 */
export async function confirmAfterPayment(db: Db, id: string, now = new Date()): Promise<"confirmed" | "already" | "restored" | "needs_attention"> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  const ts = now.toISOString();
  const log = (from: string, to: string, note: string) => db.prepare("INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, note, created_at) SELECT ?, ?, ?, ?, 'system', ?, ? WHERE changes() = 1").bind(crypto.randomUUID(), id, from, to, note, ts);
  if (appt.status === "pending_confirmation") {
    const r = await db.batch([
      db.prepare("UPDATE appointments SET status = 'confirmed', confirmed_at = ?, hold_expires_at = NULL, updated_at = ? WHERE id = ? AND status = 'pending_confirmation'").bind(ts, ts, id),
      log("pending_confirmation", "confirmed", "Confirmed automatically after verified online payment"),
    ]);
    return (r[0]?.meta.changes ?? 0) === 1 ? "confirmed" : confirmAfterPayment(db, id, now);
  }
  if (appt.status === "cancelled" && appt.cancel_reason === "reservation_expired") {
    const future = appt.appointment_date > todayIST(now) || (appt.appointment_date === todayIST(now) && timeToMinutes(appt.start_time) > timeToMinutes(nowTimeIST(now)));
    if (future) {
      try {
        const r = await db.batch([
          db.prepare(`UPDATE appointments SET status = 'confirmed', cancel_reason = NULL, confirmed_at = ?, hold_expires_at = NULL, updated_at = ?
                      WHERE id = ? AND status = 'cancelled' AND (SELECT COUNT(*) FROM appointments x WHERE x.slot_id = appointments.slot_id AND x.status IN (${ACTIVE_SQL})) < (SELECT capacity FROM appointment_slots WHERE id = appointments.slot_id)`).bind(ts, ts, id),
          log("cancelled", "confirmed", "Payment arrived after the hold expired; the same slot was still free and is confirmed"),
        ]);
        if ((r[0]?.meta.changes ?? 0) === 1) return "restored";
      } catch (e) {
        if (!String((e as Error).message).includes("UNIQUE")) throw e; // the patient already re-booked that day
      }
    }
    await db.prepare("UPDATE appointments SET attention = 'paid_after_expiry', updated_at = ? WHERE id = ?").bind(ts, id).run();
    return "needs_attention";
  }
  return "already";
}

/** Patient switches an unpaid online booking to Pay at Hospital. Re-takes the slot if the hold had expired and it is still free. */
export async function switchToPayAtHospital(db: Db, id: string, now = new Date()): Promise<AppointmentSummary> {
  await sweepExpiredHolds(db, now);
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  if (appt.payment_status === "paid") throw new BookingError("invalid_transition", "This appointment is already paid.");
  const ts = now.toISOString();
  const setPay = "payment_method = 'hospital', payment_status = CASE WHEN payment_status IN ('pending','failed') THEN 'not_required' ELSE payment_status END";
  const history = (from: string) => db.prepare("INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, note, created_at) SELECT ?, ?, ?, 'confirmed', 'patient', 'Patient chose Pay at Hospital; confirmed', ? WHERE changes() = 1").bind(crypto.randomUUID(), id, from, ts);
  let changed = 0;
  if (isAwaitingPayment(appt)) {
    const r = await db.batch([db.prepare(`UPDATE appointments SET status = 'confirmed', confirmed_at = ?, hold_expires_at = NULL, ${setPay}, updated_at = ? WHERE id = ? AND status = 'pending_confirmation'`).bind(ts, ts, id), history("pending_confirmation")]);
    changed = r[0]?.meta.changes ?? 0;
  } else if (appt.status === "cancelled" && appt.cancel_reason === "reservation_expired") {
    const r = await db.batch([
      db.prepare(`UPDATE appointments SET status = 'confirmed', cancel_reason = NULL, confirmed_at = ?, hold_expires_at = NULL, ${setPay}, updated_at = ?
                  WHERE id = ? AND status = 'cancelled' AND appointment_date >= ? AND (SELECT COUNT(*) FROM appointments x WHERE x.slot_id = appointments.slot_id AND x.status IN (${ACTIVE_SQL})) < (SELECT capacity FROM appointment_slots WHERE id = appointments.slot_id)`).bind(ts, ts, id, todayIST(now)),
      history("cancelled"),
    ]).catch((e) => { if (String((e as Error).message).includes("UNIQUE")) throw new BookingError("duplicate_booking", "This mobile number already has another appointment that day."); throw e; });
    changed = r[0]?.meta.changes ?? 0;
    if (!changed) throw new BookingError("hold_expired", "The reserved time was released and has since been booked. Please choose another time.");
  } else if (appt.payment_method !== "hospital" && ["confirmed", "rescheduled"].includes(appt.status)) {
    await db.prepare(`UPDATE appointments SET ${setPay}, updated_at = ? WHERE id = ?`).bind(ts, id).run();
    changed = 1;
  } else if (appt.payment_method === "hospital") changed = 1;
  if (!changed) throw new BookingError("invalid_transition", "This appointment cannot be changed to Pay at Hospital.");
  return (await getAppointmentById(db, id))!;
}

/** Upcoming active appointments that fall on a holiday, doctor leave or a blocked session (staff must contact these patients). */
export async function affectedAppointments(db: Db, from: string, doctorId?: string | null) {
  return (await db.prepare(`SELECT a.id, a.reference, a.patient_name, a.patient_phone, a.appointment_date, a.start_time, a.session, a.request_mode, a.preferred_window, a.confirmed_time, a.status, d.full_name AS doctor_name, e.kind, e.reason
      FROM appointments a JOIN doctors d ON d.id = a.doctor_id
      JOIN availability_exceptions e ON e.date = a.appointment_date AND e.kind IN ('closed','leave') AND (e.doctor_id IS NULL OR e.doctor_id = a.doctor_id) AND (e.session IS NULL OR e.session = a.session)
      WHERE a.appointment_date >= ? AND a.status IN (${ACTIVE_SQL}) ${doctorId ? "AND a.doctor_id = ?" : ""}
      GROUP BY a.id ORDER BY a.appointment_date, a.start_time LIMIT 100`).bind(...(doctorId ? [from, doctorId] : [from])).all<{ id: string; reference: string; patient_name: string; patient_phone: string; appointment_date: string; start_time: string; session: string; request_mode: string; preferred_window: string | null; confirmed_time: string | null; status: string; doctor_name: string; kind: string; reason: string | null }>()).results;
}

/** Upcoming confirmed slot bookings whose time is no longer in the doctor's availability (weekly hours changed, day unticked,
    date hours overridden). Capacity is ignored here: only "is this time still a working time". Shown to staff, never auto-cancelled. */
export async function outOfScheduleAppointments(db: Db, from: string, doctorId?: string | null, now = new Date()) {
  const rows = (await db.prepare(`SELECT a.id, a.reference, a.patient_name, a.patient_phone, a.appointment_date, a.start_time, a.session, a.status, a.doctor_id, d.full_name AS doctor_name
      FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.request_mode = 'slot' AND a.appointment_date >= ? AND a.status IN (${ACTIVE_SQL}) ${doctorId ? "AND a.doctor_id = ?" : ""}
      ORDER BY a.appointment_date, a.start_time LIMIT 300`).bind(...(doctorId ? [from, doctorId] : [from])).all<{ id: string; reference: string; patient_name: string; patient_phone: string; appointment_date: string; start_time: string; session: string; status: string; doctor_id: string; doctor_name: string }>()).results;
  const out: (typeof rows[number] & { reason: string })[] = [];
  const byDoctor = new Map<string, typeof rows>();
  for (const r of rows) { if (!byDoctor.has(r.doctor_id)) byDoctor.set(r.doctor_id, []); byDoctor.get(r.doctor_id)!.push(r); }
  for (const [doc, list] of byDoctor) {
    const range = await loadRange(db, doc, list[0]!.appointment_date, list[list.length - 1]!.appointment_date);
    for (const r of list) {
      const day = computeDay(doc, r.appointment_date, range.schedules, range.exceptions, new Map(), { advanceDays: 3650, minNoticeMinutes: -24 * 60 }, now);
      if (day.state === "holiday" || day.state === "leave") continue; // listed by affectedAppointments
      if (!day.slots.some((s) => s.start === r.start_time)) out.push({ ...r, reason: "Time is no longer in the doctor's availability" });
    }
  }
  return out;
}

/** Reception check-in: marks the appointment checked_in and issues a date/doctor-specific token atomically. */
export async function checkInWithToken(db: Db, id: string, userId: string | null, now = new Date()): Promise<{ appointment: AppointmentSummary; token: number }> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  if (appt.appointment_date !== todayIST(now)) throw new BookingError("invalid_transition", "Check-in is only possible on the appointment date");
  const existing = await db.prepare("SELECT token_number FROM opd_tokens WHERE appointment_id = ?").bind(id).first<{ token_number: number }>();
  if (existing) return { appointment: appt, token: existing.token_number };
  if (!TRANSITIONS[appt.status].includes("checked_in")) throw new BookingError("invalid_transition", `Cannot check in an appointment that is ${appt.status}`);
  const ts = nowISO();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await db.batch([
        db.prepare(`INSERT INTO opd_tokens (id, appointment_id, doctor_id, token_date, token_number, status, checked_in_at)
                    SELECT ?, ?, ?, ?, COALESCE(MAX(token_number), 0) + 1, 'waiting', ? FROM opd_tokens WHERE doctor_id = ? AND token_date = ?`)
          .bind(crypto.randomUUID(), id, appt.doctor_id, appt.appointment_date, ts, appt.doctor_id, appt.appointment_date),
        db.prepare("UPDATE appointments SET status = 'checked_in', updated_at = ? WHERE id = ?").bind(ts, id),
        db.prepare("INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, user_id, note, created_at) VALUES (?, ?, ?, 'checked_in', 'staff', ?, 'Checked in at reception', ?)")
          .bind(crypto.randomUUID(), id, appt.status, userId, ts),
      ]);
      break;
    } catch (e) {
      if (attempt === 2 || !String((e as Error).message).includes("token_number")) throw e;
    }
  }
  const tok = await db.prepare("SELECT token_number FROM opd_tokens WHERE appointment_id = ?").bind(id).first<{ token_number: number }>();
  return { appointment: (await getAppointmentById(db, id))!, token: tok!.token_number };
}

export async function updateTokenStatus(db: Db, appointmentId: string, to: "in_consultation" | "completed" | "skipped", userId: string | null): Promise<void> {
  const ts = nowISO();
  const col = to === "in_consultation" ? "called_at" : "completed_at";
  const changed = await db.prepare(`UPDATE opd_tokens SET status = ?, ${col} = ? WHERE appointment_id = ?`).bind(to, ts, appointmentId).run();
  if (changed.meta.changes !== 1) throw new BookingError("not_found");
  if (to === "in_consultation") await transitionStatus(db, appointmentId, "in_consultation", { type: "staff", userId });
  if (to === "completed") {
    const a = await getAppointmentById(db, appointmentId);
    if (a && a.status !== "completed") await transitionStatus(db, appointmentId, "completed", { type: "staff", userId });
  }
}

/** Public queue: token numbers and states only — no names or phone numbers. */
export async function publicQueue(db: Db, date: string) {
  return (await db
    .prepare(`SELECT t.doctor_id, d.full_name AS doctor_name, t.token_number, t.status FROM opd_tokens t JOIN doctors d ON d.id = t.doctor_id
              WHERE t.token_date = ? ORDER BY d.sort_order, t.token_number`)
    .bind(date)
    .all<{ doctor_id: string; doctor_name: string; token_number: number; status: string }>()).results;
}
