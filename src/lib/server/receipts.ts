// Payment receipts and refunds. Financial history is append-only: a receipt is never edited or deleted; a refund adds a
// 'refund' receipt pointing at the original. Receipt numbers are sequential per Indian financial year (RCT-2627-000001),
// allocated inside a single INSERT so two simultaneous payments can never get the same number.
import type { Db } from "./db";
import { getAppointmentById, isAwaitingPayment, transitionStatus, BookingError } from "./booking";
import { todayIST } from "../time";

export type ReceiptMethod = "online" | "cash" | "upi" | "card" | "other";
export interface ReceiptRow {
  id: string; receipt_number: string; appointment_id: string; kind: "payment" | "refund"; method: ReceiptMethod; amount_paise: number;
  provider_payment_id: string | null; provider_refund_id: string | null; provider_method: string | null; transaction_ref: string | null;
  original_receipt_id: string | null; recorded_by_name: string | null; note: string | null; issued_at: string;
}

/** Indian financial year (April–March) as four digits: 2026-12-05 → "2627". */
export function financialYear(dateIST: string): string {
  const y = Number(dateIST.slice(0, 4)); const m = Number(dateIST.slice(5, 7));
  const start = m >= 4 ? y : y - 1;
  return `${String(start).slice(2)}${String(start + 1).slice(2)}`;
}

const RECEIPT_COLS = "id, receipt_number, appointment_id, kind, method, amount_paise, provider_payment_id, provider_refund_id, provider_method, transaction_ref, original_receipt_id, recorded_by_name, note, issued_at";

export async function receiptsFor(db: Db, appointmentId: string): Promise<ReceiptRow[]> {
  return (await db.prepare(`SELECT ${RECEIPT_COLS} FROM payment_receipts WHERE appointment_id = ? ORDER BY issued_at, seq`).bind(appointmentId).all<ReceiptRow>()).results;
}
export async function getReceipt(db: Db, id: string): Promise<ReceiptRow | null> {
  return db.prepare(`SELECT ${RECEIPT_COLS} FROM payment_receipts WHERE id = ?`).bind(id).first<ReceiptRow>();
}

interface NewReceipt {
  appointmentId: string; kind: "payment" | "refund"; method: ReceiptMethod; amountPaise: number;
  providerPaymentId?: string | null; providerRefundId?: string | null; providerMethod?: string | null; transactionRef?: string | null;
  originalReceiptId?: string | null; recordedBy?: string | null; recordedByName?: string | null; note?: string | null;
}

function insertReceiptStmt(db: Db, id: string, r: NewReceipt, now: Date) {
  const fy = financialYear(todayIST(now));
  return db.prepare(`INSERT INTO payment_receipts (id, receipt_number, fy, seq, appointment_id, kind, method, amount_paise, provider_payment_id, provider_refund_id,
      provider_method, transaction_ref, original_receipt_id, recorded_by, recorded_by_name, note, issued_at)
    SELECT ?, 'RCT-' || ? || '-' || printf('%06d', COALESCE(MAX(seq), 0) + 1), ?, COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM payment_receipts WHERE fy = ?`)
    .bind(id, fy, fy, r.appointmentId, r.kind, r.method, r.amountPaise, r.providerPaymentId ?? null, r.providerRefundId ?? null, r.providerMethod ?? null,
      r.transactionRef ?? null, r.originalReceiptId ?? null, r.recordedBy ?? null, r.recordedByName ?? null, r.note ?? null, now.toISOString(), fy);
}

/** Runs `extra` statements in the same transaction as the receipt insert; retries only when two receipts raced for a number. */
async function issue(db: Db, r: NewReceipt, now: Date, extra: (id: string) => ReturnType<Db["prepare"]>[] = () => []): Promise<ReceiptRow> {
  for (let attempt = 0; ; attempt++) {
    const id = crypto.randomUUID();
    try {
      await db.batch([insertReceiptStmt(db, id, r, now), ...extra(id)]);
      return (await getReceipt(db, id))!;
    } catch (e) {
      const m = String((e as Error).message);
      if (attempt < 4 && m.includes("UNIQUE") && (m.includes("seq") || m.includes("receipt_number"))) continue;
      throw e;
    }
  }
}

const isUnique = (e: unknown) => String((e as Error).message).includes("UNIQUE");

/** Receipt for a verified online payment. Idempotent per provider payment id. A second, different payment for an already
    paid appointment is not merged: the appointment is flagged 'duplicate_payment' for staff to refund. */
export async function issueOnlineReceipt(db: Db, appointmentId: string, p: { providerPaymentId: string; amountPaise: number; providerMethod?: string | null }, now = new Date()): Promise<ReceiptRow | null> {
  const existing = await db.prepare(`SELECT ${RECEIPT_COLS} FROM payment_receipts WHERE provider_payment_id = ? AND kind = 'payment'`).bind(p.providerPaymentId).first<ReceiptRow>();
  if (existing) return existing;
  try {
    return await issue(db, { appointmentId, kind: "payment", method: "online", amountPaise: p.amountPaise, providerPaymentId: p.providerPaymentId, providerMethod: p.providerMethod ?? null, transactionRef: p.providerPaymentId, note: "Verified online payment (Razorpay)" }, now);
  } catch (e) {
    if (!isUnique(e)) throw e;
    const again = await db.prepare(`SELECT ${RECEIPT_COLS} FROM payment_receipts WHERE provider_payment_id = ? AND kind = 'payment'`).bind(p.providerPaymentId).first<ReceiptRow>();
    if (again) return again;
    await db.prepare("UPDATE appointments SET attention = 'duplicate_payment', updated_at = ? WHERE id = ?").bind(now.toISOString(), appointmentId).run();
    return null;
  }
}

/** Staff record a fee collected at the hospital. Creates the receipt and marks the appointment paid in one transaction. */
export async function recordOfflinePayment(db: Db, appointmentId: string, p: { method: Exclude<ReceiptMethod, "online">; amountPaise?: number | null; transactionRef?: string | null; note?: string | null; userId: string | null; userName: string }, now = new Date()): Promise<ReceiptRow> {
  const a = await getAppointmentById(db, appointmentId);
  if (!a) throw new BookingError("not_found");
  if (a.payment_status === "paid") throw new BookingError("invalid_transition", "Payment is already recorded for this appointment.");
  if (["cancelled", "no_show"].includes(a.status)) throw new BookingError("invalid_transition", `A payment cannot be recorded for an appointment that is ${a.status.replace("_", " ")}.`);
  const amount = a.fee_paise && a.fee_paise > 0 ? a.fee_paise : p.amountPaise ?? 0;
  if (!Number.isInteger(amount) || amount <= 0 || amount > 10_000_000) throw new BookingError("invalid_input", "Enter the amount received.");
  if (a.fee_paise && p.amountPaise && p.amountPaise !== a.fee_paise) throw new BookingError("invalid_input", "The amount must equal the consultation fee recorded for this appointment.");
  const ts = now.toISOString();
  let receipt: ReceiptRow;
  try {
    receipt = await issue(db, { appointmentId, kind: "payment", method: p.method, amountPaise: amount, transactionRef: p.transactionRef ?? null, recordedBy: p.userId, recordedByName: p.userName, note: p.note ?? "Received at the hospital" }, now, () => [
      db.prepare("UPDATE appointments SET payment_status = 'paid', payment_method = COALESCE(payment_method, 'hospital'), fee_paise = COALESCE(fee_paise, ?), updated_at = ? WHERE id = ?").bind(amount, ts, appointmentId),
    ]);
  } catch (e) {
    if (isUnique(e)) throw new BookingError("invalid_transition", "A payment receipt already exists for this appointment.");
    throw e;
  }
  if (isAwaitingPayment(a)) await transitionStatus(db, appointmentId, "confirmed", { type: "staff", userId: p.userId }, "Fee received at the hospital");
  return receipt;
}

// ───────── refunds ─────────
export async function refundsFor(db: Db, appointmentId: string) {
  return (await db.prepare("SELECT id, receipt_id, amount_paise, method, provider_refund_id, status, reason, refund_receipt_id, created_at, processed_at FROM refunds WHERE appointment_id = ? ORDER BY created_at").bind(appointmentId)
    .all<{ id: string; receipt_id: string; amount_paise: number; method: ReceiptMethod; provider_refund_id: string | null; status: "pending" | "processed" | "failed"; reason: string | null; refund_receipt_id: string | null; created_at: string; processed_at: string | null }>()).results;
}

export async function hasPendingRefund(db: Db, appointmentId: string): Promise<boolean> {
  return Boolean(await db.prepare("SELECT 1 AS x FROM refunds WHERE appointment_id = ? AND status = 'pending' LIMIT 1").bind(appointmentId).first());
}

/** Refund issued by authorised staff. Online payments are refunded through the provider (caller passes `providerRefund`);
    fees paid at the hospital are refunded at the counter and processed at once. Total refunds never exceed the amount paid. */
export async function startRefund(db: Db, appointmentId: string, r: { amountPaise: number; reason: string; userId: string | null; userName: string; method?: Exclude<ReceiptMethod, "online"> },
  providerRefund?: (paymentId: string, amountPaise: number) => Promise<{ id: string; status: string }>, now = new Date()) {
  const paid = await db.prepare(`SELECT ${RECEIPT_COLS} FROM payment_receipts WHERE appointment_id = ? AND kind = 'payment'`).bind(appointmentId).first<ReceiptRow>();
  if (!paid) throw new BookingError("invalid_transition", "There is no recorded payment to refund.");
  const used = (await db.prepare("SELECT COALESCE(SUM(amount_paise), 0) AS n FROM refunds WHERE receipt_id = ? AND status IN ('pending','processed')").bind(paid.id).first<{ n: number }>())?.n ?? 0;
  if (!Number.isInteger(r.amountPaise) || r.amountPaise <= 0 || r.amountPaise + Number(used) > paid.amount_paise) throw new BookingError("invalid_input", `The refund cannot exceed the amount still refundable (₹${((paid.amount_paise - Number(used)) / 100).toFixed(2)}).`);
  const id = crypto.randomUUID();
  if (paid.method === "online") {
    if (!providerRefund || !paid.provider_payment_id) throw new BookingError("invalid_transition", "Online refunds need the payment provider to be configured.");
    const p = await providerRefund(paid.provider_payment_id, r.amountPaise);
    await db.prepare("INSERT INTO refunds (id, appointment_id, receipt_id, amount_paise, method, provider_refund_id, status, reason, requested_by, created_at) VALUES (?, ?, ?, ?, 'online', ?, 'pending', ?, ?, ?)")
      .bind(id, appointmentId, paid.id, r.amountPaise, p.id, r.reason, r.userId, now.toISOString()).run();
    if (p.status === "processed") await completeRefund(db, id, "processed", now);
  } else {
    await db.prepare("INSERT INTO refunds (id, appointment_id, receipt_id, amount_paise, method, status, reason, requested_by, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)")
      .bind(id, appointmentId, paid.id, r.amountPaise, r.method ?? paid.method, r.reason, r.userId, now.toISOString()).run();
    await completeRefund(db, id, "processed", now, r.userName);
  }
  return id;
}

/** Marks a refund processed (issuing its refund receipt and updating the payment status) or failed. Idempotent. */
export async function completeRefund(db: Db, refundId: string, status: "processed" | "failed", now = new Date(), recordedByName?: string | null): Promise<void> {
  const f = await db.prepare("SELECT id, appointment_id, receipt_id, amount_paise, method, provider_refund_id, status, reason, requested_by FROM refunds WHERE id = ?").bind(refundId)
    .first<{ id: string; appointment_id: string; receipt_id: string; amount_paise: number; method: ReceiptMethod; provider_refund_id: string | null; status: string; reason: string | null; requested_by: string | null }>();
  if (!f || f.status !== "pending") return;
  const ts = now.toISOString();
  if (status === "failed") { await db.prepare("UPDATE refunds SET status = 'failed', processed_at = ? WHERE id = ? AND status = 'pending'").bind(ts, refundId).run(); return; }
  const paid = (await getReceipt(db, f.receipt_id))!;
  try {
    await issue(db, { appointmentId: f.appointment_id, kind: "refund", method: f.method, amountPaise: f.amount_paise, providerPaymentId: paid.provider_payment_id, providerRefundId: f.provider_refund_id,
      transactionRef: f.provider_refund_id, originalReceiptId: paid.id, recordedBy: f.requested_by, recordedByName: recordedByName ?? null, note: f.reason }, now, (rid) => [
      db.prepare("UPDATE refunds SET status = 'processed', processed_at = ?, refund_receipt_id = ? WHERE id = ? AND status = 'pending'").bind(ts, rid, refundId),
      db.prepare(`UPDATE appointments SET payment_status = CASE WHEN (SELECT COALESCE(SUM(amount_paise), 0) FROM refunds WHERE receipt_id = ? AND status = 'processed') >= ? THEN 'refunded' ELSE 'partially_refunded' END, updated_at = ? WHERE id = ?`)
        .bind(paid.id, paid.amount_paise, ts, f.appointment_id),
    ]);
  } catch (e) {
    if (!isUnique(e)) throw e; // already processed by a concurrent webhook
  }
}

/** Provider refund webhook: matches by provider refund id; a refund made directly in the provider dashboard is recorded too. */
export async function applyProviderRefund(db: Db, e: { refundId: string; paymentId: string; amountPaise: number; status: "processed" | "failed" | "created" }, now = new Date()): Promise<"applied" | "unknown_payment"> {
  let row = await db.prepare("SELECT id FROM refunds WHERE provider_refund_id = ?").bind(e.refundId).first<{ id: string }>();
  if (!row) {
    const paid = await db.prepare("SELECT id, appointment_id FROM payment_receipts WHERE provider_payment_id = ? AND kind = 'payment'").bind(e.paymentId).first<{ id: string; appointment_id: string }>();
    if (!paid) return "unknown_payment";
    const id = crypto.randomUUID();
    await db.prepare("INSERT OR IGNORE INTO refunds (id, appointment_id, receipt_id, amount_paise, method, provider_refund_id, status, reason, created_at) VALUES (?, ?, ?, ?, 'online', ?, 'pending', 'Refund issued in the Razorpay dashboard', ?)")
      .bind(id, paid.appointment_id, paid.id, e.amountPaise, e.refundId, now.toISOString()).run();
    row = await db.prepare("SELECT id FROM refunds WHERE provider_refund_id = ?").bind(e.refundId).first<{ id: string }>();
  }
  if (row && e.status !== "created") await completeRefund(db, row.id, e.status, now);
  return "applied";
}
