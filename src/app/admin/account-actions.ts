"use server";
// Hospital-assisted patient account support. Staff never see a password and never sign in as a patient; every action needs
// the patients.account_support permission, an identity-check confirmation where it matters, and is audit logged.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, getEnv } from "@/lib/server/db";
import { requireStaff, type StaffUser } from "@/lib/server/auth";
import { audit } from "@/lib/server/audit";
import { requestMeta } from "@/lib/server/context";
import { AccountError, createAuthToken, findAccount, getAccount, normalizeEmail, normalizeMobile, revokeAllSessions, setAccountStatus, staffCorrectContact, staffLinkAppointment, staffUnlinkAppointment, staffVerifyPhone, TOKEN_MINUTES } from "@/lib/server/accounts";
import { baseUrl } from "@/lib/server/email";
import type { FormState } from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
async function ctx() {
  const user: StaffUser = await requireStaff("patients.account_support");
  const db = await getDb(); const meta = await requestMeta();
  const log = (action: string, entityId: string, summary: string) => audit(db, { actorUserId: user.id, actorLabel: user.email, action, entityType: "patient_account", entityId, summary, ipHash: meta.ipHash });
  return { user, db, log };
}
const fail = (e: unknown): FormState => (e instanceof AccountError ? { error: e.message } : (console.error("account_support_failed", (e as Error).message), { error: "Could not complete the action." }));
const NEEDS_CHECK = "Tick the box to confirm you verified the patient's identity.";

export async function linkAppointmentToAccountAction(appointmentId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { db, log } = await ctx();
  if (fd.get("verified") !== "on") return { error: NEEDS_CHECK };
  const value = str(fd, "identifier");
  const by = value.includes("@") ? { email: normalizeEmail(value) } : { phone: normalizeMobile(value) };
  const account = by.email || by.phone ? await findAccount(db, by) : null;
  if (!account) return { error: "No patient account uses that mobile number or email. Ask the patient to create one first." };
  try { await staffLinkAppointment(db, appointmentId, account.id); } catch (e) { return fail(e); }
  await log("account.appointment_linked", account.id, `appointment ${appointmentId}`);
  redirect(`/admin/appointments/${appointmentId}/?done=linked`);
}
export async function unlinkAppointmentAction(appointmentId: string, accountId: string) {
  const { db, log } = await ctx();
  await staffUnlinkAppointment(db, appointmentId);
  await log("account.appointment_unlinked", accountId, `appointment ${appointmentId}`);
  redirect(`/admin/appointments/${appointmentId}/?done=unlinked`);
}

export async function verifyMobileAction(accountId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { db, log } = await ctx();
  if (fd.get("verified") !== "on") return { error: NEEDS_CHECK };
  try { await staffVerifyPhone(db, accountId); } catch (e) { return fail(e); }
  await log("account.mobile_verified", accountId, "Mobile verified by hospital staff");
  revalidatePath(`/admin/patient-accounts/${accountId}`);
  return { ok: "Mobile number verified. Hospital bookings made with this number are now visible in the patient's account." };
}

export async function correctContactAction(accountId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { db, log } = await ctx();
  const reason = str(fd, "reason").slice(0, 200);
  if (fd.get("verified") !== "on") return { error: NEEDS_CHECK };
  if (reason.length < 3) return { error: "Enter the reason for the correction." };
  const before = await getAccount(db, accountId);
  if (!before) return { error: "Account not found." };
  try {
    const after = await staffCorrectContact(db, accountId, { fullName: str(fd, "full_name"), email: str(fd, "email") || null, phone: str(fd, "phone") || null });
    const changed = [before.full_name !== after.full_name && "name", before.email !== after.email && "email", before.phone !== after.phone && "mobile"].filter(Boolean).join(", ") || "nothing";
    await log("account.contact_corrected", accountId, `Changed: ${changed}. Reason: ${reason}`);
  } catch (e) { return fail(e); }
  revalidatePath(`/admin/patient-accounts/${accountId}`);
  return { ok: "Saved. A changed email or mobile is unverified and the patient has been signed out." };
}

/** A single-use link with which the PATIENT sets a new password. Shown once to the staff member to hand over. */
export async function recoveryLinkAction(accountId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user, db, log } = await ctx();
  if (fd.get("verified") !== "on") return { error: NEEDS_CHECK };
  const a = await getAccount(db, accountId);
  if (!a || a.status !== "active") return { error: "This account is not active." };
  const token = await createAuthToken(db, accountId, "reset_password", { minutes: TOKEN_MINUTES.staff_reset, createdBy: user.id });
  await revokeAllSessions(db, accountId);
  await log("account.recovery_link_issued", accountId, "Recovery link issued after identity check");
  const path = a.preferred_language === "hi" ? "/hi" : "";
  return { ok: `Recovery link (works once, for ${TOKEN_MINUTES.staff_reset} minutes). Give it only to the patient: ${baseUrl(await getEnv())}${path}/portal/reset-password/?t=${token}` };
}

export async function accountSessionsAction(accountId: string, what: "signout" | "disable" | "enable") {
  const { db, log } = await ctx();
  if (what === "signout") await revokeAllSessions(db, accountId);
  else await setAccountStatus(db, accountId, what === "disable" ? "disabled" : "active");
  await log(`account.${what}`, accountId, what);
  redirect(`/admin/patient-accounts/${accountId}/?done=${what}`);
}
