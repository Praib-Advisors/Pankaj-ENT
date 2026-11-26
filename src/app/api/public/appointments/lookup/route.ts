import { guardPublic, json, fail } from "@/lib/server/api";
import { lookupSchema } from "@/lib/validation";
import { lookupAppointment } from "@/lib/server/booking";
import { findOne } from "@/lib/server/mongo";

// POST /api/public/appointments/lookup — requires reference AND mobile; returns only that patient's own booking.
export async function POST(req: Request) {
  const g = await guardPublic(req, lookupSchema, { bucket: "lookup", limit: 15, windowSec: 600 });
  if (!g.ok) return g.res;
  const a = await lookupAppointment(g.ctx.db, g.data.reference, g.data.phone);
  if (!a) return fail(404, "not_found", "No appointment matches this reference and mobile number.");
  const token = await findOne<{ token_number: number; status: string }>(g.ctx.db, "opd_tokens", { appointment_id: a.id }, { fields: ["token_number", "status"] });
  return json({
    reference: a.reference, status: a.status, date: a.appointment_date, startTime: a.start_time, session: a.session,
    doctor: a.doctor_name, doctorId: a.doctor_id, department: a.speciality_name, name: a.patient_name, visitType: a.visit_type,
    token: token ? { number: token.token_number, status: token.status } : null,
    payable: Boolean(a.fee_paise) && a.payment_status !== "paid" && ["requested", "pending_confirmation", "confirmed", "rescheduled"].includes(a.status), feePaise: a.fee_paise, paymentStatus: a.payment_status,
  });
}
