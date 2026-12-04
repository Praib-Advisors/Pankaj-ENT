"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, Menu, X, Phone, ArrowRight, Mail, Clock, Languages } from "lucide-react";
import { FacebookIcon as Facebook, InstagramIcon as Instagram, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { NavItem } from "@/lib/nav";
import { useBookHref } from "./book-link";
import { AccountLink } from "./account-link";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

interface Props {
  lang: Lang;
  nav: NavItem[];
  accountHref: string;
  labels: { patientLogin: string; myAccount: string; book: string; bookShort: string; whatsapp: string; callToBook: string; call: string; menu: string; close: string; switchTo: string; hours: string; email: string; skip: string; emergency: string };
  phone: string;
  phoneDisplay: string;
  email: string;
  social: { facebook?: string; instagram?: string };
  homeHref: string;
  bookHref: string;
  whatsappHref: string;
  announcement?: { message: string; link: string | null } | null;
}

function otherLangPath(pathname: string, lang: Lang): string {
  if (lang === "hi") return pathname.replace(/^\/hi(?=\/|$)/, "") || "/";
  return pathname === "/" ? "/hi/" : `/hi${pathname}`;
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
    <nav ref={sticky ? stickyNavRef : navRef} aria-label="Main" className="relative">
      <ul className="flex items-stretch justify-center min-[1200px]:gap-1 min-[1440px]:gap-2">
        {p.nav.map((item, i) => {
          const hasMenu = Boolean(item.children?.length || item.groups?.length);
          const mega = Boolean(item.groups?.length);
          const active = isActive(item.href);
          return (
            <li key={item.label} className={cn("flex", !mega && "relative")} onMouseEnter={() => hasMenu && !pinned && setOpen(i)} onMouseLeave={() => !pinned && setOpen(null)}>
              <div className={cn("flex items-center rounded-[10px] transition-colors hover:bg-white/10", active && "bg-white/15")}>
                <Link href={item.href} title={item.short ? item.label : undefined} aria-current={active ? "page" : undefined} className={cn("whitespace-nowrap py-2 pl-2 text-[13.5px] font-semibold text-white min-[1200px]:pl-3 min-[1200px]:text-[15px]", !hasMenu && "pr-2 min-[1200px]:pr-3", active && "text-teal")}>
                  {item.short ?? item.label}
                </Link>
                {hasMenu && (
                  <button type="button" aria-expanded={open === i} aria-label={`${item.label} submenu`} onClick={() => { if (open === i && pinned) { setOpen(null); setPinned(false); } else { setOpen(i); setPinned(true); } }} className="rounded py-2 pl-0.5 pr-1 text-white min-[1200px]:pr-2">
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

  const renderLogo = (inverse?: boolean) => (
    <Link href={p.homeHref} className="flex shrink-0 items-center rounded-[10px]" aria-label="Pankaj ENT Hospital — home">
      {/* Transparent logo. On the navy bars the light version is used (white lettering, brand colours kept). The Hindi logo is narrower, so it is drawn taller to look the same size. */}
      <Image src={`/media/brand/pankaj-ent-logo${p.lang === "hi" ? "-hindi" : ""}${inverse ? "-light" : ""}.webp`} alt={p.lang === "hi" ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={p.lang === "hi" ? 600 : 889} height={240} priority unoptimized className={cn("w-auto", inverse ? (p.lang === "hi" ? "h-[52px]" : "h-[44px]") : p.lang === "hi" ? "h-[46px] min-[360px]:h-[54px] md:h-[62px]" : "h-9 min-[360px]:h-[42px] md:h-[50px]")} />
    </Link>
  );

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{p.labels.skip}</a>

      {/* Top information bar (IMCH: navy rounded bar inset 15px) */}
      <div className="inset-x-panel mt-2 hidden rounded-[10px] bg-navy text-white lg:block">
        <div className="container-x flex min-h-[40px] items-center justify-between gap-4 py-1.5 text-[13.5px]">
          <div className="flex min-w-0 items-center gap-4 whitespace-nowrap">
            <a href={`tel:${p.phone}`} className="flex items-center gap-2 font-semibold hover:text-teal" aria-label={`${p.labels.call} ${p.phoneDisplay}`}><Phone className="size-4 text-teal" aria-hidden />{p.phoneDisplay}</a>
            <span className="h-4 w-px bg-white/30" aria-hidden />
            <span className="flex items-center gap-2"><Clock className="size-4 text-teal" aria-hidden />{p.labels.hours}</span>
            <span className="hidden h-4 w-px bg-white/30 min-[1200px]:block" aria-hidden />
            <a href={`mailto:${p.email}`} className={cn("hidden items-center gap-2 hover:text-teal", p.announcement ? "min-[1500px]:flex" : "min-[1200px]:flex")}><Mail className="size-4 text-teal" aria-hidden />{p.labels.email}: {p.email}</a>
            {p.announcement && (
              <>
                <span className="h-4 w-px bg-white/30" aria-hidden />
                {p.announcement.link ? <a href={p.announcement.link} className="min-w-0 truncate font-medium text-[#ffe58a] hover:underline">{p.announcement.message}</a> : <span className="min-w-0 truncate font-medium text-[#ffe58a]" title={p.announcement.message}>{p.announcement.message}</span>}
              </>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <span className="whitespace-nowrap text-white/85">{p.labels.emergency}</span>
            <Link href={switchHref} hrefLang={p.lang === "en" ? "hi" : "en"} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20" lang={p.lang === "en" ? "hi" : "en"}>
              <Languages className="size-4 text-teal" aria-hidden />{p.labels.switchTo}
            </Link>
            {p.social.facebook && <a href={p.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-teal hover:text-white"><Facebook className="size-4" /></a>}
            {p.social.instagram && <a href={p.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-teal hover:text-white"><Instagram className="size-4" /></a>}
          </div>
        </div>
      </div>

      {/* Top row: logo with the booking actions (Book Appointment opens the booking page). Desktop adds the navy menu bar below;
          on phones the row holds logo, Book and menu (Call and WhatsApp stay in the bottom bar). */}
      <header className="relative z-40">
        <div className="inset-x-panel mt-0 bg-white lg:mt-2 lg:rounded-[var(--radius-panel)] lg:shadow-sm">
          <div className="container-x flex h-[70px] items-center justify-between gap-2 lg:hidden">
            {renderLogo()}
            <div className="flex items-center gap-1 md:gap-3">
              <Link href={bookHref} aria-label={p.labels.book} className="flex h-11 items-center gap-2 whitespace-nowrap rounded-[22px] bg-gradient-to-r from-blue-1 to-blue-2 px-3.5 text-[14px] font-semibold text-white md:h-[46px] md:px-5 md:text-[15px]">
                <span className="md:hidden">{p.labels.bookShort}</span><span className="hidden md:inline">{p.labels.book}</span> <ArrowRight className="hidden size-4 md:block" aria-hidden />
              </Link>
              <a href={`tel:${p.phone}`} className="hidden size-11 place-items-center rounded-full bg-page text-navy md:grid" aria-label={`${p.labels.call} ${p.phoneDisplay}`}><Phone className="size-5" /></a>
              <AccountLink variant="mobile" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              <button ref={toggleRef} type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="mobile-drawer" className="grid size-11 place-items-center rounded-full text-navy" aria-label={p.labels.menu}>
                <Menu className="size-7" />
              </button>
            </div>
          </div>
          <div className="container-x hidden h-[80px] items-center justify-between gap-4 lg:flex">
            {renderLogo()}
            <div className="flex items-center gap-3">
              <a href={`tel:${p.phone}`} className="flex items-center gap-3 rounded-[24px] pr-2" aria-label={`${p.labels.callToBook} ${p.phoneDisplay}`}>
                <span className="grid size-11 place-items-center rounded-full bg-page text-navy"><Phone className="size-5" aria-hidden /></span>
                <span className="leading-tight"><span className="block text-[11.5px] font-medium uppercase tracking-wide text-body">{p.labels.callToBook}</span><span className="block whitespace-nowrap text-[16px] font-semibold text-navy">{p.phoneDisplay}</span></span>
              </a>
              <a href={p.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-[46px] items-center gap-2 whitespace-nowrap rounded-[23px] bg-[#e7f7ee] px-4 text-[14.5px] font-semibold text-[#0f7a41] hover:bg-[#d6f1e2]"><WhatsAppIcon className="size-5" />{p.labels.whatsapp}</a>
              <AccountLink variant="desktop" href={p.accountHref} login={p.labels.patientLogin} account={p.labels.myAccount} />
              <Link href={bookHref} className="flex h-[50px] items-center gap-3 whitespace-nowrap rounded-[25px] bg-gradient-to-r from-blue-1 to-blue-2 px-7 text-[16px] font-semibold text-white shadow-[0_12px_28px_-12px_var(--color-blue-1)] transition-transform hover:-translate-y-0.5">
                {p.labels.book} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
        <div className="inset-x-panel mt-2 hidden rounded-[var(--radius-panel)] bg-navy shadow-[0_6px_24px_-16px_rgb(25_34_115/0.45)] lg:block">
          <div className="container-x flex h-[54px] items-center justify-center">
            {renderNav(false)}
          </div>
        </div>

        {/* Sticky menu: appears after scrolling on every desktop width; logo and Book join it when there is room */}
        <div aria-hidden={!scrolled} className={cn("fixed inset-x-0 top-0 z-50 hidden transition-[translate,visibility] duration-500 lg:block", scrolled ? "visible translate-y-0" : "invisible -translate-y-full")}>
          <div className="inset-x-panel rounded-b-[18px] bg-navy shadow-[var(--shadow-header)]">
            <div className="container-x flex h-[58px] max-w-[1420px] items-stretch justify-center gap-3 py-[8px] min-[1440px]:justify-between" {...(!scrolled ? { inert: true } : {})}>
              <div className="hidden items-center min-[1440px]:flex [&_img]:!h-[38px] [&_img[src*=logo-hindi]]:!h-[46px]">{renderLogo(true)}</div>
              {renderNav(true)}
              <div className="flex items-center">
                <Link href={bookHref} aria-label={p.labels.book} className="flex h-[40px] items-center whitespace-nowrap rounded-[20px] bg-white px-3 text-[13.5px] font-semibold text-navy min-[1440px]:px-4 min-[1440px]:text-[14px]">
                  <span className="min-[1440px]:hidden">{p.labels.bookShort}</span><span className="hidden min-[1440px]:inline">{p.labels.book}</span>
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
              <Image src={p.lang === "hi" ? "/media/brand/pankaj-ent-logo-hindi.webp" : "/media/brand/pankaj-ent-logo.webp"} alt={p.lang === "hi" ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={p.lang === "hi" ? 600 : 889} height={240} unoptimized className={p.lang === "hi" ? "h-[52px] w-auto" : "h-10 w-auto"} />
              <button type="button" onClick={closeDrawer} className="grid size-11 place-items-center rounded-full bg-page text-navy" aria-label={p.labels.close}><X className="size-6" /></button>
            </div>
            <nav aria-label="Mobile" className="flex-1 px-2 py-2">
              <ul>
                {p.nav.map((item, i) => {
                  const links = [...(item.groups?.flatMap((g) => g.links) ?? []), ...(item.children ?? [])];
                  return (
                    <li key={item.label} className="border-b border-page">
                      <div className="flex items-center">
                        <Link href={item.href} className="flex-1 px-3 py-3.5 text-[15px] font-semibold text-ink">{item.label}</Link>
                        {links.length > 0 && (
                          <button type="button" className="grid size-11 place-items-center text-navy" aria-expanded={mobileOpen === i} aria-label={`${item.label} submenu`} onClick={() => setMobileOpen(mobileOpen === i ? null : i)}>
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
              <Link href={switchHref} className="flex items-center justify-center gap-2 py-2 text-[15px] font-medium text-navy" lang={p.lang === "en" ? "hi" : "en"}><Languages className="size-4" aria-hidden />{p.labels.switchTo}</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
