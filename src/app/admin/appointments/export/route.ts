import { staffForApi } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { appointmentFilter, type ApptSearch } from "@/lib/server/appointment-filter";
import { audit } from "@/lib/server/audit";
import { findMany } from "@/lib/server/mongo";
import { withNames } from "@/lib/server/booking";

const esc = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };

// GET /admin/appointments/export — CSV of the filtered list (appointments.export only). Cells are neutralised against spreadsheet formula injection.
export async function GET(req: Request) {
  const { user, status } = await staffForApi("appointments.export");
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (status === 403) return new Response("Forbidden", { status: 403 });
  const url = new URL(req.url);
  const sp: ApptSearch = Object.fromEntries(url.searchParams.entries());
  const db = await getDb();
  const found = await findMany<Record<string, string> & { doctor_id: string }>(db, "appointments", appointmentFilter(sp, user), { sort: { appointment_date: 1, start_time: 1 }, limit: 5000 });
  const rows = (await withNames(db, found)).map((r) => [r.reference, r.patient_name, r.patient_phone, r.doctor_name, r.speciality_name, r.appointment_date, r.session, r.start_time, r.visit_type, r.status, r.created_at]);
  const head = ["Reference", "Patient", "Mobile", "Doctor", "Speciality", "Date", "Session", "Start", "Visit type", "Status", "Requested at"];
  const csv = [head.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\r\n");
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "appointment.exported", summary: `${rows.length} rows`, metadata: { filters: sp } });
  return new Response("\ufeff" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="appointments-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
