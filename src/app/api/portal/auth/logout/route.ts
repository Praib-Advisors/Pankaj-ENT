import { guardPublic, json } from "@/lib/server/api";
import { emptySchema } from "@/lib/validation";
import { revokeAllSessions, revokeSession } from "@/lib/server/accounts";
import { clearPatientCookie, currentPatient } from "@/lib/server/patient-session";

// POST /api/portal/auth/logout — ends this session, or every session with { all: true }.
export async function POST(req: Request) {
  const g = await guardPublic(req, emptySchema, { bucket: "logout", limit: 30, windowSec: 600 });
  if (!g.ok) return g.res;
  const me = await currentPatient();
  if (me) await (g.data.all ? revokeAllSessions(g.ctx.db, me.account.id) : revokeSession(g.ctx.db, me.sessionId));
  await clearPatientCookie();
  return json({ ok: true });
}
