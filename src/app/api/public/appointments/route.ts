import { guardPublic, fail } from "@/lib/server/api";
import { appointmentRequestSchema } from "@/lib/validation";
import { createAppointment, bookingMode, defaultDoctorId, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { notify, notifyAppointmentRequested } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { sha256Hex } from "@/lib/server/crypto";
import { consultationFee, paymentChoices, publicRules } from "@/lib/server/booking-config";
import { siteBase, viewResponse } from "@/lib/server/patient-api";
import { sessionSecret } from "@/lib/server/context";
import { statusUrl } from "@/lib/server/appointment-access";
import { timeText } from "@/lib/appointments";
import { currentPatient } from "@/lib/server/patient-session";
import { rememberFromBooking } from "@/lib/server/accounts";
import { emailAppointment, quietly } from "@/lib/server/appointment-emails";

// POST /api/public/appointments
// A doctor with entered availability: the chosen slot is validated and reserved atomically, then CONFIRMED at once
// (Pay at Hospital) or HELD for a few minutes while the patient pays online. A doctor without availability: a preferred-time
// REQUEST that reception confirms. The fee is always computed here, never taken from the browser.
export async function POST(req: Request) {
  const g = await guardPublic(req, appointmentRequestSchema, { bucket: "appt", limit: 10, windowSec: 600, turnstile: true });
  if (!g.ok) return g.res;
  const { db, env, ipHash, userAgent } = g.ctx;
  const d = g.data;
  // Booking requires a signed-in patient account (walk-in and telephone bookings are made by staff in the admin panel).
  const me = await currentPatient();
  if (!me) return fail(401, "auth_required", "Please log in or create an account to book an appointment.");
  const s = await loadSettings(db);
  if (!s.flags.online_booking) return fail(503, "booking_closed", "Online booking is currently unavailable. Please call the hospital.");

  // A retry of an already-saved booking must not count against the daily limit.
  const saved = await db.prepare("SELECT account_id FROM appointments WHERE idempotency_key = ?").bind(d.idempotencyKey).first<{ account_id: string | null }>();
  if (saved && saved.account_id !== me.account.id) return fail(409, "duplicate_booking", "Please start the booking again.");
  if (!saved && !(await rateLimit(db, `appt-phone:${await sha256Hex(d.phone)}`, s.booking.max_requests_per_phone_per_day, 86400))) {
    return fail(429, "too_many_requests_for_number", "Too many bookings for this mobile number today. Please call the hospital.");
  }

  const anyDoctor = d.doctorId === "any";
  const doctorId = anyDoctor ? await defaultDoctorId(db) : d.doctorId;
  if (!doctorId) return fail(503, "doctor_unavailable", "Online booking is unavailable. Please call the hospital.");
  const mode = await bookingMode(db, s.flags, anyDoctor ? null : doctorId);
  if (!saved && (mode === "slot") !== Boolean(d.startTime)) return fail(409, "slot_unavailable", "Available times have changed. Please choose the time again.");

  // The service decides the department; ids sent by the browser are verified against published records.
  let specialityId = d.specialityId ?? null;
  const treatmentId = d.treatmentId ?? null;
  if (treatmentId) {
    const t = await db.prepare("SELECT speciality_id FROM treatments WHERE id = ? AND status = 'published'").bind(treatmentId).first<{ speciality_id: string | null }>();
    if (!t) return fail(422, "invalid_input", "Please choose a speciality from the list.");
    specialityId = t.speciality_id;
  } else if (specialityId && !(await db.prepare("SELECT 1 AS x FROM specialities WHERE id = ? AND status = 'published'").bind(specialityId).first())) {
    return fail(422, "invalid_input", "Please choose a speciality from the list.");
  }

  const fee = await consultationFee(db, s, doctorId, d.visitType);
  const choices = paymentChoices(s, env, fee);
  let paymentMethod: "hospital" | "online" = d.paymentMethod ?? (choices.hospital ? "hospital" : "online");
  if (mode === "preference") paymentMethod = "hospital";
  if (!saved && mode === "slot" && !choices[paymentMethod]) {
    return fail(409, "payment_method_unavailable", paymentMethod === "online" ? "Online payment is not available right now. Please choose Pay at Hospital." : "Please pay online to complete this booking.");
  }

  try {
    const { appointment: a, replay } = await createAppointment(db, {
      idempotencyKey: d.idempotencyKey, doctorId, anyDoctor, specialityId, treatmentId,
      date: d.date, startTime: d.startTime, window: d.window, name: d.name, age: d.age, gender: s.appointment.collect_gender ? d.gender ?? null : null,
      message: d.message, entryPoint: d.entryPoint, phone: d.phone, email: d.email, visitType: d.visitType, locale: d.locale, source: "web",
      consent: { noticeVersion: s.privacyNoticeVersion, ipHash, userAgent }, feePaise: fee, accountId: me.account.id,
      confirm: mode === "slot" ? { paymentMethod, holdMinutes: s.appointment.hold_minutes } : undefined,
    }, publicRules(s));
    const secret = await sessionSecret();
    if (!replay) {
      await rememberFromBooking(db, me.account.id, { name: d.name, age: d.age, gender: d.gender });
      if (a.status === "confirmed") await quietly(emailAppointment(db, env, s, a.id, "confirmed"));
      const link = await statusUrl(siteBase(env, req), secret, a, d.locale);
      if (a.status === "requested") {
        await notifyAppointmentRequested(db, env, s.flags, a, { email: d.email, statusUrl: link, phoneDisplay: s.hospital.phoneDisplay, locale: d.locale });
      } else if (a.status === "confirmed") {
        // Sent only where the hospital configured an approved provider/template; every attempt is logged truthfully.
        const vars = { reference: a.reference, name: a.patient_name, date: a.appointment_date, time: timeText(a), doctor: a.doctor_name, phone: s.hospital.phoneDisplay, status_url: link };
        await Promise.allSettled((["sms", "whatsapp"] as const).map((channel) => notify(db, env, s.flags, { templateKey: "appointment_confirmed", channel, to: a.patient_phone, vars, locale: d.locale, entityType: "appointment", entityId: a.id })));
      }
    }
    return viewResponse(g.ctx, req, a, secret, d.locale, { replay }, replay ? 200 : 201);
  } catch (e) {
    if (e instanceof BookingError) {
      const status = e.code === "duplicate_booking" || e.code === "slot_full" ? 409 : 400;
      return fail(status, e.code, e.message);
    }
    console.error("appointment_create_failed", (e as Error).message);
    return fail(500, "server_error", "We could not save your booking. Please call the hospital.");
  }
}
