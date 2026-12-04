import { guardPublic, json, fail } from "@/lib/server/api";
import { otpVerifySchema } from "@/lib/validation";
import { verifyOtp } from "@/lib/server/patient-auth";
import { setPatientCookie } from "@/lib/server/patient-session";
import { clientIp, sessionSecret } from "@/lib/server/context";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";

// POST /api/portal/otp/verify — only while SMS sign-in is enabled.
export async function POST(req: Request) {
  const g = await guardPublic(req, otpVerifySchema, { bucket: "otp-verify", limit: 20, windowSec: 900 });
  if (!g.ok) return g.res;
  if (!(await loadSettings(g.ctx.db)).flags.patient_sms_otp) return fail(503, "unavailable", "Sign-in by SMS code is not enabled.");
  const r = await verifyOtp(g.ctx.db, g.data.phone, g.data.code, await sessionSecret(), clientIp(req.headers));
  if (!r.ok) return fail(401, "invalid_code", "The code is incorrect or has expired.");
  await setPatientCookie(r.token, false);
  await audit(g.ctx.db, { actorLabel: "patient", action: "portal.login", summary: "SMS code", ipHash: g.ctx.ipHash });
  return json({ ok: true });
}
