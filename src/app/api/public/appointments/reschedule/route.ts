import { guardPublic, fail } from "@/lib/server/api";
import { rescheduleSchema } from "@/lib/validation";
import { rescheduleAppointment, bookingMode, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";
import { emailAppointment, quietly } from "@/lib/server/appointment-emails";
import { publicRules } from "@/lib/server/booking-config";
import { notFound, ownershipProblem, patientAppointment, viewResponse } from "@/lib/server/patient-api";

// POST /api/public/appointments/reschedule — moves the booking to another open slot (stays confirmed) or preferred window.
export async function POST(req: Request) {
  const g = await guardPublic(req, rescheduleSchema, { bucket: "resched", limit: 8, windowSec: 600 });
  if (!g.ok) return g.res;
  const { db } = g.ctx;
  const s = await loadSettings(db);
  const { a, secret } = await patientAppointment(g.ctx, g.data);
  if (!a) return notFound();
  const denied = await ownershipProblem(a);
  if (denied) return denied;
  const mode = await bookingMode(db, s.flags, a.any_doctor ? null : a.doctor_id);
  if ((mode === "slot") !== Boolean(g.data.startTime)) return fail(409, "slot_unavailable", "Available times have changed. Please choose the time again.");
  try {
    const moved = await rescheduleAppointment(db, a.id, g.data.date, (g.data.startTime ?? g.data.window)!, publicRules(s), { type: "patient" });
    await audit(db, { actorLabel: "patient", action: "appointment.rescheduled_by_patient", entityType: "appointments", entityId: a.id, summary: `${a.reference} -> ${moved.appointment_date} ${moved.start_time}`, ipHash: g.ctx.ipHash });
    await quietly(emailAppointment(db, g.ctx.env, s, moved.id, "rescheduled"));
    return viewResponse(g.ctx, req, moved, secret, g.data.locale ?? "en");
  } catch (e) {
    if (e instanceof BookingError) return fail(409, e.code, e.message);
    throw e;
  }
}
