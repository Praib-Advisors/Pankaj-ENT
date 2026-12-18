import { Check } from "lucide-react";
import type { BodySection } from "@/content/treatments";
import type { TocItem } from "./page-kit";

const sectionId = (s: BodySection, i: number) => {
  // Hindi headings have no Latin letters, so they fall back to the section number to keep ids unique.
  const slug = "heading" in s && s.heading ? s.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "";
  return /[a-z0-9]/.test(slug) ? slug : `section-${i}`;
};

/** "On this page" entries for the sections that have headings. */
export function treatmentToc(sections: BodySection[]): TocItem[] {
  return sections.flatMap((s, i) => ("heading" in s && s.heading ? [{ id: sectionId(s, i), label: s.heading }] : []));
}

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <>
    <h2 id={`${id}-h`} className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold leading-tight text-navy">{children}</h2>
    <span className="mt-3 block h-[3px] w-12 rounded-full bg-teal-deep" aria-hidden />
  </>
);

/** Renders the structured treatment sections (stored as JSON in D1 and editable in the CMS) in the redesigned reading layout. */
export function TreatmentBody({ sections }: { sections: BodySection[] }) {
  return (
    <div className="space-y-12">
      {sections.map((s, i) => {
        const id = sectionId(s, i);
        const wrap = (children: React.ReactNode) => <section key={i} id={id} aria-labelledby={"heading" in s && s.heading ? `${id}-h` : undefined} className="scroll-mt-32">{children}</section>;
        switch (s.type) {
          case "intro":
            return wrap(<>
              {s.heading && <H2 id={id}>{s.heading}</H2>}
              <div className={`${s.heading ? "mt-5 " : ""}space-y-4 text-[16.5px] leading-[1.8] text-ink/90`}>{s.paragraphs.map((p, k) => <p key={p} className={!s.heading && k === 0 ? "text-[18px] leading-[1.75] text-navy" : undefined}>{p}</p>)}</div>
            </>);
          case "list":
            return wrap(<>
              <H2 id={id}>{s.heading}</H2>
              {s.intro && <p className="mt-4 text-[16px] leading-7">{s.intro}</p>}
              <ul className="mt-5 grid gap-x-8 gap-y-3 text-[15.5px] leading-7 md:grid-cols-2">
                {s.items.map((it) => <li key={it} className="flex gap-3"><Check className="mt-1 size-[18px] shrink-0 text-teal-strong" aria-hidden />{it}</li>)}
              </ul>
              {s.outro && <p className="mt-5 text-[15.5px] leading-7">{s.outro}</p>}
            </>);
          case "cards":
            return wrap(<>
              <H2 id={id}>{s.heading}</H2>
              {s.intro && <p className="mt-4 rounded-md border-l-4 border-amber bg-[#fffaf0] p-4 text-[15px] leading-7">{s.intro}</p>}
              <div className="mt-5 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-lavender-2 md:grid-cols-2">
                {s.items.map((c) => (
                  <article key={c.title} className="bg-white p-5">
                    <h3 className="text-[16.5px] font-bold text-navy">{c.title}</h3>
                    <p className="mt-2 text-[15px] leading-7">{c.text}</p>
                  </article>
                ))}
              </div>
            </>);
          case "steps":
            return wrap(<>
              <H2 id={id}>{s.heading}</H2>
              {s.intro && <p className="mt-4 text-[16px] leading-7">{s.intro}</p>}
              <ol className="relative mt-6 space-y-6 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-[2px] before:bg-lavender-2">
                {s.items.map((st, k) => (
                  <li key={st.title} className="relative flex gap-4">
                    <span className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full bg-teal-deep text-[15px] font-bold text-white ring-4 ring-white">{k + 1}</span>
                    <div className="pt-1"><h3 className="text-[16.5px] font-bold text-navy">{st.title}</h3><p className="mt-1 text-[15px] leading-7">{st.text}</p></div>
                  </li>
                ))}
              </ol>
            </>);
          case "table":
            return wrap(<>
              <H2 id={id}>{s.heading}</H2>
              {s.intro && <p className="mt-4 text-[16px] leading-7">{s.intro}</p>}
              <div className="mt-5 overflow-x-auto rounded-[var(--radius-card)] border border-lavender-2">
                <table className="w-full text-left text-[15px]">
                  <tbody>{s.rows.map(([a, b], k) => <tr key={a} className={k % 2 ? "bg-lavender/50" : "bg-white"}><th scope="row" className="w-2/5 px-4 py-3 align-top font-bold text-navy sm:w-1/3">{a}</th><td className="px-4 py-3 leading-7">{b}</td></tr>)}</tbody>
                </table>
              </div>
              {s.outro && <p className="mt-4 text-[15px] leading-7">{s.outro}</p>}
            </>);
          default:
            return null;
        }
      })}
    </div>
  );
}
