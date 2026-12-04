// Data retention purge. Periods come from website_settings.retention (default 180 days for patient-submitted data).
// Appointments that have payment records are kept (financial records); everything else is removed after the period.
import type { Db } from "./db";
import { addDays, todayIST } from "../time";

export interface RetentionPolicy { appointment_days: number; enquiry_days: number; notification_log_days: number; audit_log_days: number }

export async function purgeExpired(db: Db, policy: RetentionPolicy, now = new Date()): Promise<Record<string, number>> {
  const today = todayIST(now);
  const iso = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
  const n = async (sql: string, ...p: unknown[]) => (await db.prepare(sql).bind(...p).run()).meta.changes;
  const out: Record<string, number> = {};
  out.appointments = await n(
    `DELETE FROM appointments WHERE appointment_date < ? AND status IN ('completed','cancelled','no_show')
     AND NOT EXISTS (SELECT 1 FROM payment_orders o WHERE o.appointment_id = appointments.id)
     AND NOT EXISTS (SELECT 1 FROM payment_receipts r WHERE r.appointment_id = appointments.id)
     AND NOT EXISTS (SELECT 1 FROM refunds f WHERE f.appointment_id = appointments.id)`, addDays(today, -policy.appointment_days));
  out.slots = await n("DELETE FROM appointment_slots WHERE date < ? AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = appointment_slots.id)", addDays(today, -policy.appointment_days));
  out.patients = await n("DELETE FROM patients WHERE created_at < ? AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.patient_id = patients.id)", iso(policy.appointment_days));
  out.enquiries = await n("DELETE FROM enquiries WHERE status = 'closed' AND updated_at < ?", iso(policy.enquiry_days));
  out.notification_logs = await n("DELETE FROM notification_logs WHERE created_at < ?", iso(policy.notification_log_days));
  out.audit_logs = await n("DELETE FROM audit_logs WHERE created_at < ?", iso(policy.audit_log_days));
  out.sessions = await n("DELETE FROM sessions WHERE expires_at < ? OR revoked_at IS NOT NULL AND revoked_at < ?", iso(1), iso(30));
  out.patient_sessions = await n("DELETE FROM patient_sessions WHERE expires_at < ?", iso(1));
  out.patient_auth_tokens = await n("DELETE FROM patient_auth_tokens WHERE expires_at < ?", iso(7));
  out.email_test_outbox = await n("DELETE FROM email_test_outbox WHERE created_at < ?", iso(7));
  out.otp_challenges = await n("DELETE FROM otp_challenges WHERE expires_at < ?", iso(1));
  out.rate_limits = await n("DELETE FROM rate_limits WHERE window_start < ?", Math.floor(now.getTime() / 1000) - 86400 * 2);
  out.webhook_events = await n("DELETE FROM webhook_events WHERE received_at < ?", iso(90));
  return out;
}
