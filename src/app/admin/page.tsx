import Link from "next/link";
import { CalendarDays, CalendarPlus, Phone, TriangleAlert } from "lucide-react";
import { apptStatusLabel, statusChip, paymentLabel, paymentChip, methodLabel } from "@/lib/appointment-status";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { todayIST, addDays } from "@/lib/time";
import { affectedAppointments, getDayAvailability, outOfScheduleAppointments, sweepExpiredHolds } from "@/lib/server/booking";
import { fmt12, timeText } from "@/lib/appointments";
import { loadSettings } from "@/lib/server/settings";
import { staffRules } from "@/lib/server/booking-config";
import { maskPhone } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

function Stat({ label, value, href, tone = "text-navy", hint }: { label: string; value: number; href: string; tone?: string; hint?: string }) {
  return (
    <Link href={href} className="rounded-xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <p className="text-[13px] font-medium text-body">{label}</p>
      <p className={`mt-1 text-[32px] font-bold leading-none ${tone}`}>{value}</p>
      {hint && <p className="mt-1 text-[11.5px] text-muted">{hint}</p>}
    </Link>
  );
}

export default async function Dashboard() {
  const user = await requireStaff("dashboard.view");
  const db = await getDb();
  const today = todayIST();
  const has = (p: Parameters<typeof user.permissions.has>[0]) => user.permissions.has(p);
  const viewAppts = has("appointments.view_all") || has("appointments.view_own");
  const own = !has("appointments.view_all") && has("appointments.view_own");
  const scope = own ? "AND doctor_id = ?" : "";
  const sp: unknown[] = own ? [user.doctorId ?? "none"] : [];
  const canPhone = has("appointments.view_all");
  if (!viewAppts) return <div className="mx-auto max-w-5xl"><h1 className="text-[26px] font-semibold text-navy">Welcome, {user.name.split(" ")[0]}</h1><p className="mt-4 rounded-xl bg-white p-5 text-sm text-body shadow-sm">Use the menu to edit the website content.</p></div>;

  await sweepExpiredHolds(db);
  const ACTIVE = "'requested','pending_confirmation','confirmed','checked_in','in_consultation','rescheduled'";
  const c = (await db.prepare(`SELECT
      SUM(appointment_date = ? AND status IN (${ACTIVE},'completed')) AS today,
      SUM(appointment_date >= ? AND status IN (${ACTIVE})) AS upcoming,
      SUM(appointment_date >= ? AND status IN ('confirmed','rescheduled')) AS confirmed,
      SUM(appointment_date = ? AND status = 'completed') AS completed,
      SUM(appointment_date >= ? AND payment_method = 'online' AND payment_status = 'paid' AND status IN (${ACTIVE},'completed')) AS online_paid,
      SUM(appointment_date >= ? AND COALESCE(payment_method,'hospital') = 'hospital' AND payment_status = 'not_required' AND status IN (${ACTIVE})) AS pay_hospital,
      SUM(status = 'cancelled' AND COALESCE(cancel_reason,'') <> 'reservation_expired' AND updated_at >= ?) AS cancelled,
      SUM(status = 'pending_confirmation' AND hold_expires_at IS NOT NULL) AS awaiting,
      SUM(status = 'requested') AS requests,
      SUM(attention IS NOT NULL) AS attention
    FROM appointments WHERE 1=1 ${scope}`).bind(today, today, today, today, today, today, `${addDays(today, -7)}T00:00:00Z`, ...sp).first<Record<string, number | null>>()) ?? {};
  const n = (k: string) => Number(c[k] ?? 0);

  const cols = "a.id, a.reference, a.patient_name, a.patient_phone, a.appointment_date, a.start_time, a.session, a.request_mode, a.preferred_window, a.confirmed_time, a.status, a.hold_expires_at, a.cancel_reason, a.payment_status, a.payment_method, d.full_name AS doctor";
  const todays = (await db.prepare(`SELECT ${cols} FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.appointment_date = ? AND NOT (a.status = 'cancelled' AND a.cancel_reason = 'reservation_expired') ${own ? "AND a.doctor_id = ?" : ""} ORDER BY a.start_time LIMIT 60`).bind(today, ...sp).all<Record<string, string>>()).results;
  const next = (await db.prepare(`SELECT ${cols} FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.appointment_date > ? AND a.status IN (${ACTIVE}) ${own ? "AND a.doctor_id = ?" : ""} ORDER BY a.appointment_date, a.start_time LIMIT 6`).bind(today, ...sp).all<Record<string, string>>()).results;
  const attention = [
    ...(await affectedAppointments(db, today, own ? user.doctorId : null)).map((x) => ({ id: x.id, reference: x.reference, patient: x.patient_name, phone: x.patient_phone, when: `${x.appointment_date} ${x.request_mode === "slot" ? fmt12(x.start_time) : x.session}`, why: x.kind === "closed" ? `Hospital holiday${x.reason ? ` (${x.reason})` : ""}` : `Doctor leave${x.reason ? ` (${x.reason})` : ""}` })),
    ...(await outOfScheduleAppointments(db, today, own ? user.doctorId : null)).map((x) => ({ id: x.id, reference: x.reference, patient: x.patient_name, phone: x.patient_phone, when: `${x.appointment_date} ${fmt12(x.start_time)}`, why: "No longer within the doctor's hours" })),
    ...(await db.prepare(`SELECT id, reference, patient_name, patient_phone, appointment_date, start_time, attention FROM appointments WHERE attention IS NOT NULL ${scope} LIMIT 20`).bind(...sp).all<{ id: string; reference: string; patient_name: string; patient_phone: string; appointment_date: string; start_time: string; attention: string }>()).results
      .map((x) => ({ id: x.id, reference: x.reference, patient: x.patient_name, phone: x.patient_phone, when: `${x.appointment_date} ${fmt12(x.start_time)}`, why: x.attention === "paid_after_expiry" ? "Paid after the held slot was released — reschedule or refund" : x.attention === "duplicate_payment" ? "Second payment received — refund one" : x.attention })),
  ];
  const s = await loadSettings(db);
  const doctors = (await db.prepare(`SELECT id, full_name FROM doctors WHERE status = 'active' ${own ? "AND id = ?" : ""} ORDER BY sort_order`).bind(...(own ? [user.doctorId ?? "none"] : [])).all<{ id: string; full_name: string }>()).results;
  const availability = await Promise.all(doctors.map(async (d) => {
    const day = await getDayAvailability(db, d.id, today, { ...staffRules(s), minNoticeMinutes: -24 * 60 });
    const hours = day.slots.length ? `${fmt12(day.slots[0]!.start)} – ${fmt12(day.slots[day.slots.length - 1]!.end)}` : "";
    return { ...d, state: day.state, hours, free: day.slots.reduce((x, sl) => x + sl.remaining, 0), configured: Boolean(await db.prepare("SELECT 1 AS x FROM doctor_schedules WHERE doctor_id = ? LIMIT 1").bind(d.id).first()) };
  }));

  const row = (r: Record<string, string>) => (
    <li key={r.id}><Link href={`/admin/appointments/${r.id}/`} className="grid gap-x-4 gap-y-1 py-2.5 hover:bg-page/50 sm:grid-cols-[110px_1fr_auto]">
      <span className="font-semibold text-ink">{r.request_mode === "slot" ? fmt12(r.start_time!) : timeText(r as never)}</span>
      <span className="min-w-0"><span className="font-medium text-ink">{r.patient_name}</span> <span className="font-mono text-[12.5px] text-blue-1">{r.reference}</span><span className="block text-[12.5px] text-body">{r.doctor} · {canPhone ? r.patient_phone : maskPhone(r.patient_phone!)}</span></span>
      <span className="flex flex-wrap items-center gap-1.5"><span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${statusChip(r as never)}`}>{apptStatusLabel(r as never)}</span><span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${paymentChip(r.payment_status!)}`}>{methodLabel(r.payment_method ?? null)} · {paymentLabel(r.payment_status!)}</span></span>
    </Link></li>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-semibold text-navy">Welcome, {user.name.split(" ")[0]}</h1><p className="text-sm text-body">Today is {today} (IST).</p></div>
        <div className="flex flex-wrap gap-2">
          {has("appointments.manage") && <Link href="/admin/appointments/new/" className="btn-pill primary !h-11"><CalendarPlus className="size-4" aria-hidden />Quick add appointment</Link>}
          {has("schedules.manage") && <Link href="/admin/availability/" className="btn-pill outline !h-11"><CalendarDays className="size-4" aria-hidden />Manage availability</Link>}
        </div>
      </div>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Today's appointments" value={n("today")} href="/admin/appointments/?view=today" />
        <Stat label="Upcoming" value={n("upcoming")} href="/admin/appointments/?view=upcoming" hint="from today" />
        <Stat label="Confirmed" value={n("confirmed")} href="/admin/appointments/?view=upcoming&status=confirmed" tone="text-[#0f6b38]" hint="upcoming" />
        <Stat label="Completed today" value={n("completed")} href={`/admin/appointments/?date=${today}&status=completed`} />
        <Stat label="Online paid" value={n("online_paid")} href="/admin/appointments/?view=upcoming&payment=paid" hint="today & upcoming" />
        <Stat label="Pay at hospital (unpaid)" value={n("pay_hospital")} href="/admin/appointments/?view=upcoming&payment=unpaid" tone="text-[#8a5300]" hint="today & upcoming" />
        <Stat label="Cancelled" value={n("cancelled")} href="/admin/appointments/?status=cancelled" tone="text-[#a3261c]" hint="last 7 days" />
        {n("awaiting") > 0 ? <Stat label="Awaiting online payment" value={n("awaiting")} href="/admin/appointments/?view=awaiting" tone="text-[#8a5300]" hint="slot held" />
          : <Stat label="Pending requests" value={n("requests")} href="/admin/appointments/?view=pending" hint="preferred-time requests" />}
      </section>

      {attention.length > 0 && (
        <section className="rounded-xl border border-[#f1c7c2] bg-[#fff6f5] p-5" aria-labelledby="att-h">
          <h2 id="att-h" className="flex items-center gap-2 font-semibold text-[#a3261c]"><TriangleAlert className="size-5" aria-hidden />Needs attention ({attention.length})</h2>
          <p className="mt-1 text-sm text-body">These confirmed bookings were not cancelled. Contact the patient and reschedule, or cancel with a reason.</p>
          <ul className="mt-3 divide-y divide-[#f3d9d6] text-sm">{attention.slice(0, 12).map((a) => (
            <li key={`${a.id}-${a.why}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <Link href={`/admin/appointments/${a.id}/`} className="min-w-0"><span className="font-medium text-ink">{a.patient}</span> <span className="font-mono text-[12.5px] text-blue-1">{a.reference}</span><span className="block text-[12.5px] text-body">{a.when} · {a.why}</span></Link>
              {canPhone && <a href={`tel:${a.phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-medium text-navy ring-1 ring-lavender-2"><Phone className="size-3.5" aria-hidden />Call</a>}
            </li>))}</ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="td-h">
          <div className="flex items-center justify-between gap-3"><h2 id="td-h" className="font-semibold text-ink">Today&apos;s appointments</h2><Link href="/admin/appointments/?view=today" className="text-sm text-blue-1 underline">View all</Link></div>
          {todays.length === 0 ? <p className="mt-3 text-sm text-body">No appointments today.</p> : <ul className="mt-2 divide-y divide-page text-sm">{todays.map(row)}</ul>}
        </section>
        <div className="space-y-6">
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="av-h">
            <div className="flex items-center justify-between gap-3"><h2 id="av-h" className="font-semibold text-ink">Today&apos;s doctor availability</h2>{has("schedules.manage") && <Link href="/admin/availability/" className="text-sm text-blue-1 underline">Manage</Link>}</div>
            <ul className="mt-3 space-y-2 text-sm">{availability.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-page/60 px-3 py-2.5">
                <span className="font-medium text-ink">{d.full_name}</span>
                {!d.configured ? <span className="text-[12.5px] text-[#8a5300]">Availability not set up yet</span>
                  : d.state === "available" || d.state === "full" ? <span className="text-[12.5px]"><span className="rounded-full bg-[#e6f6ec] px-2 py-0.5 font-semibold text-[#0f6b38]">Available</span> {d.hours} · {d.free} free</span>
                  : <span className="rounded-full bg-[#fdeeee] px-2 py-0.5 text-[12.5px] font-semibold text-[#a3261c]">{d.state === "holiday" ? "Hospital holiday" : d.state === "leave" ? "On leave" : "Not available"}</span>}
              </li>))}</ul>
          </section>
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="nx-h">
            <h2 id="nx-h" className="font-semibold text-ink">Next upcoming</h2>
            {next.length === 0 ? <p className="mt-3 text-sm text-body">Nothing booked yet.</p> : <ul className="mt-2 divide-y divide-page text-sm">{next.map((r) => (
              <li key={r.id}><Link href={`/admin/appointments/${r.id}/`} className="block py-2.5 hover:bg-page/50"><span className="font-medium text-ink">{r.patient_name}</span><span className="block text-[12.5px] text-body">{r.appointment_date} · {r.request_mode === "slot" ? fmt12(r.start_time!) : timeText(r as never)} · {r.doctor}</span></Link></li>))}</ul>}
          </section>
        </div>
      </div>
    </div>
  );
}
