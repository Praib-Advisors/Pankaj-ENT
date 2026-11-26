import { guardPublic, json, fail } from "@/lib/server/api";
import { lookupSchema } from "@/lib/validation";
import { lookupAppointment } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { createOrder, paymentCreds, PaymentError } from "@/lib/server/payments";

// POST /api/payments/order — creates a Razorpay order for the appointment's stored fee. Amount is never read from the request.
export async function POST(req: Request) {
  const g = await guardPublic(req, lookupSchema, { bucket: "pay-order", limit: 10, windowSec: 900 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  const creds = paymentCreds(g.ctx.env);
  if (!s.flags.online_payment || !creds) return fail(503, "payments_unavailable", "Online payment is not available. Please pay at the hospital.");
  const a = await lookupAppointment(g.ctx.db, g.data.reference, g.data.phone);
  if (!a) return fail(404, "not_found", "No appointment matches this reference and mobile number.");
  if (["cancelled", "completed", "no_show"].includes(a.status)) return fail(409, "not_payable", "This appointment can no longer be paid online.");
  try {
    const o = await createOrder(g.ctx.db, creds, { id: a.id, reference: a.reference, fee_paise: a.fee_paise, payment_status: a.payment_status });
    return json({ orderId: o.orderId, amountPaise: o.amountPaise, keyId: o.keyId, reference: a.reference, name: "Pankaj ENT Hospital" });
  } catch (e) {
    if (e instanceof PaymentError) return fail(e.code === "provider_error" ? 502 : 409, e.code, e.message);
    throw e;
  }
}
