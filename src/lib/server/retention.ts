// Data retention purge. Periods come from website_settings.retention (default 180 days for patient-submitted data).
// Appointments that have payment records are kept (financial records); everything else is removed after the period.
import type { Db } from "./mongo";
import { findMany, remove } from "./mongo";
import { addDays, todayIST } from "../time";

export interface RetentionPolicy { appointment_days: number; enquiry_days: number; notification_log_days: number; audit_log_days: number }

export async function purgeExpired(db: Db, policy: RetentionPolicy, now = new Date()): Promise<Record<string, number>> {
  const today = todayIST(now);
  const iso = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
  const out: Record<string, number> = {};
  const idsOf = async (name: Parameters<typeof findMany>[1], filter: Record<string, unknown>, field = "id") =>
    (await findMany<Record<string, string>>(db, name, filter, { fields: [field] })).map((r) => r[field]!);
  const cutoffDate = addDays(today, -policy.appointment_days);

  // Finished appointments older than the period, except those with payment records.
  const paid = await idsOf("payment_orders", {}, "appointment_id");
  const expired = await idsOf("appointments", { appointment_date: { $lt: cutoffDate }, status: { $in: ["completed", "cancelled", "no_show"] }, id: { $nin: paid } });
  await remove(db, "appointment_status_history", { appointment_id: { $in: expired } });
  await remove(db, "opd_tokens", { appointment_id: { $in: expired } });
  out.appointments = await remove(db, "appointments", { id: { $in: expired } });

  const usedSlots = await idsOf("appointments", {}, "slot_id");
  out.slots = await remove(db, "appointment_slots", { date: { $lt: cutoffDate }, id: { $nin: usedSlots } });

  const withAppointments = await idsOf("appointments", {}, "patient_id");
  const oldPatients = await idsOf("patients", { created_at: { $lt: iso(policy.appointment_days) }, id: { $nin: withAppointments } });
  await db.c("consent_records").updateMany({ patient_id: { $in: oldPatients } }, { $set: { patient_id: null } });
  out.patients = await remove(db, "patients", { id: { $in: oldPatients } });

  out.enquiries = await remove(db, "enquiries", { status: "closed", updated_at: { $lt: iso(policy.enquiry_days) } });
  out.notification_logs = await remove(db, "notification_logs", { created_at: { $lt: iso(policy.notification_log_days) } });
  out.audit_logs = await remove(db, "audit_logs", { created_at: { $lt: iso(policy.audit_log_days) } });
  out.sessions = await remove(db, "sessions", { $or: [{ expires_at: { $lt: iso(1) } }, { revoked_at: { $type: "string", $lt: iso(30) } }] });
  out.patient_sessions = await remove(db, "patient_sessions", { expires_at: { $lt: iso(1) } });
  out.otp_challenges = await remove(db, "otp_challenges", { expires_at: { $lt: iso(1) } });
  out.rate_limits = await remove(db, "rate_limits", { window_start: { $lt: Math.floor(now.getTime() / 1000) - 86400 * 2 } });
  out.webhook_events = await remove(db, "webhook_events", { received_at: { $lt: iso(90) } });
  return out;
}
