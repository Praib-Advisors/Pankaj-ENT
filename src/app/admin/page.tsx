import Link from "next/link";
import { statusName } from "@/lib/appointment-status";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { todayIST } from "@/lib/time";

export const metadata = { title: "Dashboard" };

const q = async <T,>(sql: string, ...p: unknown[]) => (await (await getDb()).prepare(sql).bind(...p).all<T>()).results;
const one = async <T,>(sql: string, ...p: unknown[]) => (await (await getDb()).prepare(sql).bind(...p).first<T>()) ?? null;

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return <Link href={href} className="rounded-xl bg-white p-5 shadow-sm transition-shadow hover:shadow-md"><p className="text-[13px] font-medium text-body">{label}</p><p className="mt-1 text-[34px] font-bold leading-none text-navy">{value}</p></Link>;
}

export default async function Dashboard() {
  const user = await requireStaff("dashboard.view");
  const today = todayIST();
  const has = (p: Parameters<typeof user.permissions.has>[0]) => user.permissions.has(p);
  const viewAppts = has("appointments.view_all") || has("appointments.view_own");
  const own = !has("appointments.view_all") && has("appointments.view_own");
  const scope = own ? "AND doctor_id = ?" : "";
  const sp: unknown[] = own ? [user.doctorId ?? "none"] : [];

  const counts = viewAppts ? await one<{ today: number | null; pending: number | null; upcoming: number | null }>(`SELECT
      SUM(appointment_date = ?) AS today,
      SUM(status IN ('requested','pending_confirmation','rescheduled')) AS pending,
      SUM(appointment_date >= ? AND status IN ('requested','pending_confirmation','confirmed','rescheduled','checked_in','in_consultation')) AS upcoming
      FROM appointments WHERE 1=1 ${scope}`, today, today, ...sp) : null;
  const recent = viewAppts ? await q<{ id: string; reference: string; patient_name: string; status: string; appointment_date: string }>(`SELECT id, reference, patient_name, status, appointment_date FROM appointments WHERE 1=1 ${scope} ORDER BY created_at DESC LIMIT 10`, ...sp) : [];
  const enquiries = has("enquiries.manage") ? (await one<{ n: number }>("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'"))?.n ?? 0 : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div><h1 className="text-[26px] font-semibold text-navy">Welcome, {user.name.split(" ")[0]}</h1><p className="text-sm text-body">Today is {today} (IST).</p></div>
      {viewAppts ? (
        <>
          <section aria-label="Summary" className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Today's appointments" value={counts?.today ?? 0} href="/admin/appointments/?view=today" />
            <Stat label="Pending requests" value={counts?.pending ?? 0} href="/admin/appointments/?view=pending" />
            <Stat label="Upcoming" value={counts?.upcoming ?? 0} href="/admin/appointments/?view=upcoming" />
            {enquiries !== null && <Stat label="New enquiries" value={enquiries} href="/admin/r/enquiries/?status=new" />}
          </section>
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="rc-h">
            <div className="flex items-center justify-between gap-3"><h2 id="rc-h" className="font-semibold text-ink">Latest requests</h2><Link href="/admin/appointments/" className="text-sm text-blue-1 underline">View all</Link></div>
            {recent.length === 0 ? <p className="mt-3 text-sm text-body">No appointments yet.</p> : (
              <ul className="mt-3 divide-y divide-page text-sm">{recent.map((r) => (
                <li key={r.id}><Link href={`/admin/appointments/${r.id}/`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:bg-page/50">
                  <span className="font-medium text-ink">{r.patient_name} <span className="ml-2 font-mono text-[13px] text-blue-1">{r.reference}</span></span>
                  <span className="text-body">{r.appointment_date} · {statusName(r.status)}</span>
                </Link></li>))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <p className="rounded-xl bg-white p-5 text-sm text-body shadow-sm">Use the menu to edit the website content.</p>
      )}
    </div>
  );
}
