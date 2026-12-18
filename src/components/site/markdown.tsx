// Minimal, safe Markdown renderer for CMS articles: headings (##, ###), paragraphs, bullet lists, **bold**, *italic*, _italic_.
// Produces React elements only (no dangerouslySetInnerHTML), so CMS content cannot inject HTML/script.
import { Fragment } from "react";

function inline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    out.push(tok.startsWith("**") ? <strong key={k++}>{tok.slice(2, -2)}</strong> : <em key={k++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const headingId = (text: string, i: number) => { const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); return /[a-z0-9]/.test(slug) ? slug : `section-${i}`; };
const plain = (t: string) => t.replace(/\*\*|\*|_/g, "");

/** "On this page" entries for the ## headings of an article (same ids as the rendered headings). */
export function markdownToc(source: string): { id: string; label: string }[] {
  return source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).flatMap((t, i) => (t.startsWith("## ") ? [{ id: headingId(plain(t.slice(3)), i), label: plain(t.slice(3)) }] : []));
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className="prose-ent">
      {blocks.map((b, i) => {
        const t = b.trim();
        if (t.startsWith("### ")) return <h3 key={i}>{inline(t.slice(4))}</h3>;
        if (t.startsWith("## ")) return <h2 key={i} id={headingId(plain(t.slice(3)), i)} className="scroll-mt-32">{inline(t.slice(3))}</h2>;
        const lines = t.split("\n");
        if (lines.every((l) => /^[-*] /.test(l.trim()))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.trim().slice(2))}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>;
      })}
    </div>
  );
}
