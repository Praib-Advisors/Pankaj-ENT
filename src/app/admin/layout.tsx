import type { Metadata } from "next";
import Link from "next/link";
import { Poppins } from "next/font/google";
import "../globals.css";
import { getCurrentStaff } from "@/lib/server/auth";
import { RESOURCES } from "@/lib/server/admin-resources";
import { logoutAction } from "./actions";
import { LayoutDashboard, CalendarCheck, Users, Settings, ScrollText, ImageIcon, Bell, CreditCard, LogOut, Globe, KeyRound, Stethoscope, FileText, Inbox } from "lucide-react";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Pankaj ENT Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const GROUPS: Record<string, typeof FileText> = { Content: FileText, Clinical: Stethoscope, Patients: Inbox, Operations: CalendarCheck, Platform: Settings };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentStaff();
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen bg-[#f4f5fb] text-ink antialiased">
        {!user ? children : (
          <div className="flex min-h-screen">
            <aside className="hidden w-64 shrink-0 flex-col bg-navy text-white lg:flex" aria-label="Admin navigation">
              <div className="border-b border-white/10 px-5 py-5"><p className="text-lg font-semibold">Pankaj ENT</p><p className="text-[12px] text-white/70">Administration</p></div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 text-[14px]">
                <NavLink href="/admin/" icon={LayoutDashboard}>Dashboard</NavLink>
                {(user.permissions.has("appointments.view_all") || user.permissions.has("appointments.view_own")) && <NavLink href="/admin/appointments/" icon={CalendarCheck}>Appointments</NavLink>}
                {user.permissions.has("patients.view") && <NavLink href="/admin/patients/" icon={Users}>Patients</NavLink>}
                {(["Content", "Clinical", "Patients", "Operations"] as const).map((g) => {
                  const items = RESOURCES.filter((r) => r.group === g && user.permissions.has(r.perm));
                  if (!items.length) return null;
                  const Icon = GROUPS[g]!;
                  return (
                    <div key={g} className="pt-3"><p className="flex items-center gap-2 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/50"><Icon className="size-3.5" aria-hidden />{g}</p>
                      {items.map((r) => <NavLink key={r.key} href={`/admin/r/${r.key}/`}>{r.title}</NavLink>)}
                    </div>
                  );
                })}
                <div className="pt-3"><p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/50">Platform</p>
                  {user.permissions.has("media.manage") && <NavLink href="/admin/media/" icon={ImageIcon}>Media library</NavLink>}
                  {user.permissions.has("notifications.manage") && <NavLink href="/admin/notifications/" icon={Bell}>Notification logs</NavLink>}
                  {user.permissions.has("payments.view") && <NavLink href="/admin/payments/" icon={CreditCard}>Payments</NavLink>}
                  {user.permissions.has("users.manage") && <NavLink href="/admin/users/" icon={Users}>Staff & roles</NavLink>}
                  {user.permissions.has("audit.view") && <NavLink href="/admin/audit/" icon={ScrollText}>Audit log</NavLink>}
                  {(user.permissions.has("settings.manage") || user.permissions.has("flags.manage")) && <NavLink href="/admin/settings/" icon={Settings}>Settings & features</NavLink>}
                  <NavLink href="/admin/account/" icon={KeyRound}>My account</NavLink>
                </div>
              </nav>
              <div className="border-t border-white/10 p-4 text-[13px]">
                <p className="font-medium">{user.name}</p><p className="truncate text-white/60">{user.email}</p><p className="mt-1 text-[11px] uppercase tracking-wide text-teal">{user.roles.join(", ").replace(/_/g, " ")}</p>
                <form action={logoutAction} className="mt-3"><button className="flex items-center gap-2 text-white/80 hover:text-white"><LogOut className="size-4" aria-hidden />Sign out</button></form>
              </div>
            </aside>
            <div className="min-w-0 flex-1">
              <header className="flex items-center justify-between gap-3 border-b border-lavender bg-white px-4 py-3 lg:px-8">
                <details className="relative lg:hidden"><summary className="cursor-pointer list-none rounded-md bg-navy px-3 py-2 text-sm font-medium text-white">Menu</summary>
                  <div className="absolute left-0 top-11 z-30 max-h-[70vh] w-64 overflow-y-auto rounded-lg bg-navy p-3 text-sm text-white shadow-xl">
                    <NavLink href="/admin/">Dashboard</NavLink><NavLink href="/admin/appointments/">Appointments</NavLink>
                    {RESOURCES.filter((r) => user.permissions.has(r.perm)).map((r) => <NavLink key={r.key} href={`/admin/r/${r.key}/`}>{r.title}</NavLink>)}
                    <NavLink href="/admin/media/">Media</NavLink><NavLink href="/admin/settings/">Settings</NavLink><NavLink href="/admin/account/">My account</NavLink>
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

function NavLink({ href, icon: Icon, children }: { href: string; icon?: typeof FileText; children: React.ReactNode }) {
  return <Link href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-white/85 hover:bg-white/10 hover:text-white">{Icon && <Icon className="size-4" aria-hidden />}{children}</Link>;
}
