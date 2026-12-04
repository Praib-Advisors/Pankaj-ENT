"use client";

import { usePathname } from "next/navigation";

/** The shared booking link (navbar, mobile bar): remembers which button was used and the page it came from,
    so a speciality page or doctor profile arrives preselected on the booking form. */
export function useBookHref(base: string, from: string): string {
  const path = (usePathname() || "/").replace(/^\/(?:hi|en)(?=\/|$)/, "") || "/";
  if (path.startsWith("/book-appointment")) return base;
  const q = new URLSearchParams({ from });
  if (path !== "/") q.set("page", path);
  return `${base}?${q.toString()}`;
}
