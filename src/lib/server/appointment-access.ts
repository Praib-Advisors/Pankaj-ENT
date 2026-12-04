// Patient access to one appointment without an account.
// The access token is an HMAC of the appointment id with the server secret: unguessable, never stored, and re-derivable by the
// server so staff can reprint a slip whose QR code still works. A booking number alone never opens a booking.
import type { Db } from "./db";
import { hmacSha256Hex, safeEqual } from "./crypto";
import { getAppointmentByReference, type AppointmentSummary } from "./booking";

export async function appointmentAccessToken(secret: string, appointmentId: string): Promise<string> {
  return (await hmacSha256Hex(secret, `appointment-access:v1:${appointmentId}`)).slice(0, 32);
}

/** Finds the appointment when the booking number matches AND either the registered mobile or the access token is correct. */
export async function findForPatient(db: Db, secret: string, reference: string, proof: { phone?: string | null; token?: string | null }): Promise<AppointmentSummary | null> {
  const a = await getAppointmentByReference(db, reference);
  if (!a) return null;
  if (proof.token && safeEqual(await appointmentAccessToken(secret, a.id), proof.token)) return a;
  if (proof.phone && safeEqual(a.patient_phone, proof.phone)) return a;
  return null;
}

/** Secure status-page link (also encoded in the slip's QR code). Contains no patient details. */
export async function statusUrl(siteUrl: string, secret: string, a: { id: string; reference: string }, lang: "en" | "hi"): Promise<string> {
  const base = siteUrl.replace(/\/$/, "");
  return `${base}${lang === "hi" ? "/hi" : ""}/appointment-status/?ref=${encodeURIComponent(a.reference)}&t=${await appointmentAccessToken(secret, a.id)}`;
}
