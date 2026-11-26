"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, Menu, X, Phone, ArrowRight, Mail, Clock, Languages } from "lucide-react";
import { FacebookIcon as Facebook, InstagramIcon as Instagram } from "@/components/ui/brand-icons";
import type { NavItem } from "@/lib/nav";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

interface Props {
  lang: Lang;
  nav: NavItem[];
  labels: { book: string; call: string; menu: string; close: string; switchTo: string; hours: string; email: string; skip: string; emergency: string };
  phone: string;
  phoneDisplay: string;
  email: string;
  social: { facebook?: string; instagram?: string };
  homeHref: string;
  bookHref: string;
  announcement?: { message: string; link: string | null } | null;
}

function otherLangPath(pathname: string, lang: Lang): string {
  if (lang === "hi") return pathname.replace(/^\/hi(?=\/|$)/, "") || "/";
  return pathname === "/" ? "/hi/" : `/hi${pathname}`;
}

export function Header(p: Props) {
  const pathname = usePathname() || "/";
  const router = useRouter();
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
    const onScroll = () => setScrolled(window.scrollY > 240);
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setTimeout(onScroll, 0);
    return () => { window.removeEventListener("scroll", onScroll); clearTimeout(t); };
  }, []);

  // Language preference persistence: remembered choice is applied when a visitor lands on the English home page.
  useEffect(() => {
    try {
      if (p.lang === "en" && pathname === "/" && localStorage.getItem("pent_lang") === "hi" && !document.referrer.includes(location.host)) router.replace("/hi/");
    } catch { /* storage unavailable */ }
  }, [p.lang, pathname, router]);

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
  const rememberLang = () => { try { localStorage.setItem("pent_lang", p.lang === "en" ? "hi" : "en"); } catch { /* ignore */ } };
  const isActive = (h: string) => (h === p.homeHref ? pathname === h : pathname.startsWith(h.split("#")[0]!));

  const renderNav = (dark: boolean) => (
    <nav ref={dark ? stickyNavRef : navRef} aria-label="Main" className="hidden min-[1200px]:block">
      <ul className="flex items-center min-[1290px]:gap-1">
        {p.nav.map((item, i) => {
          const hasMenu = Boolean(item.children?.length || item.groups?.length);
          return (
            <li key={item.label} className="relative" onMouseEnter={() => hasMenu && !pinned && setOpen(i)} onMouseLeave={() => !pinned && setOpen(null)}>
              <div className="flex items-center">
                <Link href={item.href} title={item.short ? item.label : undefined} className={cn("relative whitespace-nowrap px-1.5 py-3 text-[13.5px] font-semibold transition-colors min-[1290px]:px-2 min-[1290px]:text-[14.5px]", "after:absolute after:inset-x-1.5 after:bottom-1 after:h-[2px] after:rounded-full after:bg-teal after:opacity-0 after:transition-opacity min-[1290px]:after:inset-x-2", dark ? "text-white hover:text-teal" : "text-ink hover:text-teal-strong", isActive(item.href) && cn("after:opacity-100", dark ? "text-teal" : "text-teal-strong"))}>
                  {item.short ?? item.label}
                </Link>
                {hasMenu && (
                  <button type="button" aria-expanded={open === i} aria-label={`${item.label} submenu`} onClick={() => { if (open === i && pinned) { setOpen(null); setPinned(false); } else { setOpen(i); setPinned(true); } }} className={cn("-ml-1.5 rounded p-0.5", dark ? "text-white" : "text-ink")}>
                    <ChevronDown className={cn("size-3.5 transition-transform", open === i && "rotate-180")} />
                  </button>
                )}
              </div>
              {hasMenu && open === i && (
                <div className={cn("absolute top-full z-50 pt-2", item.groups?.length ? "left-1/2 -translate-x-1/2" : "left-0")}>
                  <div className={cn("animate-fade-up rounded-[14px] border border-lavender bg-white p-3 shadow-[0_24px_60px_-20px_rgb(25_34_115/0.35)]", item.groups?.length ? "grid w-[860px] grid-cols-4 gap-4 p-5" : "w-64")}>
                    {item.groups?.map((g) => (
                      <div key={g.title}>
                        <p className="mb-2 border-b border-lavender pb-2 text-[13px] font-semibold text-navy">{g.title}</p>
                        <ul className="space-y-0.5">
                          {g.links.map((l) => (
                            <li key={l.href}><Link href={l.href} className="block rounded-md px-2 py-1.5 text-[14px] text-body hover:bg-page hover:text-navy">{l.label}</Link></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {item.children && (
                      <ul className={cn(item.groups?.length && "col-span-4 mt-1 flex justify-end border-t border-lavender pt-3")}>
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} className={cn("flex items-center justify-between gap-2 rounded-md px-3 py-2 text-[14px] text-ink hover:bg-page hover:text-navy", item.groups?.length && "font-medium text-navy")}>
                              {c.label} <ArrowRight className="size-3.5 text-teal" aria-hidden />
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
    <Link href={p.homeHref} className={cn("flex shrink-0 items-center rounded-[10px]", inverse && "bg-white px-3 py-2")} aria-label="Pankaj ENT Hospital — home">
      <Image src={p.lang === "hi" ? "/media/brand/logo-hindi.png" : "/media/brand/logo.webp"} alt="Pankaj ENT Hospital" width={p.lang === "hi" ? 269 : 239} height={62} priority unoptimized className={cn("w-auto", inverse ? "h-9" : "h-11 md:h-[50px] min-[1200px]:h-[46px] min-[1290px]:h-[50px]")} />
    </Link>
  );

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{p.labels.skip}</a>

      {/* Top information bar (IMCH: navy rounded bar inset 15px) */}
      <div className="inset-x-panel mt-[15px] hidden rounded-[10px] bg-navy text-white lg:block">
        <div className="container-x flex h-[42px] items-center justify-between gap-4 text-[14px]">
          <div className="flex min-w-0 items-center gap-4 whitespace-nowrap">
            <a href={`tel:${p.phone}`} className="flex items-center gap-2 whitespace-nowrap font-medium hover:text-teal"><Phone className="size-4 text-teal" aria-hidden />{p.phoneDisplay}</a>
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
            <Link href={switchHref} onClick={rememberLang} hrefLang={p.lang === "en" ? "hi" : "en"} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20" lang={p.lang === "en" ? "hi" : "en"}>
              <Languages className="size-4 text-teal" aria-hidden />{p.labels.switchTo}
            </Link>
            {p.social.facebook && <a href={p.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-teal hover:text-white"><Facebook className="size-4" /></a>}
            {p.social.instagram && <a href={p.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-teal hover:text-white"><Instagram className="size-4" /></a>}
          </div>
        </div>
      </div>

      {/* Main header card */}
      <header className="relative z-40">
        <div className="inset-x-panel mt-0 bg-white lg:mt-5 lg:rounded-[var(--radius-panel)] lg:shadow-[0_6px_24px_-16px_rgb(25_34_115/0.3)]">
          <div className="container-x flex h-[70px] items-center justify-between gap-3 md:h-[84px]">
            {renderLogo()}
            {renderNav(false)}
            <div className="flex items-center gap-2 md:gap-3">
              <a href={`tel:${p.phone}`} className="group hidden items-center whitespace-nowrap rounded-[27px] bg-gradient-to-r from-blue-1 to-blue-2 py-[5px] pl-[5px] pr-6 text-white lg:max-[1199px]:flex" aria-label={`${p.labels.call} ${p.phoneDisplay}`}>
                <span className="grid size-[40px] place-items-center rounded-full bg-white text-blue-1 transition-transform group-hover:rotate-12"><Phone className="size-5" aria-hidden /></span>
                <span className="ml-4 text-[15px] font-medium">{p.phoneDisplay}</span>
              </a>
              <Link href={p.bookHref} className="hidden h-[48px] items-center gap-3 whitespace-nowrap rounded-[24px] bg-gradient-to-r from-blue-1 to-blue-2 px-5 text-[14.5px] font-medium text-white transition-shadow hover:shadow-[0_10px_24px_-10px_var(--color-blue-1)] md:flex">
                {p.labels.book} <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href={`tel:${p.phone}`} className="grid size-11 place-items-center rounded-full bg-page text-navy md:hidden" aria-label={`${p.labels.call} ${p.phoneDisplay}`}><Phone className="size-5" /></a>
              <button ref={toggleRef} type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="mobile-drawer" className="grid size-11 place-items-center rounded-full text-navy min-[1200px]:hidden" aria-label={p.labels.menu}>
                <Menu className="size-7" />
              </button>
            </div>
          </div>
        </div>

        {/* Sticky navy header (IMCH: appears after scrolling, rounded bottom corners) */}
        <div aria-hidden={!scrolled} className={cn("fixed inset-x-0 top-0 z-50 hidden transition-transform duration-500 min-[1200px]:block", scrolled ? "translate-y-0" : "-translate-y-full")}>
          <div className="inset-x-panel rounded-b-[30px] bg-navy shadow-[var(--shadow-header)]">
            <div className="container-x flex h-[72px] items-center justify-between gap-3" {...(!scrolled ? { inert: true } : {})}>
              {renderLogo(true)}
              {renderNav(true)}
              <div className="flex items-center gap-2">
                <Link href={p.bookHref} className="flex h-[44px] items-center gap-3 whitespace-nowrap rounded-[22px] bg-white px-5 text-[14.5px] font-medium text-navy">{p.labels.book} <ArrowRight className="hidden size-4 min-[1290px]:block" aria-hidden /></Link>
                <a href={`tel:${p.phone}`} className="hidden size-[44px] place-items-center rounded-full bg-teal text-white min-[1290px]:grid" aria-label={`${p.labels.call} ${p.phoneDisplay}`}><Phone className="size-6" /></a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] min-[1200px]:hidden" role="dialog" aria-modal="true" aria-label={p.labels.menu} id="mobile-drawer">
          <button type="button" className="absolute inset-0 bg-navy/50 backdrop-blur-[2px]" aria-label={p.labels.close} onClick={closeDrawer} tabIndex={-1} />
          <div ref={drawerRef} className="absolute inset-y-0 right-0 flex w-[min(92vw,380px)] flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-lavender px-4 py-3">
              <Image src="/media/brand/logo.webp" alt="Pankaj ENT Hospital" width={239} height={62} unoptimized className="h-10 w-auto" />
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
                          {links.map((l) => <li key={l.href}><Link href={l.href} className="block px-3 py-2.5 text-[14.5px] text-body">{l.label}</Link></li>)}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="space-y-3 border-t border-lavender p-4">
              <Link href={p.bookHref} className="btn-pill primary w-full justify-center">{p.labels.book}</Link>
              <a href={`tel:${p.phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{p.phoneDisplay}</a>
              <Link href={switchHref} onClick={rememberLang} className="flex items-center justify-center gap-2 py-2 text-[15px] font-medium text-navy" lang={p.lang === "en" ? "hi" : "en"}><Languages className="size-4" aria-hidden />{p.labels.switchTo}</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
