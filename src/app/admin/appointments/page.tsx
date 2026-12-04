import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ALL_STATUSES } from "@/lib/server/booking";
import { appointmentFilter, type ApptSearch } from "@/lib/server/appointment-filter";
import { maskPhone } from "@/lib/utils";
import { timeText, whatsappUrl } from "@/lib/appointments";
import { statusName } from "@/lib/appointment-status";
import { Download, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

export const metadata = { title: "Appointments" };
type SP = Promise<ApptSearch>;

export default async function Appointments({ searchParams }: { searchParams: SP }) {
  const user = await requireStaff("appointments.view_all", "appointments.view_own");
  const sp = await searchParams;
  const db = await getDb();
  const { clause, params } = appointmentFilter(sp, user);
  const page = Math.max(1, Number(sp.page) || 1); const size = 30;
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM appointments a ${clause}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  const rows = (await db.prepare(`SELECT a.id, a.reference, a.patient_name, a.patient_phone, a.patient_age, a.appointment_date, a.start_time, a.session, a.status, a.visit_type, a.request_mode, a.confirmed_time, a.any_doctor, d.full_name AS doctor, COALESCE(t.short_title, s.name, 'General ENT Consultation') AS service
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN specialities s ON s.id = a.speciality_id LEFT JOIN treatments t ON t.id = a.treatment_id ${clause} ORDER BY a.appointment_date DESC, a.start_time DESC, a.created_at DESC LIMIT ? OFFSET ?`).bind(...params, size, (page - 1) * size).all<Record<string, string>>()).results;
  const doctors = user.permissions.has("appointments.view_all") ? (await db.prepare("SELECT id, full_name FROM doctors ORDER BY full_name").all<{ id: string; full_name: string }>()).results : [];
  const specs = (await db.prepare("SELECT id, name FROM specialities ORDER BY sort_order").all<{ id: string; name: string }>()).results;
  const services = (await db.prepare("SELECT id, short_title FROM treatments WHERE status = 'published' ORDER BY sort_order").all<{ id: string; short_title: string }>()).results;
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...o })) if (v) u.set(k, v); return u.toString(); };
  const canPhone = user.permissions.has("appointments.view_all");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-semibold text-navy">Appointments</h1>
        {user.permissions.has("appointments.export") && <a href={`/admin/appointments/export?${qs({ page: undefined })}`} className="btn-pill outline !h-10"><Download className="size-4" aria-hidden />Export CSV</a>}
      </div>
      <nav aria-label="Quick views" className="mt-4 flex flex-wrap gap-2">
        {([["", "All"], ["today", "Today"], ["upcoming", "Upcoming"], ["pending", "Pending requests"]] as const).map(([v, label]) => (
          <Link key={label} href={v ? `/admin/appointments/?view=${v}` : "/admin/appointments/"} aria-current={(sp.view ?? "") === v ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm font-medium ${(sp.view ?? "") === v ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy"}`}>{label}</Link>))}
      </nav>
      <form className="mt-4 grid gap-3 rounded-xl bg-white p-4 shadow-sm md:grid-cols-4" role="search" aria-label="Filter appointments">
        <div className="md:col-span-2"><label className="label" htmlFor="q">Search</label><input id="q" name="q" defaultValue={sp.q} placeholder="Reference, name or mobile" className="field !h-10" /></div>
        <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={sp.status ?? ""} className="field !h-10"><option value="">All</option>{ALL_STATUSES.map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select></div>
        <div className="flex items-end gap-3"><button className="btn-pill primary !h-10">Filter</button><Link href="/admin/appointments/" className="pb-2.5 text-sm text-blue-1 underline">Reset</Link></div>
        {sp.view && <input type="hidden" name="view" value={sp.view} />}
        <details className="md:col-span-4" open={Boolean(sp.doctor || sp.speciality || sp.service || sp.from || sp.to)}>
          <summary className="cursor-pointer text-sm font-medium text-navy">More filters</summary>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {doctors.length > 0 && <div><label className="label" htmlFor="doctor">Doctor</label><select id="doctor" name="doctor" defaultValue={sp.doctor ?? ""} className="field !h-10"><option value="">All</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>}
            <div><label className="label" htmlFor="speciality">Department</label><select id="speciality" name="speciality" defaultValue={sp.speciality ?? ""} className="field !h-10"><option value="">All</option>{specs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div><label className="label" htmlFor="service">Speciality</label><select id="service" name="service" defaultValue={sp.service ?? ""} className="field !h-10"><option value="">All</option><option value="general">General ENT Consultation</option>{services.map((d) => <option key={d.id} value={d.id}>{d.short_title}</option>)}</select></div>
            <div><label className="label" htmlFor="from">From</label><input id="from" name="from" type="date" defaultValue={sp.from} className="field !h-10" /></div>
            <div><label className="label" htmlFor="to">To</label><input id="to" name="to" type="date" defaultValue={sp.to} className="field !h-10" /></div>
          </div>
        </details>
      </form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-lavender bg-page/60 text-[12px] uppercase tracking-wide text-body"><tr><th className="p-3">Reference</th><th>Patient</th><th>Speciality</th><th>Date & time</th><th>Status</th><th>Contact</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-b border-page last:border-0 hover:bg-page/40">
              <td className="p-3"><Link href={`/admin/appointments/${r.id}/`} className="font-mono font-medium text-blue-1">{r.reference}</Link></td>
              <td>{r.patient_name}{r.patient_age != null && <span className="text-body">, {r.patient_age} y</span>}<span className="block font-mono text-[12.5px] text-body">{canPhone ? r.patient_phone : maskPhone(r.patient_phone!)}</span></td><td>{r.service}<span className="block text-[12.5px] text-body">{r.doctor}</span></td>
              <td>{r.appointment_date} <span className="block text-body">{timeText(r as never)}</span></td>
              <td><span className="rounded-full bg-lavender px-2.5 py-1 text-[12px] font-semibold text-navy">{statusName(r.status!)}</span></td>
              <td>{canPhone ? <span className="flex gap-2"><a href={`tel:${r.patient_phone}`} aria-label={`Call ${r.patient_name}`} className="grid size-9 place-items-center rounded-full bg-lavender text-navy"><Phone className="size-4" aria-hidden /></a><a href={whatsappUrl(r.patient_phone!, `Pankaj ENT Hospital: regarding your appointment request ${r.reference}.`)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${r.patient_name}`} className="grid size-9 place-items-center rounded-full bg-[#e7f7ee] text-[#0f7a41]"><WhatsAppIcon className="size-4" /></a></span> : <span className="text-body">—</span>}</td>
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
