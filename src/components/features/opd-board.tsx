"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/http";

interface Q { enabled: boolean; date?: string; updatedAt?: string; doctors: { doctor: string; nowServing: number | null; waiting: number[]; completed: number }[] }

/** Public token board: token numbers only (no names/phones). Wait estimates are not shown because no validated queue-time data exists. */
export function OpdBoard({ hi }: { hi: boolean }) {
  const [q, setQ] = useState<Q | null>(null);
  const load = () => apiFetch<Q>("/api/public/opd-queue").then((r) => r.ok && setQ(r.data));
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, []);
  if (!q) return <p className="text-center">{hi ? "लोड हो रहा है…" : "Loading…"}</p>;
  if (!q.enabled) return <p className="card p-6 text-center">{hi ? "डिजिटल टोकन व्यवस्था अभी सक्रिय नहीं है।" : "The digital token system is not active at the moment."}</p>;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-[14px] text-muted">
        <span>{q.date} · {hi ? "हर 20 सेकंड में अपडेट" : "Updates every 20 seconds"}</span>
        <button type="button" onClick={load} className="inline-flex items-center gap-1.5 text-blue-1"><RefreshCw className="size-4" aria-hidden />{hi ? "रीफ़्रेश" : "Refresh"}</button>
      </div>
      {q.doctors.length === 0 && <p className="card p-8 text-center text-[16px]">{hi ? "आज अभी तक कोई टोकन जारी नहीं हुआ है।" : "No tokens have been issued yet today."}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {q.doctors.map((d) => (
          <section key={d.doctor} className="card overflow-hidden" aria-label={d.doctor}>
            <h2 className="bg-navy px-5 py-3 text-[18px] font-semibold !text-white">{d.doctor}</h2>
            <div className="grid grid-cols-2 gap-4 p-5">
              <div className="rounded-[12px] bg-amber-soft p-4 text-center ring-1 ring-amber/50"><p className="text-[13px] font-semibold uppercase text-amber-text">{hi ? "अभी कंसल्टेशन में" : "Now serving"}</p><p className="mt-1 text-[48px] font-bold leading-none text-navy" aria-live="polite">{d.nowServing ?? (hi ? "अभी नहीं" : "Not yet")}</p></div>
              <div className="rounded-[12px] bg-page p-4 text-center"><p className="text-[13px] font-semibold uppercase text-body">{hi ? "इंतज़ार में" : "Waiting"}</p><p className="mt-1 text-[48px] font-bold leading-none text-ink">{d.waiting.length}</p></div>
            </div>
            {d.waiting.length > 0 && <p className="px-5 pb-5 text-[15px]">{hi ? "अगले टोकन" : "Next tokens"}: <strong className="text-navy">{d.waiting.slice(0, 8).join(", ")}</strong></p>}
          </section>
        ))}
      </div>
    </div>
  );
}
