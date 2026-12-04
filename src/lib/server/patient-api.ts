import "server-only";
import type { PublicCtx } from "./api";
import { fail, json } from "./api";
import { findForPatient } from "./appointment-access";
import { sessionSecret } from "./context";
import { loadSettings } from "./settings";
import { patientView } from "./patient-view";
import type { AppointmentSummary } from "./booking";
import type { PatientAccess } from "../validation";
import { currentPatient } from "./patient-session";

export const siteBase = (env: CloudflareEnv, req: Request) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");

/** Resolves the appointment for a patient request (booking number + mobile or secret token). Same answer for "wrong number" and "not found". */
export async function patientAppointment(ctx: PublicCtx, d: PatientAccess) {
  const secret = await sessionSecret();
  const a = await findForPatient(ctx.db, secret, d.reference, { phone: d.phone, token: d.token });
  return { a, secret };
}
export const notFound = () => fail(404, "not_found", "No appointment matches this booking number and mobile number.");

/**
 * For actions that CHANGE a booking (cancel, reschedule, pay choices): a booking owned by an online account may only be
 * changed by that signed-in account. Walk-in and telephone bookings (no account) keep booking number + mobile / link.
 */
export async function ownershipProblem(a: AppointmentSummary) {
  if (!a.account_id) return null;
  const me = await currentPatient();
  return me?.account.id === a.account_id ? null : fail(401, "login_required", "Please log in to your patient account to change this booking.");
}

/** JSON response with the patient's full view (status, permitted actions, slip and receipts). */
export async function viewResponse(ctx: PublicCtx, req: Request, a: AppointmentSummary, secret: string, lang: "en" | "hi", extra: Record<string, unknown> = {}, status = 200) {
  const s = await loadSettings(ctx.db);
  const me = await currentPatient();
  const view = await patientView(ctx.db, ctx.env, s, a, { lang, siteUrl: siteBase(ctx.env, req), secret, viewerAccountId: me?.account.id });
  return json({ ...view, ...extra }, status);
}
