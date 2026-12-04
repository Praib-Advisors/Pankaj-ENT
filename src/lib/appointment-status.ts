// Staff-facing status names. The stored values are unchanged; "requested" is what the hospital calls Pending.
const NAMES: Record<string, string> = {
  requested: "Pending request", pending_confirmation: "Pending (follow-up needed)", confirmed: "Confirmed", rescheduled: "Rescheduled",
  checked_in: "Checked in", in_consultation: "In consultation", completed: "Completed", cancelled: "Cancelled", no_show: "No Show",
};
export const statusName = (s: string) => NAMES[s] ?? s.replace(/_/g, " ");

/** Status as staff should read it, including the online-payment hold and an expired hold. */
export function apptStatusLabel(a: { status: string; hold_expires_at?: string | null; cancel_reason?: string | null }): string {
  if (a.status === "pending_confirmation" && a.hold_expires_at) return "Awaiting online payment";
  if (a.status === "cancelled" && a.cancel_reason === "reservation_expired") return "Payment not completed (released)";
  return statusName(a.status);
}
export function statusChip(a: { status: string; hold_expires_at?: string | null; cancel_reason?: string | null }): string {
  if (a.status === "pending_confirmation" && a.hold_expires_at) return "bg-[#fff4e0] text-[#8a5300]";
  if (["confirmed", "rescheduled", "checked_in", "in_consultation"].includes(a.status)) return "bg-[#e6f6ec] text-[#0f6b38]";
  if (a.status === "completed") return "bg-lavender text-navy";
  if (a.status === "cancelled" || a.status === "no_show") return "bg-[#fdeeee] text-[#a3261c]";
  return "bg-[#fff4e0] text-[#8a5300]";
}

const PAY: Record<string, string> = { unpaid: "Unpaid", pending: "Payment pending", paid: "Paid", failed: "Failed", refund_pending: "Refund pending", partially_refunded: "Partially refunded", refunded: "Refunded" };
/** Payment status from the stored value (not_required = unpaid). */
export function paymentLabel(stored: string, refundPending = false): string {
  if (refundPending) return PAY.refund_pending!;
  return PAY[stored === "not_required" ? "unpaid" : stored] ?? stored;
}
export const paymentChip = (stored: string) => (stored === "paid" ? "bg-[#e6f6ec] text-[#0f6b38]" : stored === "failed" ? "bg-[#fdeeee] text-[#a3261c]" : stored.includes("refund") ? "bg-lavender text-navy" : "bg-[#fff4e0] text-[#8a5300]");
export const methodLabel = (m: string | null) => (m === "online" ? "Online" : m === "hospital" ? "Pay at Hospital" : "—");
