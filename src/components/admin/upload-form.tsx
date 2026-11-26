"use client";

import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/admin/actions";

/** Resizes images in the browser (max 1920px, WebP q=0.82) before upload — this is the image-optimisation step. */
async function optimise(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.82));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
}

export function UploadForm({ action, replaceId }: { action: (p: FormState, fd: FormData) => Promise<FormState>; replaceId?: string }) {
  const [state, act, pending] = useActionState<FormState, FormData>(action, {});
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  const ready = useRef(false);
  const fileId = `file-${replaceId ?? "new"}`;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (ready.current) { ready.current = false; return; } // second pass: let the server action run
    const input = e.currentTarget.elements.namedItem("file") as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    e.preventDefault();
    setBusy(true);
    try {
      let out = f;
      // A replacement must keep its original type so existing links keep working, so only optimise new uploads.
      if (!replaceId) out = await optimise(f);
      const dt = new DataTransfer(); dt.items.add(out); input.files = dt.files;
    } catch { /* fall back to the original file */ }
    setBusy(false);
    ready.current = true;
    ref.current?.requestSubmit();
  }

  return (
    <form ref={ref} className="space-y-3" action={act} onSubmit={onSubmit}>
      {state.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">{state.ok}</p>}
      {replaceId && <input type="hidden" name="replace_id" value={replaceId} />}
      <div><label className="label" htmlFor={fileId}>Image or PDF (JPEG, PNG, WebP or PDF, up to 6 MB{replaceId ? ", same type as the original" : "; images are resized to max 1920px automatically"})</label><input id={fileId} name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required className="block w-full text-sm" /></div>
      {!replaceId && (<>
        <div><label className="label" htmlFor="alt">Alt text (describe the file)</label><input id="alt" name="alt" required minLength={5} maxLength={200} className="field !h-10" /></div>
        <div className="flex flex-wrap items-center gap-4"><div><label className="label" htmlFor="cat">Category</label><select id="cat" name="category" className="field !h-10">{["general", "hospital", "facilities", "equipment", "doctors", "operation_theatre", "events", "representative"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}</select></div><label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" name="in_gallery" className="size-4 accent-[#192273]" />Show in public gallery</label></div>
      </>)}
      <button disabled={pending || busy} className="btn-pill primary !h-10">{busy ? "Optimising…" : pending ? "Uploading…" : replaceId ? "Replace image" : "Upload"}</button>
    </form>
  );
}
