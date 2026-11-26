import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";

export const metadata = { title: "Patients" };
type SP = Promise<{ q?: string; id?: string }>;

// Basic patient index only: identity/contact + appointment history. No clinical records are stored or shown.
export default async function Patients({ searchParams }: { searchParams: SP }) {
  const user = await requireStaff("patients.view");
  const { q, id } = await searchParams; const db = await getDb();
  if (id) {
    const p = await db.prepare("SELECT id, full_name, phone, email, preferred_language, created_at FROM patients WHERE id = ?").bind(id).first<{ id: string; full_name: string; phone: string; email: string | null; preferred_language: string; created_at: string }>();
    if (p) await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "patient.viewed", entityType: "patients", entityId: p.id, summary: p.full_name });
    const appts = p ? (await db.prepare("SELECT a.id, a.reference, a.appointment_date, a.status, d.full_name AS doctor FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.patient_id = ? ORDER BY a.appointment_date DESC").bind(id).all<{ id: string; reference: string; appointment_date: string; status: string; doctor: string }>()).results : [];
    return (
      <div className="mx-auto max-w-3xl space-y-5"><Link href="/admin/patients/" className="text-sm text-blue-1 underline">← Patients</Link>
        {!p ? <p>Not found.</p> : <>
          <section className="rounded-xl bg-white p-6 shadow-sm"><h1 className="text-[24px] font-semibold text-navy">{p.full_name}</h1><dl className="mt-3 grid grid-cols-[120px_1fr] gap-y-1 text-sm"><dt className="text-body">Mobile</dt><dd className="font-mono">{p.phone}</dd><dt className="text-body">Email</dt><dd>{p.email ?? "—"}</dd><dt className="text-body">Language</dt><dd>{p.preferred_language}</dd><dt className="text-body">First seen</dt><dd>{p.created_at.slice(0, 10)}</dd></dl></section>
          <section className="rounded-xl bg-white p-6 shadow-sm"><h2 className="font-semibold">Appointment history</h2><ul className="mt-3 divide-y divide-page text-sm">{appts.map((a) => <li key={a.id} className="flex justify-between py-2"><Link href={`/admin/appointments/${a.id}/`} className="font-mono text-blue-1">{a.reference}</Link><span>{a.appointment_date} · {a.doctor}</span><span className="capitalize">{a.status.replace(/_/g, " ")}</span></li>)}</ul></section>
        </>}
      </div>
    );
  }
  const rows = (await db.prepare(`SELECT p.id, p.full_name, p.phone, p.created_at, (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = p.id) AS visits FROM patients p ${q ? "WHERE p.full_name LIKE ? OR p.phone LIKE ?" : ""} ORDER BY p.created_at DESC LIMIT 100`).bind(...(q ? [`%${q}%`, `%${q}%`] : [])).all<{ id: string; full_name: string; phone: string; created_at: string; visits: number }>()).results;
  return (
    <div><h1 className="text-[26px] font-semibold text-navy">Patients</h1><p className="mt-1 text-sm text-body">Basic contact index created from appointment requests. No clinical records are held here.</p>
      <form className="mt-5 flex gap-3 rounded-xl bg-white p-4 shadow-sm" role="search"><div className="flex-1"><label className="label" htmlFor="q">Search name or mobile</label><input id="q" name="q" defaultValue={q} className="field !h-10" /></div><button className="btn-pill primary mt-6 !h-10">Search</button></form>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b border-lavender bg-page/60 text-[12px] uppercase text-body"><tr><th className="p-3">Name</th><th>Mobile</th><th>Visits</th><th>First seen</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-page last:border-0"><td className="p-3"><Link href={`?id=${r.id}`} className="font-medium text-blue-1">{r.full_name}</Link></td><td className="font-mono">{r.phone}</td><td>{r.visits}</td><td>{r.created_at.slice(0, 10)}</td></tr>)}{rows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-body">No patients.</td></tr>}</tbody></table></div></div>
  );
}
