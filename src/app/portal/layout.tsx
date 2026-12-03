import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Poppins } from "next/font/google";
import "../globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });
export const metadata: Metadata = { title: "Patient portal | Pankaj ENT Hospital", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen bg-page antialiased">
        <header className="bg-white shadow-sm"><div className="container-x flex h-16 items-center justify-between"><Link href="/" aria-label="Pankaj ENT Hospital home"><Image src="/media/brand/pankaj-ent-logo.webp" alt="Pankaj ENT Hospital" width={889} height={240} unoptimized className="h-10 w-auto" /></Link><Link href="/" className="text-sm font-medium text-blue-1">← Back to website</Link></div></header>
        <main className="container-x py-10" id="main">{children}</main>
      </body>
    </html>
  );
}
