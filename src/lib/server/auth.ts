import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { findOne, insert, update, type Db } from "./mongo";
import { randomToken, sha256Hex, verifyPassword, hashPassword } from "./crypto";
import { rateLimit } from "./rate-limit";
import { audit } from "./audit";
import { requestMeta } from "./context";
import { ROLES, type Permission } from "../rbac";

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
  const user = await findOne<{ id: string; email: string; name: string; password_hash: string; status: string; failed_logins: number; locked_until: string | null }>(db, "users", { email: normEmail });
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
    await update(db, "users", { id: user.id }, { failed_logins: lockedUntil ? 0 : failed, locked_until: lockedUntil });
    await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.login_failed", summary: lockedUntil ? "Account locked for 15 minutes" : `Failed attempt ${failed}`, ipHash: meta.ipHash });
    return { ok: false, error: lockedUntil ? "locked" : "invalid" };
  }
  const token = randomToken(32);
  const now = new Date();
  await insert(db, "sessions", { id: await sha256Hex(token), user_id: user.id, created_at: now.toISOString(), last_seen_at: now.toISOString(), expires_at: new Date(now.getTime() + ABSOLUTE_TTL_MS).toISOString(), ip_hash: meta.ipHash, user_agent: meta.userAgent });
  await update(db, "users", { id: user.id }, { failed_logins: 0, locked_until: null, last_login_at: now.toISOString() });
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
    const session = await findOne<{ user_id: string }>(db, "sessions", { id });
    await update(db, "sessions", { id }, { revoked_at: new Date().toISOString() });
    const owner = session ? await findOne<{ email: string }>(db, "users", { id: session.user_id }, { fields: ["email"] }) : null;
    if (session && owner) await audit(db, { actorUserId: session.user_id, actorLabel: owner.email, action: "auth.logout" });
  }
  jar.delete(ADMIN_COOKIE);
}

export async function loadStaffBySessionToken(db: Db, token: string, now = new Date()): Promise<StaffUser | null> {
  const id = await sha256Hex(token);
  const session = await findOne<{ user_id: string; last_seen_at: string; expires_at: string }>(db, "sessions", { id, revoked_at: null });
  if (!session) return null;
  const user = await findOne<{ id: string; email: string; name: string; doctor_id: string | null; must_change_password: number; roles: string[] }>(db, "users", { id: session.user_id, status: "active" });
  if (!user) return null;
  const nowMs = now.getTime();
  if (Date.parse(session.expires_at) < nowMs || Date.parse(session.last_seen_at) + IDLE_TTL_MS < nowMs) {
    await update(db, "sessions", { id }, { revoked_at: now.toISOString() });
    return null;
  }
  if (Date.parse(session.last_seen_at) + 5 * 60 * 1000 < nowMs) {
    await update(db, "sessions", { id }, { last_seen_at: now.toISOString() });
  }
  // Permissions come from the role catalogue in code; the database stores only which roles a user has.
  const roles = (user.roles ?? []).filter((r) => ROLES[r]);
  return {
    id: user.id, email: user.email, name: user.name, doctorId: user.doctor_id, sessionId: id, mustChangePassword: user.must_change_password === 1,
    roles, permissions: new Set<Permission>(roles.flatMap((r) => [...ROLES[r]!.permissions])),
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
  const row = await findOne<{ password_hash: string }>(db, "users", { id: user.id }, { fields: ["password_hash"] });
  if (!row || !(await verifyPassword(current, row.password_hash))) return false;
  const hash = await hashPassword(next);
  await db.tx(async (session) => {
    await update(db, "users", { id: user.id }, { password_hash: hash, must_change_password: 0 }, session);
    await update(db, "sessions", { user_id: user.id, id: { $ne: user.sessionId }, revoked_at: null }, { revoked_at: new Date().toISOString() }, session);
  });
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "auth.password_changed", summary: "Password changed; other sessions revoked" });
  return true;
}
