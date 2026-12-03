export function cn(...classes: unknown[]): string {
  return classes.filter((c): c is string => typeof c === "string" && c.length > 0).join(" ");
}

export function formatINR(paise: number | null | undefined): string | null {
  if (paise == null) return null;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** Masks a phone number for logs/lists, keeping only the country code and last 3 digits: +91•••••••210 */
export function maskPhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length < 6) return "•••";
  const cc = d.length > 10 ? d.slice(0, d.length - 10) : "";
  return `+${cc}${"•".repeat(d.length - cc.length - 3)}${d.slice(-3)}`;
}

export function safeJsonParse<T>(text: string | null | undefined, fallback: T): T {
  if (!text) return fallback;
  try { return JSON.parse(text) as T; } catch { return fallback; }
}

/** Column classes for a grid of picture cards, chosen from the card count so the last row is never left half-empty.
    Text-only grids use the even-2-* / even-3 classes in globals.css instead. */
export function cardGrid(n: number): string {
  if (n <= 1) return "max-w-[440px]";
  if (n === 2 || n === 4) return "md:grid-cols-2" + (n === 4 ? " xl:grid-cols-4" : "");
  if (n % 3 === 0) return "md:grid-cols-2 lg:grid-cols-3 even-2-md";
  if (n % 4 === 0) return "md:grid-cols-2 xl:grid-cols-4";
  return "md:grid-cols-2 lg:grid-cols-3 even-2-md even-3";
}
