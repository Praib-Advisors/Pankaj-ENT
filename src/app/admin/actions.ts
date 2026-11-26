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
import { transitionStatus, rescheduleAppointment, checkInWithToken, updateTokenStatus, getAppointmentById, BookingError, type AppointmentStatus, type AppointmentSummary } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { notify } from "@/lib/server/notify";
import { nowISO } from "@/lib/time";
import { findOne, insert, isDuplicateKey, remove, update } from "@/lib/server/mongo";
import { cloudinaryConfig, deleteFromCloudinary, uploadToCloudinary, resourceTypeFor } from "@/lib/server/cloudinary";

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
    if (isDuplicateKey(e)) return { error: "A record with the same unique value (slug/name/path) already exists." };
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
  if (row) { await remove(db, res.table, { id: String(id) }); await log("content.deleted", res.table, id, res.title); }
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
    await transitionStatus(db, id, to, { type: "staff", userId: user.id }, note, to === "cancelled" ? { cancelReason: note ?? "cancelled_by_staff" } : undefined);
    const { log } = await ctxFor(user);
    await log("appointment.status_changed", "appointments", id, `${a.reference}: ${a.status} → ${to}`);
    if (to === "confirmed" || to === "cancelled") {
      const env = await getEnv(); const s = await loadSettings(db);
      const key = to === "confirmed" ? "appointment_confirmed" : "appointment_cancelled";
      const vars = { reference: a.reference, name: a.patient_name, date: a.appointment_date, time: a.start_time, doctor: a.doctor_name, phone: s.hospital.phoneDisplay };
      for (const channel of ["sms", "whatsapp"] as const) await notify(db, env, s.flags, { templateKey: key, channel, to: a.patient_phone, vars, entityType: "appointment", entityId: id });
    }
  } catch (e) { return apptErr(e); }
  redirect(`/admin/appointments/${id}/?done=1`);
}

export async function rescheduleAppointmentAction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("appointments.manage");
  const { db, a } = await loadAppt(user, id);
  const date = String(fd.get("date") ?? ""); const start = String(fd.get("start") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(start)) return { error: "Choose a valid date and the start time of an available session/slot." };
  const s = await loadSettings(db);
  try {
    await rescheduleAppointment(db, id, date, start, { advanceDays: 90, minNoticeMinutes: 0 }, { type: "staff", userId: user.id });
    const { log } = await ctxFor(user);
    await log("appointment.rescheduled", "appointments", id, `${a.reference} → ${date} ${start}`);
    void s;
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
  // Appended in one atomic update so two staff members cannot overwrite each other's note.
  await db.c("appointments").updateOne({ _id: id }, [{ $set: { updated_at: nowISO(), internal_notes: { $cond: [{ $in: [{ $ifNull: ["$internal_notes", ""] }, [""]] }, { $literal: stamp }, { $concat: ["$internal_notes", "\n", { $literal: stamp }] }] } } }]);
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
  let id: string;
  try {
    id = await insert(db, "users", { email, name, password_hash: await hashPassword(password), doctor_id: doctorId, roles: [role], must_change_password: 1 });
  } catch (e) { return { error: isDuplicateKey(e) ? "An account with this email already exists." : "Could not create the account." }; }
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
  const target = await findOne<{ email: string }>(db, "users", { id: String(userId) }, { fields: ["email"] });
  if (!target) return { error: "User not found." };
  if (reset && (reset.length < 12 || !/[a-z]/.test(reset) || !/[A-Z]/.test(reset) || !/\d/.test(reset))) return { error: "New password: at least 12 characters with upper-case, lower-case and a number." };
  const changes: Record<string, unknown> = { status: active ? "active" : "disabled", roles: [role] };
  if (reset) Object.assign(changes, { password_hash: await hashPassword(reset), must_change_password: 1, failed_logins: 0, locked_until: null });
  await db.tx(async (session) => {
    await update(db, "users", { id: userId }, changes, session);
    if (!active || reset) await update(db, "sessions", { user_id: userId, revoked_at: null }, { revoked_at: nowISO() }, session);
  });
  await log("user.updated", "users", userId, `${target.email}: role=${role}, active=${active}${reset ? ", password reset" : ""}`);
  return { ok: "Saved." };
}

// ───────── settings & feature flags ─────────
const FLAG_REQUIREMENTS: Record<string, (e: CloudflareEnv) => string | null> = {
  online_payment: (e) => (e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET && e.RAZORPAY_WEBHOOK_SECRET ? null : "Razorpay key id, secret and webhook secret are not configured."),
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
  await update(db, "feature_flags", { key: String(key) }, { enabled: enable ? 1 : 0, updated_by: user.id });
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
  await update(db, "website_settings", { key: String(key) }, { value_json: JSON.stringify(parsed), verified, updated_by: user.id });
  await log("settings.changed", "website_settings", key, key, { verified });
  revalidatePath("/admin/settings");
  return { ok: "Saved." };
}

// ───────── media ─────────
const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/webp": (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  "application/pdf": (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d,
};
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

export async function uploadMediaAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("media.manage");
  const { db, log } = await ctxFor(user);
  const env = await getEnv();
  const file = fd.get("file");
  const alt = String(fd.get("alt") ?? "").trim(); let category = String(fd.get("category") ?? "general");
  const replaceId = String(fd.get("replace_id") ?? "");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > 6 * 1024 * 1024) return { error: "File is larger than 6 MB. Reduce its size first." };
  if (!EXT[file.type]) return { error: "Only JPEG, PNG or WebP images and PDF documents are allowed." };
  if (!replaceId && alt.length < 5) return { error: "Describe the file in the alt text (at least 5 characters) for accessibility." };
  const isPdf = file.type === "application/pdf";
  if (isPdf) category = "document";
  if (!["general", "hospital", "facilities", "equipment", "doctors", "operation_theatre", "events", "representative", "document"].includes(category)) return { error: "Invalid category." };
  const buf = new Uint8Array(await file.arrayBuffer());
  if (!MAGIC[file.type]!(buf)) return { error: "The file content does not match its type." };
  const cloud = cloudinaryConfig(env);
  if (!cloud) return { error: "Media storage (Cloudinary) is not configured." };
  const resourceType = resourceTypeFor(file.type);
  try {
    if (replaceId) {
      const old = await findOne<{ object_key: string; mime: string }>(db, "media_assets", { id: replaceId, storage: "cloudinary" });
      if (!old) return { error: "Only uploaded files can be replaced." };
      if (old.mime !== file.type) return { error: `Replacement must be the same type (${old.mime}) so existing links keep working.` };
      const out = await uploadToCloudinary(cloud, { bytes: buf, mime: file.type, publicId: old.object_key, resourceType, overwrite: true });
      // A new version changes the delivery URL, so references to the previous one are moved with it.
      await update(db, "media_assets", { id: replaceId }, { url: out.url, bytes: out.bytes });
      await log("media.replaced", "media_assets", replaceId, old.object_key);
      return { ok: `File replaced. New URL: ${out.url}. Update any content that used the old URL.` };
    }
    const publicId = `pankaj-ent/${env.APP_ENV ?? "development"}/${crypto.randomUUID()}${isPdf ? ".pdf" : ""}`;
    const out = await uploadToCloudinary(cloud, { bytes: buf, mime: file.type, publicId, resourceType });
    const id = await insert(db, "media_assets", { storage: "cloudinary", object_key: out.publicId, url: out.url, mime: file.type, bytes: out.bytes, alt, category, in_gallery: !isPdf && fd.get("in_gallery") === "on" ? 1 : 0, uploaded_by: user.id });
    await log("media.uploaded", "media_assets", id, out.publicId);
    return { ok: `Uploaded. Use this URL: ${out.url}` };
  } catch (e) {
    console.error("media_upload_failed", (e as Error).message);
    return { error: `Upload failed: ${(e as Error).message}` };
  }
}

export async function deleteMediaAction(id: string) {
  const user = await requireStaff("media.manage");
  const { db, log } = await ctxFor(user);
  const env = await getEnv();
  const m = await findOne<{ object_key: string; url: string; storage: string; mime: string }>(db, "media_assets", { id: String(id) });
  if (m) {
    const used = await mediaUsage(db, m.url);
    if (used.length) redirect(`/admin/media/?error=${encodeURIComponent(`In use by: ${used.join(", ")}. Remove those references first.`)}`);
    if (m.storage === "cloudinary") {
      const cloud = cloudinaryConfig(env);
      // Keep the record unless Cloudinary confirms the file is gone, so it is never left publicly reachable unnoticed.
      const removed = cloud ? await deleteFromCloudinary(cloud, m.object_key, resourceTypeFor(m.mime)).catch(() => false) : false;
      if (!removed) redirect(`/admin/media/?error=${encodeURIComponent("Could not delete the file from Cloudinary; nothing was removed.")}`);
    }
    await remove(db, "media_assets", { id: String(id) });
    await log("media.deleted", "media_assets", id, m.object_key);
  }
  redirect("/admin/media/?deleted=1");
}
