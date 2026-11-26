import { getEnv } from "@/lib/server/db";

// Serves uploaded media from R2. Only keys under uploads/ with an image extension are served.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const objectKey = `uploads/${key.join("/")}`;
  if (!/^uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(objectKey)) return new Response("Not found", { status: 404 });
  const env = await getEnv();
  if (!env.MEDIA) return new Response("Not found", { status: 404 }); // no R2 bucket bound (preview deployment)
  const obj = await env.MEDIA.get(objectKey);
  if (!obj) return new Response("Not found", { status: 404 });
  const type = objectKey.endsWith(".png") ? "image/png" : objectKey.endsWith(".jpg") ? "image/jpeg" : "image/webp";
  return new Response(obj.body as ReadableStream, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" } });
}
