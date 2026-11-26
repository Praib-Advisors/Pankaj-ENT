import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import Link from "next/link";

export const metadata = { title: "Notification logs" };
type SP = Promise<{ status?: string }>;

export default async function NotificationLogs({ searchParams }: { searchParams: SP }) {
  await requireStaff("notifications.manage");
  const { status } = await searchParams; const db = await getDb();
  const rows = (await db.prepare(`SELECT created_at, template_key, channel, recipient_masked, status, error FROM notification_logs ${status ? "WHERE status = ?" : ""} ORDER BY created_at DESC LIMIT 200`).bind(...(status ? [status] : [])).all<{ created_at: string; template_key: string; channel: string; recipient_masked: string; status: string; error: string | null }>()).results;
  const counts = (await db.prepare("SELECT status, COUNT(*) AS n FROM notification_logs GROUP BY status").all<{ status: string; n: number }>()).results;
  const tone = (s: string) => (s === "sent" || s === "delivered" || s === "read" ? "bg-teal/15 text-teal-strong" : s === "failed" ? "bg-[#fff1f1] text-alert" : "bg-lavender text-navy");
  return (
    <div><h1 className="text-[26px] font-semibold text-navy">Notification logs</h1>
      <p className="mt-1 max-w-3xl text-sm text-body">Every send attempt is recorded with its truthful outcome. <strong>not configured</strong> and <strong>disabled</strong> mean nothing was sent (provider credentials, approved template or feature flag missing). Recipients are masked.</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm"><Link href="?" className="rounded-full bg-white px-3 py-1 shadow-sm">All</Link>{counts.map((c) => <Link key={c.status} href={`?status=${c.status}`} className={`rounded-full px-3 py-1 ${tone(c.status)}`}>{c.status.replace(/_/g, " ")} · {c.n}</Link>)}</div>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-lavender bg-page/60 text-[12px] uppercase text-body"><tr><th className="p-3">Time (UTC)</th><th>Template</th><th>Channel</th><th>To</th><th>Outcome</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-page align-top last:border-0"><td className="p-3 font-mono text-[12px]">{r.created_at.slice(0, 19).replace("T", " ")}</td><td>{r.template_key}</td><td>{r.channel}</td><td className="font-mono text-[12px]">{r.recipient_masked}</td><td><span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${tone(r.status)}`}>{r.status.replace(/_/g, " ")}</span>{r.error && <span className="block text-[12px] text-body">{r.error}</span>}</td></tr>)}{rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-body">No notifications attempted yet.</td></tr>}</tbody></table></div></div>
  );
}
