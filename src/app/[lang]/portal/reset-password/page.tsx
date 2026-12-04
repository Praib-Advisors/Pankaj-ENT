import type { Lang } from "@/i18n/dictionaries";
import { ResetForm } from "@/components/portal/account-forms";
import { portalMetadata } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "New password", "नया पासवर्ड"); }

export default async function Reset({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ t?: string }> }) {
  const t = (await searchParams).t ?? "";
  return <div className="container-x mt-8 md:mt-12"><ResetForm lang={(await params).lang} token={/^[\w-]{20,100}$/.test(t) ? t : ""} /></div>;
}
