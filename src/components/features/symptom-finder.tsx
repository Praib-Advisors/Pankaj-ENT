"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowRight, Phone, Stethoscope } from "lucide-react";
import { CONCERNS, RED_FLAGS } from "@/content/symptoms";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/dictionaries";

export function SymptomFinder({ lang, services, specialities, phone, phoneDisplay, compact }: {
  lang: Lang;
  services: Record<string, { title: string; href: string }>;
  specialities: Record<string, { name: string; href: string }>;
  phone: string; phoneDisplay: string; compact?: boolean;
}) {
  // One concern is pre-selected so visitors immediately see how the finder works.
  const [sel, setSel] = useState<string | null>(CONCERNS[0]?.id ?? null);
  const c = CONCERNS.find((x) => x.id === sel) ?? null;
  const hi = lang === "hi";
  const bookHref = hi ? "/hi/book-appointment/" : "/book-appointment/";
  return (
    <div className={cn("grid gap-6", !compact && "lg:grid-cols-[1.1fr_1fr]")}>
      <div>
        <p id="sf-q" className="mb-3 text-[15px] font-medium text-ink">{hi ? "आप क्या अनुभव कर रहे हैं?" : "What are you experiencing?"}</p>
        <div role="radiogroup" aria-labelledby="sf-q" className="flex flex-wrap gap-2.5">
          {CONCERNS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={sel === x.id} onClick={() => setSel(x.id)}
              className={cn("flex items-center gap-2 rounded-[10px] border px-3.5 py-2.5 text-[14.5px] font-medium transition-all", sel === x.id ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink hover:border-blue-2")}>
              <Icon name={x.icon} className={cn("size-4", sel === x.id ? "text-teal" : "text-blue-1")} />
              {hi ? x.labelHi : x.label}
            </button>
          ))}
        </div>
        <div className="mt-5 rounded-[10px] border border-lavender-2 bg-page p-4 text-[14px] leading-6 text-ink" role="note">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" aria-hidden />{hi ? "तुरंत 112 पर कॉल करें या नज़दीकी आपातकालीन विभाग जाएँ यदि:" : "Call 112 or go to the nearest emergency department now if there is:"}</p>
          <ul className="mt-2 list-disc pl-5">{RED_FLAGS.map((r) => <li key={r.en}>{hi ? r.hi : r.en}</li>)}</ul>
        </div>
      </div>

      <div aria-live="polite" className="panel min-h-[280px] bg-white p-6 shadow-[var(--shadow-card)]">
        {!c ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="icon-disc bg-lavender text-navy"><Stethoscope className="size-7" aria-hidden /></span>
            <p className="mt-4 max-w-sm text-[15px]">{hi ? "एक विकल्प चुनें और देखें कि कौन-सा विभाग सामान्यतः इसकी जाँच करता है।" : "Choose an option to see which department usually evaluates it."}</p>
          </div>
        ) : (
          <div className="animate-fade-up">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "सुझाया गया विभाग" : "Suggested department"}</p>
            <h3 className="mt-1 text-[24px] font-semibold text-navy">{specialities[c.speciality]?.name}</h3>
            <p className="mt-3 text-[15px] leading-7">{hi ? c.guidanceHi : c.guidance}</p>
            <ul className="mt-4 space-y-2">
              {c.services.filter((s) => services[s]).map((s) => (
                <li key={s}><Link href={services[s]!.href} className="group flex items-center justify-between rounded-[8px] bg-page px-4 py-3 text-[15px] font-medium text-ink hover:bg-lavender">{services[s]!.title}<ArrowRight className="size-4 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>
              ))}
            </ul>
            {c.urgentIf.length > 0 && (
              <div className="mt-4 rounded-[8px] bg-[#fff8ea] p-3 text-[14px] text-[#6b4a00]">
                <p className="font-semibold">{hi ? "शीघ्र चिकित्सकीय सलाह लें यदि:" : "Seek prompt medical advice if:"}</p>
                <ul className="mt-1 list-disc pl-5">{c.urgentIf.map((u) => <li key={u}>{u}</li>)}</ul>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={bookHref} className="btn-pill primary">{hi ? "अपॉइंटमेंट का अनुरोध" : "Request appointment"}</Link>
              <a href={`tel:${phone}`} className="btn-pill outline"><Phone className="size-4" aria-hidden />{phoneDisplay}</a>
            </div>
          </div>
        )}
        <p className="mt-5 border-t border-lavender pt-3 text-[12.5px] leading-5 text-muted">{hi ? "यह उपकरण केवल सही विभाग तक पहुँचने में मदद करता है। यह निदान, दवा या उपचार की सलाह नहीं देता। नियम अस्पताल की चिकित्सकीय समीक्षा के अधीन हैं।" : "This tool only helps you find the right department. It does not diagnose, recommend medicines or predict outcomes. Rules are subject to the hospital's clinical review."}</p>
      </div>
    </div>
  );
}
