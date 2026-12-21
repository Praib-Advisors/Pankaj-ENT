"use client";
// "Patient Login" or "My Account". Reads only a yes/no hint cookie; the portal itself checks the real session on the server.
import Link from "next/link";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const read = () => setSignedIn(document.cookie.split("; ").includes("pent_signed_in=1"));
    queueMicrotask(read);
    window.addEventListener("pent:auth", read);
    return () => window.removeEventListener("pent:auth", read);
  }, []);
  return signedIn;
}

export function AccountLink({ href, login, account, variant }: { href: string; login: string; account: string; variant: "mobile" | "desktop" | "drawer" | "utility" }) {
  const signedIn = useSignedIn();
  const text = signedIn ? account : login;
  return (
    <Link href={href} aria-label={text} data-testid={`account-link-${variant === "utility" ? "desktop" : variant}`} className={cn(
      variant === "mobile" && "grid size-11 place-items-center rounded-md text-navy hover:bg-lavender",
      variant === "desktop" && "grid size-10 place-items-center rounded-full border border-lavender-2 text-navy transition-colors hover:border-teal hover:bg-lavender",
      variant === "drawer" && "btn-pill outline w-full whitespace-nowrap !px-2",
      variant === "utility" && "flex items-center gap-2 hover:underline",
    )}>
      <UserRound className={variant === "utility" ? "size-3.5" : variant === "desktop" ? "size-[18px]" : "size-5"} aria-hidden />
      {variant !== "mobile" && <span className={cn(variant === "desktop" && "sr-only")}>{text}</span>}
    </Link>
  );
}
