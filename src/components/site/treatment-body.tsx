import { Check } from "lucide-react";
import type { BodySection } from "@/content/treatments";

/** Renders structured treatment sections (stored as JSON in D1 and editable in the CMS). */
export function TreatmentBody({ sections }: { sections: BodySection[] }) {
  return (
    <div className="space-y-12">
      {sections.map((s, i) => {
        // Hindi headings have no Latin letters, so they fall back to the section number to keep ids unique.
        const slug = "heading" in s && s.heading ? s.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "";
        const id = /[a-z0-9]/.test(slug) ? slug : `section-${i}`;
        switch (s.type) {
          case "intro":
            return (
              <section key={i} aria-labelledby={s.heading ? id : undefined} className="reveal">
                {s.heading && <h2 id={id} className="mb-4 text-[26px] font-semibold text-ink">{s.heading}</h2>}
                <div className="space-y-4 text-[16.5px] leading-8">{s.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
              </section>
            );
          case "list":
            return (
              <section key={i} aria-labelledby={id} className="reveal">
                <h2 id={id} className="text-[24px] font-semibold text-ink">{s.heading}</h2>
                {s.intro && <p className="mt-3 text-[16px] leading-7">{s.intro}</p>}
                <ul className="even-2-sm mt-5 grid gap-3 sm:grid-cols-2">
                  {s.items.map((it) => <li key={it} className="flex gap-3 rounded-[10px] bg-white p-4 text-[15.5px] leading-6 text-ink shadow-sm"><Check className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden />{it}</li>)}
                </ul>
                {s.outro && <p className="mt-4 text-[15.5px] leading-7">{s.outro}</p>}
              </section>
            );
          case "cards":
            return (
              <section key={i} aria-labelledby={id} className="reveal">
                <h2 id={id} className="text-[24px] font-semibold text-ink">{s.heading}</h2>
                {s.intro && <p className="mt-3 rounded-[10px] border-l-4 border-teal bg-white p-4 text-[15px] leading-7">{s.intro}</p>}
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {s.items.map((c) => (
                    <article key={c.title} className="rounded-[12px] border border-lavender bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)]">
                      <h3 className="text-[17.5px] font-semibold text-navy">{c.title}</h3>
                      <p className="mt-2 text-[15px] leading-7">{c.text}</p>
                    </article>
                  ))}
                </div>
              </section>
            );
          case "steps":
            return (
              <section key={i} aria-labelledby={id} className="reveal">
                <h2 id={id} className="text-[24px] font-semibold text-ink">{s.heading}</h2>
                {s.intro && <p className="mt-3 text-[16px] leading-7">{s.intro}</p>}
                <ol className="mt-6 space-y-4">
                  {s.items.map((st, k) => (
                    <li key={st.title} className="flex gap-4">
                      <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-teal text-[17px] font-semibold text-white">{k + 1}</span>
                      <div className="flex-1 rounded-[10px] bg-white p-4 shadow-sm"><h3 className="text-[17px] font-semibold text-ink">{st.title}</h3><p className="mt-1 text-[15px] leading-7">{st.text}</p></div>
                    </li>
                  ))}
                </ol>
              </section>
            );
          case "table":
            return (
              <section key={i} aria-labelledby={id} className="reveal">
                <h2 id={id} className="text-[24px] font-semibold text-ink">{s.heading}</h2>
                {s.intro && <p className="mt-3 text-[16px] leading-7">{s.intro}</p>}
                <div className="mt-5 overflow-x-auto rounded-[12px] bg-white shadow-sm">
                  <table className="w-full text-left text-[15px]">
                    <tbody>{s.rows.map(([a, b]) => <tr key={a} className="border-b border-page last:border-0"><th scope="row" className="w-1/3 px-5 py-3 font-semibold text-navy">{a}</th><td className="px-5 py-3">{b}</td></tr>)}</tbody>
                  </table>
                </div>
                {s.outro && <p className="mt-4 text-[15px] leading-7">{s.outro}</p>}
              </section>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
