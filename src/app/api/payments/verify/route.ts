import { guardPublic, fail } from "@/lib/server/api";
import { paymentVerifySchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { paymentCreds, verifyCheckoutSignature, recordCapturedPayment, fetchVerifiedPayment, markPaymentProcessing } from "@/lib/server/payments";
import { getAppointmentById } from "@/lib/server/booking";
import { audit } from "@/lib/server/audit";
import { emailAppointment, emailPayment, quietly } from "@/lib/server/appointment-emails";
import { notFound, patientAppointment, viewResponse } from "@/lib/server/patient-api";

// POST /api/payments/verify — called after checkout. The browser callback alone never marks anything paid:
// the HMAC signature is checked AND the payment is fetched from Razorpay server-to-server (order, status and amount) first.
export async function POST(req: Request) {
  const g = await guardPublic(req, paymentVerifySchema, { bucket: "pay-verify", limit: 15, windowSec: 900 });
  if (!g.ok) return g.res;
  const creds = paymentCreds(g.ctx.env);
  const s = await loadSettings(g.ctx.db);
  if (!s.flags.online_payment || !creds) return fail(503, "payments_unavailable", "Online payment is not available.");
  const d = g.data;
  const { a, secret } = await patientAppointment(g.ctx, d);
  if (!a) return notFound();
  const order = await g.ctx.db.prepare("SELECT provider_order_id, amount_paise FROM payment_orders WHERE appointment_id = ? AND provider_order_id = ?").bind(a.id, d.razorpay_order_id).first<{ provider_order_id: string; amount_paise: number }>();
  if (!order) return fail(400, "order_mismatch", "This payment does not belong to the appointment.");
  if (!(await verifyCheckoutSignature(creds.keySecret, d.razorpay_order_id, d.razorpay_payment_id, d.razorpay_signature))) {
    await audit(g.ctx.db, { actorLabel: "patient", action: "payment.signature_invalid", entityType: "appointments", entityId: a.id, summary: a.reference, ipHash: g.ctx.ipHash });
    return fail(400, "bad_signature", "Payment could not be verified.");
  }
  const p = await fetchVerifiedPayment(creds, d.razorpay_payment_id, { orderId: d.razorpay_order_id, amountPaise: order.amount_paise });
  if (!p || p.status !== "captured") {
    // Not captured yet: the signed webhook will confirm it; nothing is marked paid now.
    if (p?.status === "authorized") await markPaymentProcessing(g.ctx.db, d.razorpay_order_id);
    return viewResponse(g.ctx, req, a, secret, d.locale ?? "en", { verification: p?.status === "authorized" ? "processing" : "unconfirmed" }, 202);
  }
  const res = await recordCapturedPayment(g.ctx.db, { providerOrderId: d.razorpay_order_id, providerPaymentId: d.razorpay_payment_id, amountPaise: p.amount, method: p.method, via: "server_signature" });
  if (res === "amount_mismatch") {
    await audit(g.ctx.db, { actorLabel: "patient", action: "payment.amount_mismatch", entityType: "appointments", entityId: a.id, summary: a.reference, ipHash: g.ctx.ipHash });
    return fail(409, "amount_mismatch", "The payment amount did not match. The hospital will contact you.");
  }
  if (res === "recorded") { await quietly(emailPayment(g.ctx.db, g.ctx.env, s, a.id)); await quietly(emailAppointment(g.ctx.db, g.ctx.env, s, a.id, "confirmed")); }
  await audit(g.ctx.db, { actorLabel: "patient", action: "payment.captured", entityType: "appointments", entityId: a.id, summary: `${a.reference} ${res}`, ipHash: g.ctx.ipHash });
  return viewResponse(g.ctx, req, (await getAppointmentById(g.ctx.db, a.id))!, secret, d.locale ?? "en", { verification: "paid" });
}
