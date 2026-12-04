import { profileSchema } from "@/lib/validation";
import { getAccount, updateProfile } from "@/lib/server/accounts";
import { accountError, accountJson, guardPatient } from "@/lib/server/portal-api";

export async function POST(req: Request) {
  const g = await guardPatient(req, profileSchema, { bucket: "profile", limit: 20, windowSec: 900 });
  if (!g.ok) return g.res;
  const d = g.data;
  try {
    await updateProfile(g.ctx.db, g.me.account.id, { ...d, age: d.age === "" ? null : d.age, gender: d.gender || null });
    return accountJson((await getAccount(g.ctx.db, g.me.account.id))!);
  } catch (e) { return accountError(e); }
}
