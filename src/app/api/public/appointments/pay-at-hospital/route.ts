import { guardPublic, fail } from "@/lib/server/api";
import { patientAccessSchema } from "@/lib/validation";
import { switchToPayAtHospital, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";
import { emailAppointment, quietly } from "@/lib/server/appointment-emails";
import { notFound, ownershipProblem, patientAppointment, viewResponse } from "@/lib/server/patient-api";

// POST /api/public/appointments/pay-at-hospital — an unpaid online booking (payment failed or abandoned) is confirmed with
// payment at the hospital instead, when the hospital allows it. A released slot is taken again only if it is still free.
export async function POST(req: Request) {
  const g = await guardPublic(req, patientAccessSchema, { bucket: "pay-hospital", limit: 10, windowSec: 600 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  if (!s.appointment.pay_at_hospital) return fail(409, "not_allowed", "Please complete the payment online, or call the hospital.");
  const { a, secret } = await patientAppointment(g.ctx, g.data);
  if (!a) return notFound();
  const denied = await ownershipProblem(a);
  if (denied) return denied;
  try {
    const c = await switchToPayAtHospital(g.ctx.db, a.id);
    await audit(g.ctx.db, { actorLabel: "patient", action: "appointment.pay_at_hospital", entityType: "appointments", entityId: a.id, summary: a.reference, ipHash: g.ctx.ipHash });
    await quietly(emailAppointment(g.ctx.db, g.ctx.env, s, c.id, "confirmed"));
    return viewResponse(g.ctx, req, c, secret, g.data.locale ?? "en");
  } catch (e) {
    if (e instanceof BookingError) return fail(409, e.code, e.message);
    throw e;
  }
}
