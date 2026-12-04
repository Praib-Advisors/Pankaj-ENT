import { json, fail } from "@/lib/server/api";
import { referenceSchema } from "@/lib/validation";
import { guardPatient } from "@/lib/server/portal-api";
import { getAppointmentByReference } from "@/lib/server/booking";
import { emailAppointment } from "@/lib/server/appointment-emails";
import { loadSettings } from "@/lib/server/settings";

// POST /api/portal/email-link — emails the patient a link to their own slip and receipts (login required to open it).
export async function POST(req: Request) {
  const g = await guardPatient(req, referenceSchema, { bucket: "email-link", limit: 5, windowSec: 3600 });
  if (!g.ok) return g.res;
  const a = await getAppointmentByReference(g.ctx.db, g.data.reference);
  if (!a || a.account_id !== g.me.account.id) return fail(404, "not_found", "Appointment not found.");
  const delivery = await emailAppointment(g.ctx.db, g.ctx.env, await loadSettings(g.ctx.db), a.id, "documents");
  if (!delivery) return fail(409, "no_email", "Add and verify an email address in My Profile first.");
  return json({ delivery });
}
