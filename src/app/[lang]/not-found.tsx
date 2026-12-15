"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone } from "lucide-react";

// Rendered inside the language layout (header/footer present). The language comes from the address: /hi/… is Hindi.
export default function NotFound() {
  const hi = usePathname().startsWith("/hi/");
  const to = (p: string) => (hi ? `/hi${p}` : p);
  return (
    <section className="container-x grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="text-[96px] font-bold leading-none text-navy">404</p>
        <h1 className="mt-4 text-[28px] font-semibold text-ink">{hi ? "यह पेज नहीं मिला" : "Page not found"}</h1>
        <p className="mx-auto mt-3 max-w-md">{hi ? "हो सकता है पेज कहीं और चला गया हो। नीचे दिए लिंक खोलें या अस्पताल को कॉल करें।" : "The page may have moved. Try the links below or call the hospital."}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={to("/")} className="btn-pill primary">{hi ? "होम" : "Home"}</Link>
          <Link href={to("/specialities/")} className="btn-pill outline">{hi ? "डिपार्टमेंट" : "Specialities"}</Link>
          <Link href={to("/book-appointment/")} className="btn-pill outline">{hi ? "अपॉइंटमेंट बुक करें" : "Book appointment"}</Link>
          <a href="tel:+918604832357" className="btn-pill outline"><Phone className="size-4" aria-hidden />+91 86048 32357</a>
        </div>
      </div>
    </section>
  );
}
