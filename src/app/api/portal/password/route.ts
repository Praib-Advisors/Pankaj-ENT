import { json, fail } from "@/lib/server/api";
import { passwordChangeSchema } from "@/lib/validation";
import { changePassword } from "@/lib/server/accounts";
import { accountError, guardPatient } from "@/lib/server/portal-api";
import { rateLimit } from "@/lib/server/rate-limit";
import { audit } from "@/lib/server/audit";

// POST /api/portal/password — needs the current password; other devices are signed out.
export async function POST(req: Request) {
  const g = await guardPatient(req, passwordChangeSchema, { bucket: "pw-change", limit: 10, windowSec: 900 });
  if (!g.ok) return g.res;
  if (!(await rateLimit(g.ctx.db, `pw-acc:${g.me.account.id}`, 8, 900))) return fail(429, "rate_limited", "Too many attempts. Please wait and try again.");
  try {
    await changePassword(g.ctx.db, g.me.account.id, g.data.current, g.data.password, g.me.sessionId);
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.password_changed", entityType: "patient_account", entityId: g.me.account.id, ipHash: g.ctx.ipHash });
    return json({ ok: true });
  } catch (e) { return accountError(e); }
}
