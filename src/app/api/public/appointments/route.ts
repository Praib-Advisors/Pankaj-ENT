import { guardPublic, json, fail } from "@/lib/server/api";
import { appointmentRequestSchema } from "@/lib/validation";
import { createAppointment, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { notifyAppointmentRequested } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { sha256Hex } from "@/lib/server/crypto";
import { findOne } from "@/lib/server/mongo";

// POST /api/public/appointments — create an appointment REQUEST (reception confirms by phone).
export async function POST(req: Request) {
  const g = await guardPublic(req, appointmentRequestSchema, { bucket: "appt", limit: 10, windowSec: 600, turnstile: true });
  if (!g.ok) return g.res;
  const { db, env, ipHash, userAgent } = g.ctx;
  const d = g.data;
  const s = await loadSettings(db);
  if (!s.flags.online_booking) return fail(503, "booking_closed", "Online booking is currently unavailable. Please call the hospital.");
  if (!(await rateLimit(db, `appt-phone:${await sha256Hex(d.phone)}`, s.booking.max_requests_per_phone_per_day, 86400))) {
    return fail(429, "too_many_requests_for_number", "Too many requests for this mobile number today. Please call the hospital.");
  }
  const doctor = await findOne<{ consultation_fee_paise: number | null }>(db, "doctors", { id: d.doctorId }, { fields: ["consultation_fee_paise"] });
  try {
    const { appointment, replay } = await createAppointment(db, {
      idempotencyKey: d.idempotencyKey, doctorId: d.doctorId, specialityId: d.specialityId ?? null, treatmentId: d.treatmentId ?? null,
      date: d.date, startTime: d.startTime, name: d.name, phone: d.phone, email: d.email, visitType: d.visitType, locale: d.locale, source: "web",
      consent: { noticeVersion: s.privacyNoticeVersion, ipHash, userAgent }, feePaise: doctor?.consultation_fee_paise ?? s.consultationFeePaise,
    }, { advanceDays: s.booking.advance_days, minNoticeMinutes: s.booking.min_notice_minutes });
    if (!replay) {
      const base = (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
      await notifyAppointmentRequested(db, env, s.flags, appointment, { email: d.email, statusUrl: `${base}${d.locale === "hi" ? "/hi" : ""}/appointment-status/`, phoneDisplay: s.hospital.phoneDisplay, locale: d.locale });
    }
    return json({
      reference: appointment.reference, status: appointment.status, date: appointment.appointment_date, startTime: appointment.start_time,
      session: appointment.session, doctor: appointment.doctor_name, feePaise: appointment.fee_paise, replay,
    }, replay ? 200 : 201);
  } catch (e) {
    if (e instanceof BookingError) {
      const status = e.code === "duplicate_booking" ? 409 : e.code === "slot_full" ? 409 : 400;
      return fail(status, e.code, e.message);
    }
    console.error("appointment_create_failed", (e as Error).message);
    return fail(500, "server_error", "We could not save your request. Please call the hospital.");
  }
}
