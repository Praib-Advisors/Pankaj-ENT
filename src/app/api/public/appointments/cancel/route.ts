import { guardPublic, json, fail } from "@/lib/server/api";
import { lookupSchema } from "@/lib/validation";
import { cancelByPatient, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";

// POST /api/public/appointments/cancel — patient cancellation (reference + mobile), subject to the cut-off.
export async function POST(req: Request) {
  const g = await guardPublic(req, lookupSchema, { bucket: "cancel", limit: 8, windowSec: 600 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  try {
    const a = await cancelByPatient(g.ctx.db, g.data.reference, g.data.phone, s.booking.cancel_cutoff_minutes);
    await audit(g.ctx.db, { actorLabel: "patient", action: "appointment.cancelled_by_patient", entityType: "appointment", entityId: a.id, summary: a.reference, ipHash: g.ctx.ipHash });
    return json({ reference: a.reference, status: a.status });
  } catch (e) {
    if (e instanceof BookingError) return fail(e.code === "not_found" ? 404 : 409, e.code, e.message);
    throw e;
  }
}
