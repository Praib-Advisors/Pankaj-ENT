"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";
import type { GoogleReviews as GR } from "./google-reviews";

// The reviews carousel (and its carousel library) loads only when the section comes near the screen.
const GoogleReviews = dynamic(() => import("./google-reviews").then((m) => m.GoogleReviews), { ssr: false, loading: () => null });

export function LazyReviews({ placeholder, ...props }: ComponentProps<typeof GR> & { placeholder: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { const t = setTimeout(() => setShow(true), 0); return () => clearTimeout(t); }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setShow(true); io.disconnect(); } }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className="min-h-[320px]">{show ? <GoogleReviews {...props} /> : placeholder}</div>;
}
