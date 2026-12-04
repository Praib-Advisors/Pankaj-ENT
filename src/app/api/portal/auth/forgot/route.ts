import { guardPublic, json, fail } from "@/lib/server/api";
import { forgotSchema } from "@/lib/validation";
import { createAuthToken, findAccount, TOKEN_MINUTES } from "@/lib/server/accounts";
import { identifierOf } from "@/lib/server/portal-api";
import { loadSettings } from "@/lib/server/settings";
import { brand, emailAvailable, sendEmail } from "@/lib/server/email";
import { resetPasswordEmail } from "@/lib/server/email-templates";
import { rateLimit } from "@/lib/server/rate-limit";
import { sha256Hex } from "@/lib/server/crypto";
import { audit } from "@/lib/server/audit";

// POST /api/portal/auth/forgot — emails a reset link. The answer never reveals whether an account exists.
// Mobile-only recovery is done with the hospital (SMS is not enabled).
export async function POST(req: Request) {
  const g = await guardPublic(req, forgotSchema, { bucket: "forgot", limit: 10, windowSec: 3600, turnstile: true });
  if (!g.ok) return g.res;
  const d = g.data;
  const s = await loadSettings(g.ctx.db);
  const help = `Please call or visit the hospital (${s.hospital.phoneDisplay}); the reception will verify you and give you a secure link.`;
  if (d.method === "mobile") return json({ delivery: "hospital", message: help });
  if (!emailAvailable(g.ctx.env, s.flags)) return json({ delivery: "hospital", message: `Password reset by email is not available yet. ${help}` });
  const { email } = identifierOf("email", d.identifier);
  if (!email) return fail(422, "validation_failed", "Please check the highlighted fields", { issues: [{ path: "identifier", message: "Enter a valid email address" }] });
  const allowed = await rateLimit(g.ctx.db, `forgot-id:${await sha256Hex(email)}`, 3, 3600);
  const account = allowed ? await findAccount(g.ctx.db, { email }) : null;
  if (account && account.status === "active") {
    const token = await createAuthToken(g.ctx.db, account.id, "reset_password", { email, minutes: TOKEN_MINUTES.reset_password });
    const b = brand(g.ctx.env, s, d.locale);
    await sendEmail(g.ctx.db, g.ctx.env, s.flags, email, resetPasswordEmail(b, d.locale, account.full_name, `${b.base}${d.locale === "hi" ? "/hi" : ""}/portal/reset-password/?t=${token}`), { entityType: "patient_account", entityId: account.id });
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.reset_requested", entityType: "patient_account", entityId: account.id, ipHash: g.ctx.ipHash });
  }
  return json({ delivery: "email", message: "If an account uses this email, a password reset link has been sent to it. The link works for 60 minutes." });
}
