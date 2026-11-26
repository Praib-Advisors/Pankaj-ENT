import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ALL_STATUSES } from "@/lib/server/booking";
import { appointmentFilter, type ApptSearch } from "@/lib/server/appointment-filter";
import { maskPhone } from "@/lib/utils";
import { Download } from "lucide-react";

export const metadata = { title: "Appointments" };
type SP = Promise<ApptSearch>;

export default async function Appointments({ searchParams }: { searchParams: SP }) {
  const user = await requireStaff("appointments.view_all", "appointments.view_own");
  const sp = await searchParams;
  const db = await getDb();
  const { clause, params } = appointmentFilter(sp, user);
  const page = Math.max(1, Number(sp.page) || 1); const size = 30;
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM appointments a ${clause}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  const rows = (await db.prepare(`SELECT a.id, a.reference, a.patient_name, a.patient_phone, a.appointment_date, a.start_time, a.session, a.status, a.visit_type, d.full_name AS doctor, s.name AS speciality
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN specialities s ON s.id = a.speciality_id ${clause} ORDER BY a.appointment_date DESC, a.start_time DESC, a.created_at DESC LIMIT ? OFFSET ?`).bind(...params, size, (page - 1) * size).all<Record<string, string>>()).results;
  const doctors = user.permissions.has("appointments.view_all") ? (await db.prepare("SELECT id, full_name FROM doctors ORDER BY full_name").all<{ id: string; full_name: string }>()).results : [];
  const specs = (await db.prepare("SELECT id, name FROM specialities ORDER BY name").all<{ id: string; name: string }>()).results;
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...o })) if (v) u.set(k, v); return u.toString(); };
  const canPhone = user.permissions.has("appointments.view_all");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-semibold text-navy">Appointments</h1>
        {user.permissions.has("appointments.export") && <a href={`/admin/appointments/export?${qs({ page: undefined })}`} className="btn-pill outline !h-10"><Download className="size-4" aria-hidden />Export CSV</a>}
      </div>
      <form className="mt-5 grid gap-3 rounded-xl bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-6" role="search" aria-label="Filter appointments">
        <div className="xl:col-span-2"><label className="label" htmlFor="q">Search</label><input id="q" name="q" defaultValue={sp.q} placeholder="Reference, name or mobile" className="field !h-10" /></div>
        <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={sp.status ?? ""} className="field !h-10"><option value="">All</option>{ALL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select></div>
        {doctors.length > 0 && <div><label className="label" htmlFor="doctor">Doctor</label><select id="doctor" name="doctor" defaultValue={sp.doctor ?? ""} className="field !h-10"><option value="">All</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>}
        <div><label className="label" htmlFor="speciality">Speciality</label><select id="speciality" name="speciality" defaultValue={sp.speciality ?? ""} className="field !h-10"><option value="">All</option>{specs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
        <div><label className="label" htmlFor="from">From</label><input id="from" name="from" type="date" defaultValue={sp.from} className="field !h-10" /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" name="to" type="date" defaultValue={sp.to} className="field !h-10" /></div>
        <div className="flex items-end gap-2"><button className="btn-pill primary !h-10">Filter</button><Link href="/admin/appointments/" className="text-sm text-blue-1 underline">Reset</Link></div>
      </form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-lavender bg-page/60 text-[12px] uppercase tracking-wide text-body"><tr><th className="p-3">Reference</th><th>Patient</th><th>Mobile</th><th>Doctor</th><th>Date & time</th><th>Status</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-b border-page last:border-0 hover:bg-page/40">
              <td className="p-3"><Link href={`/admin/appointments/${r.id}/`} className="font-mono font-medium text-blue-1">{r.reference}</Link></td>
              <td>{r.patient_name}</td><td className="font-mono text-[13px]">{canPhone ? r.patient_phone : maskPhone(r.patient_phone!)}</td><td>{r.doctor}</td>
              <td>{r.appointment_date} <span className="text-body capitalize">{r.session} {r.start_time}</span></td>
              <td><span className="rounded-full bg-lavender px-2.5 py-1 text-[12px] font-semibold capitalize text-navy">{r.status!.replace(/_/g, " ")}</span></td>
            </tr>))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-body">No appointments match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-body"><span>{total} appointment{total === 1 ? "" : "s"}</span>
        <span className="flex gap-3">{page > 1 && <Link href={`?${qs({ page: String(page - 1) })}`} className="text-blue-1 underline">Previous</Link>}{page * size < total && <Link href={`?${qs({ page: String(page + 1) })}`} className="text-blue-1 underline">Next</Link>}</span></div>
    </div>
  );
}
