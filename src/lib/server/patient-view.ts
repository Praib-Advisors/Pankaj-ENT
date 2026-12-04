// What a patient who proved access (booking number + mobile or secret link) may see and do with one appointment.
import type { Db } from "./db";
import { isAwaitingPayment, type AppointmentSummary } from "./booking";
import type { SiteSettings } from "./settings";
import { appointmentAccessToken } from "./appointment-access";
import { buildReceiptDocs, buildSlipDoc } from "./documents";
import { hasPendingRefund } from "./receipts";
import { onlinePaymentReady } from "./booking-config";
import { nowTimeIST, timeToMinutes, todayIST } from "../time";
import { paymentState, type DocLang, type PaymentState, type ReceiptDoc, type SlipDoc } from "../documents/model";

export interface PatientView {
  reference: string;
  accessToken: string;
  status: string;
  awaitingPayment: boolean;
  holdExpiresAt: string | null;
  cancelReason: string | null;
  attention: string | null;
  date: string;
  startTime: string;
  endTime: string | null;
  session: string;
  requestMode: string;
  confirmedTime: string | null;
  doctor: string;
  doctorId: string;
  anyDoctor: boolean;
  department: string | null;
  name: string;
  visitType: string;
  token: { number: number; status: string } | null;
  feePaise: number | null;
  paymentState: PaymentState;
  paymentMethod: string | null;
  /** Online payment can be started (or retried) now. */
  canPayOnline: boolean;
  /** An unpaid online booking can switch to Pay at Hospital. */
  canPayAtHospital: boolean;
  canCancel: boolean;
  canReschedule: boolean;
  slip: SlipDoc;
  receipts: ReceiptDoc[];
}

const ACTIVE = ["requested", "pending_confirmation", "confirmed", "rescheduled"];

export async function patientView(db: Db, env: Partial<CloudflareEnv>, s: SiteSettings, a: AppointmentSummary, o: { lang: DocLang; siteUrl: string; secret: string; now?: Date }): Promise<PatientView> {
  const now = o.now ?? new Date();
  const [token, refundPending, slip, receipts, accessToken] = await Promise.all([
    db.prepare("SELECT token_number, status FROM opd_tokens WHERE appointment_id = ?").bind(a.id).first<{ token_number: number; status: string }>(),
    hasPendingRefund(db, a.id),
    buildSlipDoc(db, a, s, { siteUrl: o.siteUrl, secret: o.secret, lang: o.lang, now }),
    buildReceiptDocs(db, a, s, { siteUrl: o.siteUrl, secret: o.secret, lang: o.lang }),
    appointmentAccessToken(o.secret, a.id),
  ]);
  const holding = isAwaitingPayment(a) && (a.hold_expires_at ?? "") > now.toISOString();
  const expired = a.status === "cancelled" && a.cancel_reason === "reservation_expired";
  const unpaid = !["paid", "refunded", "partially_refunded"].includes(a.payment_status);
  const active = ACTIVE.includes(a.status);
  const upcoming = a.appointment_date > todayIST(now) || (a.appointment_date === todayIST(now) && (a.request_mode !== "slot" || timeToMinutes(a.start_time) > timeToMinutes(nowTimeIST(now))));
  return {
    reference: a.reference, accessToken, status: a.status, awaitingPayment: isAwaitingPayment(a), holdExpiresAt: holding ? a.hold_expires_at : null,
    cancelReason: a.cancel_reason, attention: a.attention,
    date: a.appointment_date, startTime: a.start_time, endTime: a.end_time, session: a.session, requestMode: a.request_mode, confirmedTime: a.confirmed_time,
    doctor: o.lang === "hi" ? a.doctor_name_hi || a.doctor_name : a.doctor_name, doctorId: a.doctor_id, anyDoctor: a.any_doctor === 1,
    department: (o.lang === "hi" ? a.treatment_name_hi || a.treatment_name : a.treatment_name) ?? (o.lang === "hi" ? a.speciality_name_hi || a.speciality_name : a.speciality_name),
    name: a.patient_name, visitType: a.visit_type, token: token ? { number: token.token_number, status: token.status } : null,
    feePaise: a.fee_paise, paymentState: paymentState(a.payment_status, refundPending), paymentMethod: a.payment_method,
    canPayOnline: onlinePaymentReady(s, env) && unpaid && Boolean(a.fee_paise) && upcoming && (holding || (active && a.request_mode === "slot" && !isAwaitingPayment(a))),
    canPayAtHospital: unpaid && upcoming && (holding || expired || (isAwaitingPayment(a) && !holding)),
    canCancel: active && upcoming,
    canReschedule: active && upcoming && !isAwaitingPayment(a),
    slip, receipts,
  };
}
