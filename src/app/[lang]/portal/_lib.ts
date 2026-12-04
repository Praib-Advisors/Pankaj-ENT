// Shared server setup for the portal pages. Every page calls this itself, so each one checks the session independently.
import "server-only";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { requirePatient } from "@/lib/server/patient-session";
import { sessionSecret } from "@/lib/server/context";
import { siteUrl } from "@/lib/seo";
import { getEnv } from "@/lib/server/db";
import { portalItems } from "@/lib/server/portal-data";

export function portalMetadata(lang: string, en: string, hi: string): Metadata {
  return { title: lang === "hi" ? hi : en, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export async function portalPage(lang: Lang, path: string) {
  const ctx = await pageCtx(lang);
  if (!ctx.s.flags.patient_portal) redirect(ctx.h("/appointment-status/"));
  const me = await requirePatient(lang, path);
  const hosp = ctx.s.hospital;
  const contact = { name: lang === "hi" ? hosp.nameHi || hosp.name : hosp.name, phone: hosp.phone, phoneDisplay: hosp.phoneDisplay, whatsapp: hosp.whatsapp, mapUrl: hosp.mapUrl };
  const items = async () => portalItems(ctx.db, await getEnv(), ctx.s, me.account.id, { lang, siteUrl: await siteUrl(), secret: await sessionSecret() });
  return { ...ctx, account: me.account, contact, items };
}
