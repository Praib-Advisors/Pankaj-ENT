"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

export function InsuranceDirectory({ items, hi }: { items: { id: string; name: string; type: string; logo: string | null; cashless: string }[]; hi: boolean }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const list = useMemo(() => items.filter((i) => (type === "all" || i.type === type) && i.name.toLowerCase().includes(q.trim().toLowerCase())), [items, q, type]);
  const typeLabel: Record<string, string> = { insurer: hi ? "बीमा कंपनी" : "Insurer", tpa: "TPA", government_scheme: hi ? "सरकारी योजना" : "Government scheme" };
  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row">
        <label className="relative flex-1"><span className="sr-only">{hi ? "बीमा कंपनी खोजें" : "Search insurer or TPA"}</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><input className="field pl-11" placeholder={hi ? "बीमा कंपनी / टीपीए खोजें" : "Search insurer or TPA"} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="field md:w-56" value={type} onChange={(e) => setType(e.target.value)} aria-label={hi ? "प्रकार" : "Type"}>
          <option value="all">{hi ? "सभी" : "All types"}</option><option value="insurer">{typeLabel.insurer}</option><option value="tpa">TPA</option><option value="government_scheme">{typeLabel.government_scheme}</option>
        </select>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {list.map((i) => (
          <li key={i.id} className="flex items-center gap-4 rounded-[12px] bg-white p-4 shadow-sm">
            <span className="grid h-14 w-20 shrink-0 place-items-center rounded-[8px] border border-page">{i.logo ? <Image src={i.logo} alt="" width={80} height={56} unoptimized className="max-h-12 w-auto object-contain" /> : null}</span>
            <span><span className="block font-semibold text-ink">{i.name}</span><span className="block text-[13px] text-body">{typeLabel[i.type]} · {i.cashless === "yes" ? (hi ? "कैशलेस उपलब्ध" : "Cashless available") : i.cashless === "no" ? (hi ? "केवल प्रतिपूर्ति" : "Reimbursement only") : (hi ? "डेस्क से पुष्टि करें" : "Confirm with desk")}</span></span>
          </li>
        ))}
        {list.length === 0 && <li className="text-[15px]">{hi ? "कोई परिणाम नहीं।" : "No matching insurer. Please contact the insurance desk."}</li>}
      </ul>
    </div>
  );
}
