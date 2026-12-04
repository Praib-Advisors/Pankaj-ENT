import type { Metadata } from "next";
import Link from "next/link";
import { Poppins } from "next/font/google";
import "../globals.css";
import { getCurrentStaff } from "@/lib/server/auth";
import { RESOURCES } from "@/lib/server/admin-resources";
import { logoutAction } from "./actions";
import { LayoutDashboard, CalendarCheck, CalendarDays, Settings2, LogOut, Globe, KeyRound, Inbox, ChevronDown, type LucideIcon } from "lucide-react";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Pankaj ENT Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Day-to-day items shown directly in the menu; all other sections sit under "More options".
    Booking management has exactly four menus: Dashboard, Appointments, Doctor Availability, Settings. */
const DAILY = [{ key: "enquiries", label: "Enquiries", icon: Inbox }];
/** The raw schedule tables stay reachable for the site team, but staff use Doctor Availability instead. */
const HIDDEN = ["schedules", "exceptions"];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentStaff();
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen bg-[#f4f5fb] text-ink antialiased">
        {!user ? children : (
          <div className="flex min-h-screen">
            <aside className="hidden w-64 shrink-0 flex-col bg-navy text-white lg:flex" aria-label="Admin navigation">
              <div className="border-b border-white/10 px-5 py-5"><p className="text-lg font-semibold">Pankaj ENT</p><p className="text-[12px] text-white/70">Administration</p></div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 text-[14px]"><Menu permissions={user.permissions} /></nav>
              <div className="border-t border-white/10 p-4 text-[13px]">
                <p className="font-medium">{user.name}</p><p className="truncate text-white/60">{user.email}</p><p className="mt-1 text-[11px] uppercase tracking-wide text-teal">{user.roles.join(", ").replace(/_/g, " ")}</p>
                <form action={logoutAction} className="mt-3"><button className="flex items-center gap-2 text-white/80 hover:text-white"><LogOut className="size-4" aria-hidden />Sign out</button></form>
              </div>
            </aside>
            <div className="min-w-0 flex-1">
              <header className="flex items-center justify-between gap-3 border-b border-lavender bg-white px-4 py-3 lg:px-8">
                <details className="relative lg:hidden"><summary className="cursor-pointer list-none rounded-md bg-navy px-3 py-2 text-sm font-medium text-white">Menu</summary>
                  <div className="absolute left-0 top-11 z-30 max-h-[70vh] w-64 space-y-1 overflow-y-auto rounded-lg bg-navy p-3 text-sm text-white shadow-xl">
                    <Menu permissions={user.permissions} />
                    <form action={logoutAction}><button className="w-full px-3 py-2 text-left text-white/80">Sign out</button></form>
                  </div></details>
                <p className="hidden text-sm text-body lg:block">Times shown in Asia/Kolkata (IST)</p>
                <Link href="/" target="_blank" className="flex items-center gap-2 text-sm font-medium text-blue-1"><Globe className="size-4" aria-hidden />View public site</Link>
              </header>
              <main className="p-4 lg:p-8" id="main">{children}</main>
            </div>
          </div>
        )}
      </body>
    </html>
  );
}

function Menu({ permissions }: { permissions: Set<string> }) {
  const can = (p: string) => permissions.has(p);
  const viewAppts = can("appointments.view_all") || can("appointments.view_own");
  const daily = DAILY.flatMap((d) => { const r = RESOURCES.find((x) => x.key === d.key); return r && can(r.perm) ? [d] : []; });
  const others = RESOURCES.filter((r) => !DAILY.some((d) => d.key === r.key) && !HIDDEN.includes(r.key) && can(r.perm));
  // Website content and platform settings are handled by the site team (super admins), so hospital staff never see them.
  const team = can("users.manage") || !viewAppts;
  const platform = !team ? [] : [
    { href: "/admin/patients/", label: "Patients", show: can("patients.view") },
    ...others.map((r) => ({ href: `/admin/r/${r.key}/`, label: r.title, show: true })),
    { href: "/admin/media/", label: "Media library", show: can("media.manage") },
    { href: "/admin/notifications/", label: "Notification logs", show: can("notifications.manage") },
    { href: "/admin/payments/", label: "Payments", show: can("payments.view") },
    { href: "/admin/users/", label: "Staff & roles", show: can("users.manage") },
    { href: "/admin/audit/", label: "Audit log", show: can("audit.view") },
    { href: "/admin/settings/", label: "Website settings & features", show: can("settings.manage") || can("flags.manage") },
    ...HIDDEN.flatMap((k) => { const r = RESOURCES.find((x) => x.key === k); return r && can(r.perm) && can("users.manage") ? [{ href: `/admin/r/${k}/`, label: `${r.title} (raw table)`, show: true }] : []; }),
  ].filter((x) => x.show);
  return (
    <>
      <NavLink href="/admin/" icon={LayoutDashboard}>Dashboard</NavLink>
      {viewAppts && <NavLink href="/admin/appointments/" icon={CalendarCheck}>Appointments</NavLink>}
      {can("schedules.manage") && <NavLink href="/admin/availability/" icon={CalendarDays}>Doctor Availability</NavLink>}
      {can("settings.manage") && <NavLink href="/admin/booking-settings/" icon={Settings2}>Settings</NavLink>}
      {daily.length > 0 && <div className="my-2 border-t border-white/10" aria-hidden />}
      {daily.map((d) => <NavLink key={d.key} href={`/admin/r/${d.key}/`} icon={d.icon}>{d.label}</NavLink>)}
      <NavLink href="/admin/account/" icon={KeyRound}>My account</NavLink>
      {platform.length > 0 && (
        // Content staff without appointment access work mainly in these sections, so the group starts open for them.
        <details className="group pt-3" open={!viewAppts}>
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-2 text-white/70 hover:bg-white/10 hover:text-white">More options<ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden /></summary>
          <div className="mt-1 space-y-1 border-l border-white/15 pl-2 text-[13.5px]">{platform.map((x) => <NavLink key={x.href} href={x.href}>{x.label}</NavLink>)}</div>
        </details>
      )}
    </>
  );
}

function NavLink({ href, icon: Icon, children }: { href: string; icon?: LucideIcon; children: React.ReactNode }) {
  return <Link href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-white/85 hover:bg-white/10 hover:text-white">{Icon && <Icon className="size-4" aria-hidden />}{children}</Link>;
}
