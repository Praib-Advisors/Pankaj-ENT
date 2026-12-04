import { guardPublic, json } from "@/lib/server/api";
import { resetSchema } from "@/lib/validation";
import { resetPassword } from "@/lib/server/accounts";
import { accountError } from "@/lib/server/portal-api";
import { clearPatientCookie } from "@/lib/server/patient-session";
import { audit } from "@/lib/server/audit";

// POST /api/portal/auth/reset — single-use link; every existing session is signed out.
export async function POST(req: Request) {
  const g = await guardPublic(req, resetSchema, { bucket: "reset", limit: 15, windowSec: 900 });
  if (!g.ok) return g.res;
  try {
    const a = await resetPassword(g.ctx.db, g.data.token, g.data.password);
    await clearPatientCookie();
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.password_reset", entityType: "patient_account", entityId: a.id, ipHash: g.ctx.ipHash });
    return json({ ok: true, method: a.email ? "email" : "mobile" });
  } catch (e) { return accountError(e); }
}
