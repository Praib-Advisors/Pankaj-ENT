import Link from "next/link";
import { Phone } from "lucide-react";

// Rendered inside the language layout (header/footer present). Language is inferred client-side-free: show bilingual copy.
export default function NotFound() {
  return (
    <section className="container-x grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <p className="text-[96px] font-bold leading-none text-navy">404</p>
        <h1 className="mt-4 text-[28px] font-semibold text-ink">Page not found / पृष्ठ नहीं मिला</h1>
        <p className="mx-auto mt-3 max-w-md">The page may have moved. Try the links below or call the hospital. / यह पृष्ठ स्थानांतरित हो सकता है। नीचे दिए लिंक आज़माएँ या अस्पताल को कॉल करें।</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-pill primary">Home</Link>
          <Link href="/specialities/" className="btn-pill outline">Specialities</Link>
          <Link href="/book-appointment/" className="btn-pill outline">Book appointment</Link>
          <a href="tel:+918604832357" className="btn-pill outline"><Phone className="size-4" aria-hidden />+91 86048 32357</a>
        </div>
      </div>
    </section>
  );
}
