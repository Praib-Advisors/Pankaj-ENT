"use client";

import { useEffect } from "react";

/**
 * - Reveal-on-scroll for elements with .reveal (IMCH uses WOW fadeInUp); content is visible without JS.
 * - Removes the branded loader as soon as the page is interactive (it also auto-hides via CSS after ~1.4 s).
 * - Registers the service worker (public pages only; it never caches /admin, /api or /portal).
 */
export function ClientEffects() {
  useEffect(() => {
    document.documentElement.classList.remove("no-js");
    const loader = document.getElementById("site-loader");
    if (loader) requestAnimationFrame(() => loader.classList.add("done"));

    const els = document.querySelectorAll<HTMLElement>(".reveal:not(.in)");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((e) => e.classList.add("in"));
    } else {
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      }, { rootMargin: "0px 0px -8% 0px" });
      els.forEach((e) => io.observe(e));
      // safety: never leave content hidden
      const t = setTimeout(() => els.forEach((e) => e.classList.add("in")), 4000);
      return () => { io.disconnect(); clearTimeout(t); };
    }
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) {
            const bar = document.createElement("div");
            bar.setAttribute("role", "status");
            bar.className = "fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-navy px-5 py-3 text-sm text-white shadow-lg md:bottom-6";
            bar.innerHTML = 'A new version of this site is available. <button class="ml-2 font-semibold text-teal underline">Refresh</button>';
            bar.querySelector("button")!.addEventListener("click", () => { w.postMessage("SKIP_WAITING"); location.reload(); });
            document.body.appendChild(bar);
          }
        });
      });
    }).catch(() => { /* SW optional */ });
  }, []);
  return null;
}
