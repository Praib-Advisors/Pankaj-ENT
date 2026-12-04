import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { paymentCreds, verifyWebhookSignature, claimWebhookEvent, finishWebhookEvent, recordCapturedPayment, recordFailedPayment, recordRefund } from "@/lib/server/payments";
import { applyProviderRefund } from "@/lib/server/receipts";
import { emailAppointment, emailPayment, quietly } from "@/lib/server/appointment-emails";
import { json, fail } from "@/lib/server/api";

interface Evt { event: string; payload?: { payment?: { entity: { id: string; order_id: string; amount: number; method?: string } }; refund?: { entity: { id: string; payment_id: string; amount: number; status?: string } } } }

// POST /api/webhooks/razorpay — signed (X-Razorpay-Signature) and idempotent (X-Razorpay-Event-Id).
export async function POST(req: Request) {
  const env = await getEnv(); const db = await getDb();
  const creds = paymentCreds(env);
  const s = await loadSettings(db);
  if (!creds || !s.flags.online_payment) return fail(503, "not_configured", "Payments not enabled");
  const raw = await req.text();
  if (!(await verifyWebhookSignature(creds.webhookSecret, raw, req.headers.get("x-razorpay-signature")))) return fail(401, "bad_signature", "Invalid signature");
  const eventId = req.headers.get("x-razorpay-event-id");
  if (!eventId) return fail(400, "missing_event_id", "Missing event id");
  let evt: Evt;
  try { evt = JSON.parse(raw) as Evt; } catch { return fail(400, "invalid_json", "Invalid body"); }
  if (!(await claimWebhookEvent(db, "razorpay", eventId, evt.event, raw))) return json({ ok: true, duplicate: true });
  try {
    const pay = evt.payload?.payment?.entity;
    if ((evt.event === "payment.captured" || evt.event === "order.paid") && pay) {
      const r = await recordCapturedPayment(db, { providerOrderId: pay.order_id, providerPaymentId: pay.id, amountPaise: pay.amount, method: pay.method, via: "webhook" });
      if (r === "recorded") {
        const o = await db.prepare("SELECT appointment_id FROM payment_orders WHERE provider_order_id = ?").bind(pay.order_id).first<{ appointment_id: string }>();
        if (o) { await quietly(emailPayment(db, env, s, o.appointment_id)); await quietly(emailAppointment(db, env, s, o.appointment_id, "confirmed")); }
      }
      await finishWebhookEvent(db, "razorpay", eventId, r === "recorded" || r === "duplicate" ? "processed" : "failed", r === "recorded" || r === "duplicate" ? undefined : r);
    } else if (evt.event === "payment.failed" && pay) {
      await recordFailedPayment(db, pay.order_id, pay.id, pay.amount); await finishWebhookEvent(db, "razorpay", eventId, "processed");
    } else if (evt.event.startsWith("refund.") && evt.payload?.refund) {
      const ref = evt.payload.refund.entity;
      const status = evt.event === "refund.processed" ? "processed" : evt.event === "refund.failed" ? "failed" : "created";
      const orig = await db.prepare("SELECT amount_paise FROM payments WHERE provider_payment_id = ?").bind(ref.payment_id).first<{ amount_paise: number }>();
      await recordRefund(db, ref.payment_id, status, Boolean(orig && orig.amount_paise === ref.amount));
      // The refund itself (and its refund receipt) is recorded once; the appointment's payment status follows the refund total.
      const r = await applyProviderRefund(db, { refundId: ref.id, paymentId: ref.payment_id, amountPaise: ref.amount, status });
      await finishWebhookEvent(db, "razorpay", eventId, r === "applied" ? "processed" : "ignored", r === "applied" ? undefined : r);
    } else await finishWebhookEvent(db, "razorpay", eventId, "ignored");
  } catch (e) { await finishWebhookEvent(db, "razorpay", eventId, "failed", (e as Error).message); return fail(500, "processing_error", "Processing failed"); }
  return json({ ok: true });
}
