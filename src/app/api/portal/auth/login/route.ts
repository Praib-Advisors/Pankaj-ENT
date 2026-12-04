import { guardPublic, fail } from "@/lib/server/api";
import { loginSchema } from "@/lib/validation";
import { authenticate, claimVerifiedAppointments, createSession } from "@/lib/server/accounts";
import { setPatientCookie } from "@/lib/server/patient-session";
import { accountJson, identifierOf } from "@/lib/server/portal-api";
import { rateLimit } from "@/lib/server/rate-limit";
import { sha256Hex } from "@/lib/server/crypto";
import { audit } from "@/lib/server/audit";

// POST /api/portal/auth/login — mobile or email + password. One generic answer for every failure (no account enumeration);
// attempts are limited per network address AND per identifier, whether or not an account exists.
export async function POST(req: Request) {
  const g = await guardPublic(req, loginSchema, { bucket: "login-p", limit: 30, windowSec: 900 });
  if (!g.ok) return g.res;
  const d = g.data;
  const id = identifierOf(d.method, d.identifier);
  const key = id.phone ?? id.email ?? d.identifier.toLowerCase();
  if (!(await rateLimit(g.ctx.db, `login-id:${await sha256Hex(key)}`, 8, 900))) return fail(429, "rate_limited", "Too many attempts. Please wait 15 minutes and try again, or reset your password.");
  const account = id.phone || id.email ? await authenticate(g.ctx.db, id, d.password) : null;
  if (!account) {
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.login_failed", summary: d.method, ipHash: g.ctx.ipHash });
    return fail(401, "invalid_credentials", "The details you entered do not match an account.");
  }
  await claimVerifiedAppointments(g.ctx.db, account.id);
  await setPatientCookie(await createSession(g.ctx.db, account, { remember: d.remember, ipHash: g.ctx.ipHash, userAgent: g.ctx.userAgent }), Boolean(d.remember));
  await audit(g.ctx.db, { actorLabel: "patient", action: "portal.login", entityType: "patient_account", entityId: account.id, summary: d.method, ipHash: g.ctx.ipHash });
  return accountJson(account);
}
