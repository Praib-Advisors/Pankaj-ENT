// Patient portal authentication via mobile OTP. OTP delivery uses the approved SMS provider ONLY.
// Nothing is simulated: when the provider/template is not configured the request fails with a clear "unavailable" state.
// In APP_ENV=development, setting OTP_DEV_ECHO=1 returns the code in the API response for local testing (never in staging/production).
import type { Db } from "./mongo";
import { findOne, insert, update } from "./mongo";
import { hmacSha256Hex, randomToken, sha256Hex, safeEqual } from "./crypto";
import { notify } from "./notify";
import { rateLimit } from "./rate-limit";
import { nowISO } from "../time";

export const PORTAL_COOKIE = "pent_portal";
const OTP_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export type OtpRequestResult =
  | { ok: true; devCode?: string }
  | { ok: false; code: "unavailable" | "rate_limited" | "no_account"; message: string };

export async function requestOtp(db: Db, env: Partial<CloudflareEnv>, flags: Record<string, boolean>, phone: string, secret: string, ipHash: string): Promise<OtpRequestResult> {
  if (!flags.patient_portal) return { ok: false, code: "unavailable", message: "The patient portal is not enabled." };
  if (!(await rateLimit(db, `otp-ip:${ipHash}`, 10, 3600)) || !(await rateLimit(db, `otp-phone:${await sha256Hex(phone)}`, 3, 3600))) return { ok: false, code: "rate_limited", message: "Too many code requests. Please try again later." };
  const dev = env.APP_ENV === "development" && env.OTP_DEV_ECHO === "1";
  // Check the provider BEFORE looking up the number: otherwise unregistered numbers get a false "sent" reply,
  // and the different responses reveal which numbers have records.
  if (!dev) {
    const tpl = await findOne<{ status: string; provider_template_id: string | null }>(db, "notification_templates", { key: "patient_login_otp", channel: "sms", locale: "en" });
    if (!env.MSG91_AUTH_KEY || !tpl || tpl.status !== "approved" || !tpl.provider_template_id) {
      return { ok: false, code: "unavailable", message: "Sign-in by mobile code is not available yet. Please use the Appointment Status page with your reference number, or call the hospital." };
    }
  }
  const dest = await hmacSha256Hex(secret, phone);
  const known = await findOne(db, "patients", { phone }, { fields: ["id"] });
  if (!known) {
    // Generic response avoids revealing which numbers have records.
    return { ok: true };
  }
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  const id = crypto.randomUUID();
  await insert(db, "otp_challenges", { id, channel: "sms", destination_hash: dest, purpose: "patient_login", code_hash: await hmacSha256Hex(secret, `${id}:${code}`), expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString() });
  if (dev) return { ok: true, devCode: code };
  const status = await notify(db, env, flags, { templateKey: "patient_login_otp", channel: "sms", to: phone, vars: { otp: code }, entityType: "otp", entityId: id });
  if (status !== "sent") {
    await update(db, "otp_challenges", { id }, { consumed_at: nowISO() });
    return { ok: false, code: "unavailable", message: "We could not send the code. Please try again later or call the hospital." };
  }
  return { ok: true };
}

export async function verifyOtp(db: Db, phone: string, code: string, secret: string, ip: string): Promise<{ ok: true; token: string } | { ok: false }> {
  const dest = await hmacSha256Hex(secret, phone);
  const ch = await findOne<{ id: string; code_hash: string; attempts: number }>(db, "otp_challenges", { destination_hash: dest, consumed_at: null, expires_at: { $gt: nowISO() } }, { sort: { created_at: -1 } });
  if (!ch || ch.attempts >= MAX_ATTEMPTS) return { ok: false };
  const counted = await db.c("otp_challenges").updateOne({ _id: ch.id, attempts: { $lt: MAX_ATTEMPTS } }, { $inc: { attempts: 1 } });
  if (counted.modifiedCount !== 1) return { ok: false };
  if (!safeEqual(await hmacSha256Hex(secret, `${ch.id}:${code}`), ch.code_hash)) return { ok: false };
  const consumed = await update(db, "otp_challenges", { id: ch.id, consumed_at: null }, { consumed_at: nowISO() });
  if (consumed !== 1) return { ok: false };
  const token = randomToken(32);
  const now = Date.now();
  await insert(db, "patient_sessions", { id: await sha256Hex(token), phone, created_at: new Date(now).toISOString(), expires_at: new Date(now + SESSION_TTL_MS).toISOString() });
  void ip;
  return { ok: true, token };
}

export async function patientFromToken(db: Db, token: string | undefined): Promise<{ phone: string; sessionId: string } | null> {
  if (!token) return null;
  const id = await sha256Hex(token);
  const row = await findOne<{ phone: string }>(db, "patient_sessions", { id, revoked_at: null, expires_at: { $gt: nowISO() } }, { fields: ["phone"] });
  return row ? { phone: row.phone, sessionId: id } : null;
}
export const PORTAL_SESSION_MAX_AGE = SESSION_TTL_MS / 1000;
