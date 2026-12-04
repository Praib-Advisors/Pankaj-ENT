import { redirect } from "next/navigation";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { currentPatient } from "@/lib/server/patient-session";
import { LoginScreen } from "@/components/portal/account-forms";
import { safeNext } from "@/lib/portal";
import { portalMetadata } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "Patient Login", "पेशेंट लॉगिन"); }

export default async function Login({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { s, h } = await pageCtx(lang);
  const next = safeNext(sp.next, h("/portal/"));
  if (await currentPatient()) redirect(next);
  return <div className="container-x mt-8 md:mt-12"><h1 className="sr-only">{lang === "hi" ? "पेशेंट लॉगिन" : "Patient Login"}</h1><LoginScreen key={sp.mode} lang={lang} next={next} mode={sp.mode === "register" ? "register" : "login"} otpEnabled={Boolean(s.flags.patient_sms_otp)} /></div>;
}
