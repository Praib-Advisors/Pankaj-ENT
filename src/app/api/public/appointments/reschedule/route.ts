import { guardPublic, json, fail } from "@/lib/server/api";
import { rescheduleSchema } from "@/lib/validation";
import { lookupAppointment, rescheduleAppointment, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";

// POST /api/public/appointments/reschedule — moves the request to a new available session/slot; reception re-confirms.
export async function POST(req: Request) {
  const g = await guardPublic(req, rescheduleSchema, { bucket: "resched", limit: 8, windowSec: 600 });
  if (!g.ok) return g.res;
  const { db } = g.ctx;
  const s = await loadSettings(db);
  const a = await lookupAppointment(db, g.data.reference, g.data.phone);
  if (!a) return fail(404, "not_found", "No appointment matches this reference and mobile number.");
  try {
    const moved = await rescheduleAppointment(db, a.id, g.data.date, g.data.startTime, { advanceDays: s.booking.advance_days, minNoticeMinutes: s.booking.min_notice_minutes }, { type: "patient" });
    await audit(db, { actorLabel: "patient", action: "appointment.rescheduled_by_patient", entityType: "appointment", entityId: a.id, summary: `${a.reference} -> ${moved.appointment_date} ${moved.start_time}`, ipHash: g.ctx.ipHash });
    return json({ reference: moved.reference, status: moved.status, date: moved.appointment_date, startTime: moved.start_time, session: moved.session });
  } catch (e) {
    if (e instanceof BookingError) return fail(409, e.code, e.message);
    throw e;
  }
}
