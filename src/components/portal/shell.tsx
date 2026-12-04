// Patient portal frame: a greeting and four sections, inside the normal website header and footer.
import Link from "next/link";
import { CalendarCheck, LayoutDashboard, Receipt, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./account-forms";

export type PortalTab = "overview" | "appointments" | "payments" | "profile";

export function PortalShell({ lang, active, name, children }: { lang: "en" | "hi"; active: PortalTab; name: string; children: React.ReactNode }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const base = `${lang === "hi" ? "/hi" : ""}/portal`;
  const tabs = [
    { key: "overview", href: `${base}/`, label: L("Overview", "सारांश"), icon: LayoutDashboard },
    { key: "appointments", href: `${base}/appointments/`, label: L("My Appointments", "मेरी अपॉइंटमेंट"), icon: CalendarCheck },
    { key: "payments", href: `${base}/payments/`, label: L("Payments & Receipts", "भुगतान व रसीदें"), icon: Receipt },
    { key: "profile", href: `${base}/profile/`, label: L("My Profile", "मेरी प्रोफ़ाइल"), icon: UserRound },
  ] as const;
  return (
    <div className="container-x mt-6 max-w-[1080px] md:mt-9" data-testid="portal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-[13px] font-medium uppercase tracking-wide text-teal-strong">{L("My Account", "मेरा अकाउंट")}</p><p className="text-[22px] font-semibold text-ink md:text-[26px]">{L("Hello", "नमस्ते")}, {name}</p></div>
        <LogoutButton lang={lang} />
      </div>
      <nav aria-label={L("Patient portal", "पेशेंट पोर्टल")} className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {tabs.map(({ key, href, label, icon: Icon }) => (
          <Link key={key} href={href} aria-current={active === key ? "page" : undefined} className={cn("flex min-h-12 items-center justify-center gap-2 rounded-[12px] border px-2 text-center text-[14px] font-semibold leading-tight", active === key ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy hover:border-navy")}>
            <Icon className="size-4 shrink-0" aria-hidden />{label}
          </Link>
        ))}
      </nav>
      <div className="mt-5">{children}</div>
    </div>
  );
}
