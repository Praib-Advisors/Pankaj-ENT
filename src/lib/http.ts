// Typed JSON fetch helpers for client components.
export interface ApiError { code: string; message: string; issues?: { path: string; message: string }[] }
export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: ApiError };

/** API routes are served at trailing-slash URLs (trailingSlash: true); normalise to avoid a redirect hop. */
const withSlash = (url: string) => url.replace(/^([^?#]*?)(\/?)(\?|#|$)/, (_m, path: string, _s: string, rest: string) => `${path}/${rest}`);

export async function apiFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  try {
    const r = await fetch(withSlash(url), {
      method: init?.method ?? (init?.body ? "POST" : "GET"),
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    const j = (await r.json().catch(() => ({}))) as T & { error?: ApiError };
    if (!r.ok) return { ok: false, status: r.status, error: j.error ?? { code: "http_error", message: `Request failed (${r.status})` } };
    return { ok: true, status: r.status, data: j };
  } catch {
    return { ok: false, status: 0, error: { code: "network", message: "Network error" } };
  }
}
