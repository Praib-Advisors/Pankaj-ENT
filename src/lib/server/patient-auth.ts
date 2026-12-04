// Sign-in by SMS one-time code, kept for later: OFF unless the patient_sms_otp feature is enabled (password sign-in is in accounts.ts).
// OTP delivery uses the approved SMS provider ONLY.
// Nothing is simulated: when the provider/template is not configured the request fails with a clear "unavailable" state.
// In APP_ENV=development, setting OTP_DEV_ECHO=1 returns the code in the API response for local testing (never in staging/production).
import type { Db } from "./db";
import { hmacSha256Hex, sha256Hex, safeEqual } from "./crypto";
import { notify } from "./notify";
import { rateLimit } from "./rate-limit";
import { nowISO } from "../time";
import { accountBySession, claimVerifiedAppointments, createSession, findAccount, revokeAllSessions } from "./accounts";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export type OtpRequestResult =
  | { ok: true; devCode?: string }
  | { ok: false; code: "unavailable" | "rate_limited" | "no_account"; message: string };

export async function requestOtp(db: Db, env: Partial<CloudflareEnv>, flags: Record<string, boolean>, phone: string, secret: string, ipHash: string): Promise<OtpRequestResult> {
  if (!flags.patient_sms_otp) return { ok: false, code: "unavailable", message: "Sign-in by SMS code is not enabled. Please use your mobile number or email with your password." };
  if (!(await rateLimit(db, `otp-ip:${ipHash}`, 10, 3600)) || !(await rateLimit(db, `otp-phone:${await sha256Hex(phone)}`, 3, 3600))) return { ok: false, code: "rate_limited", message: "Too many code requests. Please try again later." };
  const dev = env.APP_ENV === "development" && env.OTP_DEV_ECHO === "1";
  // Check the provider BEFORE looking up the number: otherwise unregistered numbers get a false "sent" reply,
  // and the different responses reveal which numbers have records.
  if (!dev) {
    const tpl = await db.prepare("SELECT status, provider_template_id FROM notification_templates WHERE key = 'patient_login_otp' AND channel = 'sms' AND locale = 'en'").first<{ status: string; provider_template_id: string | null }>();
    if (!env.MSG91_AUTH_KEY || !tpl || tpl.status !== "approved" || !tpl.provider_template_id) {
      return { ok: false, code: "unavailable", message: "Sign-in by mobile code is not available yet. Please use the Appointment Status page with your reference number, or call the hospital." };
    }
  }
  const dest = await hmacSha256Hex(secret, phone);
  const known = await db.prepare("SELECT 1 AS x FROM patients WHERE phone = ? UNION SELECT 1 FROM patient_accounts WHERE phone = ? LIMIT 1").bind(phone, phone).first();
  if (!known) {
    // Generic response avoids revealing which numbers have records.
    return { ok: true };
  }
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  const id = crypto.randomUUID();
  await db.prepare("INSERT INTO otp_challenges (id, channel, destination_hash, purpose, code_hash, expires_at) VALUES (?, 'sms', ?, 'patient_login', ?, ?)")
    .bind(id, dest, await hmacSha256Hex(secret, `${id}:${code}`), new Date(Date.now() + OTP_TTL_MS).toISOString()).run();
  if (dev) return { ok: true, devCode: code };
  const status = await notify(db, env, flags, { templateKey: "patient_login_otp", channel: "sms", to: phone, vars: { otp: code }, entityType: "otp", entityId: id });
  if (status !== "sent") {
    await db.prepare("UPDATE otp_challenges SET consumed_at = ? WHERE id = ?").bind(nowISO(), id).run();
    return { ok: false, code: "unavailable", message: "We could not send the code. Please try again later or call the hospital." };
  }
  return { ok: true };
}

export async function verifyOtp(db: Db, phone: string, code: string, secret: string, ip: string): Promise<{ ok: true; token: string } | { ok: false }> {
  const dest = await hmacSha256Hex(secret, phone);
  const ch = await db.prepare("SELECT id, code_hash, attempts FROM otp_challenges WHERE destination_hash = ? AND consumed_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1")
    .bind(dest, nowISO()).first<{ id: string; code_hash: string; attempts: number }>();
  if (!ch || ch.attempts >= MAX_ATTEMPTS) return { ok: false };
  const upd = await db.prepare("UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ? AND attempts < ?").bind(ch.id, MAX_ATTEMPTS).run();
  if (upd.meta.changes !== 1) return { ok: false };
  if (!safeEqual(await hmacSha256Hex(secret, `${ch.id}:${code}`), ch.code_hash)) return { ok: false };
  const consumed = await db.prepare("UPDATE otp_challenges SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL").bind(nowISO(), ch.id).run();
  if (consumed.meta.changes !== 1) return { ok: false };
  void ip;
  // A correct code proves ownership of the mobile number: sign in to (or create) the account for it.
  const ts = nowISO();
  let account = await findAccount(db, { phone });
  if (account && account.status !== "active") return { ok: false };
  if (!account) {
    const known = await db.prepare("SELECT full_name FROM patients WHERE phone = ? ORDER BY updated_at DESC LIMIT 1").bind(phone).first<{ full_name: string }>();
    await db.prepare("INSERT INTO patient_accounts (id, full_name, phone, phone_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), known?.full_name ?? "Patient", phone, ts, ts, ts).run();
    account = (await findAccount(db, { phone }))!;
  } else if (!account.phone_verified_at) {
    // The password on an unverified number may have been chosen by someone else: remove it and end other sessions.
    await db.prepare("UPDATE patient_accounts SET phone_verified_at = ?, password_hash = NULL, updated_at = ? WHERE id = ?").bind(ts, ts, account.id).run();
    await revokeAllSessions(db, account.id);
  }
  await claimVerifiedAppointments(db, account.id);
  return { ok: true, token: await createSession(db, account) };
}

export async function patientFromToken(db: Db, token: string | undefined): Promise<{ phone: string; sessionId: string } | null> {
  const s = await accountBySession(db, token);
  return s?.account.phone ? { phone: s.account.phone, sessionId: s.sessionId } : null;
}
