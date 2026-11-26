import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { resourceByKey, listRows } from "@/lib/server/admin-resources";
import { Plus } from "lucide-react";

type P = { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string; status?: string; page?: string; saved?: string; deleted?: string }> };

export async function generateMetadata({ params }: P) { const r = resourceByKey((await params).resource); return { title: r?.title ?? "Admin" }; }

const clip = (v: unknown, n = 70) => { const s = v === null || v === undefined ? "—" : String(v); return s.length > n ? `${s.slice(0, n)}…` : s; };

export default async function ResourceList({ params, searchParams }: P) {
  const res = resourceByKey((await params).resource);
  if (!res) notFound();
  const user = await requireStaff(res.perm);
  const sp = await searchParams; const db = await getDb();
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, size } = await listRows(db, res, { q: sp.q, status: sp.status, page });
  const cols = res.fields.filter((f) => f.list);
  const statusField = res.fields.find((f) => f.name === res.statusField);
  // Link the descriptive column (name/title/question), not a category or foreign-key column.
  const linkCol = (cols.find((c) => c.type === "text" && c.name !== "slug") ?? cols[0])?.name;
  void user;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-semibold text-navy">{res.title}</h1>{res.canCreate && <Link href={`/admin/r/${res.key}/new/`} className="btn-pill primary !h-10"><Plus className="size-4" aria-hidden />New {res.singular}</Link>}</div>
      {res.help && <p className="mt-2 max-w-3xl text-sm text-body">{res.help}</p>}
      {sp.saved && <p role="status" className="mt-4 rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Saved.</p>}
      {sp.deleted && <p role="status" className="mt-4 rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Deleted.</p>}
      <form className="mt-5 flex flex-wrap gap-3 rounded-xl bg-white p-4 shadow-sm" role="search">
        {res.searchFields.length > 0 && <div className="min-w-56 flex-1"><label className="label" htmlFor="q">Search</label><input id="q" name="q" defaultValue={sp.q} className="field !h-10" /></div>}
        {statusField && <div><label className="label" htmlFor="st">Status</label><select id="st" name="status" defaultValue={sp.status ?? ""} className="field !h-10"><option value="">All</option>{statusField.options!.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}</select></div>}
        <div className="flex items-end gap-2"><button className="btn-pill primary !h-10">Filter</button><Link href={`/admin/r/${res.key}/`} className="text-sm text-blue-1 underline">Reset</Link></div>
      </form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-lavender bg-page/60 text-[12px] uppercase tracking-wide text-body"><tr>{cols.map((c) => <th key={c.name} className="p-3">{c.label.replace(/ \(.*\)/, "")}</th>)}<th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={String(r.id)} className="border-b border-page last:border-0 hover:bg-page/40">
              {cols.map((c) => <td key={c.name} className="p-3">{c.name === linkCol ? <Link href={`/admin/r/${res.key}/${r.id}/`} className="font-medium text-blue-1">{clip(r[c.name])}</Link> : c.type === "checkbox" ? (r[c.name] ? "Yes" : "No") : c.name === res.statusField ? <span className="rounded-full bg-lavender px-2.5 py-1 text-[12px] font-semibold capitalize text-navy">{String(r[c.name]).replace(/_/g, " ")}</span> : clip(r[c.name])}</td>)}
              <td className="p-3 text-right"><Link href={`/admin/r/${res.key}/${r.id}/`} className="text-blue-1 underline">Edit</Link></td>
            </tr>))}
            {rows.length === 0 && <tr><td colSpan={cols.length + 1} className="p-8 text-center text-body">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-between text-sm text-body"><span>{total} record{total === 1 ? "" : "s"}</span>
        <span className="flex gap-3">{page > 1 && <Link href={`?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(page - 1) })}`} className="text-blue-1 underline">Previous</Link>}{page * size < total && <Link href={`?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(page + 1) })}`} className="text-blue-1 underline">Next</Link>}</span></div>
    </div>
  );
}
