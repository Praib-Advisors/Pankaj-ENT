// Razorpay-compatible payment module. Disabled unless the online_payment flag is on AND credentials exist.
// Principles: amount comes only from the database; "paid" is set only after server-side verification
// (HMAC signature + a server-to-server fetch of the payment) or a signed webhook — never from a browser callback alone.
import type { Db } from "./mongo";
import { findOne, insert, isDuplicateKey, update } from "./mongo";
import { hmacSha256Hex, safeEqual, sha256Hex } from "./crypto";
import { nowISO } from "../time";

export const RZP_API = "https://api.razorpay.com/v1";
const basic = (id: string, secret: string) => `Basic ${btoa(`${id}:${secret}`)}`;

export async function verifyCheckoutSignature(secret: string, orderId: string, paymentId: string, signature: string): Promise<boolean> {
  return safeEqual(await hmacSha256Hex(secret, `${orderId}|${paymentId}`), signature);
}
export async function verifyWebhookSignature(secret: string, rawBody: string, signature: string | null): Promise<boolean> {
  if (!signature) return false;
  return safeEqual(await hmacSha256Hex(secret, rawBody), signature);
}

export type PaymentCreds = { keyId: string; keySecret: string; webhookSecret: string };
export function paymentCreds(env: Partial<CloudflareEnv>): PaymentCreds | null {
  return env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET ? { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET } : null;
}

/** Creates (or returns the existing open) order for an appointment. Amount = appointments.fee_paise, never client input. */
export async function createOrder(db: Db, creds: PaymentCreds, appt: { id: string; reference: string; fee_paise: number | null; payment_status: string }, fetchImpl: typeof fetch = fetch) {
  if (!appt.fee_paise || appt.fee_paise <= 0) throw new PaymentError("no_fee", "No consultation fee has been set for this appointment.");
  if (appt.payment_status === "paid") throw new PaymentError("already_paid", "This appointment is already paid.");
  const open = await findOne<{ id: string; provider_order_id: string; amount_paise: number }>(db, "payment_orders", { appointment_id: appt.id, status: { $in: ["created", "attempted"] } }, { sort: { created_at: -1 } });
  if (open && open.amount_paise === appt.fee_paise) return { orderId: open.provider_order_id, amountPaise: open.amount_paise, keyId: creds.keyId };
  const idem = await sha256Hex(`${appt.id}:${appt.fee_paise}:${Math.floor(Date.now() / 60000)}`);
  const r = await fetchImpl(`${RZP_API}/orders`, { method: "POST", headers: { Authorization: basic(creds.keyId, creds.keySecret), "Content-Type": "application/json" }, body: JSON.stringify({ amount: appt.fee_paise, currency: "INR", receipt: appt.reference, notes: { appointment: appt.reference } }) });
  const j = (await r.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  if (!r.ok || !j.id) throw new PaymentError("provider_error", j.error?.description ?? "Payment provider error");
  await insert(db, "payment_orders", { appointment_id: appt.id, amount_paise: appt.fee_paise, provider_order_id: j.id, idempotency_key: idem });
  await update(db, "appointments", { id: appt.id, payment_status: { $in: ["not_required", "failed"] } }, { payment_status: "pending" });
  return { orderId: j.id, amountPaise: appt.fee_paise, keyId: creds.keyId };
}

/** Marks an order paid after verification. Idempotent on provider_payment_id. */
export async function recordCapturedPayment(db: Db, p: { providerOrderId: string; providerPaymentId: string; amountPaise: number; method?: string | null; via: "webhook" | "server_signature" }): Promise<"recorded" | "duplicate" | "unknown_order" | "amount_mismatch"> {
  const order = await findOne<{ id: string; appointment_id: string; amount_paise: number }>(db, "payment_orders", { provider_order_id: String(p.providerOrderId) });
  if (!order) return "unknown_order";
  if (order.amount_paise !== p.amountPaise) return "amount_mismatch";
  try {
    await db.tx(async (session) => {
      await insert(db, "payments", { order_id: order.id, provider_payment_id: p.providerPaymentId, amount_paise: p.amountPaise, status: "captured", method: p.method ?? null, verified_via: p.via }, session);
      await update(db, "payment_orders", { id: order.id }, { status: "paid" }, session);
      await update(db, "appointments", { id: order.appointment_id }, { payment_status: "paid" }, session);
    });
    return "recorded";
  } catch (e) {
    if (isDuplicateKey(e)) return "duplicate";
    throw e;
  }
}

export async function recordFailedPayment(db: Db, providerOrderId: string, providerPaymentId: string, amountPaise: number) {
  const order = await findOne<{ id: string; appointment_id: string }>(db, "payment_orders", { provider_order_id: String(providerOrderId) });
  if (!order) return;
  try {
    await insert(db, "payments", { order_id: order.id, provider_payment_id: providerPaymentId, amount_paise: amountPaise, status: "failed", verified_via: "webhook" });
  } catch (e) {
    if (!isDuplicateKey(e)) throw e; // already recorded
  }
  await update(db, "payment_orders", { id: order.id, status: { $ne: "paid" } }, { status: "failed" });
  await update(db, "appointments", { id: order.appointment_id, payment_status: "pending" }, { payment_status: "failed" });
}

export async function recordRefund(db: Db, providerPaymentId: string, status: "processed" | "created" | "failed", fullRefund: boolean) {
  const pay = await findOne<{ id: string; order_id: string }>(db, "payments", { provider_payment_id: String(providerPaymentId) });
  const order = pay ? await findOne<{ appointment_id: string }>(db, "payment_orders", { id: pay.order_id }) : null;
  if (!pay || !order) return;
  const refunded = fullRefund ? "refunded" : "partially_refunded";
  await db.tx(async (session) => {
    await update(db, "payments", { id: pay.id }, { refund_status: status, ...(status === "processed" ? { status: refunded } : {}) }, session);
    await update(db, "appointments", { id: order.appointment_id }, status === "processed" ? { payment_status: refunded } : {}, session);
  });
}

/** Claims a webhook event id. Returns false if it was already seen (idempotent processing). */
export async function claimWebhookEvent(db: Db, provider: "razorpay" | "whatsapp", eventId: string, type: string, rawBody: string): Promise<boolean> {
  try {
    await insert(db, "webhook_events", { provider, event_id: eventId, event_type: type, payload_sha256: await sha256Hex(rawBody) });
    return true;
  } catch (e) {
    if (isDuplicateKey(e)) return false;
    throw e;
  }
}
export async function finishWebhookEvent(db: Db, provider: string, eventId: string, status: "processed" | "ignored" | "failed", error?: string) {
  await update(db, "webhook_events", { provider, event_id: eventId }, { status, error: error?.slice(0, 300) ?? null, processed_at: nowISO() });
}

export class PaymentError extends Error { constructor(public code: string, message: string) { super(message); } }
