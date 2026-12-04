import Link from "next/link";
import { statusName } from "@/lib/appointment-status";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { todayIST, addDays } from "@/lib/time";

export const metadata = { title: "Dashboard" };

const q = async <T,>(sql: string, ...p: unknown[]) => (await (await getDb()).prepare(sql).bind(...p).all<T>()).results;
const one = async <T,>(sql: string, ...p: unknown[]) => (await (await getDb()).prepare(sql).bind(...p).first<T>()) ?? null;

function Stat({ label, value, href, tone = "navy" }: { label: string; value: number | string; href?: string; tone?: "navy" | "teal" | "amber" | "red" }) {
  const c = { navy: "text-navy", teal: "text-teal-strong", amber: "text-[#b26a00]", red: "text-alert" }[tone];
  const body = <div className="rounded-xl bg-white p-5 shadow-sm transition-shadow hover:shadow-md"><p className="text-[13px] font-medium text-body">{label}</p><p className={`mt-1 text-[34px] font-bold leading-none ${c}`}>{value}</p></div>;
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function Dashboard() {
  const user = await requireStaff("dashboard.view");
  const today = todayIST();
  const has = (p: Parameters<typeof user.permissions.has>[0]) => user.permissions.has(p);
  const viewAppts = has("appointments.view_all") || has("appointments.view_own");
  const own = !has("appointments.view_all") && has("appointments.view_own");
  const scope = own ? "AND doctor_id = ?" : "";
  const sp: unknown[] = own ? [user.doctorId ?? "none"] : [];

  let appt: { today: number; upcoming: number; pending: number; confirmed: number; completed: number; cancelled: number } | null = null;
  let trend: { d: string; n: number }[] = []; let workload: { name: string; n: number }[] = []; let enquiries = 0; let recent: { reference: string; patient_name: string; status: string; appointment_date: string; id: string }[] = [];
  if (viewAppts) {
    const r = await one<Record<string, number>>(`SELECT
      SUM(appointment_date = ?) AS today,
      SUM(appointment_date >= ? AND status IN ('requested','pending_confirmation','confirmed','rescheduled','checked_in','in_consultation')) AS upcoming,
      SUM(status IN ('requested','pending_confirmation','rescheduled')) AS pending,
      SUM(status = 'confirmed' AND appointment_date >= ?) AS confirmed,
      SUM(status = 'completed' AND appointment_date = ?) AS completed,
      SUM(status = 'cancelled' AND appointment_date >= ?) AS cancelled FROM appointments WHERE 1=1 ${scope}`, today, today, today, today, today, ...sp);
    appt = { today: r?.today ?? 0, upcoming: r?.upcoming ?? 0, pending: r?.pending ?? 0, confirmed: r?.confirmed ?? 0, completed: r?.completed ?? 0, cancelled: r?.cancelled ?? 0 };
    trend = await q<{ d: string; n: number }>(`SELECT substr(created_at,1,10) AS d, COUNT(*) AS n FROM appointments WHERE created_at >= ? ${scope} GROUP BY d ORDER BY d`, addDays(today, -13), ...sp);
    workload = await q<{ name: string; n: number }>(`SELECT d.full_name AS name, COUNT(*) AS n FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.appointment_date BETWEEN ? AND ? AND a.status IN ('requested','pending_confirmation','confirmed','rescheduled','checked_in','in_consultation') ${scope.replace("doctor_id", "a.doctor_id")} GROUP BY d.id ORDER BY n DESC`, today, addDays(today, 7), ...sp);
    recent = await q(`SELECT id, reference, patient_name, status, appointment_date FROM appointments WHERE 1=1 ${scope} ORDER BY created_at DESC LIMIT 8`, ...sp);
  }
  if (has("enquiries.manage")) enquiries = (await one<{ n: number }>("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'"))?.n ?? 0;
  const content = has("content.manage") ? await one<{ drafts: number; review: number }>("SELECT (SELECT COUNT(*) FROM treatments WHERE status IN ('draft','in_review')) + (SELECT COUNT(*) FROM articles WHERE status IN ('draft','in_review')) AS drafts, (SELECT COUNT(*) FROM testimonials WHERE status = 'submitted') AS review") : null;
  const activity = has("audit.view") ? await q<{ created_at: string; actor_label: string; action: string; summary: string }>("SELECT created_at, actor_label, action, summary FROM audit_logs ORDER BY created_at DESC LIMIT 8") : [];
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const max = Math.max(1, ...trend.map((t) => t.n));

  return (
    <div className="space-y-8">
      <div><h1 className="text-[26px] font-semibold text-navy">Welcome, {user.name.split(" ")[0]}</h1><p className="text-sm text-body">Today is {today} (IST). All figures are live from the database.</p></div>
      {appt && (
        <section aria-label="Appointments"><div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-7">
          <Stat label="Today's appointments" value={appt.today} href="/admin/appointments/?view=today" />
          <Stat label="Upcoming" value={appt.upcoming} href="/admin/appointments/?view=upcoming" />
          <Stat label="Pending requests" value={appt.pending} tone="amber" href="/admin/appointments/?view=pending" />
          <Stat label="Confirmed (upcoming)" value={appt.confirmed} tone="teal" href="/admin/appointments/?status=confirmed" />
          <Stat label="Completed today" value={appt.completed} tone="teal" />
          <Stat label="Cancelled (upcoming)" value={appt.cancelled} tone="red" />
          {has("enquiries.manage") && <Stat label="New enquiries" value={enquiries} tone="amber" href="/admin/r/enquiries/?status=new" />}
        </div></section>
      )}
      {content && <section aria-label="Content" className="grid gap-4 md:grid-cols-3"><Stat label="Draft / in-review pages & articles" value={content.drafts} href="/admin/r/treatments/" /><Stat label="Testimonials awaiting review" value={content.review} href="/admin/r/testimonials/" /></section>}
      {appt && (
        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-xl bg-white p-5 shadow-sm xl:col-span-2" aria-labelledby="trend-h">
            <h2 id="trend-h" className="font-semibold text-ink">New requests, last 14 days</h2>
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label={`Bar chart of new appointment requests per day; peak ${max}`}>
              {days.map((d) => { const n = trend.find((t) => t.d === d)?.n ?? 0; return <div key={d} className="group flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-body">{n || ""}</span><div className="w-full rounded-t bg-blue-2" style={{ height: `${(n / max) * 100}%`, minHeight: n ? 4 : 2, opacity: n ? 1 : 0.25 }} /><span className="text-[9px] text-muted">{d.slice(8)}</span></div>; })}
            </div>
          </section>
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="wl-h">
            <h2 id="wl-h" className="font-semibold text-ink">Doctor workload (next 7 days)</h2>
            {workload.length === 0 ? <p className="mt-4 text-sm text-body">No active appointments.</p> : <ul className="mt-4 space-y-3">{workload.map((w) => <li key={w.name}><div className="flex justify-between text-sm"><span>{w.name}</span><strong>{w.n}</strong></div><div className="mt-1 h-2 rounded bg-page"><div className="h-2 rounded bg-teal" style={{ width: `${(w.n / workload[0]!.n) * 100}%` }} /></div></li>)}</ul>}
          </section>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        {viewAppts && (
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="rc-h"><h2 id="rc-h" className="font-semibold text-ink">Latest requests</h2>
            {recent.length === 0 ? <p className="mt-3 text-sm text-body">No appointments yet.</p> : <table className="mt-3 w-full text-sm"><tbody>{recent.map((r) => <tr key={r.id} className="border-b border-page last:border-0"><td className="py-2"><Link href={`/admin/appointments/${r.id}/`} className="font-mono text-blue-1">{r.reference}</Link></td><td>{r.patient_name}</td><td className="text-body">{r.appointment_date}</td><td className="text-right">{statusName(r.status)}</td></tr>)}</tbody></table>}
          </section>
        )}
        {activity.length > 0 && (
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="ac-h"><h2 id="ac-h" className="font-semibold text-ink">Recent activity</h2>
            <ul className="mt-3 space-y-2 text-sm">{activity.map((a, i) => <li key={i} className="flex justify-between gap-3 border-b border-page pb-2 last:border-0"><span><strong>{a.actor_label}</strong> · {a.action}<span className="block text-body">{a.summary}</span></span><time className="shrink-0 text-[12px] text-muted">{a.created_at.slice(5, 16).replace("T", " ")}</time></li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
