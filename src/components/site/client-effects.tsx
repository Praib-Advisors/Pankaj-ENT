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

    const pending = () => document.querySelectorAll<HTMLElement>(".reveal:not(.in)");
    const show = () => pending().forEach((e) => e.classList.add("in"));
    const animate = "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = animate
      ? new IntersectionObserver((entries) => {
          for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io!.unobserve(en.target); }
        }, { rootMargin: "0px 0px -8% 0px" })
      : null;
    const scan = () => (io ? pending().forEach((e) => io.observe(e)) : show());
    // Pages opened through links replace the content without reloading, so watch for new .reveal elements
    // (and for re-renders that drop the "in" class). Otherwise that content would stay invisible.
    let frame = 0;
    const watcher = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(scan); });
    watcher.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    scan();
    return () => { watcher.disconnect(); io?.disconnect(); cancelAnimationFrame(frame); };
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
