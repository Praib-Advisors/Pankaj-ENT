import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang } from "@/i18n/dictionaries";
import { PortalShell } from "@/components/portal/shell";
import { EmailLinkButton, PortalAppointment } from "@/components/portal/appointment-actions";
import { portalMetadata, portalPage } from "../../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "Appointment", "अपॉइंटमेंट"); }

export default async function Detail({ params }: { params: Promise<{ lang: Lang; reference: string }> }) {
  const { lang, reference } = await params;
  const { account, items, contact, s, L, h } = await portalPage(lang, `/portal/appointments/${encodeURIComponent(reference)}/`);
  // Only this account's own appointments are loaded: anyone else's booking number is simply "not found".
  const item = (await items()).find((i) => i.a.reference === reference.toUpperCase());
  if (!item) notFound();
  return (
    <PortalShell lang={lang} active="appointments" name={account.full_name}>
      <div className="mx-auto max-w-[820px]">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <Link href={h("/portal/appointments/")} className="inline-flex min-h-11 items-center text-[14px] text-blue-1 underline">← {L("All appointments", "सभी अपॉइंटमेंट")}</Link>
          <EmailLinkButton reference={item.a.reference} lang={lang} />
        </div>
        <PortalAppointment key={`${item.a.status}-${item.a.payment_status}-${item.a.appointment_date}-${item.a.start_time}`} initial={item.view} lang={lang} contact={contact} payAtHospitalAllowed={s.appointment.pay_at_hospital} />
      </div>
    </PortalShell>
  );
}
