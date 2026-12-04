// Appointment and payment emails. Recipient: the email entered for that booking, else the owning account's VERIFIED email.
// Links lead to the patient portal (login required), so a mistyped address cannot open anything.
import type { Db } from "./db";
import { getAppointmentById, type AppointmentSummary } from "./booking";
import type { SiteSettings } from "./settings";
import { brand, sendEmail, type EmailStatus } from "./email";
import { appointmentEmail, paymentEmail, type ApptEmailData } from "./email-templates";
import { receiptsFor } from "./receipts";
import { paymentState, paymentStateText } from "../documents/model";
import { WINDOW_LABEL, type TimeWindow } from "../appointments";

async function recipient(db: Db, a: AppointmentSummary): Promise<string | null> {
  const acc = a.account_id ? await db.prepare("SELECT email, email_verified_at, notify_email FROM patient_accounts WHERE id = ?").bind(a.account_id).first<{ email: string | null; email_verified_at: string | null; notify_email: number }>() : null;
  if (acc && acc.notify_email === 0) return null;
  return a.patient_email ?? (acc?.email_verified_at ? acc.email : null);
}
function data(env: Partial<CloudflareEnv>, s: SiteSettings, a: AppointmentSummary, lang: "en" | "hi"): ApptEmailData {
  const hi = lang === "hi"; const b = brand(env, s, lang);
  const slot = a.request_mode === "slot";
  return {
    name: a.patient_name, reference: a.reference, doctor: (hi ? a.doctor_name_hi : null) || a.doctor_name, date: a.appointment_date,
    time: slot ? a.start_time : a.confirmed_time, window: slot ? null : WINDOW_LABEL[a.session as TimeWindow]?.[lang] ?? a.session,
    url: `${b.base}${hi ? "/hi" : ""}/portal/appointments/${a.reference}/`, payment: paymentStateText(paymentState(a.payment_status), lang),
  };
}

export async function emailAppointment(db: Db, env: Partial<CloudflareEnv>, s: SiteSettings, appointmentId: string, event: "confirmed" | "rescheduled" | "cancelled" | "documents"): Promise<EmailStatus | null> {
  const a = await getAppointmentById(db, appointmentId);
  if (!a) return null;
  const to = await recipient(db, a);
  if (!to) return null;
  const lang = a.locale === "hi" ? "hi" : "en";
  const key = event === "documents" ? undefined : `appt-${event}-${a.id}-${a.appointment_date}-${a.start_time}`;
  return sendEmail(db, env, s.flags, to, appointmentEmail(brand(env, s, lang), lang, event, data(env, s, a, lang)), { idempotencyKey: key, entityType: "appointment", entityId: a.id });
}

export async function emailPayment(db: Db, env: Partial<CloudflareEnv>, s: SiteSettings, appointmentId: string): Promise<EmailStatus | null> {
  const a = await getAppointmentById(db, appointmentId);
  if (!a) return null;
  const to = await recipient(db, a);
  const receipt = (await receiptsFor(db, a.id)).find((r) => r.kind === "payment");
  if (!to || !receipt) return null;
  const lang = a.locale === "hi" ? "hi" : "en";
  return sendEmail(db, env, s.flags, to, paymentEmail(brand(env, s, lang), lang, { ...data(env, s, a, lang), amountPaise: receipt.amount_paise, receiptNumber: receipt.receipt_number }), { idempotencyKey: `payment-${receipt.id}`, entityType: "appointment", entityId: a.id });
}

/** For use after a booking action: an email problem never fails the action. */
export async function quietly(p: Promise<unknown>) { try { await p; } catch (e) { console.error("email_dispatch_failed", (e as Error).message); } }
