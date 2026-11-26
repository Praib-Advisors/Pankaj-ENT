import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { formatINR } from "@/lib/utils";
import { findMany, findOne, labelMap } from "@/lib/server/mongo";

export const metadata = { title: "Payments" };

export default async function Payments() {
  await requireStaff("payments.view");
  const db = await getDb();
  const flag = await findOne<{ enabled: number }>(db, "feature_flags", { key: "online_payment" });
  const orders = await findMany<{ id: string; created_at: string; amount_paise: number; status: string; appointment_id: string }>(db, "payment_orders", {}, { sort: { created_at: -1 }, limit: 100 });
  const [references, payments] = await Promise.all([
    labelMap(db, "appointments", orders.map((o) => o.appointment_id), "reference"),
    findMany<{ order_id: string; status: string; refund_status: string | null; verified_via: string }>(db, "payments", { order_id: { $in: orders.map((o) => o.id) } }),
  ]);
  const rows = orders.flatMap((o) => {
    const own = payments.filter((x) => x.order_id === o.id);
    return (own.length ? own : [null]).map((x, i) => ({ id: `${o.id}:${i}`, created_at: o.created_at, amount_paise: o.amount_paise, order_status: o.status, pay_status: x?.status ?? null, refund_status: x?.refund_status ?? null, verified_via: x?.verified_via ?? null, reference: references.get(o.appointment_id) ?? "—" }));
  });
  return (
    <div><h1 className="text-[26px] font-semibold text-navy">Payments</h1>
      <p className={`mt-2 rounded-lg p-3 text-sm ${flag?.enabled ? "bg-teal/10 text-teal-strong" : "bg-[#fff8ea] text-[#6b4a00]"}`}>Online payment is <strong>{flag?.enabled ? "ON" : "OFF"}</strong>. {flag?.enabled ? "Payment status is set only by server-side signature verification or signed Razorpay webhooks — never by the browser." : "It stays off until the hospital approves the payment and refund workflow and production credentials are configured."}</p>
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm"><table className="w-full min-w-[680px] text-left text-sm"><thead className="border-b border-lavender bg-page/60 text-[12px] uppercase text-body"><tr><th className="p-3">Created</th><th>Appointment</th><th>Amount</th><th>Order</th><th>Payment</th><th>Verified via</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-page last:border-0"><td className="p-3 text-[12px]">{r.created_at.slice(0, 16).replace("T", " ")}</td><td className="font-mono">{r.reference}</td><td>{formatINR(r.amount_paise)}</td><td className="capitalize">{r.order_status}</td><td className="capitalize">{r.pay_status ?? "—"}{r.refund_status ? ` · refund ${r.refund_status}` : ""}</td><td>{r.verified_via ?? "—"}</td></tr>)}{rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-body">No payment activity.</td></tr>}</tbody></table></div></div>
  );
}
