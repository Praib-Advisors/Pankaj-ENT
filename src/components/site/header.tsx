"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, ChevronRight, Menu, X, Phone, Search, ArrowRight, ArrowUpRight, CalendarCheck, MapPin } from "lucide-react";
import type { NavItem } from "@/lib/nav";
import { useBookHref } from "./book-link";
import { AccountLink } from "./account-link";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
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
function LangSwitch({ lang, href }: { lang: Lang; href: string }) {
  const opts = [{ code: "en" as const, text: "EN", name: "English" }, { code: "hi" as const, text: "हिं", name: "हिन्दी" }];
  return (
    <div role="group" aria-label={lang === "hi" ? "भाषा" : "Language"} data-testid="lang-switch" className="flex h-9 shrink-0 items-center rounded-full border border-lavender-2 bg-white p-[3px] text-[12.5px] font-bold">
      {opts.map((o) => o.code === lang ? (
        <span key={o.code} aria-current="true" title={o.name} className="grid h-full min-w-[34px] place-items-center rounded-full bg-navy px-2 text-white">{o.text}</span>
      ) : (
        <Link key={o.code} href={href} hrefLang={o.code} lang={o.code} title={o.name} aria-label={o.name} className="grid h-full min-w-[34px] place-items-center rounded-full px-2 text-navy hover:bg-lavender">{o.text}</Link>
      ))}
    </div>
  );
}

const roundBtn = "grid size-10 shrink-0 place-items-center rounded-full transition-colors";

export function Header(p: Props) {
  const pathname = usePathname() || "/";
  const hi = p.lang === "hi";
  const bookHref = useBookHref(p.bookHref, "navbar");
  const menuBookHref = useBookHref(p.bookHref, "mobile-menu");
  const [open, setOpen] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [group, setGroup] = useState(0);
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
  /** A category is active when the current page is one of its links. */
  const isActive = (item: NavItem) => {
    const paths = [item.href, ...(item.children ?? []).map((c) => c.href), ...(item.groups ?? []).flatMap((g) => [g.href ?? "", ...g.links.map((l) => l.href)])].map((x) => x.split(/[?#]/)[0]!).filter((x) => x && x !== p.homeHref);
    return paths.some((x) => pathname === x || pathname.startsWith(x));
  };
  const hoverOpen = (i: number) => { if (closeTimer.current) clearTimeout(closeTimer.current); if (!pinned) { setSearchOpen(false); if (open !== i) setGroup(0); setOpen(i); } };
  const hoverClose = () => { if (pinned) return; closeTimer.current = setTimeout(() => setOpen(null), 140); };

  const logo = (cls: string) => (
    <Link href={p.homeHref} className="flex shrink-0 items-center rounded-md" aria-label={hi ? "पंकज ईएनटी अस्पताल, होम" : "Pankaj ENT Hospital, home"}>
      <Image src={`/media/brand/pankaj-ent-logo${hi ? "-hindi" : ""}-sm.webp`} alt={hi ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={hi ? 600 : 889} height={240} priority unoptimized className={cn("w-auto", cls)} />
    </Link>
  );

  const current = open !== null ? p.nav[open] : null;
  const groupCount = current?.groups?.length ?? 0;

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{p.labels.skip}</a>

      {p.announcement && (
        <div className="bg-amber px-4 py-1.5 text-center text-[13px] font-semibold text-navy" data-testid="announcement">
          {p.announcement.link ? <a href={p.announcement.link} className="hover:underline">{p.announcement.message}</a> : <p>{p.announcement.message}</p>}
        </div>
      )}

      {/* One white row, pinned to the top. Desktop: two menus either side of a centred logo, round call / WhatsApp / search buttons and the language switch on the right. */}
      <header className="sticky top-0 z-50 border-b border-lavender-2 bg-white/95 shadow-[0_8px_24px_-20px_rgb(11_37_69/0.55)] backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div ref={barRef} className="relative" data-testid="main-bar">
          <div className="container-x !max-w-[1400px] relative flex h-16 items-center gap-3 sm:h-[72px] xl:h-[84px]">
            {/* Hospital availability (confirmed by the hospital): shown at the left end of the desktop bar. */}
            {p.labels.open24x7 && <p className="pointer-events-none absolute left-[28px] top-1/2 hidden -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-amber/60 bg-[#fff4d1] px-3 py-1.5 text-[12.5px] font-bold text-navy xl:flex"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-amber opacity-70 motion-reduce:hidden" /><span className="relative inline-flex size-2 rounded-full bg-amber-deep" /></span>{p.labels.open24x7}</p>}
            <div className="xl:absolute xl:left-1/2 xl:z-10 xl:-translate-x-1/2">{logo(hi ? "h-[42px] sm:h-[48px] xl:h-[50px]" : "h-[30px] sm:h-[36px] xl:h-[40px] 2xl:h-[44px]")}</div>

            {/* Desktop navigation: four categories (two on each side of the logo), each with a mega menu */}
            <nav aria-label={hi ? "मुख्य मेनू" : "Main"} className="hidden xl:absolute xl:inset-x-[28px] xl:inset-y-0 xl:flex xl:items-center">
              <ul className="grid w-full grid-cols-[1fr_172px_1fr] items-center">
                {[p.nav.slice(0, 2), null, p.nav.slice(2)].map((group, gi) => group === null ? <li key="logo-space" aria-hidden className="h-px" /> : (
                  <li key={gi}>
                    <ul className={cn("flex items-center gap-0.5", gi === 0 ? "justify-end" : "justify-start")}>
                      {group.map((item, k) => {
                        const i = gi === 0 ? k : k + 2;
                        const active = isActive(item);
                        return (
                          <li key={item.label} onMouseEnter={() => hoverOpen(i)} onMouseLeave={hoverClose} className="relative">
                            <div className={cn("flex items-center rounded-full transition-colors", open === i ? "bg-lavender" : "hover:bg-lavender/70")}>
                              <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("whitespace-nowrap py-2 pl-2.5 pr-0.5 text-[12.5px] font-bold uppercase tracking-[0.03em] 2xl:text-[13.5px] 2xl:tracking-[0.04em]", hi && "normal-case tracking-normal text-[14.5px]", active ? "text-teal-strong" : "text-navy")}>{item.label}</Link>
                              <button type="button" aria-expanded={open === i} aria-label={hi ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => { if (open === i && pinned) { setOpen(null); setPinned(false); } else { setSearchOpen(false); if (open !== i) setGroup(0); setOpen(i); setPinned(true); } }} className="rounded-full py-2 pl-0.5 pr-2 text-navy">
                                <ChevronDown className={cn("size-3.5 transition-transform", open === i && "rotate-180")} aria-hidden />
                              </button>
                            </div>
                            {active && <span className="absolute inset-x-4 -bottom-[25px] h-[3px] rounded-full bg-teal-deep" aria-hidden />}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="relative z-10 ml-auto flex items-center gap-1.5 xl:gap-1 2xl:gap-1.5">
              <a href={p.whatsappHref} target="_blank" rel="noopener noreferrer" aria-label={p.labels.whatsapp} className={cn(roundBtn, "hidden bg-[#25a052] text-white hover:bg-[#1a8f47] sm:grid")}><WhatsAppIcon className="size-[19px]" /></a>
              <a href={`tel:${p.phone}`} data-testid="header-call" aria-label={`${p.labels.call} ${p.phoneDisplay}`} title={p.phoneDisplay} className={cn(roundBtn, "bg-amber text-navy hover:bg-amber-deep")}><Phone className="size-[18px]" aria-hidden /></a>
              <button type="button" onClick={() => { setOpen(null); setPinned(false); setSearchOpen((s) => !s); }} aria-expanded={searchOpen} aria-controls="site-search-panel" aria-label={hi ? "खोजें" : "Search"} className={cn(roundBtn, "bg-teal-deep text-white hover:bg-navy")}><Search className="size-[18px]" aria-hidden /></button>
              <div className="hidden md:block"><LangSwitch lang={p.lang} href={switchHref} /></div>
              <div className="hidden 2xl:block"><AccountLink variant="desktop" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} /></div>
              <Link href={bookHref} className="btn-pill amber !hidden !h-10 whitespace-nowrap !px-4 sm:!inline-flex xl:!hidden"><CalendarCheck className="size-4" aria-hidden /><span>{p.labels.bookShort}</span></Link>
              <button ref={toggleRef} type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="mobile-drawer" className="grid size-10 place-items-center rounded-full text-navy hover:bg-lavender xl:hidden" aria-label={p.labels.menu}><Menu className="size-6" aria-hidden /></button>
            </div>
          </div>

          {/* Mega menu (desktop): category list, the links of the chosen category, and Quick Links */}
          {current && (groupCount || current.children?.length) && (() => {
            const g = current.groups?.[Math.min(group, Math.max(0, groupCount - 1))];
            const cols = (g?.links.length ?? 0) > 8 ? "grid-cols-3" : (g?.links.length ?? 0) > 4 ? "grid-cols-2" : "grid-cols-1";
            return (
              <div className="absolute inset-x-0 top-full hidden xl:block" onMouseEnter={() => closeTimer.current && clearTimeout(closeTimer.current)} onMouseLeave={hoverClose}>
                <div className="border-y border-lavender-2 bg-[#f1f7f9] shadow-[0_24px_40px_-24px_rgb(11_37_69/0.35)]">
                  <div className="container-x !max-w-[1400px] grid min-h-[340px] grid-cols-[250px_minmax(0,1fr)_290px] gap-0 py-7">
                    <ul className="border-r border-lavender-2 pr-5" role="list">
                      {current.groups?.map((x, k) => (
                        <li key={x.title}>
                          <button type="button" onMouseEnter={() => setGroup(k)} onFocus={() => setGroup(k)} onClick={() => setGroup(k)} aria-current={k === group ? "true" : undefined}
                            className={cn("flex w-full items-center justify-between gap-3 border-l-[3px] px-4 py-3 text-left text-[15px] font-bold transition-colors", k === group ? "border-amber bg-white text-navy shadow-sm" : "border-transparent text-navy hover:bg-white/70")}>
                            {x.title}<ChevronRight className="size-4 shrink-0" aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="min-w-0 px-8">
                      {g && (
                        <>
                          <div className="mb-3 flex items-center justify-between gap-4 border-b border-lavender-2 pb-3">
                            <p className="text-[16px] font-bold text-navy">{g.title}</p>
                            {g.href && <Link href={g.href} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-teal-strong hover:underline">{hi ? "सभी देखें" : "View all"}<ArrowRight className="size-3.5" aria-hidden /></Link>}
                          </div>
                          <ul className={cn("grid gap-x-8 gap-y-0.5", cols)}>
                            {g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="-mx-2 flex items-center gap-2 rounded-md px-2 py-2 text-[14.5px] text-body hover:bg-white hover:text-navy">{l.label}{l.badge && <span className="rounded bg-amber px-1.5 py-0.5 text-[10.5px] font-bold text-navy">{l.badge}</span>}</Link></li>)}
                          </ul>
                        </>
                      )}
                      {current.children?.length ? (
                        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-lavender-2 pt-4">
                          {current.children.map((c) => <li key={c.href}><Link href={c.href} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-teal-strong hover:underline">{c.label}<ArrowRight className="size-3.5" aria-hidden /></Link></li>)}
                        </ul>
                      ) : null}
                    </div>
                    <aside aria-label={hi ? "त्वरित लिंक" : "Quick Links"} className="border-l border-lavender-2 pl-6">
                      <p className="text-[15px] font-bold text-navy">{hi ? "त्वरित लिंक" : "Quick Links"}</p>
                      <a href={`tel:${p.phone}`} className="mt-3 block rounded-[var(--radius-card)] bg-[#fff6dc] px-4 py-3 hover:bg-[#ffefc0]"><span className="block text-[12px] font-semibold text-body">{hi ? "इमरजेंसी और एम्बुलेंस" : "Emergency & ambulance"}</span><span className="block text-[17px] font-bold text-navy">{p.phoneDisplay}</span>{p.labels.open24x7 && <span className="block text-[12px] font-semibold text-navy">{p.labels.open24x7}</span>}</a>
                      <a href={p.whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-2.5 block rounded-[var(--radius-card)] bg-[#fff6dc] px-4 py-3 hover:bg-[#ffefc0]"><span className="block text-[12px] font-semibold text-body">{hi ? "अपॉइंटमेंट डेस्क" : "Appointment desk"}</span><span className="block text-[16px] font-bold text-navy">WhatsApp</span></a>
                      <ul className="mt-4 space-y-2">
                        {[[p.labels.book, bookHref], [hi ? "डॉक्टर खोजें" : "Find Doctors", `${p.homeHref}doctors/`], [hi ? "संपर्क करें" : "Contact Us", p.contactHref]].map(([label, to]) => (
                          <li key={label}><Link href={to!} className="flex h-10 items-center justify-between rounded-full bg-amber px-5 text-[14px] font-bold text-navy hover:bg-amber-light">{label}<ArrowUpRight className="size-4" aria-hidden /></Link></li>
                        ))}
                      </ul>
                    </aside>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Search panel */}
          {searchOpen && (
            <div id="site-search-panel" className="absolute inset-x-0 top-full border-y border-lavender-2 bg-white shadow-[0_24px_40px_-24px_rgb(11_37_69/0.35)]">
              <div className="container-x py-5"><SearchForm lang={p.lang} action={p.searchHref} autoFocus onNavigate={() => setSearchOpen(false)} className="mx-auto max-w-3xl" /></div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile and tablet drawer: search, the four categories (expandable), quick links and contact actions */}
      {drawer && (
        <div className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label={p.labels.menu} id="mobile-drawer">
          <button type="button" className="absolute inset-0 bg-navy/60" aria-label={p.labels.close} onClick={closeDrawer} tabIndex={-1} />
          <div ref={drawerRef} className="absolute inset-y-0 right-0 flex w-[min(92vw,400px)] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-lavender-2 px-4 py-3">
              {logo(hi ? "h-[44px]" : "h-9")}
              <div className="flex items-center gap-2">
                <LangSwitch lang={p.lang} href={switchHref} />
                <button type="button" onClick={closeDrawer} className="grid size-10 place-items-center rounded-full bg-lavender text-navy" aria-label={p.labels.close}><X className="size-5" aria-hidden /></button>
              </div>
            </div>
            <div className="border-b border-lavender-2 p-3"><SearchForm lang={p.lang} action={p.searchHref} onNavigate={() => setDrawer(false)} /></div>
            <nav aria-label={hi ? "मोबाइल मेनू" : "Mobile"} className="flex-1 overflow-y-auto px-2 py-1">
              <ul>
                {p.nav.map((item, i) => {
                  const groups = item.groups?.filter((g) => g.links.length) ?? [];
                  const links = item.children ?? [];
                  return (
                    <li key={item.label} className="border-b border-lavender">
                      <div className="flex items-center">
                        <Link href={item.href} className="flex-1 px-3 py-3.5 text-[16px] font-bold text-navy">{item.label}</Link>
                        <button type="button" className="grid size-12 place-items-center text-navy" aria-expanded={mobileOpen === i} aria-label={hi ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => setMobileOpen(mobileOpen === i ? null : i)}>
                          <ChevronDown className={cn("size-5 transition-transform", mobileOpen === i && "rotate-180")} aria-hidden />
                        </button>
                      </div>
                      {mobileOpen === i && (
                        <div className="mb-3 ml-3 border-l-2 border-teal-deep/30 pl-2">
                          {groups.map((g) => (
                            <div key={g.title} className="mb-1">
                              <p className="px-3 pt-2 text-[14px] font-bold text-navy">{g.title}</p>
                              <ul>{g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="flex items-center gap-2 px-3 py-2.5 text-[14.5px] text-body">{l.label}{l.badge && <span className="rounded bg-amber px-1.5 py-0.5 text-[10.5px] font-bold text-navy">{l.badge}</span>}</Link></li>)}</ul>
                            </div>
                          ))}
                          {links.length > 0 && <ul>{links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="block px-3 py-2.5 text-[14.5px] font-semibold text-teal-strong">{l.label}</Link></li>)}</ul>}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <ul className="grid grid-cols-2 gap-2 px-1 py-3">
                {[[hi ? "हमारे डॉक्टर" : "Our Doctors", `${p.homeHref}doctors/`], [hi ? "संपर्क करें" : "Contact Us", p.contactHref]].map(([label, to]) => (
                  <li key={label}><Link href={to!} className="flex items-center justify-center rounded-md bg-lavender px-3 py-2.5 text-[14.5px] font-semibold text-navy">{label}</Link></li>
                ))}
              </ul>
              <div className="grid px-1 pb-3"><AccountLink variant="drawer" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} /></div>
              <p className="flex items-start gap-2 px-3 pb-3 text-[13.5px] leading-5 text-muted"><MapPin className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden />{p.location}</p>
            </nav>
            {/* One compact row, so the menu list keeps most of the screen on phones. */}
            <div className="flex items-center gap-2 border-t border-lavender-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Link href={menuBookHref} className="btn-pill amber min-w-0 flex-1">{p.labels.book}</Link>
              <a href={`tel:${p.phone}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-amber text-navy" aria-label={p.labels.call}><Phone className="size-5" aria-hidden /></a>
              <a href={p.whatsappHref} target="_blank" rel="noopener noreferrer" className="grid size-12 shrink-0 place-items-center rounded-full bg-whatsapp text-white" aria-label={p.labels.whatsapp}><WhatsAppIcon className="size-5" /></a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
