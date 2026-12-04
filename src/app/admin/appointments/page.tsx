import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ALL_STATUSES, sweepExpiredHolds } from "@/lib/server/booking";
import { appointmentFilter, type ApptSearch } from "@/lib/server/appointment-filter";
import { maskPhone } from "@/lib/utils";
import { fmt12, timeText, whatsappUrl } from "@/lib/appointments";
import { apptStatusLabel, statusChip, statusName, paymentLabel, paymentChip, methodLabel } from "@/lib/appointment-status";
import { CalendarPlus, Download, Eye, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

export const metadata = { title: "Appointments" };
type SP = Promise<ApptSearch>;

export default async function Appointments({ searchParams }: { searchParams: SP }) {
  const user = await requireStaff("appointments.view_all", "appointments.view_own");
  const sp = await searchParams;
  const db = await getDb();
  await sweepExpiredHolds(db);
  const { clause, params } = appointmentFilter(sp, user);
  const page = Math.max(1, Number(sp.page) || 1); const size = 30;
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM appointments a ${clause}`).bind(...params).first<{ n: number }>())?.n ?? 0;
  const rows = (await db.prepare(`SELECT a.id, a.reference, a.patient_name, a.patient_phone, a.patient_age, a.appointment_date, a.start_time, a.session, a.status, a.visit_type, a.request_mode, a.confirmed_time, a.any_doctor,
      a.payment_status, a.payment_method, a.hold_expires_at, a.cancel_reason, a.source, a.attention, d.full_name AS doctor, COALESCE(t.short_title, s.name, 'General ENT Consultation') AS service
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id LEFT JOIN specialities s ON s.id = a.speciality_id LEFT JOIN treatments t ON t.id = a.treatment_id ${clause}
    ORDER BY CASE WHEN ? IN ('today','upcoming') THEN a.appointment_date END ASC, CASE WHEN ? IN ('today','upcoming') THEN a.start_time END ASC, a.appointment_date DESC, a.start_time DESC, a.created_at DESC LIMIT ? OFFSET ?`)
    .bind(...params, sp.view ?? "", sp.view ?? "", size, (page - 1) * size).all<Record<string, string>>()).results;
  const doctors = user.permissions.has("appointments.view_all") ? (await db.prepare("SELECT id, full_name FROM doctors ORDER BY full_name").all<{ id: string; full_name: string }>()).results : [];
  const specs = (await db.prepare("SELECT id, name FROM specialities ORDER BY sort_order").all<{ id: string; name: string }>()).results;
  const services = (await db.prepare("SELECT id, short_title FROM treatments WHERE status = 'published' ORDER BY sort_order").all<{ id: string; short_title: string }>()).results;
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...o })) if (v) u.set(k, v); return u.toString(); };
  const canPhone = user.permissions.has("appointments.view_all");
  const more = Boolean(sp.speciality || sp.service || sp.from || sp.to || sp.source);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-semibold text-navy">Appointments</h1>
        <div className="flex flex-wrap gap-2">
          {user.permissions.has("appointments.manage") && <Link href="/admin/appointments/new/" className="btn-pill primary !h-10"><CalendarPlus className="size-4" aria-hidden />Add appointment</Link>}
          {user.permissions.has("appointments.export") && <a href={`/admin/appointments/export?${qs({ page: undefined })}`} className="btn-pill outline !h-10"><Download className="size-4" aria-hidden />Export CSV</a>}
        </div>
      </div>
      <nav aria-label="Quick views" className="mt-4 flex flex-wrap gap-2">
        {([["", "All"], ["today", "Today"], ["upcoming", "Upcoming"], ["awaiting", "Awaiting payment"], ["pending", "Pending requests"], ["attention", "Needs attention"]] as const).map(([v, label]) => (
          <Link key={label} href={v ? `/admin/appointments/?view=${v}` : "/admin/appointments/"} aria-current={(sp.view ?? "") === v ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm font-medium ${(sp.view ?? "") === v ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy"}`}>{label}</Link>))}
      </nav>
      <form className="mt-4 grid gap-3 rounded-xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6" role="search" aria-label="Filter appointments">
        <div className="sm:col-span-2"><label className="label" htmlFor="q">Search</label><input id="q" name="q" defaultValue={sp.q} placeholder="Booking number, name or mobile" className="field !h-10" /></div>
        <div><label className="label" htmlFor="date">Date</label><input id="date" name="date" type="date" defaultValue={sp.date} className="field !h-10" /></div>
        {doctors.length > 0 && <div><label className="label" htmlFor="doctor">Doctor</label><select id="doctor" name="doctor" defaultValue={sp.doctor ?? ""} className="field !h-10"><option value="">All</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>}
        <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={sp.status ?? ""} className="field !h-10"><option value="">All</option><option value="awaiting_payment">Awaiting online payment</option>{ALL_STATUSES.map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select></div>
        <div><label className="label" htmlFor="payment">Payment</label><select id="payment" name="payment" defaultValue={sp.payment ?? ""} className="field !h-10"><option value="">All</option><option value="unpaid">Unpaid</option><option value="pending">Payment pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="partially_refunded">Partially refunded</option><option value="refunded">Refunded</option></select></div>
        {sp.view && <input type="hidden" name="view" value={sp.view} />}
        <details className="sm:col-span-2 lg:col-span-6" open={more}>
          <summary className="cursor-pointer text-sm font-medium text-navy">More filters</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div><label className="label" htmlFor="speciality">Department</label><select id="speciality" name="speciality" defaultValue={sp.speciality ?? ""} className="field !h-10"><option value="">All</option>{specs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div><label className="label" htmlFor="service">Speciality</label><select id="service" name="service" defaultValue={sp.service ?? ""} className="field !h-10"><option value="">All</option><option value="general">General ENT Consultation</option>{services.map((d) => <option key={d.id} value={d.id}>{d.short_title}</option>)}</select></div>
            <div><label className="label" htmlFor="source">Booked by</label><select id="source" name="source" defaultValue={sp.source ?? ""} className="field !h-10"><option value="">All</option><option value="online">Patient online</option><option value="staff">Hospital staff</option></select></div>
            <div><label className="label" htmlFor="from">From</label><input id="from" name="from" type="date" defaultValue={sp.from} className="field !h-10" /></div>
            <div><label className="label" htmlFor="to">To</label><input id="to" name="to" type="date" defaultValue={sp.to} className="field !h-10" /></div>
          </div>
        </details>
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-6"><button className="btn-pill primary !h-10">Filter</button><Link href="/admin/appointments/" className="pb-2.5 text-sm text-blue-1 underline">Reset</Link></div>
      </form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-lavender bg-page/60 text-[12px] uppercase tracking-wide text-body"><tr><th className="p-3">Booking no.</th><th>Patient</th><th>Doctor</th><th>Date & time</th><th>Consultation</th><th>Status</th><th>Payment</th><th className="pr-3 text-right">Actions</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-b border-page align-top last:border-0 hover:bg-page/40">
              <td className="p-3"><Link href={`/admin/appointments/${r.id}/`} className="font-mono font-medium text-blue-1">{r.reference}</Link>{r.attention && <span className="mt-1 block w-fit rounded bg-[#fdeeee] px-1.5 text-[11px] font-semibold text-[#a3261c]">Needs attention</span>}</td>
              <td className="py-3">{r.patient_name}{r.patient_age != null && <span className="text-body">, {r.patient_age} y</span>}<span className="block font-mono text-[12.5px] text-body">{canPhone ? r.patient_phone : maskPhone(r.patient_phone!)}</span></td>
              <td className="py-3">{r.doctor}</td>
              <td className="py-3">{r.appointment_date}<span className="block text-body">{r.request_mode === "slot" ? fmt12(r.start_time!) : timeText(r as never)}</span></td>
              <td className="py-3">{r.service}<span className="block text-[12.5px] text-body">{r.visit_type === "follow_up" ? "Follow-up" : "New patient"}{["reception", "phone"].includes(r.source!) ? ` · ${r.source === "phone" ? "Phone" : "Walk-in"}` : ""}</span></td>
              <td className="py-3"><span className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold ${statusChip(r as never)}`}>{apptStatusLabel(r as never)}</span></td>
              <td className="py-3"><span className="block text-[12.5px] text-body">{methodLabel(r.payment_method ?? null)}</span><span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[12px] font-semibold ${paymentChip(r.payment_status!)}`}>{paymentLabel(r.payment_status!)}</span></td>
              <td className="py-3 pr-3"><span className="flex justify-end gap-1.5">
                <Link href={`/admin/appointments/${r.id}/`} aria-label={`View ${r.reference}`} title="View details, slip and payment" className="grid size-9 place-items-center rounded-full bg-lavender text-navy"><Eye className="size-4" aria-hidden /></Link>
                {canPhone && <><a href={`tel:${r.patient_phone}`} aria-label={`Call ${r.patient_name}`} className="grid size-9 place-items-center rounded-full bg-lavender text-navy"><Phone className="size-4" aria-hidden /></a>
                  <a href={whatsappUrl(r.patient_phone!, `Pankaj ENT Hospital: regarding your appointment ${r.reference}.`)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${r.patient_name}`} className="grid size-9 place-items-center rounded-full bg-[#e7f7ee] text-[#0f7a41]"><WhatsAppIcon className="size-4" /></a></>}
              </span></td>
            </tr>))}
            {rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-body">No appointments match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-body"><span>{total} appointment{total === 1 ? "" : "s"}</span>
        <span className="flex gap-3">{page > 1 && <Link href={`?${qs({ page: String(page - 1) })}`} className="text-blue-1 underline">Previous</Link>}{page * size < total && <Link href={`?${qs({ page: String(page + 1) })}`} className="text-blue-1 underline">Next</Link>}</span></div>
    </div>
  );
}
