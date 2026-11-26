import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ROLES, PERMISSIONS } from "@/lib/rbac";
import { findMany } from "@/lib/server/mongo";
import { ActionForm } from "@/components/admin/resource-form";
import { createUserAction, updateUserAction } from "../actions";

export const metadata = { title: "Staff & roles" };

export default async function Users() {
  const me = await requireStaff("users.manage");
  const db = await getDb();
  const accounts = await findMany<{ id: string; email: string; name: string; status: string; last_login_at: string | null; doctor_id: string | null; roles: string[] }>(db, "users", {}, { sort: { created_at: 1 }, fields: ["id", "email", "name", "status", "last_login_at", "doctor_id", "roles"] });
  const users = accounts.map((a) => ({ ...a, role: a.roles?.[0] ?? null }));
  const doctors = await findMany<{ id: string; full_name: string }>(db, "doctors", {}, { sort: { full_name: 1 }, fields: ["id", "full_name"] });
  const roleOptions = Object.entries(ROLES);
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div><h1 className="text-[26px] font-semibold text-navy">Staff & roles</h1><p className="mt-1 text-sm text-body">Named accounts only — no shared logins. New accounts must change their temporary password at first sign-in.</p></div>
      <section className="space-y-4" aria-label="Staff accounts">
        {users.map((u) => (
          <ActionForm key={u.id} action={updateUserAction.bind(null, u.id)} className="rounded-xl bg-white p-5 shadow-sm" submit="Save">
            <div className="grid items-end gap-3 md:grid-cols-[1.4fr_1fr_auto_1.2fr]">
              <div><p className="font-semibold">{u.name} {u.id === me.id && <span className="text-xs text-teal-strong">(you)</span>}</p><p className="text-sm text-body">{u.email}</p><p className="text-[12px] text-muted">Last sign-in: {u.last_login_at?.slice(0, 16).replace("T", " ") ?? "never"}</p></div>
              <div><label className="label" htmlFor={`r-${u.id}`}>Role</label><select id={`r-${u.id}`} name="role" defaultValue={u.role ?? ""} className="field !h-10">{roleOptions.map(([k, r]) => <option key={k} value={k}>{r.name}</option>)}</select></div>
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={u.status === "active"} className="size-4 accent-[#192273]" />Active</label>
              <div><label className="label" htmlFor={`p-${u.id}`}>Reset password (optional)</label><input id={`p-${u.id}`} name="password" type="password" autoComplete="new-password" className="field !h-10" placeholder="New temporary password" /></div>
            </div>
          </ActionForm>
        ))}
      </section>
      <section aria-labelledby="new-h"><h2 id="new-h" className="mb-3 text-lg font-semibold">Add staff account</h2>
        <ActionForm action={createUserAction} resetOnSuccess submit="Create account" className="rounded-xl bg-white p-6 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="label" htmlFor="nm">Full name</label><input id="nm" name="name" required className="field" /></div>
            <div><label className="label" htmlFor="em">Email</label><input id="em" name="email" type="email" required className="field" /></div>
            <div><label className="label" htmlFor="rl">Role</label><select id="rl" name="role" required className="field">{roleOptions.map(([k, r]) => <option key={k} value={k}>{r.name}</option>)}</select></div>
            <div><label className="label" htmlFor="dc">Linked doctor (required for Doctor role)</label><select id="dc" name="doctor_id" className="field"><option value="">—</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>
            <div className="md:col-span-2"><label className="label" htmlFor="pw">Temporary password (min 12 chars, upper/lower/number)</label><input id="pw" name="password" type="password" autoComplete="new-password" required className="field" /></div>
          </div>
        </ActionForm>
      </section>
      <section aria-labelledby="matrix-h"><h2 id="matrix-h" className="mb-3 text-lg font-semibold">Role permissions</h2>
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm"><table className="w-full min-w-[720px] text-left text-[13px]"><thead className="border-b border-lavender bg-page/60"><tr><th className="p-3">Permission</th>{roleOptions.map(([k, r]) => <th key={k} className="p-2 text-center">{r.name}</th>)}</tr></thead>
          <tbody>{(Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]).map((p) => <tr key={p} className="border-b border-page last:border-0"><td className="p-2.5"><code className="text-[12px]">{p}</code><span className="block text-muted">{PERMISSIONS[p]}</span></td>{roleOptions.map(([k, r]) => <td key={k} className="text-center">{r.permissions.includes(p) ? <span aria-label="Allowed" className="text-teal-strong">●</span> : <span aria-label="Not allowed" className="text-muted">–</span>}</td>)}</tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
