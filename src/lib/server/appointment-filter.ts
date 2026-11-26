import { ALL_STATUSES } from "./booking";
import { like } from "./mongo";

export type ApptSearch = { q?: string; status?: string; doctor?: string; speciality?: string; from?: string; to?: string; page?: string };

/** Builds the filter for appointment lists/exports. Users without view_all only ever see their linked doctor's appointments. */
export function appointmentFilter(sp: ApptSearch, user: { permissions: Set<string>; doctorId: string | null }) {
  const and: Record<string, unknown>[] = [];
  if (!user.permissions.has("appointments.view_all")) and.push({ doctor_id: user.doctorId ?? "none" });
  if (sp.q) and.push({ $or: [{ reference: like(String(sp.q)) }, { patient_name: like(String(sp.q)) }, { patient_phone: like(String(sp.q)) }] });
  if (sp.status && (ALL_STATUSES as readonly string[]).includes(sp.status)) and.push({ status: sp.status });
  if (sp.doctor) and.push({ doctor_id: String(sp.doctor) });
  if (sp.speciality) and.push({ speciality_id: String(sp.speciality) });
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) and.push({ appointment_date: { $gte: sp.from } });
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) and.push({ appointment_date: { $lte: sp.to } });
  return and.length ? { $and: and } : {};
}
