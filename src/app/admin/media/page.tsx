import Image from "next/image";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { mediaUsage } from "@/lib/server/media";
import { findMany } from "@/lib/server/mongo";
import { UploadForm } from "@/components/admin/upload-form";
import { uploadMediaAction, deleteMediaAction } from "../actions";

export const metadata = { title: "Media library" };
type SP = Promise<{ error?: string; deleted?: string }>;

export default async function Media({ searchParams }: { searchParams: SP }) {
  await requireStaff("media.manage");
  const sp = await searchParams; const db = await getDb();
  const rows = await findMany<{ id: string; storage: string; url: string; mime: string; bytes: number; alt: string; category: string; in_gallery: number; is_representative: number; video_url: string | null; title: string | null }>(db, "media_assets", {}, { sort: { created_at: -1, sort_order: 1 } });
  const usage = new Map<string, string[]>();
  await Promise.all(rows.map(async (r) => usage.set(r.id, await mediaUsage(db, r.url))));
  return (
    <div className="space-y-8">
      <div><h1 className="text-[26px] font-semibold text-navy">Media library</h1><p className="mt-1 max-w-3xl text-sm text-body">Upload only authorised photographs (the hospital&apos;s own images, or doctors&apos; approved photos) and public documents. <strong>Every uploaded file gets a public link: never upload patient photographs, reports, prescriptions or any document with personal details.</strong> Representative/illustrative images must be flagged as such.</p></div>
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      {sp.deleted && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Deleted.</p>}
      <section className="max-w-2xl rounded-xl bg-white p-6 shadow-sm" aria-labelledby="up-h"><h2 id="up-h" className="mb-3 font-semibold">Upload image or PDF</h2><UploadForm action={uploadMediaAction} /></section>
      <section aria-label="Library"><ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {rows.map((m) => (
          <li key={m.id} className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="relative aspect-[4/3] bg-page">{m.mime.startsWith("image/") ? <Image src={m.url} alt={m.alt} fill sizes="300px" className="object-cover" unoptimized={m.storage === "cloudinary"} /> : m.mime === "application/pdf" ? <p className="p-4 text-sm"><a href={m.url} target="_blank" rel="noreferrer" className="text-blue-1 underline">PDF document</a></p> : <p className="p-4 text-sm">Video</p>}</div>
            <div className="space-y-1 p-3 text-[13px]">
              <p className="line-clamp-2 font-medium">{m.title ?? m.alt}</p>
              <p className="break-all font-mono text-[11.5px] text-body">{m.url}</p>
              <p className="text-muted">{m.category.replace(/_/g, " ")} · {m.storage === "cloudinary" ? `${Math.round(m.bytes / 1024)} KB` : "bundled"}{m.in_gallery ? " · gallery" : ""}{m.is_representative ? " · representative" : ""}</p>
              <p className={usage.get(m.id)!.length ? "text-teal-strong" : "text-muted"}>{usage.get(m.id)!.length ? `Used in: ${usage.get(m.id)!.join(", ")}` : "Not referenced by CMS content"}</p>
              {m.storage === "cloudinary" && (
                <details><summary className="cursor-pointer text-blue-1">Replace file</summary><div className="mt-2"><UploadForm action={uploadMediaAction} replaceId={m.id} /></div></details>
              )}
              <form action={deleteMediaAction.bind(null, m.id)}><button className="text-[12.5px] text-alert underline">Delete</button></form>
            </div>
          </li>))}
      </ul></section>
    </div>
  );
}
