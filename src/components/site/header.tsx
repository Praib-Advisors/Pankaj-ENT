"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, Menu, X, Phone, MapPin, Clock, LifeBuoy, Search, ArrowRight, CalendarCheck } from "lucide-react";
import type { NavItem } from "@/lib/nav";
import { useBookHref } from "./book-link";
import { AccountLink } from "./account-link";
import dynamic from "next/dynamic";

// Search code loads when the search panel or the phone menu is opened.
const SearchForm = dynamic(() => import("./search").then((m) => m.SearchForm), { ssr: false, loading: () => <div className="h-[52px] rounded-[var(--radius-card)] border border-lavender-2 bg-white" /> });
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

interface Props {
  lang: Lang;
  nav: NavItem[];
  accountHref: string;
  labels: { patientLogin: string; myAccount: string; book: string; bookShort: string; whatsapp: string; callToBook: string; open24x7: string | null; call: string; menu: string; close: string; skip: string };
  phone: string;
  phoneDisplay: string;
  homeHref: string;
  bookHref: string;
  whatsappHref: string;
  contactHref: string;
  opdHref: string;
  searchHref: string;
  location: string;
  announcement?: { message: string; link: string | null } | null;
}

function otherLangPath(pathname: string, lang: Lang): string {
  if (lang === "hi") return pathname.replace(/^\/hi(?=\/|$)/, "") || "/";
  return pathname === "/" ? "/hi/" : `/hi${pathname}`;
}

/** Segmented EN | हिं switch. The current language is the filled half; the other half links to the same page in that language. */
function LangSwitch({ lang, href, tone = "light" }: { lang: Lang; href: string; tone?: "light" | "dark" }) {
  const opts = [{ code: "en" as const, text: "EN", name: "English" }, { code: "hi" as const, text: "हिं", name: "हिन्दी" }];
  const on = tone === "dark";
  return (
    <div role="group" aria-label={lang === "hi" ? "भाषा" : "Language"} data-testid="lang-switch" className={cn("flex h-8 shrink-0 items-center rounded-md p-[2px] text-[12.5px] font-bold", on ? "bg-white/15" : "bg-lavender")}>
      {opts.map((o) => o.code === lang ? (
        <span key={o.code} aria-current="true" title={o.name} className={cn("grid h-full min-w-[34px] place-items-center rounded px-2", on ? "bg-white text-teal-deep" : "bg-teal-deep text-white")}>{o.text}</span>
      ) : (
        <Link key={o.code} href={href} hrefLang={o.code} lang={o.code} title={o.name} aria-label={o.name} className={cn("grid h-full min-w-[34px] place-items-center rounded px-2", on ? "text-white hover:bg-white/15" : "text-navy hover:bg-white")}>{o.text}</Link>
      ))}
    </div>
  );
}

export function Header(p: Props) {
  const pathname = usePathname() || "/";
  const hi = p.lang === "hi";
  const bookHref = useBookHref(p.bookHref, "navbar");
  const menuBookHref = useBookHref(p.bookHref, "mobile-menu");
  const [open, setOpen] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mobileOpen, setMobileOpen] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close menus when the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setDrawer(false); setOpen(null); setPinned(false); setSearchOpen(false); }

  useEffect(() => {
    if (open === null && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setPinned(false); setSearchOpen(false); } };
    const onDown = (e: MouseEvent) => { if (!barRef.current?.contains(e.target as Node)) { setOpen(null); setPinned(false); setSearchOpen(false); } };
    document.addEventListener("keydown", onKey); document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open, searchOpen]);

  const closeDrawer = useCallback(() => { setDrawer(false); toggleRef.current?.focus(); }, []);
  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = "hidden";
    drawerRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
      if (e.key === "Tab" && drawerRef.current) {
        const f = [...drawerRef.current.querySelectorAll<HTMLElement>("a,button,input")].filter((el) => el.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1]!.focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0]!.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [drawer, closeDrawer]);

  const switchHref = otherLangPath(pathname, p.lang);
  const isActive = (h: string) => (h === p.homeHref ? pathname === h : pathname.startsWith(h.split("#")[0]!));
  const hoverOpen = (i: number) => { if (closeTimer.current) clearTimeout(closeTimer.current); if (!pinned) { setSearchOpen(false); setOpen(i); } };
  const hoverClose = () => { if (pinned) return; closeTimer.current = setTimeout(() => setOpen(null), 140); };

  const logo = (cls: string) => (
    <Link href={p.homeHref} className="flex shrink-0 items-center rounded-md" aria-label={hi ? "पंकज ईएनटी अस्पताल — होम" : "Pankaj ENT Hospital — home"}>
      <Image src={`/media/brand/pankaj-ent-logo${hi ? "-hindi" : ""}-sm.webp`} alt={hi ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={hi ? 600 : 889} height={240} priority unoptimized className={cn("w-auto", cls)} />
    </Link>
  );

  const current = open !== null ? p.nav[open] : null;

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{p.labels.skip}</a>

      {p.announcement && (
        <div className="bg-amber px-4 py-1.5 text-center text-[13px] font-semibold text-navy" data-testid="announcement">
          {p.announcement.link ? <a href={p.announcement.link} className="hover:underline">{p.announcement.message}</a> : <p>{p.announcement.message}</p>}
        </div>
      )}

      {/* One <header> landmark: the desktop utility bar (40px) scrolls away, the main bar below it stays pinned (sticky at -40px). */}
      <header className="sticky top-0 z-50 border-b border-lavender-2 bg-white shadow-[0_6px_20px_-16px_rgb(11_37_69/0.5)] xl:-top-10">
        {/* Utility bar (desktop): verified phone, location, OPD information, patient support, language, patient login. */}
        <div className="hidden bg-teal-deep text-white xl:block" data-testid="utility-bar">
          <div className="container-x flex h-10 items-center justify-between gap-4 text-[13px] font-medium">
            <ul className="flex items-center gap-6">
              <li><a href={`tel:${p.phone}`} className="flex items-center gap-2 hover:underline"><Phone className="size-3.5" aria-hidden />{p.labels.open24x7 ? <><span className="font-bold text-amber-light">{p.labels.open24x7}</span><span aria-hidden>·</span></> : null}{p.phoneDisplay}</a></li>
              <li className="flex items-center gap-2"><MapPin className="size-3.5" aria-hidden />{p.location}</li>
              <li><Link href={p.opdHref} className="flex items-center gap-2 hover:underline"><Clock className="size-3.5" aria-hidden />{hi ? "ओपीडी जानकारी" : "OPD information"}</Link></li>
            </ul>
            <ul className="flex items-center gap-5">
              <li><Link href={p.contactHref} className="flex items-center gap-2 hover:underline"><LifeBuoy className="size-3.5" aria-hidden />{hi ? "मरीज़ सहायता" : "Patient support"}</Link></li>
              <li><AccountLink variant="utility" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} /></li>
              <li><LangSwitch lang={p.lang} href={switchHref} tone="dark" /></li>
            </ul>
          </div>
        </div>
  
        <div ref={barRef} className="relative" data-testid="main-bar">
          <div className="container-x !max-w-[1400px] flex h-[68px] items-center justify-between gap-3 xl:h-[78px]">
            {logo(hi ? "h-[44px] sm:h-[52px] xl:h-[58px]" : "h-8 sm:h-10 xl:h-[46px]")}

            {/* Desktop navigation */}
            <nav aria-label={hi ? "मुख्य मेनू" : "Main"} className="hidden min-w-0 flex-1 xl:block">
              <ul className="flex items-center justify-center gap-0">
                {p.nav.map((item, i) => {
                  const hasMenu = Boolean(item.children?.length || item.groups?.length);
                  const active = isActive(item.href);
                  return (
                    <li key={item.label} onMouseEnter={() => hasMenu && hoverOpen(i)} onMouseLeave={hoverClose} className={cn("relative", item.href === p.homeHref && "hidden 2xl:block")}>
                      <div className={cn("flex items-center rounded-md", open === i && "bg-lavender")}>
                        <Link href={item.href} title={item.short ? item.label : undefined} aria-current={active ? "page" : undefined} className={cn("whitespace-nowrap rounded-md py-2 pl-2 text-[14px] font-semibold", hasMenu ? "pr-0.5" : "pr-2", active ? "text-teal-strong" : "text-navy hover:text-teal-strong")}>
                          {item.short ?? item.label}
                        </Link>
                        {hasMenu && (
                          <button type="button" aria-expanded={open === i} aria-label={hi ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => { if (open === i && pinned) { setOpen(null); setPinned(false); } else { setSearchOpen(false); setOpen(i); setPinned(true); } }} className="rounded py-2 pl-0.5 pr-1.5 text-navy">
                            <ChevronDown className={cn("size-3.5 transition-transform", open === i && "rotate-180")} />
                          </button>
                        )}
                      </div>
                      {active && <span className="absolute inset-x-2 -bottom-[13px] h-[3px] rounded-full bg-teal-deep" aria-hidden />}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setOpen(null); setPinned(false); setSearchOpen((s) => !s); }} aria-expanded={searchOpen} aria-controls="site-search-panel" aria-label={hi ? "खोजें" : "Search"} className="grid size-11 place-items-center rounded-md text-navy hover:bg-lavender"><Search className="size-5" aria-hidden /></button>
              <Link href={bookHref} className="btn-pill amber !h-11 whitespace-nowrap !px-3.5 sm:!px-5"><CalendarCheck className="hidden size-4 sm:block" aria-hidden /><span className="sm:hidden">{p.labels.bookShort}</span><span className="hidden sm:inline">{p.labels.book}</span></Link>
              <button ref={toggleRef} type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="mobile-drawer" className="grid size-11 place-items-center rounded-md text-navy hover:bg-lavender xl:hidden" aria-label={p.labels.menu}><Menu className="size-7" /></button>
            </div>
          </div>

          {/* Mega menu (desktop) */}
          {current && (current.groups?.length || current.children?.length) && (
            <div className="absolute inset-x-0 top-full hidden xl:block" onMouseEnter={() => closeTimer.current && clearTimeout(closeTimer.current)} onMouseLeave={hoverClose}>
              <div className="border-b border-lavender-2 bg-white shadow-[var(--shadow-header)]">
                <div className={cn("container-x grid gap-8 py-7", current.feature ? "grid-cols-[1fr_300px]" : "grid-cols-1")}>
                  <div className={cn("grid gap-x-8 gap-y-6", (current.groups?.length ?? 0) >= 3 ? "grid-cols-3 2xl:grid-cols-4" : (current.groups?.length ?? 0) === 2 ? "grid-cols-2" : "grid-cols-3")}>
                    {current.groups?.map((g) => (
                      <div key={g.title} className="min-w-0">
                        {g.href ? <Link href={g.href} className="mb-2 flex items-center justify-between gap-2 border-b-2 border-teal-deep/15 pb-2 text-[14px] font-bold text-navy hover:text-teal-strong">{g.title}<ArrowRight className="size-3.5 text-teal-strong" aria-hidden /></Link> : <p className="mb-2 border-b-2 border-teal-deep/15 pb-2 text-[14px] font-bold text-navy">{g.title}</p>}
                        <ul className="space-y-0.5">
                          {g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[14.5px] text-body hover:bg-lavender hover:text-navy">{l.label}{l.badge && <span className="rounded bg-amber px-1.5 py-0.5 text-[10.5px] font-bold text-navy">{l.badge}</span>}</Link></li>)}
                        </ul>
                      </div>
                    ))}
                    {!current.groups?.length && current.children && (
                      <ul className="col-span-3 grid grid-cols-3 gap-1">{current.children.map((c) => <li key={c.href + c.label}><Link href={c.href} className="block rounded-md px-3 py-2 text-[14.5px] font-medium text-navy hover:bg-lavender">{c.label}</Link></li>)}</ul>
                    )}
                    {current.groups?.length && current.children ? <div className="col-span-full border-t border-lavender-2 pt-3">{current.children.map((c) => <Link key={c.href} href={c.href} className="inline-flex items-center gap-2 text-[14px] font-bold text-teal-strong hover:underline">{c.label}<ArrowRight className="size-3.5" aria-hidden /></Link>)}</div> : null}
                  </div>
                  {current.feature && (
                    <aside className="self-start rounded-[var(--radius-panel)] bg-lavender p-5">
                      <p className="text-[16px] font-bold text-navy">{current.feature.title}</p>
                      <p className="mt-2 text-[14px] leading-6">{current.feature.body}</p>
                      <Link href={current.feature.href} className="btn-pill primary mt-4 !h-10 w-full">{current.feature.cta}<ArrowRight className="size-4" aria-hidden /></Link>
                    </aside>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Search panel */}
          {searchOpen && (
            <div id="site-search-panel" className="absolute inset-x-0 top-full border-b border-lavender-2 bg-white shadow-[var(--shadow-header)]">
              <div className="container-x py-5"><SearchForm lang={p.lang} action={p.searchHref} autoFocus onNavigate={() => setSearchOpen(false)} className="mx-auto max-w-3xl" /></div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile and tablet drawer: its own layout with expandable categories, search and the booking action */}
      {drawer && (
        <div className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label={p.labels.menu} id="mobile-drawer">
          <button type="button" className="absolute inset-0 bg-navy/60" aria-label={p.labels.close} onClick={closeDrawer} tabIndex={-1} />
          <div ref={drawerRef} className="absolute inset-y-0 right-0 flex w-[min(92vw,400px)] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-lavender-2 px-4 py-3">
              {logo(hi ? "h-[46px]" : "h-9")}
              <button type="button" onClick={closeDrawer} className="grid size-11 place-items-center rounded-md bg-lavender text-navy" aria-label={p.labels.close}><X className="size-6" /></button>
            </div>
            <div className="border-b border-lavender-2 p-3"><SearchForm lang={p.lang} action={p.searchHref} onNavigate={() => setDrawer(false)} /></div>
            <nav aria-label={hi ? "मोबाइल मेनू" : "Mobile"} className="flex-1 overflow-y-auto px-2 py-1">
              <ul>
                {p.nav.map((item, i) => {
                  const groups = item.groups?.filter((g) => g.links.length) ?? [];
                  const links = item.children ?? [];
                  const expandable = groups.length > 0 || links.length > 0;
                  return (
                    <li key={item.label} className="border-b border-lavender">
                      <div className="flex items-center">
                        <Link href={item.href} className="flex-1 px-3 py-3.5 text-[15.5px] font-semibold text-navy">{item.label}</Link>
                        {expandable && (
                          <button type="button" className="grid size-12 place-items-center text-navy" aria-expanded={mobileOpen === i} aria-label={hi ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => setMobileOpen(mobileOpen === i ? null : i)}>
                            <ChevronDown className={cn("size-5 transition-transform", mobileOpen === i && "rotate-180")} />
                          </button>
                        )}
                      </div>
                      {mobileOpen === i && (
                        <div className="mb-3 ml-3 border-l-2 border-teal-deep/30 pl-2">
                          {groups.map((g) => (
                            <div key={g.title} className="mb-1">
                              <p className="px-3 pt-2 text-[12px] font-bold uppercase tracking-wide text-teal-strong">{g.title}</p>
                              <ul>{g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="flex items-center gap-2 px-3 py-2.5 text-[14.5px] text-body">{l.label}{l.badge && <span className="rounded bg-amber px-1.5 py-0.5 text-[10.5px] font-bold text-navy">{l.badge}</span>}</Link></li>)}</ul>
                            </div>
                          ))}
                          {links.length > 0 && <ul>{links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="block px-3 py-2.5 text-[14.5px] text-body">{l.label}</Link></li>)}</ul>}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="space-y-3 border-t border-lavender-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Link href={menuBookHref} className="btn-pill amber w-full">{p.labels.book}</Link>
              <div className="grid grid-cols-2 gap-3">
                <a href={`tel:${p.phone}`} className="btn-pill outline w-full"><Phone className="size-4" aria-hidden />{p.labels.call}</a>
                <AccountLink variant="drawer" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              </div>
              <div className="flex items-center justify-between gap-3"><span className="text-[14px] font-medium text-body">{hi ? "भाषा" : "Language"}</span><LangSwitch lang={p.lang} href={switchHref} /></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
