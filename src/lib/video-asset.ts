// Workers Static Assets serve the entire file when a client asks for a byte range.
// Stream just the requested bytes for Safari and other clients that require them.
export async function serveVideoAsset(request: Request, assets: Fetcher, ctx: ExecutionContext, byteLength: number) {
  const rangeHeader = request.headers.get("Range");
  const range = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader ?? "");
  const assetHeaders = new Headers(request.headers);
  if (range) {
    assetHeaders.delete("Range");
    assetHeaders.delete("If-Range");
    assetHeaders.set("Accept-Encoding", "identity");
  }
  const source = await assets.fetch(new Request(request, { headers: assetHeaders }));
  if (source.status !== 200) return source;

  const headers = new Headers(source.headers);
  const size = Number(headers.get("Content-Length")) || byteLength;
  headers.set("Accept-Ranges", "bytes");
  const ifRange = request.headers.get("If-Range");
  if (!source.body || !range || !(range[1] || range[2]) ||
    (ifRange && ifRange !== headers.get("ETag") && ifRange !== headers.get("Last-Modified"))) {
    return new Response(source.body, { status: 200, headers });
  }

  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  headers.set("Cache-Control", "no-store");
  if (start >= size || start > end) {
    ctx.waitUntil(source.body.cancel());
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }

  const length = end - start + 1;
  const { readable, writable } = new FixedLengthStream(length);
  const reader = source.body.getReader();
  const writer = writable.getWriter();
  ctx.waitUntil((async () => {
    let offset = 0;
    try {
      while (offset <= end) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Video asset ended before the requested byte range");
        const first = Math.max(0, start - offset);
        const last = Math.min(value.byteLength, end - offset + 1);
        if (first < last) await writer.write(value.subarray(first, last));
        offset += value.byteLength;
      }
      await writer.close();
    } catch (error) {
      await writer.abort(error).catch(() => undefined);
    } finally {
      await reader.cancel().catch(() => undefined);
    }
  })());
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(length));
  return new Response(readable, { status: 206, headers });
}
