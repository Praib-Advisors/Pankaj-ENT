import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import Link from "next/link";
import { count, findMany, like } from "@/lib/server/mongo";

export const metadata = { title: "Audit log" };
type SP = Promise<{ action?: string; actor?: string; page?: string }>;

export default async function Audit({ searchParams }: { searchParams: SP }) {
  await requireStaff("audit.view");
  const sp = await searchParams; const db = await getDb();
  const page = Math.max(1, Number(sp.page) || 1); const size = 50;
  const filter: Record<string, unknown> = {};
  if (sp.action) filter.action = like(String(sp.action), "prefix");
  if (sp.actor) filter.actor_label = like(String(sp.actor));
  const total = await count(db, "audit_logs", filter);
  const rows = await findMany<{ created_at: string; actor_label: string; action: string; entity_type: string | null; summary: string; metadata_json: string | null }>(db, "audit_logs", filter, { sort: { created_at: -1 }, limit: size, skip: (page - 1) * size });
  const qs = (p: number) => new URLSearchParams({ ...(sp.action ? { action: sp.action } : {}), ...(sp.actor ? { actor: sp.actor } : {}), page: String(p) }).toString();
  return (
    <div><h1 className="text-[26px] font-semibold text-navy">Audit log</h1><p className="mt-1 text-sm text-body">Sign-ins, appointment changes, content publication, settings and sensitive data access. Credentials are never recorded.</p>
      <form className="mt-5 flex flex-wrap gap-3 rounded-xl bg-white p-4 shadow-sm" role="search"><div><label className="label" htmlFor="ac">Action starts with</label><input id="ac" name="action" defaultValue={sp.action} placeholder="e.g. auth. or appointment." className="field !h-10" /></div><div><label className="label" htmlFor="ar">Actor contains</label><input id="ar" name="actor" defaultValue={sp.actor} className="field !h-10" /></div><button className="btn-pill primary mt-6 !h-10">Filter</button></form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm"><table className="w-full min-w-[760px] text-left text-[13px]"><thead className="border-b border-lavender bg-page/60 text-[12px] uppercase text-body"><tr><th className="p-3">Time (UTC)</th><th>Actor</th><th>Action</th><th>Summary</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-page align-top last:border-0"><td className="p-3 whitespace-nowrap font-mono text-[12px]">{r.created_at.slice(0, 19).replace("T", " ")}</td><td>{r.actor_label}</td><td><code className="text-[12px]">{r.action}</code></td><td>{r.summary}{r.metadata_json && <span className="block text-[11.5px] text-muted">{r.metadata_json.slice(0, 160)}</span>}</td></tr>)}</tbody></table></div>
      <div className="mt-4 flex justify-between text-sm text-body"><span>{total} entries</span><span className="flex gap-3">{page > 1 && <Link href={`?${qs(page - 1)}`} className="text-blue-1 underline">Previous</Link>}{page * size < total && <Link href={`?${qs(page + 1)}`} className="text-blue-1 underline">Next</Link>}</span></div></div>
  );
}
