import { guardPublic, fail } from "@/lib/server/api";
import { registerSchema } from "@/lib/validation";
import { createSession, registerAccount } from "@/lib/server/accounts";
import { setPatientCookie } from "@/lib/server/patient-session";
import { accountError, accountJson, identifierOf, sendVerification } from "@/lib/server/portal-api";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";

// POST /api/portal/auth/register — name + mobile OR email + password. Signs the new patient in.
export async function POST(req: Request) {
  const g = await guardPublic(req, registerSchema, { bucket: "register", limit: 8, windowSec: 3600, turnstile: true });
  if (!g.ok) return g.res;
  const d = g.data;
  const id = identifierOf(d.method, d.identifier);
  if (!id.phone && !id.email) return fail(422, "validation_failed", "Please check the highlighted fields", { issues: [{ path: "identifier", message: d.method === "mobile" ? "Enter a valid 10-digit Indian mobile number" : "Enter a valid email address" }] });
  const s = await loadSettings(g.ctx.db);
  try {
    const account = await registerAccount(g.ctx.db, { fullName: d.fullName, ...id, password: d.password, language: d.locale, consentVersion: s.privacyNoticeVersion });
    await setPatientCookie(await createSession(g.ctx.db, account, { remember: d.remember, ipHash: g.ctx.ipHash, userAgent: g.ctx.userAgent }), Boolean(d.remember));
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.registered", entityType: "patient_account", entityId: account.id, summary: d.method, ipHash: g.ctx.ipHash });
    const emailDelivery = account.email ? await sendVerification(g.ctx, account, account.email, d.locale) : null;
    return accountJson(account, { emailDelivery }, 201);
  } catch (e) { return accountError(e); }
}
