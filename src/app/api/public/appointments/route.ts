import { guardPublic, json, fail } from "@/lib/server/api";
import { appointmentRequestSchema } from "@/lib/validation";
import { createAppointment, bookingMode, defaultDoctorId, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { notifyAppointmentRequested } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { sha256Hex } from "@/lib/server/crypto";

// POST /api/public/appointments — saves an appointment REQUEST (the hospital confirms it).
export async function POST(req: Request) {
  const g = await guardPublic(req, appointmentRequestSchema, { bucket: "appt", limit: 10, windowSec: 600, turnstile: true });
  if (!g.ok) return g.res;
  const { db, env, ipHash, userAgent } = g.ctx;
  const d = g.data;
  const s = await loadSettings(db);
  if (!s.flags.online_booking) return fail(503, "booking_closed", "Online booking is currently unavailable. Please call the hospital.");

  // A retry of an already-saved request must not count against the daily limit.
  const saved = await db.prepare("SELECT 1 AS x FROM appointments WHERE idempotency_key = ?").bind(d.idempotencyKey).first();
  if (!saved && !(await rateLimit(db, `appt-phone:${await sha256Hex(d.phone)}`, s.booking.max_requests_per_phone_per_day, 86400))) {
    return fail(429, "too_many_requests_for_number", "Too many requests for this mobile number today. Please call the hospital.");
  }

  const anyDoctor = d.doctorId === "any";
  const doctorId = anyDoctor ? await defaultDoctorId(db) : d.doctorId;
  if (!doctorId) return fail(503, "doctor_unavailable", "Online requests are unavailable. Please call the hospital.");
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

  const doctor = await db.prepare("SELECT consultation_fee_paise FROM doctors WHERE id = ?").bind(doctorId).first<{ consultation_fee_paise: number | null }>();
  try {
    const { appointment: a, replay } = await createAppointment(db, {
      idempotencyKey: d.idempotencyKey, doctorId, anyDoctor, specialityId, treatmentId,
      date: d.date, startTime: d.startTime, window: d.window, name: d.name, age: d.age, message: d.message, entryPoint: d.entryPoint,
      phone: d.phone, email: d.email, visitType: d.visitType, locale: d.locale, source: "web",
      consent: { noticeVersion: s.privacyNoticeVersion, ipHash, userAgent }, feePaise: doctor?.consultation_fee_paise ?? s.consultationFeePaise,
    }, { advanceDays: s.booking.advance_days, minNoticeMinutes: s.booking.min_notice_minutes, strict: mode === "slot" });
    if (!replay) {
      const base = (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
      await notifyAppointmentRequested(db, env, s.flags, a, { email: d.email, statusUrl: `${base}${d.locale === "hi" ? "/hi" : ""}/appointment-status/`, phoneDisplay: s.hospital.phoneDisplay, locale: d.locale });
    }
    return json({
      reference: a.reference, status: a.status, date: a.appointment_date, startTime: a.start_time, session: a.session, requestMode: a.request_mode, anyDoctor: a.any_doctor === 1, replay,
    }, replay ? 200 : 201);
  } catch (e) {
    if (e instanceof BookingError) {
      const status = e.code === "duplicate_booking" || e.code === "slot_full" ? 409 : 400;
      return fail(status, e.code, e.message);
    }
    console.error("appointment_create_failed", (e as Error).message);
    return fail(500, "server_error", "We could not save your request. Please call the hospital.");
  }
}
