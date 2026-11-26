import { z } from "zod";
import { guardPublic, json, fail } from "@/lib/server/api";
import { lookupSchema } from "@/lib/validation";
import { lookupAppointment } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { paymentCreds, verifyCheckoutSignature, recordCapturedPayment, RZP_API } from "@/lib/server/payments";
import { audit } from "@/lib/server/audit";

const schema = lookupSchema.extend({ razorpay_order_id: z.string().max(60), razorpay_payment_id: z.string().max(60), razorpay_signature: z.string().max(128) });

// POST /api/payments/verify — called after checkout. The browser callback alone never marks anything paid:
// we verify the HMAC signature AND fetch the payment from Razorpay server-to-server (status + amount) before recording it.
export async function POST(req: Request) {
  const g = await guardPublic(req, schema, { bucket: "pay-verify", limit: 15, windowSec: 900 });
  if (!g.ok) return g.res;
  const creds = paymentCreds(g.ctx.env);
  const s = await loadSettings(g.ctx.db);
  if (!s.flags.online_payment || !creds) return fail(503, "payments_unavailable", "Online payment is not available.");
  const d = g.data;
  const a = await lookupAppointment(g.ctx.db, d.reference, d.phone);
  if (!a) return fail(404, "not_found", "Appointment not found.");
  const order = await g.ctx.db.prepare("SELECT provider_order_id FROM payment_orders WHERE appointment_id = ? AND provider_order_id = ?").bind(a.id, d.razorpay_order_id).first();
  if (!order) return fail(400, "order_mismatch", "This payment does not belong to the appointment.");
  if (!(await verifyCheckoutSignature(creds.keySecret, d.razorpay_order_id, d.razorpay_payment_id, d.razorpay_signature))) {
    await audit(g.ctx.db, { actorLabel: "patient", action: "payment.signature_invalid", entityType: "appointments", entityId: a.id, summary: a.reference, ipHash: g.ctx.ipHash });
    return fail(400, "bad_signature", "Payment could not be verified.");
  }
  const r = await fetch(`${RZP_API}/payments/${encodeURIComponent(d.razorpay_payment_id)}`, { headers: { Authorization: `Basic ${btoa(`${creds.keyId}:${creds.keySecret}`)}` } });
  const p = (await r.json().catch(() => ({}))) as { status?: string; amount?: number; order_id?: string; method?: string };
  if (!r.ok || p.order_id !== d.razorpay_order_id || p.status !== "captured") {
    // 'authorized' payments are captured by the provider/webhook; we do not mark them paid here.
    return json({ status: p.status === "authorized" ? "processing" : "unconfirmed", message: "Your payment is being confirmed. The status will update shortly." }, 202);
  }
  const res = await recordCapturedPayment(g.ctx.db, { providerOrderId: d.razorpay_order_id, providerPaymentId: d.razorpay_payment_id, amountPaise: p.amount ?? 0, method: p.method, via: "server_signature" });
  if (res === "amount_mismatch") return fail(409, "amount_mismatch", "Payment amount mismatch. The hospital will contact you.");
  await audit(g.ctx.db, { actorLabel: "patient", action: "payment.captured", entityType: "appointments", entityId: a.id, summary: `${a.reference} ${res}`, ipHash: g.ctx.ipHash });
  return json({ status: "paid" });
}
