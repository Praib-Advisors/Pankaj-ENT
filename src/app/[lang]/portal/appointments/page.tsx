import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { PortalShell } from "@/components/portal/shell";
import { AppointmentCard } from "@/components/portal/appointment-card";
import { cn } from "@/lib/utils";
import { portalMetadata, portalPage } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "My Appointments", "मेरी अपॉइंटमेंट"); }

export default async function Appointments({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ view?: string }> }) {
  const { lang } = await params;
  const view = ["upcoming", "completed", "cancelled"].includes((await searchParams).view ?? "") ? (await searchParams).view! : "all";
  const { account, items, L, h } = await portalPage(lang, "/portal/appointments/");
  const list = await items();
  const shown = view === "all" ? list : list.filter((i) => i.group === view);
  const tabs: [string, string][] = [["all", L("All", "सभी")], ["upcoming", L("Upcoming", "आने वाली")], ["completed", L("Completed", "पूरा हो गया")], ["cancelled", L("Cancelled", "रद्द")]];
  return (
    <PortalShell lang={lang} active="appointments" name={account.full_name}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] font-semibold text-ink">{L("My Appointments", "मेरी अपॉइंटमेंट")}</h1>
        <Link href={h("/book-appointment/")} className="btn-pill primary !h-11"><CalendarPlus className="size-4" aria-hidden />{L("Book another appointment", "एक और अपॉइंटमेंट बुक करें")}</Link>
      </div>
      <nav aria-label={L("Filter", "फ़िल्टर")} className="mt-3 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => <Link key={k} href={h(`/portal/appointments/?view=${k}`)} aria-current={view === k ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-full border px-4 text-[14px] font-medium", view === k ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy")}>{label} ({k === "all" ? list.length : list.filter((i) => i.group === k).length})</Link>)}
      </nav>
      <div className="mt-4 space-y-4">
        {shown.length === 0 ? <p className="card p-6 text-[15px]">{L("No appointments here.", "यहाँ कोई अपॉइंटमेंट नहीं है।")}</p> : shown.map((i) => <AppointmentCard key={i.a.id} item={i} lang={lang} />)}
      </div>
      <p className="mt-4 text-[13.5px] text-body">{L("A booking made at the reception or by phone appears here after the hospital verifies your mobile number or links it to your account.", "रिसेप्शन या फ़ोन से हुई बुकिंग तब दिखेगी जब अस्पताल आपका मोबाइल नंबर वेरिफ़ाई करे या उसे आपके अकाउंट से जोड़े।")}</p>
    </PortalShell>
  );
}
