"use client";

import dynamic from "next/dynamic";
import type { Lang } from "@/i18n/dictionaries";

// The site search (autocomplete over doctors, treatments, conditions and pages). Its code loads after the page paints;
// until then a same-sized box holds the space, so nothing shifts.
const SearchForm = dynamic(() => import("./search").then((m) => m.SearchForm), { ssr: false, loading: () => <div className="h-[52px] rounded-[var(--radius-card)] border border-lavender-2 bg-white" /> });

export function HeroSearch({ lang, action }: { lang: Lang; action: string }) {
  return <SearchForm lang={lang} action={action} />;
}
