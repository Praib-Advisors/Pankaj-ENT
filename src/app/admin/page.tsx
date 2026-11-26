import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { count, findMany, labelMap } from "@/lib/server/mongo";
import { ACTIVE_STATUSES } from "@/lib/server/booking";
import { todayIST, addDays } from "@/lib/time";

export const metadata = { title: "Dashboard" };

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
  const scope: Record<string, unknown> = own ? { doctor_id: user.doctorId ?? "none" } : {};
  const db = await getDb();

  let appt: { today: number; pending: number; confirmed: number; completed: number; cancelled: number } | null = null;
  let trend: { d: string; n: number }[] = []; let workload: { name: string; n: number }[] = []; let enquiries = 0; let recent: { reference: string; patient_name: string; status: string; appointment_date: string; id: string }[] = [];
  if (viewAppts) {
    const n = (filter: Record<string, unknown>) => count(db, "appointments", { ...scope, ...filter });
    const [todayCount, pending, confirmed, completed, cancelled] = await Promise.all([
      n({ appointment_date: today }),
      n({ status: { $in: ["requested", "pending_confirmation", "rescheduled"] } }),
      n({ status: "confirmed", appointment_date: { $gte: today } }),
      n({ status: "completed", appointment_date: today }),
      n({ status: "cancelled", appointment_date: { $gte: today } }),
    ]);
    appt = { today: todayCount, pending, confirmed, completed, cancelled };
    trend = (await db.c("appointments").aggregate<{ _id: string; n: number }>([
      { $match: { ...scope, created_at: { $gte: addDays(today, -13) } } },
      { $group: { _id: { $substrCP: ["$created_at", 0, 10] }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray()).map((r) => ({ d: r._id, n: r.n }));
    const load = await db.c("appointments").aggregate<{ _id: string; n: number }>([
      { $match: { ...scope, appointment_date: { $gte: today, $lte: addDays(today, 7) }, status: { $in: [...ACTIVE_STATUSES] } } },
      { $group: { _id: "$doctor_id", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ]).toArray();
    const names = await labelMap(db, "doctors", load.map((r) => r._id), "full_name");
    workload = load.map((r) => ({ name: names.get(r._id) ?? "", n: r.n }));
    recent = await findMany(db, "appointments", scope, { sort: { created_at: -1 }, limit: 8, fields: ["id", "reference", "patient_name", "status", "appointment_date"] });
  }
  if (has("enquiries.manage")) enquiries = await count(db, "enquiries", { status: "new" });
  let content: { drafts: number; review: number } | null = null;
  if (has("content.manage")) {
    const pendingStatus = { status: { $in: ["draft", "in_review"] } };
    const [treatments, articles, review] = await Promise.all([count(db, "treatments", pendingStatus), count(db, "articles", pendingStatus), count(db, "testimonials", { status: "submitted" })]);
    content = { drafts: treatments + articles, review };
  }
  const activity = has("audit.view") ? await findMany<{ created_at: string; actor_label: string; action: string; summary: string }>(db, "audit_logs", {}, { sort: { created_at: -1 }, limit: 8 }) : [];
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const max = Math.max(1, ...trend.map((t) => t.n));

  return (
    <div className="space-y-8">
      <div><h1 className="text-[26px] font-semibold text-navy">Welcome, {user.name.split(" ")[0]}</h1><p className="text-sm text-body">Today is {today} (IST). All figures are live from the database.</p></div>
      {appt && (
        <section aria-label="Appointments"><div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Stat label="Today's appointments" value={appt.today} href={`/admin/appointments/?from=${today}&to=${today}`} />
          <Stat label="Pending requests" value={appt.pending} tone="amber" href="/admin/appointments/?status=requested" />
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
            {recent.length === 0 ? <p className="mt-3 text-sm text-body">No appointments yet.</p> : <table className="mt-3 w-full text-sm"><tbody>{recent.map((r) => <tr key={r.id} className="border-b border-page last:border-0"><td className="py-2"><Link href={`/admin/appointments/${r.id}/`} className="font-mono text-blue-1">{r.reference}</Link></td><td>{r.patient_name}</td><td className="text-body">{r.appointment_date}</td><td className="text-right capitalize">{r.status.replace(/_/g, " ")}</td></tr>)}</tbody></table>}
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
