import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, type Db } from "./db";
import { randomToken, sha256Hex, verifyPassword, hashPassword } from "./crypto";
import { rateLimit } from "./rate-limit";
import { audit } from "./audit";
import { requestMeta } from "./context";
import type { Permission } from "../rbac";

const IS_PROD = process.env.NODE_ENV === "production";
export const ADMIN_COOKIE = IS_PROD ? "__Host-pent_admin" : "pent_admin";
const ABSOLUTE_TTL_MS = 12 * 60 * 60 * 1000; // 12 h
const IDLE_TTL_MS = 2 * 60 * 60 * 1000; // 2 h
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
// Equalises timing for unknown accounts.
const DUMMY_HASH = "pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  doctorId: string | null;
  roles: string[];
  permissions: Set<Permission>;
  sessionId: string;
  mustChangePassword: boolean;
}

export type LoginResult = { ok: true } | { ok: false; error: "invalid" | "locked" | "rate_limited" };

export async function login(email: string, password: string): Promise<LoginResult> {
  const db = await getDb();
  const meta = await requestMeta();
  const normEmail = email.trim().toLowerCase();
  if (!(await rateLimit(db, `login:ip:${meta.ipHash}`, 20, 900)) || !(await rateLimit(db, `login:email:${await sha256Hex(normEmail)}`, 8, 900))) {
    return { ok: false, error: "rate_limited" };
  }
  const user = await db
    .prepare("SELECT id, email, name, password_hash, status, failed_logins, locked_until FROM users WHERE email = ?")
    .bind(normEmail)
    .first<{ id: string; email: string; name: string; password_hash: string; status: string; failed_logins: number; locked_until: string | null }>();
  if (!user || user.status !== "active") {
    await verifyPassword(password, DUMMY_HASH);
    await audit(db, { actorLabel: "anonymous", action: "auth.login_failed", summary: "Unknown or disabled account", ipHash: meta.ipHash });
    return { ok: false, error: "invalid" };
  }
  if (user.locked_until && user.locked_until > new Date().toISOString()) {
    await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.login_locked", ipHash: meta.ipHash });
    return { ok: false, error: "locked" };
  }
  if (!(await verifyPassword(password, user.password_hash))) {
    const failed = user.failed_logins + 1;
    const lockedUntil = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MS).toISOString() : null;
    await db.prepare("UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?").bind(lockedUntil ? 0 : failed, lockedUntil, user.id).run();
    await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.login_failed", summary: lockedUntil ? "Account locked for 15 minutes" : `Failed attempt ${failed}`, ipHash: meta.ipHash });
    return { ok: false, error: lockedUntil ? "locked" : "invalid" };
  }
  const token = randomToken(32);
  const now = new Date();
  await db.batch([
    db.prepare("INSERT INTO sessions (id, user_id, created_at, last_seen_at, expires_at, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), user.id, now.toISOString(), now.toISOString(), new Date(now.getTime() + ABSOLUTE_TTL_MS).toISOString(), meta.ipHash, meta.userAgent),
    db.prepare("UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = ? WHERE id = ?").bind(now.toISOString(), user.id),
  ]);
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.login", ipHash: meta.ipHash });
  (await cookies()).set(ADMIN_COOKIE, token, { httpOnly: true, secure: IS_PROD, sameSite: "strict", path: "/", maxAge: ABSOLUTE_TTL_MS / 1000 });
  return { ok: true };
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const id = await sha256Hex(token);
    const s = await db.prepare("SELECT s.user_id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?").bind(id).first<{ user_id: string; email: string }>();
    await db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").bind(new Date().toISOString(), id).run();
    if (s) await audit(db, { actorUserId: s.user_id, actorLabel: s.email, action: "auth.logout" });
  }
  jar.delete(ADMIN_COOKIE);
}

export async function loadStaffBySessionToken(db: Db, token: string, now = new Date()): Promise<StaffUser | null> {
  const id = await sha256Hex(token);
  const row = await db
    .prepare(`SELECT s.id AS sid, s.last_seen_at, s.expires_at, u.id, u.email, u.name, u.doctor_id, u.must_change_password
              FROM sessions s JOIN users u ON u.id = s.user_id
              WHERE s.id = ? AND s.revoked_at IS NULL AND u.status = 'active'`)
    .bind(id)
    .first<{ sid: string; last_seen_at: string; expires_at: string; id: string; email: string; name: string; doctor_id: string | null; must_change_password: number }>();
  if (!row) return null;
  const nowMs = now.getTime();
  if (Date.parse(row.expires_at) < nowMs || Date.parse(row.last_seen_at) + IDLE_TTL_MS < nowMs) {
    await db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").bind(now.toISOString(), id).run();
    return null;
  }
  if (Date.parse(row.last_seen_at) + 5 * 60 * 1000 < nowMs) {
    await db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").bind(now.toISOString(), id).run();
  }
  const perms = (await db
    .prepare("SELECT DISTINCT rp.permission_id AS p, ur.role_id AS r FROM user_roles ur JOIN role_permissions rp ON rp.role_id = ur.role_id WHERE ur.user_id = ?")
    .bind(row.id)
    .all<{ p: string; r: string }>()).results;
  return {
    id: row.id, email: row.email, name: row.name, doctorId: row.doctor_id, sessionId: row.sid, mustChangePassword: row.must_change_password === 1,
    roles: [...new Set(perms.map((x) => x.r))], permissions: new Set(perms.map((x) => x.p as Permission)),
  };
}

export const getCurrentStaff = cache(async (): Promise<StaffUser | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return loadStaffBySessionToken(await getDb(), token);
});

/** For pages and server actions: redirects to login when signed out; to /admin/forbidden when lacking permission. */
export async function requireStaff(...anyOf: Permission[]): Promise<StaffUser> {
  const user = await getCurrentStaff();
  if (!user) redirect("/admin/login/");
  if (user.mustChangePassword) redirect("/admin/account/");
  if (anyOf.length && !anyOf.some((p) => user.permissions.has(p))) redirect("/admin/forbidden/");
  return user;
}

/** Like requireStaff but allowed while a password change is pending (account page / change-password action only). */
export async function requireStaffAllowReset(): Promise<StaffUser> {
  const user = await getCurrentStaff();
  if (!user) redirect("/admin/login/");
  return user;
}

/** For route handlers: returns null (caller responds 401/403) instead of redirecting. */
export async function staffForApi(...anyOf: Permission[]): Promise<{ user: StaffUser | null; status: 200 | 401 | 403 }> {
  const user = await getCurrentStaff();
  if (!user) return { user: null, status: 401 };
  if (user.mustChangePassword) return { user, status: 403 };
  if (anyOf.length && !anyOf.some((p) => user.permissions.has(p))) return { user, status: 403 };
  return { user, status: 200 };
}

export async function changePassword(user: StaffUser, current: string, next: string): Promise<boolean> {
  const db = await getDb();
  const row = await db.prepare("SELECT password_hash FROM users WHERE id = ?").bind(user.id).first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(current, row.password_hash))) return false;
  await db.batch([
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?").bind(await hashPassword(next), new Date().toISOString(), user.id),
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL").bind(new Date().toISOString(), user.id, user.sessionId),
  ]);
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.password_changed", summary: "Password changed; other sessions revoked" });
  return true;
}
