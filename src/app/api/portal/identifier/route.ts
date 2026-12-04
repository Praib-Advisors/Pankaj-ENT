import { fail } from "@/lib/server/api";
import { identifierSchema } from "@/lib/validation";
import { requestIdentifierChange } from "@/lib/server/accounts";
import { accountError, accountJson, guardPatient, sendVerification } from "@/lib/server/portal-api";
import { rateLimit } from "@/lib/server/rate-limit";
import { audit } from "@/lib/server/audit";

// POST /api/portal/identifier — add or change email / mobile. Needs the password again; the new value stays PENDING until
// ownership is proven (email link, or the hospital verifying the mobile).
export async function POST(req: Request) {
  const g = await guardPatient(req, identifierSchema, { bucket: "identifier", limit: 8, windowSec: 3600 });
  if (!g.ok) return g.res;
  if (!(await rateLimit(g.ctx.db, `pw-acc:${g.me.account.id}`, 8, 900))) return fail(429, "rate_limited", "Too many attempts. Please wait and try again.");
  const d = g.data;
  try {
    const a = await requestIdentifierChange(g.ctx.db, g.me.account.id, d.password, d.kind === "email" ? { email: d.value } : { phone: d.value });
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.identifier_change_requested", entityType: "patient_account", entityId: a.id, summary: d.kind, ipHash: g.ctx.ipHash });
    const emailDelivery = d.kind === "email" && a.pending_email ? await sendVerification(g.ctx, a, a.pending_email, d.locale) : null;
    return accountJson(a, { emailDelivery });
  } catch (e) { return accountError(e); }
}
