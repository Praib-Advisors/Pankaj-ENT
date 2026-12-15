import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { PortalShell } from "@/components/portal/shell";
import { AppointmentCard } from "@/components/portal/appointment-card";
import { ResendVerification } from "@/components/portal/account-forms";
import { formatINR } from "@/lib/utils";
import { portalMetadata, portalPage } from "./_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "My Account", "मेरा अकाउंट"); }

export default async function Overview({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { account, items, L, h } = await portalPage(lang, "/portal/");
  const list = await items();
  const upcoming = list.filter((i) => i.group === "upcoming").sort((x, y) => `${x.a.appointment_date}${x.a.start_time}`.localeCompare(`${y.a.appointment_date}${y.a.start_time}`));
  const next = upcoming.find((i) => ["confirmed", "rescheduled"].includes(i.a.status)) ?? upcoming[0];
  const owed = list.reduce((n, i) => n + i.outstandingPaise, 0);
  const stats: [string, string, string, string][] = [
    ["total", L("Total appointments", "कुल अपॉइंटमेंट"), String(list.length), h("/portal/appointments/?view=all")],
    ["upcoming", L("Upcoming", "आने वाली"), String(upcoming.length), h("/portal/appointments/?view=upcoming")],
    ["completed", L("Completed", "पूरा हो गया"), String(list.filter((i) => i.group === "completed").length), h("/portal/appointments/?view=completed")],
    ["outstanding", L("Outstanding payments", "बकाया पेमेंट"), formatINR(owed) ?? "₹0", h("/portal/payments/")],
  ];
  const unverified = account.pending_email ?? (account.email && !account.email_verified_at ? account.email : null);
  return (
    <PortalShell lang={lang} active="overview" name={account.full_name}>
      <h1 className="sr-only">{L("Overview", "समरी")}</h1>
      {unverified && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-[#fff4e0] p-3.5 text-[14px] text-[#7a4a00]"><span>{L("Please verify your email:", "कृपया अपना ईमेल वेरिफ़ाई करें:")} <strong className="break-all">{unverified}</strong></span><ResendVerification lang={lang} /></div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, label, value, href]) => <Link key={k} href={href} className="card p-4 hover:ring-1 hover:ring-navy" data-testid={`stat-${k}`}><p className="text-[12.5px] font-medium text-body">{label}</p><p className="mt-1 text-[26px] font-bold leading-tight text-navy">{value}</p></Link>)}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold text-ink">{L("Your next appointment", "आपका अगला अपॉइंटमेंट")}</h2>
        <Link href={h("/book-appointment/")} className="btn-pill primary"><CalendarPlus className="size-4" aria-hidden />{L("Book New Appointment", "नया अपॉइंटमेंट बुक करें")}</Link>
      </div>
      <div className="mt-3">{next ? <AppointmentCard item={next} lang={lang} /> : <p className="card p-6 text-[15px]">{L("You have no upcoming appointment.", "आपका कोई आने वाला अपॉइंटमेंट नहीं है।")}</p>}</div>
    </PortalShell>
  );
}
