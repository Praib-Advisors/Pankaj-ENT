import { guardPublic, json, fail } from "@/lib/server/api";
import { patientAccessSchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { createOrder, paymentCreds, PaymentError } from "@/lib/server/payments";
import { isAwaitingPayment, sweepExpiredHolds } from "@/lib/server/booking";
import { notFound, ownershipProblem, patientAppointment } from "@/lib/server/patient-api";

// POST /api/payments/order — creates (or reuses) a Razorpay order for the appointment's stored fee. The amount is never read from the request.
export async function POST(req: Request) {
  const g = await guardPublic(req, patientAccessSchema, { bucket: "pay-order", limit: 10, windowSec: 900 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  const creds = paymentCreds(g.ctx.env);
  if (!s.flags.online_payment || !creds) return fail(503, "payments_unavailable", "Online payment is not available. Please pay at the hospital.");
  await sweepExpiredHolds(g.ctx.db);
  const { a } = await patientAppointment(g.ctx, g.data);
  if (!a) return notFound();
  const denied = await ownershipProblem(a);
  if (denied) return denied;
  if (a.status === "cancelled" && a.cancel_reason === "reservation_expired") return fail(409, "hold_expired", "The reserved time was released because payment was not completed in time.");
  if (["cancelled", "completed", "no_show"].includes(a.status)) return fail(409, "not_payable", "This appointment can no longer be paid online.");
  if (a.request_mode !== "slot" && !isAwaitingPayment(a)) return fail(409, "not_payable", "This request is not confirmed yet. Please pay at the hospital.");
  try {
    const o = await createOrder(g.ctx.db, creds, { id: a.id, reference: a.reference, fee_paise: a.fee_paise, payment_status: a.payment_status });
    return json({ orderId: o.orderId, amountPaise: o.amountPaise, keyId: o.keyId, reference: a.reference, name: s.hospital.name, holdExpiresAt: isAwaitingPayment(a) ? a.hold_expires_at : null, prefill: { name: a.patient_name, contact: a.patient_phone } });
  } catch (e) {
    if (e instanceof PaymentError) return fail(e.code === "provider_error" ? 502 : 409, e.code, e.message);
    throw e;
  }
}
