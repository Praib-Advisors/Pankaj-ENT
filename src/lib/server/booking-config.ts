// Booking rules, fees and payment choices, all read from hospital-entered settings (never hard-coded).
import type { Db } from "./db";
import type { BookingRules } from "./booking";
import type { SiteSettings } from "./settings";
import { paymentCreds } from "./payments";

/** Rules for patients booking online. */
export const publicRules = (s: SiteSettings): BookingRules => ({ advanceDays: s.booking.advance_days, minNoticeMinutes: s.booking.min_notice_minutes, strict: true });
/** Reception may book further ahead and into the slot that has just started (walk-ins). */
export const staffRules = (s: SiteSettings): BookingRules => ({ advanceDays: Math.max(s.booking.advance_days, 90), minNoticeMinutes: -30, strict: true });

/**
 * Consultation fee applicable at booking time, in paise, or null when the hospital has not entered one.
 * New patient: the doctor's fee, else the hospital default. Follow-up: the doctor's follow-up fee, else the hospital's
 * follow-up fee, else the new-patient fee.
 */
export async function consultationFee(db: Db, s: SiteSettings, doctorId: string, visitType: "new" | "follow_up"): Promise<number | null> {
  const d = await db.prepare("SELECT consultation_fee_paise, follow_up_fee_paise FROM doctors WHERE id = ?").bind(doctorId).first<{ consultation_fee_paise: number | null; follow_up_fee_paise: number | null }>();
  const fresh = d?.consultation_fee_paise ?? s.consultationFeePaise ?? null;
  if (visitType === "follow_up") return d?.follow_up_fee_paise ?? s.appointment.follow_up_fee_paise ?? fresh;
  return fresh;
}

/** Online payment needs the flag AND credentials; it is never mandatory. */
export function onlinePaymentReady(s: SiteSettings, env: Partial<CloudflareEnv>): boolean {
  return Boolean(s.flags.online_payment) && Boolean(paymentCreds(env));
}

/** Payment choices for a booking with this fee. Pay at Hospital is always kept when online payment is not possible. */
export function paymentChoices(s: SiteSettings, env: Partial<CloudflareEnv>, feePaise: number | null): { online: boolean; hospital: boolean } {
  const online = onlinePaymentReady(s, env) && Boolean(feePaise && feePaise > 0);
  return { online, hospital: s.appointment.pay_at_hospital || !online };
}
