import type { Lang } from "@/i18n/dictionaries";
import { VerifyEmailForm } from "@/components/portal/account-forms";
import { portalMetadata } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "Verify email", "ईमेल वेरिफिकेशन"); }

// Opening the link only shows a button; the address is verified when the patient presses it (mail scanners cannot do that).
export default async function Verify({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ t?: string }> }) {
  const t = (await searchParams).t ?? "";
  return <div className="container-x mt-8 md:mt-12"><VerifyEmailForm lang={(await params).lang} token={/^[\w-]{20,100}$/.test(t) ? t : ""} /></div>;
}
