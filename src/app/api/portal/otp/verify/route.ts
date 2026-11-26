import { cookies } from "next/headers";
import { guardPublic, json, fail } from "@/lib/server/api";
import { otpVerifySchema } from "@/lib/validation";
import { verifyOtp, PORTAL_COOKIE, PORTAL_SESSION_MAX_AGE } from "@/lib/server/patient-auth";
import { sessionSecret } from "@/lib/server/context";
import { audit } from "@/lib/server/audit";
import { clientIp } from "@/lib/server/context";

export async function POST(req: Request) {
  const g = await guardPublic(req, otpVerifySchema, { bucket: "otp-verify", limit: 20, windowSec: 900 });
  if (!g.ok) return g.res;
  const r = await verifyOtp(g.ctx.db, g.data.phone, g.data.code, await sessionSecret(), clientIp(req.headers));
  if (!r.ok) return fail(401, "invalid_code", "The code is incorrect or has expired.");
  (await cookies()).set(PORTAL_COOKIE, r.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: PORTAL_SESSION_MAX_AGE });
  await audit(g.ctx.db, { actorLabel: "patient", action: "portal.login", summary: "Portal sign-in", ipHash: g.ctx.ipHash });
  return json({ ok: true });
}
