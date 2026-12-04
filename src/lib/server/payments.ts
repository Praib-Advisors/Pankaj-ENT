// Razorpay-compatible payment module. Disabled unless the online_payment flag is on AND credentials exist.
// Principles: amount comes only from the database; "paid" is set only after server-side verification
// (HMAC signature + a server-to-server fetch of the payment) or a signed webhook — never from a browser callback alone.
// A verified payment confirms the held appointment automatically and issues exactly one receipt.
import type { Db } from "./db";
import { hmacSha256Hex, safeEqual, sha256Hex } from "./crypto";
import { nowISO } from "../time";
import { confirmAfterPayment } from "./booking";
import { issueOnlineReceipt } from "./receipts";
import { realValue } from "../env-values";

export const RZP_API = "https://api.razorpay.com/v1";
const basic = (id: string, secret: string) => `Basic ${btoa(`${id}:${secret}`)}`;

export async function verifyCheckoutSignature(secret: string, orderId: string, paymentId: string, signature: string): Promise<boolean> {
  return safeEqual(await hmacSha256Hex(secret, `${orderId}|${paymentId}`), signature);
}
export async function verifyWebhookSignature(secret: string, rawBody: string, signature: string | null): Promise<boolean> {
  if (!signature) return false;
  return safeEqual(await hmacSha256Hex(secret, rawBody), signature);
}

export type PaymentCreds = { keyId: string; keySecret: string; webhookSecret: string; apiBase: string };
export function paymentCreds(env: Partial<CloudflareEnv>): PaymentCreds | null {
  if (!(realValue(env.RAZORPAY_KEY_ID) && realValue(env.RAZORPAY_KEY_SECRET) && realValue(env.RAZORPAY_WEBHOOK_SECRET))) return null;
  // A different API address is honoured only in local development (used by the automated tests' mock gateway).
  const apiBase = env.APP_ENV === "development" && env.RAZORPAY_API_BASE ? env.RAZORPAY_API_BASE.replace(/\/$/, "") : RZP_API;
  return { keyId: env.RAZORPAY_KEY_ID!, keySecret: env.RAZORPAY_KEY_SECRET!, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET!, apiBase };
}

/** Creates (or returns the existing open) order for an appointment. Amount = appointments.fee_paise, never client input. */
export async function createOrder(db: Db, creds: Pick<PaymentCreds, "keyId" | "keySecret"> & { apiBase?: string }, appt: { id: string; reference: string; fee_paise: number | null; payment_status: string }, fetchImpl: typeof fetch = fetch) {
  if (!appt.fee_paise || appt.fee_paise <= 0) throw new PaymentError("no_fee", "No consultation fee has been set for this appointment.");
  if (appt.payment_status === "paid") throw new PaymentError("already_paid", "This appointment is already paid.");
  if (["refunded", "partially_refunded"].includes(appt.payment_status)) throw new PaymentError("not_payable", "This appointment has a refund on record. Please contact the hospital.");
  if (await paymentInProgress(db, appt.id)) throw new PaymentError("processing", "A payment for this appointment is still being processed. Please wait a few minutes before trying again.");
  const open = await db.prepare("SELECT id, provider_order_id, amount_paise FROM payment_orders WHERE appointment_id = ? AND status IN ('created','attempted') ORDER BY created_at DESC LIMIT 1").bind(appt.id).first<{ id: string; provider_order_id: string; amount_paise: number }>();
  if (open && open.amount_paise === appt.fee_paise) return { orderId: open.provider_order_id, amountPaise: open.amount_paise, keyId: creds.keyId };
  // One key per attempt number: a retry after a failed payment gets a new order; two simultaneous first attempts share a key,
  // so only one order is stored and the other request returns it.
  const attempts = (await db.prepare("SELECT COUNT(*) AS n FROM payment_orders WHERE appointment_id = ?").bind(appt.id).first<{ n: number }>())?.n ?? 0;
  const idem = await sha256Hex(`${appt.id}:${appt.fee_paise}:${attempts}`);
  const r = await fetchImpl(`${creds.apiBase ?? RZP_API}/orders`, { method: "POST", headers: { Authorization: basic(creds.keyId, creds.keySecret), "Content-Type": "application/json" }, body: JSON.stringify({ amount: appt.fee_paise, currency: "INR", receipt: appt.reference, notes: { appointment: appt.reference } }) });
  const j = (await r.json().catch(() => ({}))) as { id?: string; amount?: number; error?: { description?: string } };
  if (!r.ok || !j.id) throw new PaymentError("provider_error", j.error?.description ?? "Payment provider error");
  if (j.amount !== undefined && j.amount !== appt.fee_paise) throw new PaymentError("provider_error", "The payment provider returned a different amount.");
  try {
    await db.prepare("INSERT INTO payment_orders (id, appointment_id, amount_paise, provider_order_id, idempotency_key) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), appt.id, appt.fee_paise, j.id, idem).run();
  } catch (e) {
    if (!String((e as Error).message).includes("UNIQUE")) throw e;
    const winner = await db.prepare("SELECT provider_order_id, amount_paise FROM payment_orders WHERE idempotency_key = ?").bind(idem).first<{ provider_order_id: string; amount_paise: number }>();
    if (winner) return { orderId: winner.provider_order_id, amountPaise: winner.amount_paise, keyId: creds.keyId };
    throw e;
  }
  // A pay-at-hospital booking that opens checkout stays "Unpaid" until a payment is verified.
  await db.prepare("UPDATE appointments SET payment_status = 'pending', updated_at = ? WHERE id = ? AND payment_status IN ('not_required','failed') AND COALESCE(payment_method, '') <> 'hospital'").bind(nowISO(), appt.id).run();
  return { orderId: j.id, amountPaise: appt.fee_paise, keyId: creds.keyId };
}

/** How long an authorised-but-not-yet-captured payment blocks a new checkout (the webhook normally settles it sooner). */
const PROCESSING_MS = 30 * 60_000;
export async function paymentInProgress(db: Db, appointmentId: string, now = new Date()): Promise<boolean> {
  return Boolean(await db.prepare("SELECT 1 AS x FROM payment_orders WHERE appointment_id = ? AND status = 'attempted' AND updated_at > ? LIMIT 1").bind(appointmentId, new Date(now.getTime() - PROCESSING_MS).toISOString()).first());
}
export async function markPaymentProcessing(db: Db, providerOrderId: string, now = new Date()) {
  await db.prepare("UPDATE payment_orders SET status = 'attempted', updated_at = ? WHERE provider_order_id = ? AND status IN ('created','attempted','failed')").bind(now.toISOString(), providerOrderId).run();
}

/** Fetches a payment from the provider; captures it first if it is only authorised (amount must equal the order amount). */
export async function fetchVerifiedPayment(creds: PaymentCreds, paymentId: string, expected: { orderId: string; amountPaise: number }, fetchImpl: typeof fetch = fetch): Promise<{ status: string; amount: number; method?: string } | null> {
  const auth = { Authorization: basic(creds.keyId, creds.keySecret) };
  const r = await fetchImpl(`${creds.apiBase}/payments/${encodeURIComponent(paymentId)}`, { headers: auth });
  let p = (await r.json().catch(() => ({}))) as { status?: string; amount?: number; order_id?: string; method?: string; currency?: string };
  if (!r.ok || p.order_id !== expected.orderId) return null;
  if (p.status === "authorized" && p.amount === expected.amountPaise) {
    const c = await fetchImpl(`${creds.apiBase}/payments/${encodeURIComponent(paymentId)}/capture`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ amount: expected.amountPaise, currency: "INR" }) });
    if (c.ok) p = (await c.json().catch(() => p)) as typeof p;
  }
  return { status: p.status ?? "unknown", amount: p.amount ?? 0, method: p.method };
}

/** Marks an order paid after verification, confirms the appointment and issues its receipt. Idempotent on provider_payment_id. */
export async function recordCapturedPayment(db: Db, p: { providerOrderId: string; providerPaymentId: string; amountPaise: number; method?: string | null; via: "webhook" | "server_signature" }, now = new Date()): Promise<"recorded" | "duplicate" | "unknown_order" | "amount_mismatch"> {
  const order = await db.prepare("SELECT id, appointment_id, amount_paise FROM payment_orders WHERE provider_order_id = ?").bind(p.providerOrderId).first<{ id: string; appointment_id: string; amount_paise: number }>();
  if (!order) return "unknown_order";
  if (order.amount_paise !== p.amountPaise) return "amount_mismatch";
  const ts = now.toISOString();
  let result: "recorded" | "duplicate" = "recorded";
  try {
    await db.batch([
      db.prepare("INSERT INTO payments (id, order_id, provider_payment_id, amount_paise, status, method, verified_via) VALUES (?, ?, ?, ?, 'captured', ?, ?)").bind(crypto.randomUUID(), order.id, p.providerPaymentId, p.amountPaise, p.method ?? null, p.via),
      db.prepare("UPDATE payment_orders SET status = 'paid', updated_at = ? WHERE id = ?").bind(ts, order.id),
      db.prepare("UPDATE appointments SET payment_status = 'paid', payment_method = 'online', updated_at = ? WHERE id = ? AND payment_status NOT IN ('refunded','partially_refunded')").bind(ts, order.appointment_id),
    ]);
  } catch (e) {
    if (!String((e as Error).message).includes("UNIQUE")) throw e;
    result = "duplicate";
  }
  // Both steps are idempotent, so a duplicate report (webhook + browser) still repairs anything a crash left half-done.
  await issueOnlineReceipt(db, order.appointment_id, { providerPaymentId: p.providerPaymentId, amountPaise: p.amountPaise, providerMethod: p.method ?? null }, now);
  await confirmAfterPayment(db, order.appointment_id, now);
  return result;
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

/** Keeps the provider payment row in step with refund events (the receipts module records the refund itself). */
export async function recordRefund(db: Db, providerPaymentId: string, status: "processed" | "created" | "failed", fullRefund: boolean) {
  const pay = await db.prepare("SELECT p.id, o.appointment_id FROM payments p JOIN payment_orders o ON o.id = p.order_id WHERE p.provider_payment_id = ?").bind(providerPaymentId).first<{ id: string; appointment_id: string }>();
  if (!pay) return;
  const ts = nowISO();
  await db.batch([
    db.prepare("UPDATE payments SET refund_status = ?, status = CASE WHEN ? = 'processed' THEN ? ELSE status END, updated_at = ? WHERE id = ?").bind(status, status, fullRefund ? "refunded" : "partially_refunded", ts, pay.id),
    db.prepare("UPDATE appointments SET payment_status = CASE WHEN ? = 'processed' THEN ? ELSE payment_status END, updated_at = ? WHERE id = ?").bind(status, fullRefund ? "refunded" : "partially_refunded", ts, pay.appointment_id),
  ]);
}

/** Requests a refund from the provider. Returns the provider refund id and status. */
export async function providerRefund(creds: PaymentCreds, paymentId: string, amountPaise: number, reference: string, fetchImpl: typeof fetch = fetch): Promise<{ id: string; status: string }> {
  const r = await fetchImpl(`${creds.apiBase}/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST", headers: { Authorization: basic(creds.keyId, creds.keySecret), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, notes: { appointment: reference } }),
  });
  const j = (await r.json().catch(() => ({}))) as { id?: string; status?: string; error?: { description?: string } };
  if (!r.ok || !j.id) throw new PaymentError("provider_error", j.error?.description ?? "The refund could not be started with the payment provider.");
  return { id: j.id, status: j.status ?? "pending" };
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
