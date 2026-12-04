import type { Lang } from "@/i18n/dictionaries";
import { ForgotForm } from "@/components/portal/account-forms";
import { portalMetadata } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "Forgot password", "पासवर्ड भूल गए"); }

export default async function Forgot({ params }: { params: Promise<{ lang: Lang }> }) {
  return <div className="container-x mt-8 md:mt-12"><ForgotForm lang={(await params).lang} /></div>;
}
