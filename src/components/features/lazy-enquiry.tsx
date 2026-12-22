"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";
import type { EnquiryForm as EF } from "./enquiry-form";

// The enquiry form (and its captcha) loads only when the section comes near the screen, keeping it out of the home page's first load.
const EnquiryForm = dynamic(() => import("./enquiry-form").then((m) => m.EnquiryForm), { ssr: false, loading: () => null });

export function LazyEnquiry({ placeholder, ...props }: ComponentProps<typeof EF> & { placeholder: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { const t = setTimeout(() => setShow(true), 0); return () => clearTimeout(t); }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setShow(true); io.disconnect(); } }, { rootMargin: "500px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={props.compact ? "min-h-[250px]" : "min-h-[420px]"}>{show ? <EnquiryForm {...props} /> : placeholder}</div>;
}
