import { guardPublic, json, fail } from "@/lib/server/api";
import { lookupSchema } from "@/lib/validation";
import { lookupAppointment } from "@/lib/server/booking";

// POST /api/public/appointments/lookup — requires reference AND mobile; returns only that patient's own booking.
export async function POST(req: Request) {
  const g = await guardPublic(req, lookupSchema, { bucket: "lookup", limit: 15, windowSec: 600 });
  if (!g.ok) return g.res;
  const a = await lookupAppointment(g.ctx.db, g.data.reference, g.data.phone);
  if (!a) return fail(404, "not_found", "No appointment matches this reference and mobile number.");
  const token = await g.ctx.db.prepare("SELECT token_number, status FROM opd_tokens WHERE appointment_id = ?").bind(a.id).first<{ token_number: number; status: string }>();
  return json({
    reference: a.reference, status: a.status, date: a.appointment_date, startTime: a.start_time, session: a.session,
    doctor: a.doctor_name, doctorId: a.doctor_id, anyDoctor: a.any_doctor === 1, requestMode: a.request_mode, confirmedTime: a.confirmed_time, department: a.treatment_name ?? a.speciality_name, name: a.patient_name, visitType: a.visit_type,
    token: token ? { number: token.token_number, status: token.status } : null,
    payable: Boolean(a.fee_paise) && a.payment_status !== "paid" && ["requested", "pending_confirmation", "confirmed", "rescheduled"].includes(a.status), feePaise: a.fee_paise, paymentStatus: a.payment_status,
  });
}
