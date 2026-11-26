import { guardPublic, json, fail } from "@/lib/server/api";
import { otpRequestSchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { requestOtp } from "@/lib/server/patient-auth";
import { sessionSecret } from "@/lib/server/context";

export async function POST(req: Request) {
  const g = await guardPublic(req, otpRequestSchema, { bucket: "otp-req", limit: 12, windowSec: 3600 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  const r = await requestOtp(g.ctx.db, g.ctx.env, s.flags, g.data.phone, await sessionSecret(), g.ctx.ipHash);
  if (!r.ok) return fail(r.code === "rate_limited" ? 429 : 503, r.code, r.message);
  return json({ ok: true, message: "If this number has appointments with us, a 6-digit code has been sent by SMS.", ...(r.devCode ? { devCode: r.devCode, devNote: "Development only" } : {}) });
}
