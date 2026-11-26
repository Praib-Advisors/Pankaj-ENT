import { requireStaffAllowReset } from "@/lib/server/auth";
import { ActionForm } from "@/components/admin/resource-form";
import { changePasswordAction } from "../actions";

export const metadata = { title: "My account" };

export default async function Account() {
  const user = await requireStaffAllowReset();
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-[26px] font-semibold text-navy">My account</h1>
      {user.mustChangePassword && <p role="alert" className="rounded-lg bg-[#fff8ea] p-3 text-sm text-[#6b4a00]">You must set a new password before using the admin area.</p>}
      <div className="rounded-xl bg-white p-6 shadow-sm"><p className="font-semibold">{user.name}</p><p className="text-sm text-body">{user.email} · {user.roles.join(", ").replace(/_/g, " ")}</p></div>
      <ActionForm action={changePasswordAction} resetOnSuccess submit="Change password" className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold">Change password</h2>
        <div className="space-y-3">
          <div><label className="label" htmlFor="cur">Current password</label><input id="cur" name="current" type="password" autoComplete="current-password" required className="field" /></div>
          <div><label className="label" htmlFor="nx">New password (min 12 chars, upper/lower/number)</label><input id="nx" name="next" type="password" autoComplete="new-password" required className="field" /></div>
          <div><label className="label" htmlFor="ag">Repeat new password</label><input id="ag" name="again" type="password" autoComplete="new-password" required className="field" /></div>
        </div>
      </ActionForm>
    </div>
  );
}
