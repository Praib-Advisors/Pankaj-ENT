// Razorpay-compatible payment module. Disabled unless the online_payment flag is on AND credentials exist.
// Principles: amount comes only from the database; "paid" is set only after server-side verification
// (HMAC signature + a server-to-server fetch of the payment) or a signed webhook — never from a browser callback alone.
import type { Db } from "./db";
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
  const open = await db.prepare("SELECT id, provider_order_id, amount_paise FROM payment_orders WHERE appointment_id = ? AND status IN ('created','attempted') ORDER BY created_at DESC LIMIT 1").bind(appt.id).first<{ id: string; provider_order_id: string; amount_paise: number }>();
  if (open && open.amount_paise === appt.fee_paise) return { orderId: open.provider_order_id, amountPaise: open.amount_paise, keyId: creds.keyId };
  const idem = await sha256Hex(`${appt.id}:${appt.fee_paise}:${Math.floor(Date.now() / 60000)}`);
  const r = await fetchImpl(`${RZP_API}/orders`, { method: "POST", headers: { Authorization: basic(creds.keyId, creds.keySecret), "Content-Type": "application/json" }, body: JSON.stringify({ amount: appt.fee_paise, currency: "INR", receipt: appt.reference, notes: { appointment: appt.reference } }) });
  const j = (await r.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  if (!r.ok || !j.id) throw new PaymentError("provider_error", j.error?.description ?? "Payment provider error");
  await db.prepare("INSERT INTO payment_orders (id, appointment_id, amount_paise, provider_order_id, idempotency_key) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), appt.id, appt.fee_paise, j.id, idem).run();
  await db.prepare("UPDATE appointments SET payment_status = 'pending', updated_at = ? WHERE id = ? AND payment_status IN ('not_required','failed')").bind(nowISO(), appt.id).run();
  return { orderId: j.id, amountPaise: appt.fee_paise, keyId: creds.keyId };
}

/** Marks an order paid after verification. Idempotent on provider_payment_id. */
export async function recordCapturedPayment(db: Db, p: { providerOrderId: string; providerPaymentId: string; amountPaise: number; method?: string | null; via: "webhook" | "server_signature" }): Promise<"recorded" | "duplicate" | "unknown_order" | "amount_mismatch"> {
  const order = await db.prepare("SELECT id, appointment_id, amount_paise FROM payment_orders WHERE provider_order_id = ?").bind(p.providerOrderId).first<{ id: string; appointment_id: string; amount_paise: number }>();
  if (!order) return "unknown_order";
  if (order.amount_paise !== p.amountPaise) return "amount_mismatch";
  const ts = nowISO();
  try {
    await db.batch([
      db.prepare("INSERT INTO payments (id, order_id, provider_payment_id, amount_paise, status, method, verified_via) VALUES (?, ?, ?, ?, 'captured', ?, ?)").bind(crypto.randomUUID(), order.id, p.providerPaymentId, p.amountPaise, p.method ?? null, p.via),
      db.prepare("UPDATE payment_orders SET status = 'paid', updated_at = ? WHERE id = ?").bind(ts, order.id),
      db.prepare("UPDATE appointments SET payment_status = 'paid', updated_at = ? WHERE id = ?").bind(ts, order.appointment_id),
    ]);
    return "recorded";
  } catch (e) {
    if (String((e as Error).message).includes("UNIQUE")) return "duplicate";
    throw e;
  }
}

export async function recordFailedPayment(db: Db, providerOrderId: string, providerPaymentId: string, amountPaise: number) {
  const order = await db.prepare("SELECT id, appointment_id FROM payment_orders WHERE provider_order_id = ?").bind(providerOrderId).first<{ id: string; appointment_id: string }>();
  if (!order) return;
  const ts = nowISO();
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO payments (id, order_id, provider_payment_id, amount_paise, status, verified_via) VALUES (?, ?, ?, ?, 'failed', 'webhook')").bind(crypto.randomUUID(), order.id, providerPaymentId, amountPaise),
    db.prepare("UPDATE payment_orders SET status = CASE WHEN status = 'paid' THEN status ELSE 'failed' END, updated_at = ? WHERE id = ?").bind(ts, order.id),
    db.prepare("UPDATE appointments SET payment_status = 'failed', updated_at = ? WHERE id = ? AND payment_status = 'pending'").bind(ts, order.appointment_id),
  ]);
}

export async function recordRefund(db: Db, providerPaymentId: string, status: "processed" | "created" | "failed", fullRefund: boolean) {
  const pay = await db.prepare("SELECT p.id, o.appointment_id FROM payments p JOIN payment_orders o ON o.id = p.order_id WHERE p.provider_payment_id = ?").bind(providerPaymentId).first<{ id: string; appointment_id: string }>();
  if (!pay) return;
  const ts = nowISO();
  await db.batch([
    db.prepare("UPDATE payments SET refund_status = ?, status = CASE WHEN ? = 'processed' THEN ? ELSE status END, updated_at = ? WHERE id = ?").bind(status, status, fullRefund ? "refunded" : "partially_refunded", ts, pay.id),
    db.prepare("UPDATE appointments SET payment_status = CASE WHEN ? = 'processed' THEN ? ELSE payment_status END, updated_at = ? WHERE id = ?").bind(status, fullRefund ? "refunded" : "partially_refunded", ts, pay.appointment_id),
  ]);
}

/** Claims a webhook event id. Returns false if it was already seen (idempotent processing). */
export async function claimWebhookEvent(db: Db, provider: "razorpay" | "whatsapp", eventId: string, type: string, rawBody: string): Promise<boolean> {
  try {
    await db.prepare("INSERT INTO webhook_events (id, provider, event_id, event_type, payload_sha256) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), provider, eventId, type, await sha256Hex(rawBody)).run();
    return true;
  } catch (e) {
    if (String((e as Error).message).includes("UNIQUE")) return false;
    throw e;
  }
}
export async function finishWebhookEvent(db: Db, provider: string, eventId: string, status: "processed" | "ignored" | "failed", error?: string) {
  await db.prepare("UPDATE webhook_events SET status = ?, error = ?, processed_at = ? WHERE provider = ? AND event_id = ?").bind(status, error?.slice(0, 300) ?? null, nowISO(), provider, eventId).run();
}

export class PaymentError extends Error { constructor(public code: string, message: string) { super(message); } }
