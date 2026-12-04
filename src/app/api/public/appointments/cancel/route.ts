import { guardPublic, fail } from "@/lib/server/api";
import { patientAccessSchema } from "@/lib/validation";
import { cancelAppointmentForPatient, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";
import { emailAppointment, quietly } from "@/lib/server/appointment-emails";
import { notFound, ownershipProblem, patientAppointment, viewResponse } from "@/lib/server/patient-api";

// POST /api/public/appointments/cancel — patient cancellation, subject to the hospital's cancellation cut-off.
export async function POST(req: Request) {
  const g = await guardPublic(req, patientAccessSchema, { bucket: "cancel", limit: 8, windowSec: 600 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  const { a, secret } = await patientAppointment(g.ctx, g.data);
  if (!a) return notFound();
  const denied = await ownershipProblem(a);
  if (denied) return denied;
  try {
    const c = await cancelAppointmentForPatient(g.ctx.db, a, s.booking.cancel_cutoff_minutes);
    await audit(g.ctx.db, { actorLabel: "patient", action: "appointment.cancelled_by_patient", entityType: "appointments", entityId: c.id, summary: c.reference, ipHash: g.ctx.ipHash });
    await quietly(emailAppointment(g.ctx.db, g.ctx.env, s, c.id, "cancelled"));
    return viewResponse(g.ctx, req, c, secret, g.data.locale ?? "en");
  } catch (e) {
    if (e instanceof BookingError) return fail(e.code === "not_found" ? 404 : 409, e.code, e.message);
    throw e;
  }
}
