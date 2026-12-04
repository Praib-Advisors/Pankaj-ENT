import { fail, json } from "@/lib/server/api";
import { emptySchema } from "@/lib/validation";
import { guardPatient, sendVerification } from "@/lib/server/portal-api";

// POST /api/portal/auth/resend-verification
export async function POST(req: Request) {
  const g = await guardPatient(req, emptySchema, { bucket: "resend-verify", limit: 4, windowSec: 3600 });
  if (!g.ok) return g.res;
  const a = g.me.account;
  const email = a.pending_email ?? (a.email_verified_at ? null : a.email);
  if (!email) return fail(409, "nothing_to_verify", "There is no email waiting to be verified.");
  return json({ delivery: await sendVerification(g.ctx, a, email, g.data.locale) });
}
