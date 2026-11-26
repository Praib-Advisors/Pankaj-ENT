import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { paymentCreds, verifyWebhookSignature, claimWebhookEvent, finishWebhookEvent, recordCapturedPayment, recordFailedPayment, recordRefund } from "@/lib/server/payments";
import { json, fail } from "@/lib/server/api";
import { findOne } from "@/lib/server/mongo";

interface Evt { event: string; payload?: { payment?: { entity: { id: string; order_id: string; amount: number; method?: string } }; refund?: { entity: { payment_id: string; amount: number } } } }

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
      await finishWebhookEvent(db, "razorpay", eventId, r === "recorded" || r === "duplicate" ? "processed" : "failed", r === "recorded" || r === "duplicate" ? undefined : r);
    } else if (evt.event === "payment.failed" && pay) {
      await recordFailedPayment(db, pay.order_id, pay.id, pay.amount); await finishWebhookEvent(db, "razorpay", eventId, "processed");
    } else if (evt.event.startsWith("refund.") && evt.payload?.refund) {
      const ref = evt.payload.refund.entity;
      const orig = await findOne<{ amount_paise: number }>(db, "payments", { provider_payment_id: String(ref.payment_id) });
      await recordRefund(db, ref.payment_id, evt.event === "refund.processed" ? "processed" : evt.event === "refund.failed" ? "failed" : "created", Boolean(orig && orig.amount_paise === ref.amount));
      await finishWebhookEvent(db, "razorpay", eventId, "processed");
    } else await finishWebhookEvent(db, "razorpay", eventId, "ignored");
  } catch (e) { await finishWebhookEvent(db, "razorpay", eventId, "failed", (e as Error).message); return fail(500, "processing_error", "Processing failed"); }
  return json({ ok: true });
}
