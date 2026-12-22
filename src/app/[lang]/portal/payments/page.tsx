import Link from "next/link";
import type { Lang } from "@/i18n/dictionaries";
import { PortalShell } from "@/components/portal/shell";
import { PayButtons } from "@/components/portal/appointment-actions";
import { ReceiptActions } from "@/components/documents/slip-view";
import { docDate, docStamp, methodText, paymentStateText } from "@/lib/documents/model";
import { cn, formatINR } from "@/lib/utils";
import { portalMetadata, portalPage } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "Payments & Receipts", "पेमेंट और रसीदें"); }

export default async function Payments({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { account, items, s, L, h } = await portalPage(lang, "/portal/payments/");
  const list = (await items()).filter((i) => i.view.receipts.length > 0 || i.outstandingPaise > 0 || i.view.canPayOnline || i.view.canPayAtHospital || i.view.paymentProcessing || i.refunds.length > 0 || (i.a.fee_paise && i.a.status !== "cancelled"));
  const owed = list.reduce((n, i) => n + i.outstandingPaise, 0);
  return (
    <PortalShell lang={lang} active="payments" name={account.full_name}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[20px] font-semibold text-ink">{L("Payments & Receipts", "पेमेंट और रसीदें")}</h1>
        <p className="text-[15px]">{L("Outstanding:", "बकाया:")} <strong className="text-navy">{formatINR(owed) ?? "₹0"}</strong></p>
      </div>
      <div className="mt-4 space-y-4">
        {list.length === 0 && <p className="card p-6 text-[15px]">{L("No payments yet.", "अभी कोई पेमेंट नहीं।")}</p>}
        {list.map((i) => {
          const { a, view } = i;
          const paid = view.slip.payment.paidPaise; const payment = view.receipts.find((r) => r.kind === "payment");
          const facts: [string, string][] = [
            ...(formatINR(a.fee_paise) ? [[L("Consultation fee", "कंसल्टेशन फीस"), formatINR(a.fee_paise)!] as [string, string]] : []),
            [L("Amount paid", "पेमेंट की गई रकम"), formatINR(paid) ?? "₹0"],
            [L("Outstanding", "बकाया"), formatINR(i.outstandingPaise) ?? "₹0"],
            [L("Payment method", "पेमेंट का तरीका"), methodText(payment?.method ?? a.payment_method, lang)],
            [L("Payment date", "पेमेंट की तारीख"), payment ? docStamp(payment.issuedAt, lang) : L("Not available", "उपलब्ध नहीं")],
            [L("Transaction reference", "लेनदेन संदर्भ"), payment?.providerPaymentId ?? payment?.transactionRef ?? L("Not available", "उपलब्ध नहीं")],
            [L("Receipt number", "रसीद नंबर"), payment?.receiptNumber ?? L("Not available", "उपलब्ध नहीं")],
          ];
          return (
            <article key={a.id} className="card p-4 md:p-5" data-testid="portal-payment" data-reference={a.reference}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14.5px]"><Link href={h(`/portal/appointments/${a.reference}/`)} className="font-mono text-[16px] font-bold text-navy underline-offset-2 hover:underline">{a.reference}</Link> · {docDate(a.appointment_date, lang)}</p>
                <span className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold", view.paymentState === "paid" ? "bg-[#e6f6ec] text-[#0f6b38]" : view.paymentState === "failed" ? "bg-[#fdeeee] text-[#a3261c]" : view.paymentState.includes("refund") ? "bg-lavender text-navy" : "bg-[#fff4e0] text-[#8a5300]")}>{paymentStateText(view.paymentState, lang)}</span>
              </div>
              <dl className="mt-3 grid gap-x-5 gap-y-2 text-[14px] sm:grid-cols-2 lg:grid-cols-4">{facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="break-all font-semibold text-ink">{v}</dd></div>)}</dl>
              {i.refunds.length > 0 && <ul className="mt-3 space-y-1 rounded-[10px] bg-page p-3 text-[13.5px]">{i.refunds.map((f) => <li key={f.id}>{L("Refund", "रिफ़ंड")} {formatINR(f.amount_paise)}: <strong>{f.status === "processed" ? L("completed", "पूरा हो गया") : f.status === "pending" ? L("pending", "बाकी") : L("failed", "नहीं हुआ")}</strong></li>)}</ul>}
              {view.receipts.length > 0 && <ul className="mt-3 space-y-2">{view.receipts.map((r) => <li key={r.receiptNumber} className="flex flex-wrap items-center gap-3 border-t border-lavender pt-3"><span className="font-mono text-[13.5px] font-semibold text-navy">{r.receiptNumber}</span><ReceiptActions doc={r} /></li>)}</ul>}
              <div className="mt-3"><PayButtons view={view} lang={lang} payAtHospitalAllowed={s.appointment.pay_at_hospital} /></div>
            </article>
          );
        })}
      </div>
      <p className="mt-4 text-[13.5px] text-body">{L("A receipt appears only after an online payment is verified, or when the hospital records a payment made at the counter.", "रसीद तभी बनती है जब ऑनलाइन पेमेंट कन्फ़र्म हो, या अस्पताल काउंटर पर मिले पैसे दर्ज करे।")}</p>
    </PortalShell>
  );
}
