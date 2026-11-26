import { ALL_STATUSES } from "./booking";

export type ApptSearch = { q?: string; status?: string; doctor?: string; speciality?: string; from?: string; to?: string; page?: string };

/** Builds the WHERE clause for appointment lists/exports. Users without view_all only ever see their linked doctor's appointments. */
export function appointmentFilter(sp: ApptSearch, user: { permissions: Set<string>; doctorId: string | null }) {
  const where: string[] = []; const params: unknown[] = [];
  if (!user.permissions.has("appointments.view_all")) { where.push("a.doctor_id = ?"); params.push(user.doctorId ?? "none"); }
  if (sp.q) { where.push("(a.reference LIKE ? OR a.patient_name LIKE ? OR a.patient_phone LIKE ?)"); params.push(`%${sp.q.toUpperCase()}%`, `%${sp.q}%`, `%${sp.q}%`); }
  if (sp.status && (ALL_STATUSES as readonly string[]).includes(sp.status)) { where.push("a.status = ?"); params.push(sp.status); }
  if (sp.doctor) { where.push("a.doctor_id = ?"); params.push(sp.doctor); }
  if (sp.speciality) { where.push("a.speciality_id = ?"); params.push(sp.speciality); }
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) { where.push("a.appointment_date >= ?"); params.push(sp.from); }
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) { where.push("a.appointment_date <= ?"); params.push(sp.to); }
  return { clause: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

