import { ALL_STATUSES, ACTIVE_STATUSES } from "./booking";
import { todayIST } from "../time";

export type ApptSearch = { q?: string; status?: string; doctor?: string; speciality?: string; service?: string; view?: string; from?: string; to?: string; date?: string; payment?: string; source?: string; page?: string };
const ACTIVE = ACTIVE_STATUSES.map((s) => `'${s}'`).join(",");
const PAYMENTS = ["not_required", "pending", "paid", "failed", "refunded", "partially_refunded"];

/** Builds the WHERE clause for appointment lists/exports. Users without view_all only ever see their linked doctor's appointments. */
export function appointmentFilter(sp: ApptSearch, user: { permissions: Set<string>; doctorId: string | null }) {
  const where: string[] = []; const params: unknown[] = [];
  const ymd = (v?: string) => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));
  if (!user.permissions.has("appointments.view_all")) { where.push("a.doctor_id = ?"); params.push(user.doctorId ?? "none"); }
  if (sp.q) { where.push("(a.reference LIKE ? OR a.patient_name LIKE ? OR a.patient_phone LIKE ?)"); params.push(`%${sp.q.trim().toUpperCase()}%`, `%${sp.q.trim()}%`, `%${sp.q.replace(/\D/g, "") || sp.q.trim()}%`); }
  if (sp.status === "awaiting_payment") where.push("a.status = 'pending_confirmation' AND a.hold_expires_at IS NOT NULL");
  else if (sp.status && (ALL_STATUSES as readonly string[]).includes(sp.status)) { where.push("a.status = ?"); params.push(sp.status); }
  if (sp.payment === "unpaid") where.push("a.payment_status = 'not_required'");
  else if (sp.payment && PAYMENTS.includes(sp.payment)) { where.push("a.payment_status = ?"); params.push(sp.payment); }
  if (sp.source === "online") where.push("a.source IN ('web','portal')");
  else if (sp.source === "staff") where.push("a.source IN ('reception','phone','whatsapp')");
  if (sp.doctor) { where.push("a.doctor_id = ?"); params.push(sp.doctor); }
  if (sp.speciality) { where.push("a.speciality_id = ?"); params.push(sp.speciality); }
  if (sp.service === "general") where.push("a.treatment_id IS NULL AND a.speciality_id IS NULL");
  else if (sp.service) { where.push("a.treatment_id = ?"); params.push(sp.service); }
  if (sp.view === "today") { where.push("a.appointment_date = ? AND NOT (a.status = 'cancelled' AND a.cancel_reason = 'reservation_expired')"); params.push(todayIST()); }
  if (sp.view === "upcoming") { where.push(`a.appointment_date >= ? AND a.status IN (${ACTIVE})`); params.push(todayIST()); }
  if (sp.view === "pending") where.push("a.status = 'requested'"); // preferred-time requests awaiting reception
  if (sp.view === "awaiting") where.push("a.status = 'pending_confirmation' AND a.hold_expires_at IS NOT NULL");
  if (sp.view === "attention") where.push("a.attention IS NOT NULL");
  if (ymd(sp.date)) { where.push("a.appointment_date = ?"); params.push(sp.date); }
  if (ymd(sp.from)) { where.push("a.appointment_date >= ?"); params.push(sp.from); }
  if (ymd(sp.to)) { where.push("a.appointment_date <= ?"); params.push(sp.to); }
  return { clause: where.length ? `WHERE ${where.map((w) => `(${w})`).join(" AND ")}` : "", params };
}
