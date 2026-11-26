// Cloudinary uploads over its REST API (server-side signed requests; the API secret never reaches the browser).
// Files are delivered from public URLs: this is for hospital photographs and public documents only.

export interface CloudinaryConfig { cloudName: string; apiKey: string; apiSecret: string }
export type ResourceType = "image" | "raw";

export function cloudinaryConfig(env: Partial<CloudflareEnv>): CloudinaryConfig | null {
  return env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? { cloudName: env.CLOUDINARY_CLOUD_NAME, apiKey: env.CLOUDINARY_API_KEY, apiSecret: env.CLOUDINARY_API_SECRET }
    : null;
}
export const cloudinaryConfigured = (env: Partial<CloudflareEnv>) => cloudinaryConfig(env) !== null;

/** PDFs are stored as "raw" files so Cloudinary serves them unchanged. */
export const resourceTypeFor = (mime: string): ResourceType => (mime === "application/pdf" ? "raw" : "image");

/** Cloudinary signature: parameters sorted by name, joined as k=v with "&", followed by the API secret, SHA-1 hex. */
export async function signParams(params: Record<string, string>, apiSecret: string): Promise<string> {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(base + apiSecret));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const endpoint = (c: CloudinaryConfig, type: ResourceType, action: "upload" | "destroy") =>
  `https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloudName)}/${type}/${action}`;

async function signedForm(c: CloudinaryConfig, params: Record<string, string>, now: number): Promise<FormData> {
  const signed = { ...params, timestamp: String(Math.floor(now / 1000)) };
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.append(k, v);
  form.append("signature", await signParams(signed, c.apiSecret));
  form.append("api_key", c.apiKey);
  return form;
}

export async function uploadToCloudinary(
  c: CloudinaryConfig,
  file: { bytes: Uint8Array; mime: string; publicId: string; resourceType: ResourceType; overwrite?: boolean },
  fetchImpl: typeof fetch = fetch,
  now = Date.now(),
): Promise<{ url: string; publicId: string; bytes: number }> {
  const params: Record<string, string> = { public_id: file.publicId, ...(file.overwrite ? { overwrite: "true", invalidate: "true" } : {}) };
  const form = await signedForm(c, params, now);
  form.append("file", new Blob([file.bytes as BlobPart], { type: file.mime }), file.publicId.split("/").pop() ?? "upload");
  const r = await fetchImpl(endpoint(c, file.resourceType, "upload"), { method: "POST", body: form });
  const j = (await r.json().catch(() => ({}))) as { secure_url?: string; public_id?: string; bytes?: number; error?: { message?: string } };
  if (!r.ok || !j.secure_url || !j.public_id) throw new Error(`Cloudinary ${r.status}: ${j.error?.message ?? "upload was not accepted"}`);
  return { url: j.secure_url, publicId: j.public_id, bytes: j.bytes ?? file.bytes.length };
}

/** Returns true only when Cloudinary reports the file deleted (or already absent). */
export async function deleteFromCloudinary(c: CloudinaryConfig, publicId: string, type: ResourceType, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<boolean> {
  const form = await signedForm(c, { public_id: publicId, invalidate: "true" }, now);
  const r = await fetchImpl(endpoint(c, type, "destroy"), { method: "POST", body: form });
  const j = (await r.json().catch(() => ({}))) as { result?: string };
  return r.ok && (j.result === "ok" || j.result === "not found");
}
