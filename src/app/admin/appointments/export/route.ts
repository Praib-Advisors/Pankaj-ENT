import { staffForApi } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { appointmentFilter, type ApptSearch } from "@/lib/server/appointment-filter";
import { audit } from "@/lib/server/audit";

const esc = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };

// GET /admin/appointments/export — CSV of the filtered list (appointments.export only). Cells are neutralised against spreadsheet formula injection.
export async function GET(req: Request) {
  const { user, status } = await staffForApi("appointments.export");
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (status === 403) return new Response("Forbidden", { status: 403 });
  const url = new URL(req.url);
  const sp: ApptSearch = Object.fromEntries(url.searchParams.entries());
  const db = await getDb();
  const { clause, params } = appointmentFilter(sp, user);
  const rows = (await db.prepare(`SELECT a.reference, a.patient_name, a.patient_phone, d.full_name AS doctor, s.name AS speciality, a.appointment_date, a.session, a.start_time, a.visit_type, a.status, a.created_at
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN specialities s ON s.id = a.speciality_id ${clause} ORDER BY a.appointment_date, a.start_time LIMIT 5000`).bind(...params).all<Record<string, unknown>>()).results;
  const head = ["Reference", "Patient", "Mobile", "Doctor", "Speciality", "Date", "Session", "Start", "Visit type", "Status", "Requested at"];
  const csv = [head.map(esc).join(","), ...rows.map((r) => Object.values(r).map(esc).join(","))].join("\r\n");
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "appointment.exported", summary: `${rows.length} rows`, metadata: { filters: sp } });
  return new Response("\ufeff" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="appointments-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
