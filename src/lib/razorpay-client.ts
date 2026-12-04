"use client";
// Razorpay Checkout in the browser. The order (amount) comes from the server; the result is only a claim that the server
// then verifies (signature + server-to-server fetch) before anything is marked paid.
import { apiFetch } from "./http";

export interface OrderInfo { orderId: string; amountPaise: number; keyId: string; name: string; reference: string; prefill?: { name?: string; contact?: string } }
export interface CheckoutResult { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
type Outcome = { ok: true; result: CheckoutResult } | { ok: false; reason: "dismissed" | "failed" | "load" | "order"; message?: string };

function loadScript(): Promise<boolean> {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true);
  return new Promise((res) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.async = true;
    s.onload = () => res(true); s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

/** Creates/reuses the order for this booking and opens Checkout. Resolves when the patient pays, fails or closes it. */
export async function payOnline(access: { reference: string; phone?: string; token?: string; locale: "en" | "hi" }, description: string): Promise<Outcome> {
  const o = await apiFetch<OrderInfo>("/api/payments/order", { body: access });
  if (!o.ok) return { ok: false, reason: "order", message: o.error.message };
  if (!(await loadScript())) return { ok: false, reason: "load" };
  const RZP = (window as unknown as { Razorpay: new (opts: unknown) => { open(): void; on(e: string, cb: (r: { error?: { description?: string } }) => void): void } }).Razorpay;
  return new Promise<Outcome>((resolve) => {
    let settled = false; let failure: string | undefined;
    const done = (v: Outcome) => { if (!settled) { settled = true; resolve(v); } };
    const rzp = new RZP({
      key: o.data.keyId, order_id: o.data.orderId, amount: o.data.amountPaise, currency: "INR", name: o.data.name, description,
      prefill: { name: o.data.prefill?.name, contact: o.data.prefill?.contact }, notes: { booking: o.data.reference }, theme: { color: "#192273" },
      handler: (r: CheckoutResult) => done({ ok: true, result: r }),
      modal: { ondismiss: () => done(failure ? { ok: false, reason: "failed", message: failure } : { ok: false, reason: "dismissed" }), confirm_close: true },
    });
    // A failed attempt keeps Checkout open so the patient can retry there; the outcome is reported when it closes.
    rzp.on("payment.failed", (r) => { failure = r.error?.description ?? "Payment failed"; });
    rzp.open();
  });
}
