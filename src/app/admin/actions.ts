"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, getEnv } from "@/lib/server/db";
import { login, logout, requireStaff, requireStaffAllowReset, changePassword, type StaffUser } from "@/lib/server/auth";
import { audit } from "@/lib/server/audit";
import { requestMeta } from "@/lib/server/context";
import { hashPassword } from "@/lib/server/crypto";
import { mediaUsage } from "@/lib/server/media";
import { resourceByKey, parseForm, getRow, saveRow } from "@/lib/server/admin-resources";
import { ROLES } from "@/lib/rbac";
import { timeText } from "@/lib/appointments";
import { transitionStatus, rescheduleAppointment, checkInWithToken, updateTokenStatus, getAppointmentById, BookingError, type AppointmentStatus, type AppointmentSummary } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { notify } from "@/lib/server/notify";
import { nowISO } from "@/lib/time";
import { staffRules } from "@/lib/server/booking-config";
import { paymentCreds } from "@/lib/server/payments";
import { realValue } from "@/lib/env-values";
import { emailAppointment, quietly } from "@/lib/server/appointment-emails";

export interface FormState { error?: string; errors?: string[]; ok?: string }

async function ctxFor(user: StaffUser) {
  const db = await getDb();
  const meta = await requestMeta();
  const log = (action: string, entityType: string, entityId: string, summary: string, metadata?: unknown) =>
    audit(db, { actorUserId: user.id, actorLabel: user.email, action, entityType, entityId, summary, metadata, ipHash: meta.ipHash });
  return { db, log };
}

// ───────── authentication ─────────
export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const r = await login(email, password);
  if (!r.ok) return { error: r.error === "locked" ? "Too many failed attempts. This account is locked for 15 minutes." : r.error === "rate_limited" ? "Too many sign-in attempts. Please wait and try again." : "Invalid email or password." };
  redirect("/admin/");
}
export async function logoutAction() { await logout(); redirect("/admin/login/"); }

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaffAllowReset();
  const cur = String(fd.get("current") ?? ""); const next = String(fd.get("next") ?? ""); const again = String(fd.get("again") ?? "");
  if (next.length < 12) return { error: "New password must be at least 12 characters." };
  if (!/[a-z]/.test(next) || !/[A-Z]/.test(next) || !/\d/.test(next)) return { error: "Use upper- and lower-case letters and a number." };
  if (next !== again) return { error: "New passwords do not match." };
  if (!(await changePassword(user, cur, next))) return { error: "Current password is incorrect." };
  return { ok: "Password changed. Other sessions were signed out." };
}

// ───────── generic resources ─────────
export async function saveResourceAction(key: string, id: string, _: FormState, fd: FormData): Promise<FormState> {
  const res = resourceByKey(key);
  if (!res) return { error: "Unknown resource." };
  const user = await requireStaff(res.perm);
  const { db, log } = await ctxFor(user);
  const isNew = id === "new";
  if (isNew && !res.canCreate) return { error: "Creating records is not allowed here." };
  const existing = isNew ? null : await getRow(db, res, id);
  if (!isNew && !existing) return { error: "Record not found." };
  const { values, errors } = parseForm(res, fd, existing);
  if (errors.length) return { errors };
  if (res.statusField && res.publishValues?.includes(String(values[res.statusField])) && existing?.[res.statusField] !== values[res.statusField] && !user.permissions.has("content.publish") && !user.permissions.has("settings.manage")) {
    return { error: "You can save drafts, but publishing needs the 'publish' permission (Hospital Manager or Super Admin)." };
  }
  if (res.beforeSave) { const errs = await res.beforeSave(db, values, existing, { userName: user.name }); if (errs?.length) return { errors: errs }; }
  try {
    const rid = await saveRow(db, res, isNew ? null : id, values);
    const changed = Object.keys(values).filter((k) => !existing || String(existing[k] ?? "") !== String(values[k] ?? ""));
    const published = res.statusField && values[res.statusField] !== existing?.[res.statusField] && res.publishValues?.includes(String(values[res.statusField]));
    await log(published ? "content.published" : isNew ? "content.created" : "content.updated", res.table, rid, `${res.title}: ${String(values[res.fields.find((f) => f.list)?.name ?? "id"] ?? rid)}`, { fields: changed });
  } catch (e) {
    const m = String((e as Error).message);
    if (m.includes("UNIQUE")) return { error: "A record with the same unique value (slug/name/path) already exists." };
    if (m.includes("FOREIGN KEY")) return { error: "A selected related record does not exist." };
    if (m.includes("CHECK")) return { error: "A value is outside the allowed range." };
    console.error("admin_save_failed", res.key, m);
    return { error: "Could not save. Please check the values and try again." };
  }
  redirect(`/admin/r/${key}/?saved=1`);
}

export async function deleteResourceAction(key: string, id: string) {
  const res = resourceByKey(key);
  if (!res || !res.canDelete) redirect("/admin/");
  const user = await requireStaff(res.perm);
  const { db, log } = await ctxFor(user);
  const row = await getRow(db, res, id);
  if (row) { await db.prepare(`DELETE FROM ${res.table} WHERE id = ?`).bind(id).run(); await log("content.deleted", res.table, id, res.title); }
  redirect(`/admin/r/${key}/?deleted=1`);
}

// ───────── appointments ─────────
function canAccess(user: StaffUser, a: AppointmentSummary): boolean {
  if (user.permissions.has("appointments.view_all")) return true;
  return user.permissions.has("appointments.view_own") && Boolean(user.doctorId) && a.doctor_id === user.doctorId;
}
async function loadAppt(user: StaffUser, id: string) {
  const db = await getDb();
  const a = await getAppointmentById(db, id);
  if (!a || !canAccess(user, a)) redirect("/admin/appointments/");
  return { db, a };
}
const apptErr = (e: unknown): FormState => (e instanceof BookingError ? { error: e.message } : (console.error("appt_action_failed", (e as Error).message), { error: "Could not complete the action." }));

export async function setAppointmentStatusAction(id: string, to: AppointmentStatus, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("appointments.manage");
  const { db, a } = await loadAppt(user, id);
  const note = String(fd.get("note") ?? "").trim().slice(0, 300) || null;
  try {
    const time = String(fd.get("time") ?? "");
    await transitionStatus(db, id, to, { type: "staff", userId: user.id }, note, {
      cancelReason: to === "cancelled" ? note ?? "cancelled_by_staff" : null,
      confirmedTime: to === "confirmed" && /^\d{2}:\d{2}$/.test(time) ? time : null,
    });
    const { log } = await ctxFor(user);
    await log("appointment.status_changed", "appointments", id, `${a.reference}: ${a.status} → ${to}`);
    if (to === "confirmed" || to === "cancelled") await quietly(emailAppointment(db, await getEnv(), await loadSettings(db), id, to));
    if (to === "confirmed" || to === "cancelled") {
      const env = await getEnv(); const s = await loadSettings(db);
      const key = to === "confirmed" ? "appointment_confirmed" : "appointment_cancelled";
      const vars = { reference: a.reference, name: a.patient_name, date: a.appointment_date, time: timeText({ ...a, confirmed_time: /^\d{2}:\d{2}$/.test(time) ? time : a.confirmed_time }), doctor: a.doctor_name, phone: s.hospital.phoneDisplay };
      for (const channel of ["sms", "whatsapp"] as const) await notify(db, env, s.flags, { templateKey: key, channel, to: a.patient_phone, vars, entityType: "appointment", entityId: id });
    }
  } catch (e) { return apptErr(e); }
  redirect(`/admin/appointments/${id}/?done=1`);
}

export async function rescheduleAppointmentAction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("appointments.manage");
  const { db, a } = await loadAppt(user, id);
  const date = String(fd.get("date") ?? ""); const when = String(fd.get("window") ?? "") || String(fd.get("start") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(\d{2}:\d{2}|morning|afternoon|evening)$/.test(when)) return { error: "Choose a date and one of the available times." };
  try {
    await rescheduleAppointment(db, id, date, when, staffRules(await loadSettings(db)), { type: "staff", userId: user.id }, new Date(), { doctorId: String(fd.get("doctor") ?? "") || null });
    const { log } = await ctxFor(user);
    await log("appointment.rescheduled", "appointments", id, `${a.reference} → ${date} ${when}`);
    await quietly(emailAppointment(db, await getEnv(), await loadSettings(db), id, "rescheduled"));
  } catch (e) { return apptErr(e); }
  redirect(`/admin/appointments/${id}/?done=1`);
}

export async function checkInAction(id: string) {
  const user = await requireStaff("appointments.manage", "opd.manage");
  const { db, a } = await loadAppt(user, id);
  try {
    await checkInWithToken(db, id, user.id);
    const { log } = await ctxFor(user);
    await log("appointment.checked_in", "appointments", id, a.reference);
  } catch (e) { redirect(`/admin/appointments/${id}/?error=${encodeURIComponent(e instanceof BookingError ? e.message : "Check-in failed")}`); }
  redirect(`/admin/appointments/${id}/?done=1`);
}

export async function tokenAction(id: string, to: "in_consultation" | "completed" | "skipped") {
  const user = await requireStaff("opd.manage");
  const { db, a } = await loadAppt(user, id);
  try {
    await updateTokenStatus(db, id, to, user.id);
    const { log } = await ctxFor(user);
    await log("opd.token_updated", "appointments", id, `${a.reference}: ${to}`);
  } catch (e) { redirect(`/admin/appointments/${id}/?error=${encodeURIComponent(e instanceof BookingError ? e.message : "Update failed")}`); }
  redirect(`/admin/appointments/${id}/?done=1`);
}

export async function addNoteAction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("appointments.notes");
  const { db, a } = await loadAppt(user, id);
  const note = String(fd.get("note") ?? "").trim().slice(0, 500);
  if (!note) return { error: "Write a note first." };
  const stamp = `[${nowISO().slice(0, 16).replace("T", " ")} ${user.name}] ${note}`;
  await db.prepare("UPDATE appointments SET internal_notes = CASE WHEN internal_notes IS NULL OR internal_notes = '' THEN ? ELSE internal_notes || char(10) || ? END, updated_at = ? WHERE id = ?").bind(stamp, stamp, nowISO(), id).run();
  const { log } = await ctxFor(user);
  await log("appointment.note_added", "appointments", id, a.reference);
  revalidatePath(`/admin/appointments/${id}`);
  return { ok: "Note added." };
}

// ───────── staff users ─────────
export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("users.manage");
  const { db, log } = await ctxFor(user);
  const email = String(fd.get("email") ?? "").trim().toLowerCase(); const name = String(fd.get("name") ?? "").trim();
  const role = String(fd.get("role") ?? ""); const password = String(fd.get("password") ?? ""); const doctorId = String(fd.get("doctor_id") ?? "") || null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || name.length < 2) return { error: "Enter a valid email and name." };
  if (!ROLES[role]) return { error: "Choose a role." };
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) return { error: "Temporary password: at least 12 characters with upper-case, lower-case and a number." };
  if (role === "doctor" && !doctorId) return { error: "Link a Doctor role account to a doctor profile." };
  const id = crypto.randomUUID();
  try {
    await db.batch([
      db.prepare("INSERT INTO users (id, email, name, password_hash, doctor_id, must_change_password) VALUES (?, ?, ?, ?, ?, 1)").bind(id, email, name, await hashPassword(password), doctorId),
      db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)").bind(id, role),
    ]);
  } catch (e) { return { error: String((e as Error).message).includes("UNIQUE") ? "An account with this email already exists." : "Could not create the account." }; }
  await log("user.created", "users", id, `${email} (${role})`);
  revalidatePath("/admin/users");
  return { ok: `Account created for ${email}. They must change the password at first sign-in.` };
}

export async function updateUserAction(userId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("users.manage");
  const { db, log } = await ctxFor(user);
  const role = String(fd.get("role") ?? ""); const active = fd.get("active") === "on"; const reset = String(fd.get("password") ?? "");
  if (!ROLES[role]) return { error: "Choose a role." };
  if (userId === user.id && (!active || role !== "super_admin")) return { error: "You cannot disable your own account or remove your own Super Admin role." };
  const target = await db.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first<{ email: string }>();
  if (!target) return { error: "User not found." };
  const stmts = [
    db.prepare("UPDATE users SET status = ?, updated_at = ? WHERE id = ?").bind(active ? "active" : "disabled", nowISO(), userId),
    db.prepare("DELETE FROM user_roles WHERE user_id = ?").bind(userId),
    db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)").bind(userId, role),
  ];
  if (!active) stmts.push(db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(nowISO(), userId));
  if (reset) {
    if (reset.length < 12 || !/[a-z]/.test(reset) || !/[A-Z]/.test(reset) || !/\d/.test(reset)) return { error: "New password: at least 12 characters with upper-case, lower-case and a number." };
    stmts.push(db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1, failed_logins = 0, locked_until = NULL WHERE id = ?").bind(await hashPassword(reset), userId));
    stmts.push(db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(nowISO(), userId));
  }
  await db.batch(stmts);
  await log("user.updated", "users", userId, `${target.email}: role=${role}, active=${active}${reset ? ", password reset" : ""}`);
  return { ok: "Saved." };
}

// ───────── settings & feature flags ─────────
const FLAG_REQUIREMENTS: Record<string, (e: CloudflareEnv) => string | null> = {
  online_payment: (e) => (paymentCreds(e) ? null : "Razorpay key id, secret and webhook secret are not configured."),
  patient_sms_otp: (e) => (realValue(e.MSG91_AUTH_KEY) ? null : "MSG91 credentials and an approved OTP template are required."),
  whatsapp_automation: (e) => (e.WHATSAPP_ACCESS_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID && e.WHATSAPP_APP_SECRET && e.WHATSAPP_VERIFY_TOKEN ? null : "WhatsApp Cloud API credentials are not configured."),
  assistant_llm: (e) => (e.AI_API_KEY && (e.AI_PROVIDER === "anthropic" || e.AI_PROVIDER === "groq") ? null : "AI_PROVIDER (anthropic or groq) and AI_API_KEY are not configured."),
  hearing_audio_screening: () => null,
};

export async function toggleFlagAction(key: string, enable: boolean) {
  const user = await requireStaff("flags.manage");
  const { db, log } = await ctxFor(user);
  if (enable) {
    const env = await getEnv();
    const missing = FLAG_REQUIREMENTS[key]?.(env);
    if (missing) redirect(`/admin/settings/?error=${encodeURIComponent(`Cannot enable ${key}: ${missing}`)}`);
  }
  await db.prepare("UPDATE feature_flags SET enabled = ?, updated_by = ?, updated_at = ? WHERE key = ?").bind(enable ? 1 : 0, user.id, nowISO(), key).run();
  await log("flag.changed", "feature_flags", key, `${key} → ${enable ? "on" : "off"}`);
  redirect("/admin/settings/?saved=1");
}

export async function saveSettingAction(key: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("settings.manage");
  const { db, log } = await ctxFor(user);
  const raw = String(fd.get("value") ?? "").trim();
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { error: "Value must be valid JSON." }; }
  if (key === "booking") {
    const b = parsed as Record<string, unknown>;
    if (!["session", "timed"].includes(String(b.mode)) || !Number.isInteger(b.advance_days) || Number(b.advance_days) < 1 || Number(b.advance_days) > 180) return { error: "booking: mode must be 'session' or 'timed' and advance_days 1–180." };
  }
  if (key === "consultation_fee_paise" && parsed !== null && (!Number.isInteger(parsed) || Number(parsed) < 0)) return { error: "Fee must be a whole number of paise (e.g. 80000 for ₹800) or null." };
  const verified = fd.get("verified") === "on" ? 1 : 0;
  await db.prepare("UPDATE website_settings SET value_json = ?, verified = ?, updated_by = ?, updated_at = ? WHERE key = ?").bind(JSON.stringify(parsed), verified, user.id, nowISO(), key).run();
  await log("settings.changed", "website_settings", key, key, { verified });
  revalidatePath("/admin/settings");
  return { ok: "Saved." };
}

// ───────── media ─────────
const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/webp": (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
};
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function uploadMediaAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("media.manage");
  const { db, log } = await ctxFor(user);
  const env = await getEnv();
  const file = fd.get("file");
  const alt = String(fd.get("alt") ?? "").trim(); const category = String(fd.get("category") ?? "general");
  const replaceId = String(fd.get("replace_id") ?? "");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
  if (file.size > 6 * 1024 * 1024) return { error: "File is larger than 6 MB. Resize it first." };
  if (!EXT[file.type]) return { error: "Only JPEG, PNG or WebP images are allowed." };
  if (!replaceId && alt.length < 5) return { error: "Describe the image in the alt text (at least 5 characters) for accessibility." };
  if (!["general", "hospital", "facilities", "equipment", "doctors", "operation_theatre", "events", "representative"].includes(category)) return { error: "Invalid category." };
  const buf = new Uint8Array(await file.arrayBuffer());
  if (!MAGIC[file.type]!(buf)) return { error: "The file content does not match its type." };
  if (!env.MEDIA) return { error: "Media storage (R2) is not configured." };
  if (replaceId) {
    const old = await db.prepare("SELECT id, object_key, mime FROM media_assets WHERE id = ? AND storage = 'r2'").bind(replaceId).first<{ id: string; object_key: string; mime: string }>();
    if (!old) return { error: "Only uploaded (R2) images can be replaced." };
    if (old.mime !== file.type) return { error: `Replacement must be the same type (${old.mime}) so existing links keep working.` };
    await env.MEDIA.put(old.object_key, buf, { httpMetadata: { contentType: file.type } });
    await db.prepare("UPDATE media_assets SET bytes = ?, updated_at = ? WHERE id = ?").bind(buf.length, nowISO(), replaceId).run();
    await log("media.replaced", "media_assets", replaceId, old.object_key);
    return { ok: "Image replaced." };
  }
  const key = `uploads/${crypto.randomUUID()}.${EXT[file.type]}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: file.type } });
  const id = crypto.randomUUID();
  await db.prepare("INSERT INTO media_assets (id, storage, object_key, url, mime, bytes, alt, category, in_gallery, uploaded_by) VALUES (?, 'r2', ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, key, `/media/${key}`, file.type, buf.length, alt, category, fd.get("in_gallery") === "on" ? 1 : 0, user.id).run();
  await log("media.uploaded", "media_assets", id, key);
  return { ok: `Uploaded. Use this URL: /media/${key}` };
}

export async function deleteMediaAction(id: string) {
  const user = await requireStaff("media.manage");
  const { db, log } = await ctxFor(user);
  const env = await getEnv();
  const m = await db.prepare("SELECT object_key, url, storage FROM media_assets WHERE id = ?").bind(id).first<{ object_key: string; url: string; storage: string }>();
  if (m) {
    const used = await mediaUsage(db, m.url);
    if (used.length) redirect(`/admin/media/?error=${encodeURIComponent(`In use by: ${used.join(", ")}. Remove those references first.`)}`);
    if (m.storage === "r2") {
      if (!env.MEDIA) redirect("/admin/media/?error=Media%20storage%20(R2)%20is%20not%20configured.");
      await env.MEDIA.delete(m.object_key);
    }
    await db.prepare("DELETE FROM media_assets WHERE id = ?").bind(id).run();
    await log("media.deleted", "media_assets", id, m.object_key);
  }
  redirect("/admin/media/?deleted=1");
}
