// Appointment engine: availability, atomic booking, lookup, status transitions, reschedule, OPD tokens.
// All functions take a Db (D1 or the node:sqlite test adapter) so they are unit/integration testable.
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
  /** Live slot booking: offer only real schedule sessions, never the "usual sessions" fallback. */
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

/** Used only when a doctor has no weekly schedule at all, so a date is never left without an OPD request option. */
const DEFAULT_SESSIONS: ScheduleRow[] = [
  { session: "morning", start_time: "10:00", end_time: "14:00", slot_minutes: null, capacity: 20 },
  { session: "evening", start_time: "17:00", end_time: "19:00", slot_minutes: null, capacity: 10 },
];

/** Computes bookable slots for a doctor on a date. Only aggregate counts are returned — never patient data. */
export async function getAvailability(db: Db, doctorId: string, date: string, rules: BookingRules, now = new Date()): Promise<Slot[]> {
  if (!isValidDate(date)) throw new BookingError("invalid_input", "Invalid date");
  const today = todayIST(now);
  if (date < today || date > addDays(today, rules.advanceDays)) return [];

  const doctor = await db.prepare("SELECT id FROM doctors WHERE id = ? AND status = 'active' AND accepts_online_booking = 1").bind(doctorId).first();
  if (!doctor) return [];

  const exceptions = (await db.prepare("SELECT doctor_id, kind, session, start_time, end_time, capacity FROM availability_exceptions WHERE date = ? AND (doctor_id IS NULL OR doctor_id = ?)").bind(date, doctorId).all<ExceptionRow>()).results;
  if (exceptions.some((e) => e.kind === "closed" && e.doctor_id === null)) return [];
  if (exceptions.some((e) => (e.kind === "leave" || e.kind === "closed") && e.doctor_id === doctorId && !e.session)) return [];
  const blockedSessions = new Set(exceptions.filter((e) => e.kind !== "override" && e.session).map((e) => e.session as string));

  const schedules = (await db
    .prepare(`SELECT session, start_time, end_time, slot_minutes, capacity FROM doctor_schedules
              WHERE doctor_id = ? AND weekday = ? AND active = 1 AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)
              ORDER BY start_time`)
    .bind(doctorId, weekdayOf(date), date, date)
    .all<ScheduleRow>()).results;
  // The hospital asked that patients can request any open date (Dec 2026). When this weekday has no schedule, offer the
  // doctor's usual sessions from other days (or a standard morning/evening OPD); reception confirms the exact time.
  // Closures and leave entered by staff above still block the date.
  if (schedules.length === 0 && !rules.strict) {
    const usual = (await db
      .prepare(`SELECT session, start_time, end_time, slot_minutes, capacity FROM doctor_schedules
                WHERE doctor_id = ? AND active = 1 AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)
                ORDER BY weekday, start_time`)
      .bind(doctorId, date, date)
      .all<ScheduleRow>()).results;
    const seen = new Set<string>();
    for (const u of usual) if (!seen.has(u.session)) { seen.add(u.session); schedules.push(u); }
    if (schedules.length === 0) schedules.push(...DEFAULT_SESSIONS);
    schedules.sort((x, y) => x.start_time.localeCompare(y.start_time));
  }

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

  const counts = (await db
    .prepare(`SELECT start_time, COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status IN (${ACTIVE_SQL}) GROUP BY start_time`)
    .bind(doctorId, date)
    .all<{ start_time: string; n: number }>()).results;
  const booked = new Map(counts.map((c) => [c.start_time, Number(c.n)]));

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
  startTime?: string;
  /** Preferred time window; when set the request does not claim a live slot. */
  window?: TimeWindow;
  anyDoctor?: boolean;
  age?: number | null;
  message?: string | null;
  entryPoint?: string | null;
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
  speciality_id: string | null;
  speciality_name: string | null;
  speciality_name_hi: string | null;
  treatment_id: string | null;
  treatment_name: string | null;
  treatment_name_hi: string | null;
  doctor_name_hi: string | null;
  patient_age: number | null;
  request_mode: BookingMode;
  preferred_window: TimeWindow | null;
  any_doctor: number;
  confirmed_time: string | null;
  created_at: string;
}

const SUMMARY_SQL = `SELECT a.id, a.reference, a.status, a.appointment_date, a.start_time, a.session, a.doctor_id, d.full_name AS doctor_name,
  a.patient_name, a.patient_phone, a.visit_type, a.fee_paise, a.payment_status, a.speciality_id, s.name AS speciality_name, s.name_hi AS speciality_name_hi,
  a.treatment_id, t.short_title AS treatment_name, t.short_title_hi AS treatment_name_hi, d.full_name_hi AS doctor_name_hi,
  a.patient_age, a.request_mode, a.preferred_window, a.any_doctor, a.confirmed_time, a.created_at
  FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN specialities s ON s.id = a.speciality_id LEFT JOIN treatments t ON t.id = a.treatment_id`;

export async function getAppointmentById(db: Db, id: string): Promise<AppointmentSummary | null> {
  return db.prepare(`${SUMMARY_SQL} WHERE a.id = ?`).bind(id).first<AppointmentSummary>();
}

/** Creates an appointment request atomically. Idempotent per idempotencyKey. */
export async function createAppointment(db: Db, input: CreateAppointmentInput, rules: BookingRules, now = new Date()): Promise<{ appointment: AppointmentSummary; replay: boolean }> {
  const existing = await db.prepare("SELECT id FROM appointments WHERE idempotency_key = ?").bind(input.idempotencyKey).first<{ id: string }>();
  if (existing) return { appointment: (await getAppointmentById(db, existing.id))!, replay: true };

  const mode: BookingMode = input.window ? "preference" : "slot";
  let slot: { session: string; start: string; end: string; capacity: number };
  if (input.window) {
    const doctor = await db.prepare("SELECT id FROM doctors WHERE id = ? AND status = 'active' AND accepts_online_booking = 1").bind(input.doctorId).first();
    if (!doctor) throw new BookingError("doctor_unavailable", "This doctor is not accepting online requests");
    const open = (await windowOptions(db, input.doctorId, input.date, rules, now)).find((w) => w.key === input.window);
    if (!open?.available) throw new BookingError("slot_unavailable", "That time is not open on this date. Please choose another.");
    slot = { session: input.window, start: WINDOW_KEY[input.window], end: WINDOW_KEY[input.window], capacity: WINDOW_POOL };
  } else {
    const slots = await getAvailability(db, input.doctorId, input.date, rules, now);
    if (slots.length === 0) throw new BookingError("doctor_unavailable", "The doctor is not available on this date");
    const found = slots.find((s) => s.start === input.startTime);
    if (!found) throw new BookingError("slot_unavailable", "The selected time is not available");
    if (found.remaining <= 0) throw new BookingError("slot_full", "The selected session is fully booked");
    slot = found;
  }

  const ts = nowISO();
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

  const apptId = crypto.randomUUID();
  const consentId = crypto.randomUUID();
  const reference = appointmentReference(todayIST(now));

  // Single conditional INSERT = atomic capacity check (SQLite/D1 serialise writes).
  const insertAppt = db
    .prepare(`INSERT INTO appointments (id, reference, patient_id, patient_name, patient_phone, doctor_id, speciality_id, treatment_id, slot_id,
                appointment_date, start_time, session, visit_type, status, source, idempotency_key, fee_paise, payment_status, locale, created_at, updated_at,
                patient_age, patient_message, consent_at, entry_point, request_mode, preferred_window, any_doctor)
              SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?, 'not_required', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
              WHERE (SELECT COUNT(*) FROM appointments WHERE slot_id = ? AND status IN (${ACTIVE_SQL})) < (SELECT capacity FROM appointment_slots WHERE id = ?)`)
    .bind(apptId, reference, patient.id, input.name, input.phone, input.doctorId, input.specialityId ?? null, input.treatmentId ?? null, slotRow.id,
      input.date, slot.start, slot.session, input.visitType, input.source, input.idempotencyKey, input.feePaise ?? null, input.locale, ts, ts,
      input.age ?? null, input.message ?? null, ts, input.entryPoint ?? null, mode, input.window ?? null, input.anyDoctor ? 1 : 0, slotRow.id, slotRow.id);
  const insertConsent = db
    .prepare(`INSERT INTO consent_records (id, purpose, notice_version, granted, patient_id, subject_ref, ip_hash, user_agent, created_at)
              SELECT ?, 'appointment', ?, 1, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`)
    .bind(consentId, input.consent.noticeVersion, patient.id, apptId, input.consent.ipHash ?? null, (input.consent.userAgent ?? "").slice(0, 200), ts, apptId);
  const linkConsent = db.prepare("UPDATE appointments SET consent_id = ? WHERE id = ? AND EXISTS (SELECT 1 FROM consent_records WHERE id = ?)").bind(consentId, apptId, consentId);
  const history = db
    .prepare(`INSERT INTO appointment_status_history (id, appointment_id, from_status, to_status, actor, note, created_at)
              SELECT ?, ?, NULL, 'requested', ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`)
    .bind(crypto.randomUUID(), apptId, input.source === "web" || input.source === "portal" ? "patient" : "staff", `Created via ${input.source}`, ts, apptId);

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
    throw e;
  }
  if ((results[0]?.meta.changes ?? 0) !== 1) throw new BookingError("slot_full", "The selected session was just fully booked");
  return { appointment: (await getAppointmentById(db, apptId))!, replay: false };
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
    db.prepare("UPDATE appointments SET status = ?, cancel_reason = COALESCE(?, cancel_reason), confirmed_time = COALESCE(?, confirmed_time), updated_at = ? WHERE id = ? AND status = ?").bind(to, extra?.cancelReason ?? null, extra?.confirmedTime ?? null, ts, id, appt.status),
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
  const today = todayIST(now);
  if (appt.appointment_date < today || (appt.appointment_date === today && timeToMinutes(appt.start_time) - timeToMinutes(nowTimeIST(now)) < cutoffMinutes)) {
    throw new BookingError("too_late", "Online cancellation is closed for this appointment; please call the hospital");
  }
  return transitionStatus(db, appt.id, "cancelled", { type: "patient" }, "Cancelled online by patient", { cancelReason: "patient_request" });
}

/** Moves an appointment to a new slot or preferred window atomically (capacity checked in a single UPDATE).
    `when` is either a slot start time (HH:MM) or a preferred window name. Staff may also reassign the doctor. */
export async function rescheduleAppointment(db: Db, id: string, newDate: string, when: string, rules: BookingRules, actor: { type: "patient" | "staff"; userId?: string | null }, now = new Date(), opts: { doctorId?: string | null } = {}): Promise<AppointmentSummary> {
  const appt = await getAppointmentById(db, id);
  if (!appt) throw new BookingError("not_found");
  if (!TRANSITIONS[appt.status].includes("rescheduled")) throw new BookingError("invalid_transition", `Cannot reschedule an appointment that is ${appt.status}`);
  const doctorId = opts.doctorId || appt.doctor_id;
  const window = (WINDOWS as readonly string[]).includes(when) ? (when as TimeWindow) : null;
  let slot: { session: string; start: string; end: string; capacity: number };
  if (window) {
    const open = (await windowOptions(db, doctorId, newDate, rules, now)).find((w) => w.key === window);
    if (!open?.available) throw new BookingError("slot_unavailable", "That time is not open on this date");
    slot = { session: window, start: WINDOW_KEY[window], end: WINDOW_KEY[window], capacity: WINDOW_POOL };
  } else {
    const found = (await getAvailability(db, doctorId, newDate, rules, now)).find((s) => s.start === when);
    if (!found) throw new BookingError("slot_unavailable");
    if (found.remaining <= 0) throw new BookingError("slot_full");
    slot = found;
  }
  const slotRow = await db
    .prepare(`INSERT INTO appointment_slots (id, doctor_id, date, session, start_time, end_time, capacity) VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(doctor_id, date, start_time) DO UPDATE SET capacity = excluded.capacity RETURNING id`)
    .bind(crypto.randomUUID(), doctorId, newDate, slot.session, slot.start, slot.end, slot.capacity)
    .first<{ id: string }>();
  const ts = nowISO();
  const from = `${appt.appointment_date} ${appt.preferred_window ?? appt.start_time}`;
  let res;
  try {
    res = await db.batch([
      db.prepare(`UPDATE appointments SET slot_id = ?, doctor_id = ?, any_doctor = CASE WHEN ? = doctor_id THEN any_doctor ELSE 0 END, appointment_date = ?, start_time = ?, session = ?,
                    request_mode = ?, preferred_window = ?, confirmed_time = NULL, status = 'rescheduled', updated_at = ?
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
