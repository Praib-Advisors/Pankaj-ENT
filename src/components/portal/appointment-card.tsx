// One appointment in a portal list: status, key facts and its slip actions.
import Link from "next/link";
import { Eye, Phone } from "lucide-react";
import type { PortalItem } from "@/lib/server/portal-data";
import { docDate, docStamp, docWeekday, methodText, paymentStateText, slipTimeText, type DocLang } from "@/lib/documents/model";
import { SlipActions } from "@/components/documents/slip-view";
import { cn, formatINR } from "@/lib/utils";

export function portalStatus(a: { status: string; hold_expires_at: string | null; cancel_reason: string | null }, lang: DocLang): { text: string; tone: string } {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const ok = "bg-[#e6f6ec] text-[#0f6b38]", warn = "bg-[#fff4e0] text-[#8a5300]", bad = "bg-[#fdeeee] text-[#a3261c]", info = "bg-lavender text-navy";
  if (a.status === "pending_confirmation" && a.hold_expires_at) return { text: L("Payment Pending", "पेमेंट बाकी"), tone: warn };
  switch (a.status) {
    case "confirmed": return { text: L("Confirmed", "पक्का"), tone: ok };
    case "rescheduled": return { text: L("Rescheduled", "समय बदला गया"), tone: ok };
    case "checked_in": return { text: L("Checked in", "चेक-इन"), tone: ok };
    case "in_consultation": return { text: L("In consultation", "कंसल्टेशन जारी"), tone: ok };
    case "completed": return { text: L("Completed", "पूरा हो गया"), tone: info };
    case "cancelled": return { text: L("Cancelled", "रद्द"), tone: bad };
    case "no_show": return { text: L("No Show", "अनुपस्थित"), tone: bad };
    default: return { text: L("Request received", "रिक्वेस्ट मिली"), tone: warn };
  }
}

export function AppointmentCard({ item, lang }: { item: PortalItem; lang: DocLang }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const { a, view } = item; const slip = view.slip;
  const status = portalStatus(a, lang);
  const href = `${lang === "hi" ? "/hi" : ""}/portal/appointments/${a.reference}/`;
  const facts: [string, string][] = [
    [L("Doctor", "डॉक्टर"), slip.appointment.doctor],
    [L("Speciality", "विशेषता"), slip.appointment.consultation],
    [L("Date", "तारीख"), `${docDate(a.appointment_date, lang)} (${docWeekday(a.appointment_date, lang)})`],
    [L("Time", "समय"), slipTimeText(slip)],
    [L("Payment method", "पेमेंट का तरीका"), methodText(a.payment_method, lang)],
    [L("Payment status", "पेमेंट की स्थिति"), `${paymentStateText(view.paymentState, lang)}${a.fee_paise ? ` · ${formatINR(a.fee_paise)}` : ""}`],
    [L("Booked on", "बुकिंग की तारीख"), docStamp(a.created_at, lang)],
  ];
  const slipReady = !view.awaitingPayment && a.status !== "cancelled";
  return (
    <article className="card p-4 md:p-5" data-testid="portal-appointment" data-reference={a.reference}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[17px] font-bold text-navy">{a.reference}</p>
        <span className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold", status.tone)} data-testid="portal-status">{status.text}</span>
      </div>
      <dl className="mt-3 grid gap-x-5 gap-y-2 text-[14px] sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="break-words font-semibold text-ink">{v}</dd></div>)}
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-lavender pt-3">
        <Link href={href} className="btn-pill primary !h-11 !text-[14px]"><Eye className="size-4" aria-hidden />{view.canReschedule || view.canCancel || view.canPayOnline ? L("View / manage", "देखें / बदलें") : L("View details", "डिटेल देखें")}</Link>
        <a href={`tel:${slip.hospital.phone}`} className="btn-pill outline !h-11 !text-[14px]"><Phone className="size-4" aria-hidden />{L("Contact hospital", "अस्पताल से संपर्क")}</a>
      </div>
      {slipReady && <SlipActions doc={slip} whatsappNumber="" className="mt-2.5" />}
    </article>
  );
}
