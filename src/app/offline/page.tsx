import Image from "next/image";

// Static, self-contained page shown by the service worker when the network is unavailable.
// Contains only public hospital contact information (no personal data).
export default function Offline() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="card max-w-md p-8">
        <Image src="/media/brand/pankaj-ent-logo.webp" alt="Pankaj ENT Hospital" width={889} height={240} unoptimized className="mx-auto h-14 w-auto" />
        <h1 className="mt-6 text-[24px] font-semibold text-navy">You are offline</h1>
        <p className="mt-3">This page needs an internet connection. You can still reach the hospital directly:</p>
        <p className="mt-4"><a className="btn-pill primary" href="tel:+918604832357">Call +91 86048 32357</a></p>
        <p className="mt-4 text-[14px]">0522-4010637 · 0522-4071220 · 56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005 · info@pankajent.com</p>
        <p className="mt-4 text-[13px] text-muted">In an emergency call 112.</p>
      </div>
    </main>
  );
}
