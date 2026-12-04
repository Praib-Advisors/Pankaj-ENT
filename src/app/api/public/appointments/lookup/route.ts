import { guardPublic } from "@/lib/server/api";
import { patientAccessSchema } from "@/lib/validation";
import { notFound, patientAppointment, viewResponse } from "@/lib/server/patient-api";
import { sweepExpiredHolds } from "@/lib/server/booking";

// POST /api/public/appointments/lookup — booking number AND (registered mobile OR secret link token).
// Returns only that patient's own booking, its permitted actions, slip and receipts.
export async function POST(req: Request) {
  const g = await guardPublic(req, patientAccessSchema, { bucket: "lookup", limit: 30, windowSec: 600 });
  if (!g.ok) return g.res;
  await sweepExpiredHolds(g.ctx.db);
  const { a, secret } = await patientAppointment(g.ctx, g.data);
  if (!a) return notFound();
  return viewResponse(g.ctx, req, a, secret, g.data.locale ?? (a.locale === "hi" ? "hi" : "en"));
}
