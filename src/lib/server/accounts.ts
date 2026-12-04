// Patient accounts: email or mobile + password, sessions, single-use links, identifier changes, linking of hospital bookings
// and staff-assisted recovery. All functions take a Db so they are integration testable.
import type { Db } from "./db";
import { hashPassword, randomToken, sha256Hex, verifyPassword } from "./crypto";
import { normalizeIndianMobile } from "./booking";

export interface Account {
  id: string; full_name: string; email: string | null; phone: string | null; email_verified_at: string | null; phone_verified_at: string | null;
  pending_email: string | null; pending_phone: string | null; has_password: number; age: number | null; gender: "female" | "male" | "other" | null;
  preferred_language: "en" | "hi"; notify_email: number; notify_whatsapp: number; status: "active" | "disabled"; last_login_at: string | null; created_at: string;
}
const COLS = "id, full_name, email, phone, email_verified_at, phone_verified_at, pending_email, pending_phone, (password_hash IS NOT NULL) AS has_password, age, gender, preferred_language, notify_email, notify_whatsapp, status, last_login_at, created_at";

export type AccountErrorCode = "invalid_input" | "weak_password" | "account_exists" | "wrong_password" | "invalid_link" | "identifier_taken" | "not_found";
export class AccountError extends Error { constructor(public code: AccountErrorCode, message?: string) { super(message ?? code); } }

export function normalizeEmail(v: string | null | undefined): string | null {
  const e = (v ?? "").trim().toLowerCase();
  return e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}
export const normalizeMobile = (v: string | null | undefined) => normalizeIndianMobile(v ?? "");

const COMMON = ["password", "password1", "password12", "password123", "12345678", "123456789", "1234567890", "qwerty123", "abc12345", "iloveyou1", "admin123", "welcome1", "pankaj123"];
/** Returns why a password is not acceptable, or null. */
export function passwordProblem(password: string, about: { email?: string | null; phone?: string | null } = {}): "short" | "long" | "mix" | "common" | "identifier" | null {
  if (password.length < 8) return "short";
  if (password.length > 128) return "long";
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "mix";
  const low = password.toLowerCase();
  if (COMMON.includes(low)) return "common";
  const digits = about.phone?.slice(-10);
  const local = about.email?.split("@")[0];
  if ((digits && password.includes(digits)) || (local && local.length >= 4 && low.includes(local))) return "identifier";
  return null;
}
const PROBLEM: Record<string, string> = { short: "Use at least 8 characters.", long: "Use at most 128 characters.", mix: "Use at least one letter and one number.", common: "This password is too common.", identifier: "Do not use your mobile number or email in the password." };
function checkPassword(password: string, about: { email?: string | null; phone?: string | null }) {
  const p = passwordProblem(password, about);
  if (p) throw new AccountError("weak_password", PROBLEM[p]);
}

export async function getAccount(db: Db, id: string): Promise<Account | null> {
  return db.prepare(`SELECT ${COLS} FROM patient_accounts WHERE id = ?`).bind(id).first<Account>();
}
export async function findAccount(db: Db, by: { email?: string | null; phone?: string | null }): Promise<Account | null> {
  if (by.email) return db.prepare(`SELECT ${COLS} FROM patient_accounts WHERE email = ?`).bind(by.email).first<Account>();
  if (by.phone) return db.prepare(`SELECT ${COLS} FROM patient_accounts WHERE phone = ?`).bind(by.phone).first<Account>();
  return null;
}

const isUnique = (e: unknown) => String((e as Error).message).includes("UNIQUE");

export async function registerAccount(db: Db, r: { fullName: string; email?: string | null; phone?: string | null; password: string; language: "en" | "hi"; consentVersion: string }, now = new Date()): Promise<Account> {
  const name = r.fullName.trim();
  if (name.length < 2 || name.length > 80 || !/^[\p{L}\p{M} .'-]+$/u.test(name)) throw new AccountError("invalid_input", "Enter your full name (letters only).");
  const email = r.email ? normalizeEmail(r.email) : null;
  const phone = r.phone ? normalizeMobile(r.phone) : null;
  if ((r.email && !email) || (r.phone && !phone) || (!email && !phone)) throw new AccountError("invalid_input", "Enter a valid email address or 10-digit Indian mobile number.");
  checkPassword(r.password, { email, phone });
  const id = crypto.randomUUID(); const ts = now.toISOString();
  try {
    await db.prepare("INSERT INTO patient_accounts (id, full_name, email, phone, password_hash, preferred_language, consent_at, consent_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, name, email, phone, await hashPassword(r.password), r.language, ts, r.consentVersion, ts, ts).run();
  } catch (e) {
    if (isUnique(e)) throw new AccountError("account_exists", "An account could not be created with these details. If you already have one, log in or reset your password.");
    throw e;
  }
  return (await getAccount(db, id))!;
}

// Equalises the time taken for unknown accounts, so response timing does not reveal who is registered.
const DUMMY_HASH = "pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** Password check for a login identifier. The caller shows one generic error for every failure and rate-limits attempts. */
export async function authenticate(db: Db, by: { email?: string | null; phone?: string | null }, password: string): Promise<Account | null> {
  const col = by.email ? "email" : "phone"; const value = by.email ?? by.phone;
  const row = value ? await db.prepare(`SELECT id, password_hash, status FROM patient_accounts WHERE ${col} = ?`).bind(value).first<{ id: string; password_hash: string | null; status: string }>() : null;
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !row.password_hash || row.status !== "active" || !ok) return null;
  return getAccount(db, row.id);
}

// ───────── sessions ─────────
const HOUR = 3_600_000, DAY = 24 * HOUR;
export const SESSION_LIMITS = { standard: { absolute: 12 * HOUR, idle: 2 * HOUR }, remember: { absolute: 30 * DAY, idle: 14 * DAY } };

export async function createSession(db: Db, account: Pick<Account, "id" | "phone">, o: { remember?: boolean; ipHash?: string | null; userAgent?: string | null } = {}, now = new Date()): Promise<string> {
  const token = randomToken(32);
  const limits = o.remember ? SESSION_LIMITS.remember : SESSION_LIMITS.standard;
  const ts = now.toISOString();
  await db.batch([
    db.prepare("INSERT INTO patient_sessions (id, phone, created_at, expires_at, account_id, remember, last_seen_at, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), account.phone ?? "", ts, new Date(now.getTime() + limits.absolute).toISOString(), account.id, o.remember ? 1 : 0, ts, o.ipHash ?? null, (o.userAgent ?? "").slice(0, 200)),
    db.prepare("UPDATE patient_accounts SET last_login_at = ? WHERE id = ?").bind(ts, account.id),
  ]);
  return token;
}

export async function accountBySession(db: Db, token: string | undefined | null, now = new Date()): Promise<{ account: Account; sessionId: string } | null> {
  if (!token) return null;
  const id = await sha256Hex(token);
  const s = await db.prepare("SELECT account_id, expires_at, last_seen_at, remember FROM patient_sessions WHERE id = ? AND revoked_at IS NULL AND account_id IS NOT NULL").bind(id).first<{ account_id: string; expires_at: string; last_seen_at: string | null; remember: number }>();
  if (!s) return null;
  const t = now.getTime(); const idle = (s.remember ? SESSION_LIMITS.remember : SESSION_LIMITS.standard).idle;
  const seen = Date.parse(s.last_seen_at ?? s.expires_at);
  if (Date.parse(s.expires_at) <= t || seen + idle <= t) { await revokeSession(db, id, now); return null; }
  const account = await getAccount(db, s.account_id);
  if (!account || account.status !== "active") return null;
  if (seen + 5 * 60_000 < t) await db.prepare("UPDATE patient_sessions SET last_seen_at = ? WHERE id = ?").bind(now.toISOString(), id).run();
  return { account, sessionId: id };
}
export async function revokeSession(db: Db, sessionId: string, now = new Date()) {
  await db.prepare("UPDATE patient_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(now.toISOString(), sessionId).run();
}
export async function revokeAllSessions(db: Db, accountId: string, exceptSessionId?: string | null, now = new Date()) {
  await db.prepare("UPDATE patient_sessions SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL AND id <> ?").bind(now.toISOString(), accountId, exceptSessionId ?? "").run();
}

// ───────── single-use links ─────────
export const TOKEN_MINUTES = { verify_email: 24 * 60, reset_password: 60, staff_reset: 30 };

/** Creates a link token (earlier unused ones of the same purpose stop working). */
export async function createAuthToken(db: Db, accountId: string, purpose: "verify_email" | "reset_password", o: { email?: string | null; minutes: number; createdBy?: string | null }, now = new Date()): Promise<string> {
  const token = randomToken(32); const ts = now.toISOString();
  await db.batch([
    db.prepare("UPDATE patient_auth_tokens SET consumed_at = ? WHERE account_id = ? AND purpose = ? AND consumed_at IS NULL").bind(ts, accountId, purpose),
    db.prepare("INSERT INTO patient_auth_tokens (id, account_id, purpose, email, expires_at, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), accountId, purpose, o.email ?? null, new Date(now.getTime() + o.minutes * 60_000).toISOString(), o.createdBy ?? null, ts),
  ]);
  return token;
}
async function peekToken(db: Db, token: string, purpose: string, now: Date) {
  return db.prepare("SELECT id, account_id, email FROM patient_auth_tokens WHERE id = ? AND purpose = ? AND consumed_at IS NULL AND expires_at > ?").bind(await sha256Hex(token), purpose, now.toISOString()).first<{ id: string; account_id: string; email: string | null }>();
}
async function consumeToken(db: Db, id: string, now: Date) {
  const r = await db.prepare("UPDATE patient_auth_tokens SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL").bind(now.toISOString(), id).run();
  if (r.meta.changes !== 1) throw new AccountError("invalid_link", "This link has already been used.");
}
const badLink = () => new AccountError("invalid_link", "This link is invalid or has expired. Please request a new one.");

export async function verifyEmail(db: Db, token: string, now = new Date()): Promise<Account> {
  const t = await peekToken(db, token, "verify_email", now);
  if (!t?.email) throw badLink();
  const a = await getAccount(db, t.account_id);
  if (!a || (a.email !== t.email && a.pending_email !== t.email)) throw badLink();
  await consumeToken(db, t.id, now);
  const ts = now.toISOString();
  try {
    await db.prepare("UPDATE patient_accounts SET email = ?, email_verified_at = ?, pending_email = CASE WHEN pending_email = ? THEN NULL ELSE pending_email END, updated_at = ? WHERE id = ?").bind(t.email, ts, t.email, ts, a.id).run();
  } catch (e) {
    if (isUnique(e)) throw new AccountError("identifier_taken", "This email already belongs to another account.");
    throw e;
  }
  await claimVerifiedAppointments(db, a.id, now);
  return (await getAccount(db, a.id))!;
}

export async function resetPassword(db: Db, token: string, password: string, now = new Date()): Promise<Account> {
  const t = await peekToken(db, token, "reset_password", now);
  if (!t) throw badLink();
  const a = await getAccount(db, t.account_id);
  if (!a || a.status !== "active") throw badLink();
  checkPassword(password, a); // before consuming, so a weak choice does not burn the link
  await consumeToken(db, t.id, now);
  const ts = now.toISOString();
  // Using a link sent to the account's email also proves ownership of that email.
  const proves = Boolean(t.email && t.email === a.email);
  await db.prepare("UPDATE patient_accounts SET password_hash = ?, email_verified_at = CASE WHEN ? = 1 AND email_verified_at IS NULL THEN ? ELSE email_verified_at END, updated_at = ? WHERE id = ?").bind(await hashPassword(password), proves ? 1 : 0, ts, ts, a.id).run();
  await revokeAllSessions(db, a.id, null, now);
  if (proves) await claimVerifiedAppointments(db, a.id, now);
  return (await getAccount(db, a.id))!;
}

async function requirePassword(db: Db, accountId: string, password: string) {
  const row = await db.prepare("SELECT password_hash FROM patient_accounts WHERE id = ?").bind(accountId).first<{ password_hash: string | null }>();
  if (!row) throw new AccountError("not_found");
  if (row.password_hash && !(await verifyPassword(password, row.password_hash))) throw new AccountError("wrong_password", "Your current password is not correct.");
}

export async function changePassword(db: Db, accountId: string, current: string, next: string, keepSessionId: string, now = new Date()) {
  await requirePassword(db, accountId, current);
  const a = (await getAccount(db, accountId))!;
  checkPassword(next, a);
  await db.prepare("UPDATE patient_accounts SET password_hash = ?, updated_at = ? WHERE id = ?").bind(await hashPassword(next), now.toISOString(), accountId).run();
  await revokeAllSessions(db, accountId, keepSessionId, now);
}

/**
 * A new email or mobile needs the password again and stays PENDING until ownership is proven:
 * email through its verification link, mobile through a check by the hospital (SMS OTP is not enabled).
 */
export async function requestIdentifierChange(db: Db, accountId: string, password: string, change: { email?: string | null; phone?: string | null }, now = new Date()): Promise<Account> {
  await requirePassword(db, accountId, password);
  const email = change.email ? normalizeEmail(change.email) : null; const phone = change.phone ? normalizeMobile(change.phone) : null;
  if ((change.email && !email) || (change.phone && !phone) || (!email && !phone)) throw new AccountError("invalid_input", "Enter a valid email address or 10-digit Indian mobile number.");
  const a = (await getAccount(db, accountId))!;
  if (email && email === a.email && a.email_verified_at) throw new AccountError("invalid_input", "This is already your verified email.");
  if (phone && phone === a.phone) throw new AccountError("invalid_input", "This is already your mobile number.");
  await db.prepare("UPDATE patient_accounts SET pending_email = COALESCE(?, pending_email), pending_phone = COALESCE(?, pending_phone), updated_at = ? WHERE id = ?").bind(email, phone, now.toISOString(), accountId).run();
  return (await getAccount(db, accountId))!;
}

export async function updateProfile(db: Db, accountId: string, p: { fullName: string; age: number | null; gender: string | null; language: "en" | "hi"; notifyEmail: boolean; notifyWhatsapp: boolean }, now = new Date()) {
  const name = p.fullName.trim();
  if (name.length < 2 || name.length > 80 || !/^[\p{L}\p{M} .'-]+$/u.test(name)) throw new AccountError("invalid_input", "Enter your full name (letters only).");
  if (p.age !== null && (!Number.isInteger(p.age) || p.age < 0 || p.age > 120)) throw new AccountError("invalid_input", "Enter a valid age.");
  const gender = ["female", "male", "other"].includes(p.gender ?? "") ? p.gender : null;
  await db.prepare("UPDATE patient_accounts SET full_name = ?, age = ?, gender = ?, preferred_language = ?, notify_email = ?, notify_whatsapp = ?, updated_at = ? WHERE id = ?")
    .bind(name, p.age, gender, p.language, p.notifyEmail ? 1 : 0, p.notifyWhatsapp ? 1 : 0, now.toISOString(), accountId).run();
}

/** After a booking, remembers age / gender for next time when the booking is for the account holder and nothing is saved yet. */
export async function rememberFromBooking(db: Db, accountId: string, b: { name: string; age: number | null; gender?: string | null }) {
  await db.prepare("UPDATE patient_accounts SET age = COALESCE(age, ?), gender = COALESCE(gender, ?) WHERE id = ? AND lower(full_name) = lower(?)").bind(b.age, b.gender ?? null, accountId, b.name.trim()).run();
}

/**
 * Attaches hospital bookings that have no account yet (walk-in, telephone, earlier guest requests) to an account — ONLY by a
 * VERIFIED identifier. Names and unverified mobile numbers are never used, and a booking already owned is never moved.
 */
export async function claimVerifiedAppointments(db: Db, accountId: string, now = new Date()): Promise<number> {
  const a = await getAccount(db, accountId);
  if (!a || a.status !== "active") return 0;
  let n = 0;
  const ts = now.toISOString();
  if (a.phone && a.phone_verified_at) n += (await db.prepare("UPDATE appointments SET account_id = ?, updated_at = ? WHERE account_id IS NULL AND patient_phone = ?").bind(accountId, ts, a.phone).run()).meta.changes;
  if (a.email && a.email_verified_at) n += (await db.prepare("UPDATE appointments SET account_id = ?, updated_at = ? WHERE account_id IS NULL AND contact_email = ?").bind(accountId, ts, a.email).run()).meta.changes;
  return n;
}

// ───────── hospital-assisted support (authorised staff; callers audit every action) ─────────
/** Staff confirmed in person (or by a call to the number) that the mobile belongs to the patient. */
export async function staffVerifyPhone(db: Db, accountId: string, now = new Date()): Promise<Account> {
  const a = await getAccount(db, accountId);
  if (!a) throw new AccountError("not_found");
  const phone = a.pending_phone ?? a.phone;
  if (!phone) throw new AccountError("invalid_input", "This account has no mobile number to verify.");
  const ts = now.toISOString();
  try { await db.prepare("UPDATE patient_accounts SET phone = ?, pending_phone = NULL, phone_verified_at = ?, updated_at = ? WHERE id = ?").bind(phone, ts, ts, accountId).run(); }
  catch (e) { if (isUnique(e)) throw new AccountError("identifier_taken", "Another account already uses this mobile number. Correct or disable that account first."); throw e; }
  await claimVerifiedAppointments(db, accountId, now);
  return (await getAccount(db, accountId))!;
}

/** Corrects contact details. A changed identifier becomes unverified and signs the patient out everywhere. */
export async function staffCorrectContact(db: Db, accountId: string, c: { fullName: string; email: string | null; phone: string | null }, now = new Date()): Promise<Account> {
  const a = await getAccount(db, accountId);
  if (!a) throw new AccountError("not_found");
  const email = c.email ? normalizeEmail(c.email) : null; const phone = c.phone ? normalizeMobile(c.phone) : null;
  if ((c.email && !email) || (c.phone && !phone) || (!email && !phone)) throw new AccountError("invalid_input", "Keep at least one valid email or mobile number.");
  if (c.fullName.trim().length < 2) throw new AccountError("invalid_input", "Enter the full name.");
  const ts = now.toISOString(); const emailChanged = email !== a.email; const phoneChanged = phone !== a.phone;
  try {
    await db.prepare(`UPDATE patient_accounts SET full_name = ?, email = ?, phone = ?, email_verified_at = CASE WHEN ? = 1 THEN NULL ELSE email_verified_at END,
        phone_verified_at = CASE WHEN ? = 1 THEN NULL ELSE phone_verified_at END, pending_email = CASE WHEN ? = 1 THEN NULL ELSE pending_email END, pending_phone = CASE WHEN ? = 1 THEN NULL ELSE pending_phone END, updated_at = ? WHERE id = ?`)
      .bind(c.fullName.trim(), email, phone, emailChanged ? 1 : 0, phoneChanged ? 1 : 0, emailChanged ? 1 : 0, phoneChanged ? 1 : 0, ts, accountId).run();
  } catch (e) { if (isUnique(e)) throw new AccountError("identifier_taken", "Another account already uses that email or mobile number."); throw e; }
  if (emailChanged || phoneChanged) {
    await revokeAllSessions(db, accountId, null, now);
    await db.prepare("UPDATE patient_auth_tokens SET consumed_at = ? WHERE account_id = ? AND consumed_at IS NULL").bind(ts, accountId).run();
  }
  return (await getAccount(db, accountId))!;
}

export async function setAccountStatus(db: Db, accountId: string, status: "active" | "disabled", now = new Date()) {
  await db.prepare("UPDATE patient_accounts SET status = ?, updated_at = ? WHERE id = ?").bind(status, now.toISOString(), accountId).run();
  if (status === "disabled") await revokeAllSessions(db, accountId, null, now);
}

/** Staff attach one hospital booking to an account after verifying the patient's identity. */
export async function staffLinkAppointment(db: Db, appointmentId: string, accountId: string, now = new Date()) {
  const r = await db.prepare("UPDATE appointments SET account_id = ?, updated_at = ? WHERE id = ? AND account_id IS NULL").bind(accountId, now.toISOString(), appointmentId).run();
  if (r.meta.changes !== 1) throw new AccountError("invalid_input", "This appointment is already linked to an account.");
}
export async function staffUnlinkAppointment(db: Db, appointmentId: string, now = new Date()) {
  await db.prepare("UPDATE appointments SET account_id = NULL, updated_at = ? WHERE id = ?").bind(now.toISOString(), appointmentId).run();
}
