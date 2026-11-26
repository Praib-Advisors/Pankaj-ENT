import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { getDb, getEnv } from "./db";
import { loadSettings } from "./settings";
import { hashIdentifier } from "./crypto";

/** Per-request cached settings + flags (one D1 round-trip per render). */
export const getSettings = cache(async () => loadSettings(await getDb()));

export async function sessionSecret(): Promise<string> {
  const env = await getEnv();
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  if (env.APP_ENV === "production" || env.APP_ENV === "staging") throw new Error("SESSION_SECRET must be configured outside development");
  return "dev-only-insecure-session-secret";
}

export function clientIp(h: Headers): string {
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
}

export async function requestMeta() {
  const h = await headers();
  const ip = clientIp(h);
  return { ip, ipHash: await hashIdentifier(ip, await sessionSecret()), userAgent: (h.get("user-agent") ?? "").slice(0, 200) };
}

/**
 * CSRF defence for cookie-authenticated JSON endpoints: require a same-origin Origin header (or
 * Sec-Fetch-Site: same-origin). Server Actions get equivalent built-in protection from Next.js.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  if (!origin) return site === "same-origin";
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
