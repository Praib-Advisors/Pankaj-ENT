import { guardPublic, json } from "@/lib/server/api";
import { linkTokenSchema } from "@/lib/validation";
import { verifyEmail } from "@/lib/server/accounts";
import { accountError } from "@/lib/server/portal-api";
import { loadSettings } from "@/lib/server/settings";
import { brand, sendEmail } from "@/lib/server/email";
import { welcomeEmail } from "@/lib/server/email-templates";
import { audit } from "@/lib/server/audit";

// POST /api/portal/auth/verify-email — used by the button on the verification page (a mail scanner opening the link does nothing).
export async function POST(req: Request) {
  const g = await guardPublic(req, linkTokenSchema, { bucket: "verify-email", limit: 15, windowSec: 900 });
  if (!g.ok) return g.res;
  try {
    const a = await verifyEmail(g.ctx.db, g.data.token);
    await audit(g.ctx.db, { actorLabel: "patient", action: "portal.email_verified", entityType: "patient_account", entityId: a.id, ipHash: g.ctx.ipHash });
    const s = await loadSettings(g.ctx.db); const lang = g.data.locale; const b = brand(g.ctx.env, s, lang);
    await sendEmail(g.ctx.db, g.ctx.env, s.flags, a.email!, welcomeEmail(b, lang, a.full_name, `${b.base}${lang === "hi" ? "/hi" : ""}/portal/`), { idempotencyKey: `welcome-${a.id}`, entityType: "patient_account", entityId: a.id });
    return json({ ok: true });
  } catch (e) { return accountError(e); }
}
