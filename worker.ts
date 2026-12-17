import { DurableObject } from "cloudflare:workers";
import { serveVideoAsset } from "./src/lib/video-asset";
import { publicCacheKey } from "./src/lib/public-cache";

// The same Next application handles cache misses and dynamic requests. The
// SQLite-backed class is available on Workers Free and uses no object storage.
export class SiteRenderer extends DurableObject<CloudflareEnv> {
  override async fetch(request: Request): Promise<Response> {
    // @ts-expect-error OpenNext generates this JavaScript entry point at build time.
    const { default: next } = await import("./.open-next/worker.js");
    const response: Response = await next.fetch(request, this.env, this.ctx);
    // Tell the front worker which code version rendered this page. Right after a deploy the renderer can still be
    // on the previous version; its HTML points to script files that the new deploy no longer serves.
    const tagged = new Response(response.body, response);
    tagged.headers.set("X-Render-Version", this.env.WORKER_VERSION?.id ?? "");
    return tagged;
  }
}

function documentResponse(response: Response, cacheStatus: string) {
  const outgoing = new Response(response.body, response);
  outgoing.headers.set("Cache-Control", "private, no-store");
  outgoing.headers.set("X-Public-Render", cacheStatus);
  return outgoing;
}

export default {
  async fetch(request, env, ctx) {
    if (env.ASSETS && new URL(request.url).pathname === "/media/video/pankaj-ent-hospital-intro-2026-12-15.mp4") {
      // Byte length of this versioned MP4. The Assets binding may hide Content-Length.
      return serveVideoAsset(request, env.ASSETS, ctx, 20_435_932);
    }
    const render = (input: Request) => env.RENDERER.getByName("website", { locationHint: "apac" }).fetch(input);
    const key = await publicCacheKey(request, env);
    if (!key) return render(request);

    const cache = (caches as CacheStorage & { default: Cache }).default;
    const cached = await cache.match(key).catch(() => undefined);
    if (cached) return documentResponse(cached, "HIT");

    // Render a complete anonymous document, with metadata in the HTML head.
    // Never feed client routing, conditional, session or negotiation headers into a cached render.
    const response = await render(new Request(request.url, {
      headers: { Accept: "text/html", "User-Agent": "Twitterbot/1.0" },
    }));
    const type = response.headers.get("content-type") ?? "";
    const sameVersion = response.headers.get("X-Render-Version") === env.WORKER_VERSION?.id;
    if (sameVersion && response.status === 200 && !response.headers.has("set-cookie") && /^(text\/html|text\/plain|application\/xml)\b/i.test(type)) {
      const copy = new Response(response.clone().body, response);
      copy.headers.set("Cache-Control", "public, max-age=3600");
      ctx.waitUntil(cache.put(key, copy).catch((error) => console.warn("Public cache write failed", error)));
      return documentResponse(response, "MISS");
    }
    return response;
  },
} satisfies ExportedHandler<CloudflareEnv>;
