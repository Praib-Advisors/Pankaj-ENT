import type { MetadataRoute } from "next";
import { getEnv } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const env = await getEnv();
  const base = (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  if (env.APP_ENV !== "production") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin/", "/api/", "/portal/", "/appointment-status/", "/hi/appointment-status/", "/opd-queue/", "/hi/opd-queue/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
