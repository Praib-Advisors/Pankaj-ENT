// Builds the appointment slip and receipt models for someone already authorised to see the booking
// (the patient with the booking number + mobile/token, or staff with access to the appointment).
import type { Db } from "./db";
import type { AppointmentSummary } from "./booking";
import { isAwaitingPayment } from "./booking";
import type { SiteSettings } from "./settings";
import { statusUrl } from "./appointment-access";
import { receiptsFor, refundsFor } from "./receipts";
import { minutesToTime, timeToMinutes } from "../time";
import { docTime, label, paymentState, type DocLang, type HospitalDoc, type ReceiptDoc, type SlipDoc } from "../documents/model";

/** The hospital's official website (printed on documents). The QR/status link uses the deployment address instead. */
export const OFFICIAL_WEBSITE = "https://pankajent.com";

export function hospitalDoc(s: SiteSettings, lang: DocLang): HospitalDoc {
  const h = s.hospital; const hi = lang === "hi";
  return {
    name: hi ? h.nameHi || h.name : h.name,
    tagline: null, // no official tagline has been supplied
    addressLines: [
      hi ? h.addressLineHi : h.addressLine, // the landmark goes on the second line so the first never reaches the logo
      [hi ? h.landmarkHi : h.landmark, hi ? `लखनऊ, उत्तर प्रदेश – ${h.pincode}` : `${h.city}, ${h.state} – ${h.pincode}`].filter(Boolean).join(", "),
    ],
    phone: h.phone, phoneDisplay: h.phoneDisplay, landline: h.landline || null, landlineDisplay: h.landlineDisplay || null, landline2: h.landline2 || null, landline2Display: h.landline2Display || null,
    whatsapp: h.whatsapp.replace(/\D/g, ""), whatsappDisplay: h.phoneDisplay && h.whatsapp.replace(/\D/g, "") === h.phone.replace(/\D/g, "") ? h.phoneDisplay : `+${h.whatsapp.replace(/\D/g, "")}`,
    email: h.email, website: `${OFFICIAL_WEBSITE}/`, websiteDisplay: OFFICIAL_WEBSITE.replace(/^https?:\/\//, ""), mapUrl: h.mapUrl,
    logo: hi ? "/media/brand/pankaj-ent-logo-hindi.png" : "/media/brand/pankaj-ent-logo.png",
  };
}

function location(s: SiteSettings, lang: DocLang): string {
  const h = s.hospital;
  return lang === "hi"
    ? `${h.nameHi || h.name}, ${[h.addressLineHi, h.landmarkHi].filter(Boolean).join(", ")}, लखनऊ ${h.pincode}`
    : `${h.name}, ${[h.addressLine, h.landmark].filter(Boolean).join(", ")}, ${h.city} ${h.pincode}`;
}

/** Instructions printed on the slip: reporting time, the hospital's own list, cancellation/rescheduling, contact. */
function instructions(s: SiteSettings, lang: DocLang, reporting: string | null): string[] {
  const a = s.appointment; const hi = lang === "hi"; const out: string[] = [];
  if (reporting) out.push(hi ? `कृपया ${docTime(reporting)} तक (अपॉइंटमेंट से ${a.reporting_minutes_before} मिनट पहले) रिसेप्शन पर पहुँचें।` : `Please report at the reception by ${docTime(reporting)} (${a.reporting_minutes_before} minutes before your appointment).`);
  out.push(...(a.instructions[lang] ?? []).filter(Boolean));
  const cutoff = s.booking.cancel_cutoff_minutes;
  const hours = cutoff % 60 === 0 ? `${cutoff / 60} ${hi ? "घंटे" : cutoff === 60 ? "hour" : "hours"}` : `${cutoff} ${hi ? "मिनट" : "minutes"}`;
  // Cancellation and rescheduling: the hospital's own wording when entered, otherwise one line derived from the configured cut-off.
  const cancel = a.cancellation_text[lang]; const move = a.reschedule_text[lang];
  if (cancel || move) out.push(...[cancel, move].filter(Boolean));
  else out.push(hi
    ? `रद्द करने या समय बदलने के लिए इस पर्ची का QR कोड स्कैन करें (अपॉइंटमेंट से कम से कम ${hours} पहले) या अस्पताल को कॉल करें।`
    : `To cancel or reschedule, scan the QR code on this slip at least ${hours} before your appointment, or call the hospital.`);
  return out;
}

const pick = (lang: DocLang, en: string | null, hi: string | null) => (lang === "hi" ? hi || en : en);

export async function buildSlipDoc(db: Db, a: AppointmentSummary, s: SiteSettings, o: { siteUrl: string; secret: string; lang: DocLang; now?: Date }): Promise<SlipDoc> {
  const lang = o.lang;
  const [receipts, refunds] = await Promise.all([receiptsFor(db, a.id), refundsFor(db, a.id)]);
  const paidPaise = receipts.filter((r) => r.kind === "payment").reduce((n, r) => n + r.amount_paise, 0);
  const refundedPaise = receipts.filter((r) => r.kind === "refund").reduce((n, r) => n + r.amount_paise, 0);
  const payment = receipts.find((r) => r.kind === "payment");
  const total = a.fee_paise;
  const slot = a.request_mode === "slot";
  const startTime = slot ? a.start_time : a.confirmed_time;
  const rep = s.appointment.reporting_minutes_before && startTime ? minutesToTime(Math.max(0, timeToMinutes(startTime) - s.appointment.reporting_minutes_before)) : null;
  return {
    lang, hospital: hospitalDoc(s, lang), reference: a.reference, status: a.status, awaitingPayment: isAwaitingPayment(a), requestMode: a.request_mode,
    bookedAt: a.created_at, issuedAt: (o.now ?? new Date()).toISOString(),
    patient: { name: a.patient_name, age: a.patient_age, gender: a.patient_gender, phone: a.patient_phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2"), email: a.patient_email, visitType: a.visit_type === "follow_up" ? "follow_up" : "new" },
    appointment: {
      doctor: pick(lang, a.doctor_name, a.doctor_name_hi)!, designation: pick(lang, a.doctor_designation, a.doctor_designation_hi) || null,
      department: pick(lang, a.speciality_name, a.speciality_name_hi), consultation: pick(lang, a.treatment_name, a.treatment_name_hi) ?? label(lang, "general"),
      date: a.appointment_date, startTime, endTime: slot ? a.end_time : null, window: slot ? null : a.session, reportingTime: rep,
      location: location(s, lang), room: s.appointment.consultation_room || null,
    },
    payment: {
      feePaise: a.fee_paise, totalPaise: total, paidPaise, refundedPaise, outstandingPaise: total == null ? null : Math.max(0, total - paidPaise),
      method: a.payment_method, state: paymentState(a.payment_status, refunds.some((f) => f.status === "pending")),
      transactionRef: payment ? payment.provider_payment_id ?? payment.transaction_ref ?? payment.receipt_number : null,
    },
    instructions: instructions(s, lang, rep),
    footerNote: s.appointment.receipt_footer[lang] || null,
    verifyUrl: await statusUrl(o.siteUrl, o.secret, a, lang),
  };
}

export async function buildReceiptDocs(db: Db, a: AppointmentSummary, s: SiteSettings, o: { siteUrl: string; secret: string; lang: DocLang }): Promise<ReceiptDoc[]> {
  const lang = o.lang;
  const receipts = await receiptsFor(db, a.id);
  const verifyUrl = await statusUrl(o.siteUrl, o.secret, a, lang);
  const byId = new Map(receipts.map((r) => [r.id, r]));
  const slot = a.request_mode === "slot";
  const start = slot ? a.start_time : a.confirmed_time;
  return receipts.map((r) => {
    const fee = r.kind === "payment" ? r.amount_paise : byId.get(r.original_receipt_id ?? "")?.amount_paise ?? r.amount_paise;
    return {
      lang, hospital: hospitalDoc(s, lang), kind: r.kind, receiptNumber: r.receipt_number, originalReceiptNumber: r.original_receipt_id ? byId.get(r.original_receipt_id)?.receipt_number ?? null : null,
      issuedAt: r.issued_at, reference: a.reference, patientName: a.patient_name,
      patientPhone: a.patient_phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2"), patientAge: a.patient_age, patientGender: a.patient_gender, visitType: a.visit_type === "follow_up" ? "follow_up" : "new",
      doctor: pick(lang, a.doctor_name, a.doctor_name_hi)!, doctorDesignation: pick(lang, a.doctor_designation, a.doctor_designation_hi) || null,
      department: pick(lang, a.speciality_name, a.speciality_name_hi), consultation: pick(lang, a.treatment_name, a.treatment_name_hi) ?? label(lang, "general"),
      appointmentDate: a.appointment_date, appointmentTime: start ? (slot && a.end_time ? `${docTime(start)} – ${docTime(a.end_time)}` : docTime(start)) : null,
      location: location(s, lang),
      method: r.method, providerMethod: r.provider_method, providerPaymentId: r.provider_payment_id, transactionRef: r.transaction_ref,
      amountPaise: r.amount_paise, feePaise: fee, receivedPaise: r.kind === "payment" ? r.amount_paise : 0, outstandingPaise: r.kind === "payment" ? Math.max(0, (a.fee_paise ?? r.amount_paise) - r.amount_paise) : 0,
      recordedBy: r.recorded_by_name, note: r.note, verifyUrl,
    };
  });
}
