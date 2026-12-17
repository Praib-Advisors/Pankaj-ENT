"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, Menu, X, Phone, ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { NavItem } from "@/lib/nav";
import { useBookHref } from "./book-link";
import { AccountLink } from "./account-link";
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
  announcement?: { message: string; link: string | null } | null;
}

function otherLangPath(pathname: string, lang: Lang): string {
  if (lang === "hi") return pathname.replace(/^\/hi(?=\/|$)/, "") || "/";
  return pathname === "/" ? "/hi/" : `/hi${pathname}`;
}

/** Segmented EN | हिं language switch. The current language is the filled half; the other half links to the same page in that language. */
function LangSwitch({ lang, href, className }: { lang: Lang; href: string; className?: string }) {
  const opts = [{ code: "en" as const, text: "EN", name: "English" }, { code: "hi" as const, text: "हिं", name: "हिन्दी" }];
  return (
    <div role="group" aria-label={lang === "hi" ? "भाषा" : "Language"} data-testid="lang-switch"
      className={cn("flex h-9 shrink-0 items-center rounded-full bg-page p-[3px] text-[13px] font-semibold ring-1 ring-lavender-2", className)}>
      {opts.map((o) => o.code === lang ? (
        <span key={o.code} aria-current="true" title={o.name} className="grid h-full min-w-[38px] place-items-center rounded-full bg-navy px-2.5 text-white shadow-sm">{o.text}</span>
      ) : (
        <Link key={o.code} href={href} hrefLang={o.code} lang={o.code} title={o.name} aria-label={o.name} className="grid h-full min-w-[38px] place-items-center rounded-full px-2.5 text-navy transition-colors hover:bg-white">{o.text}</Link>
      ))}
    </div>
  );
}

export function Header(p: Props) {
  const pathname = usePathname() || "/";
  const bookHref = useBookHref(p.bookHref, "navbar");
  const menuBookHref = useBookHref(p.bookHref, "mobile-menu");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const stickyNavRef = useRef<HTMLElement>(null);
  const [drawer, setDrawer] = useState(false);
  const [mobileOpen, setMobileOpen] = useState<number | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let last = false;
    const onScroll = () => {
      const next = window.scrollY > 240;
      if (next !== last) { last = next; setOpen(null); setPinned(false); }
      setScrolled(next);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setTimeout(onScroll, 0);
    return () => { window.removeEventListener("scroll", onScroll); clearTimeout(t); };
  }, []);

  // English is always the default: the home page is never redirected to Hindi based on an earlier visit's choice.

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setDrawer(false); setOpen(null); setPinned(false); }

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setPinned(false); } };
    const onDown = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node) && !stickyNavRef.current?.contains(e.target as Node)) { setOpen(null); setPinned(false); } };
    document.addEventListener("keydown", onKey); document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);

  const closeDrawer = useCallback(() => { setDrawer(false); toggleRef.current?.focus(); }, []);
  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = "hidden";
    const first = drawerRef.current?.querySelector<HTMLElement>("a,button");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
      if (e.key === "Tab" && drawerRef.current) {
        const f = [...drawerRef.current.querySelectorAll<HTMLElement>("a,button")].filter((el) => el.offsetParent !== null);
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

  // `sticky` is the copy shown after scrolling. Both sit on navy, so the menu is always high-contrast.
  // The wide "Specialities" panel is positioned against the whole menu (not its own item) so it never leaves the screen.
  const renderNav = (sticky: boolean) => (
    <nav ref={sticky ? stickyNavRef : navRef} aria-label={p.lang === "hi" ? "मुख्य मेनू" : "Main"} className="relative">
      <ul className="flex items-stretch justify-center min-[1200px]:gap-1 min-[1440px]:gap-2">
        {p.nav.map((item, i) => {
          const hasMenu = Boolean(item.children?.length || item.groups?.length);
          const mega = Boolean(item.groups?.length);
          const active = isActive(item.href);
          return (
            <li key={item.label} className={cn("flex", !mega && "relative")} onMouseEnter={() => hasMenu && !pinned && setOpen(i)} onMouseLeave={() => !pinned && setOpen(null)}>
              <div className={cn("relative flex items-center rounded-[10px] transition-colors hover:bg-white/10 after:pointer-events-none after:absolute after:inset-x-3 after:-bottom-[3px] after:h-[3px] after:rounded-full after:bg-teal after:opacity-0 after:transition-opacity", active && "bg-white/[0.08] after:opacity-100")}>
                <Link href={item.href} title={item.short ? item.label : undefined} aria-current={active ? "page" : undefined} className={cn("whitespace-nowrap py-2 pl-2 text-[13.5px] font-semibold text-white min-[1200px]:pl-3 min-[1200px]:text-[15px]", !hasMenu && "pr-2 min-[1200px]:pr-3", active ? "text-white" : "text-white/90 hover:text-white")}>
                  {item.short ?? item.label}
                </Link>
                {hasMenu && (
                  <button type="button" aria-expanded={open === i} aria-label={p.lang === "hi" ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => { if (open === i && pinned) { setOpen(null); setPinned(false); } else { setOpen(i); setPinned(true); } }} className="rounded py-2 pl-0.5 pr-1 text-white min-[1200px]:pr-2">
                    <ChevronDown className={cn("size-3.5 transition-transform", open === i && "rotate-180")} />
                  </button>
                )}
              </div>
              {hasMenu && open === i && sticky === scrolled && (
                <div className={cn("absolute top-full z-50 pt-2", mega ? "left-1/2 -translate-x-1/2" : i > p.nav.length / 2 ? "right-0" : "left-0")}>
                  <div className={cn("animate-fade-up rounded-[14px] border border-lavender bg-white p-3 shadow-[0_24px_60px_-20px_rgb(25_34_115/0.35)]", mega ? "grid w-[min(880px,calc(100vw-48px))] grid-cols-4 gap-4 p-5" : "w-64")}>
                    {item.groups?.map((g) => (
                      <div key={g.title}>
                        {g.href ? <Link href={g.href} className="mb-2 flex items-center justify-between gap-2 border-b border-lavender pb-2 text-[13px] font-semibold text-navy hover:text-blue-1">{g.title}<ArrowRight className="size-3.5 text-teal" aria-hidden /></Link> : <p className="mb-2 border-b border-lavender pb-2 text-[13px] font-semibold text-navy">{g.title}</p>}
                        <ul className="space-y-0.5">
                          {g.links.map((l) => (
                            <li key={l.href}><Link href={l.href} className="block rounded-md px-2 py-1.5 text-[14px] text-body hover:bg-page hover:text-navy">{l.label}</Link></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {item.children && (
                      <ul className={cn(mega && "col-span-4 mt-1 flex justify-end border-t border-lavender pt-3")}>
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} className={cn("flex items-center justify-between gap-2 rounded-md px-3 py-2 text-[14px] text-ink hover:bg-page hover:text-navy", mega && "font-medium text-navy", c.badge && "my-0.5 border border-[#f2c48d] bg-gradient-to-r from-[#fff4e6] to-[#ecf9f0] font-semibold text-navy")}>
                              <span className="flex items-center gap-2">{c.label}{c.badge && <span className="rounded-full bg-gradient-to-r from-[#f7941d] to-[#2e9e4f] px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-white">{c.badge}</span>}</span> <ArrowRight className="size-3.5 text-teal" aria-hidden />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const renderLogo = () => (
    <Link href={p.homeHref} className="flex shrink-0 items-center rounded-[10px]" aria-label={p.lang === "hi" ? "पंकज ईएनटी अस्पताल — होम" : "Pankaj ENT Hospital — home"}>
      {/* Transparent logo. The Hindi logo is narrower, so it is drawn taller to look the same size. */}
      <Image src={`/media/brand/pankaj-ent-logo${p.lang === "hi" ? "-hindi" : ""}-sm.webp`} alt={p.lang === "hi" ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={p.lang === "hi" ? 600 : 889} height={240} priority unoptimized className={cn("w-auto", p.lang === "hi" ? "h-[46px] min-[360px]:h-[54px] md:h-[62px]" : "h-8 min-[360px]:h-[42px] md:h-[50px]")} />
    </Link>
  );

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{p.labels.skip}</a>

      {/* Only present while the admin has an announcement published. */}
      {p.announcement && (
        <div className="inset-x-panel mt-2 rounded-[10px] bg-navy px-4 py-1.5 text-center text-[13px] font-medium text-[#ffe58a]" data-testid="announcement">
          {p.announcement.link ? <a href={p.announcement.link} className="hover:underline">{p.announcement.message}</a> : <p>{p.announcement.message}</p>}
        </div>
      )}

      {/* Top row: logo with the booking actions (Book Appointment opens the booking page). Desktop adds the navy menu bar below;
          on phones the row holds logo, Book and menu (Call and WhatsApp stay in the bottom bar). */}
      <header className="relative z-40 max-lg:sticky max-lg:top-0">
        <div className="inset-x-panel mt-0 border-b border-lavender bg-white lg:mt-3 lg:rounded-[var(--radius-panel)] lg:border lg:shadow-[0_8px_24px_-18px_rgb(25_34_115/0.35)]">
          <div className="container-x flex h-[70px] items-center justify-between gap-2 lg:hidden">
            {renderLogo()}
            <div className="flex items-center gap-0.5 min-[360px]:gap-1 md:gap-3">
              <LangSwitch lang={p.lang} href={switchHref} className="hidden sm:flex" />
              <Link href={bookHref} aria-label={p.labels.book} className="flex h-11 items-center gap-2 whitespace-nowrap rounded-[22px] bg-gradient-to-r from-blue-1 to-blue-2 px-2.5 min-[360px]:px-3.5 text-[14px] font-semibold text-white md:h-[46px] md:px-5 md:text-[15px]">
                <span className="md:hidden">{p.labels.bookShort}</span><span className="hidden md:inline">{p.labels.book}</span> <ArrowRight className="hidden size-4 md:block" aria-hidden />
              </Link>
              <a href={`tel:${p.phone}`} className="hidden size-11 place-items-center rounded-full bg-page text-navy md:grid" aria-label={`${p.labels.call} ${p.phoneDisplay}`}><Phone className="size-5" /></a>
              <AccountLink variant="mobile" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              <button ref={toggleRef} type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="mobile-drawer" className="grid size-10 place-items-center rounded-full text-navy min-[360px]:size-11" aria-label={p.labels.menu}>
                <Menu className="size-7" />
              </button>
            </div>
          </div>
          <div className="container-x hidden h-[80px] items-center justify-between gap-4 lg:flex">
            {renderLogo()}
            <div className="flex items-center gap-3">
              <a href={`tel:${p.phone}`} className="flex items-center gap-3 rounded-[24px] pr-2" aria-label={`${p.labels.open24x7 ? `${p.labels.open24x7}. ` : ""}${p.labels.callToBook} ${p.phoneDisplay}`}>
                <span className="grid size-11 place-items-center rounded-full bg-page text-navy"><Phone className="size-5" aria-hidden /></span>
                <span className="leading-tight">{p.labels.open24x7 ? <span className="block whitespace-nowrap text-[11.5px] font-semibold text-teal-strong">{p.labels.open24x7}</span> : <span className="block text-[11.5px] font-medium uppercase tracking-wide text-body">{p.labels.callToBook}</span>}<span className="block whitespace-nowrap text-[16px] font-semibold text-navy">{p.phoneDisplay}</span></span>
              </a>
              <LangSwitch lang={p.lang} href={switchHref} />
              <a href={p.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-[46px] items-center gap-2 whitespace-nowrap rounded-[23px] bg-[#e7f7ee] px-4 text-[14.5px] font-semibold text-[#0f7a41] hover:bg-[#d6f1e2]"><WhatsAppIcon className="size-5" />{p.labels.whatsapp}</a>
              <AccountLink variant="desktop" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              <Link href={bookHref} className="flex h-[50px] items-center gap-3 whitespace-nowrap rounded-[25px] bg-gradient-to-r from-blue-1 to-blue-2 px-7 text-[16px] font-semibold text-white shadow-[0_12px_28px_-12px_var(--color-blue-1)] transition-transform hover:-translate-y-0.5">
                {p.labels.book} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
        <div className="inset-x-panel mt-2 hidden rounded-[var(--radius-panel)] bg-gradient-to-r from-navy-deep via-navy to-[#22309a] shadow-[0_14px_30px_-18px_rgb(25_34_115/0.6)] ring-1 ring-white/5 lg:block">
          <div className="container-x flex h-[56px] items-center justify-center">
            {renderNav(false)}
          </div>
        </div>

        {/* Sticky menu: appears after scrolling on every desktop width. Kept deliberately light (menu and Book only);
            the logo and the language switch stay in the top header. */}
        <div aria-hidden={!scrolled} className={cn("fixed inset-x-0 top-0 z-50 hidden transition-[translate,visibility] duration-500 lg:block", scrolled ? "visible translate-y-0" : "invisible -translate-y-full")}>
          <div className="inset-x-panel rounded-b-[18px] bg-gradient-to-r from-navy-deep via-navy to-[#22309a] shadow-[var(--shadow-header)]">
            <div className="container-x flex h-[58px] items-stretch justify-center gap-3 py-[8px] min-[1200px]:gap-6" {...(!scrolled ? { inert: true } : {})}>
              {renderNav(true)}
              <div className="flex items-center">
                <Link href={bookHref} aria-label={p.labels.book} className="flex h-[40px] items-center whitespace-nowrap rounded-[20px] bg-white px-3 text-[13.5px] font-semibold text-navy min-[1200px]:px-4 min-[1200px]:text-[14px]">
                  <span className="min-[1200px]:hidden">{p.labels.bookShort}</span><span className="hidden min-[1200px]:inline">{p.labels.book}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={p.labels.menu} id="mobile-drawer">
          <button type="button" className="absolute inset-0 bg-navy/50 backdrop-blur-[2px]" aria-label={p.labels.close} onClick={closeDrawer} tabIndex={-1} />
          <div ref={drawerRef} className="absolute inset-y-0 right-0 flex w-[min(92vw,380px)] flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-lavender px-4 py-3">
              <Image src={p.lang === "hi" ? "/media/brand/pankaj-ent-logo-hindi-sm.webp" : "/media/brand/pankaj-ent-logo-sm.webp"} alt={p.lang === "hi" ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={p.lang === "hi" ? 600 : 889} height={240} unoptimized className={p.lang === "hi" ? "h-[52px] w-auto" : "h-10 w-auto"} />
              <button type="button" onClick={closeDrawer} className="grid size-11 place-items-center rounded-full bg-page text-navy" aria-label={p.labels.close}><X className="size-6" /></button>
            </div>
            <nav aria-label={p.lang === "hi" ? "मोबाइल मेनू" : "Mobile"} className="flex-1 px-2 py-2">
              <ul>
                {p.nav.map((item, i) => {
                  const links = [...(item.groups?.flatMap((g) => g.links) ?? []), ...(item.children ?? [])];
                  return (
                    <li key={item.label} className="border-b border-page">
                      <div className="flex items-center">
                        <Link href={item.href} className="flex-1 px-3 py-3.5 text-[15px] font-semibold text-ink">{item.label}</Link>
                        {links.length > 0 && (
                          <button type="button" className="grid size-11 place-items-center text-navy" aria-expanded={mobileOpen === i} aria-label={p.lang === "hi" ? `${item.label} के और विकल्प` : `${item.label} submenu`} onClick={() => setMobileOpen(mobileOpen === i ? null : i)}>
                            <ChevronDown className={cn("size-5 transition-transform", mobileOpen === i && "rotate-180")} />
                          </button>
                        )}
                      </div>
                      {mobileOpen === i && (
                        <ul className="mb-2 ml-3 border-l-2 border-teal/40 pl-2">
                          {links.map((l) => <li key={l.href}><Link href={l.href} className={cn("flex items-center gap-2 px-3 py-2.5 text-[14.5px] text-body", "badge" in l && l.badge && "font-semibold text-navy")}>{l.label}{"badge" in l && l.badge && <span className="rounded-full bg-gradient-to-r from-[#f7941d] to-[#2e9e4f] px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-white">{l.badge}</span>}</Link></li>)}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="space-y-3 border-t border-lavender p-4">
              <Link href={menuBookHref} className="btn-pill primary w-full justify-center">{p.labels.book}</Link>
              <AccountLink variant="drawer" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              <a href={`tel:${p.phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{p.phoneDisplay}</a>
              <div className="flex items-center justify-between gap-3 pt-1"><span className="text-[14px] font-medium text-body">{p.lang === "hi" ? "भाषा" : "Language"}</span><LangSwitch lang={p.lang} href={switchHref} /></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
