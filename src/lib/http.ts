// Typed JSON fetch helpers for client components.
import { hiMessage } from "@/i18n/errors-hi";

export interface ApiError { code: string; message: string; issues?: { path: string; message: string }[] }
export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: ApiError };

/** API routes are served at trailing-slash URLs (trailingSlash: true); normalise to avoid a redirect hop. */
const withSlash = (url: string) => url.replace(/^([^?#]*?)(\/?)(\?|#|$)/, (_m, path: string, _s: string, rest: string) => `${path}/${rest}`);

/** On Hindi pages the messages the server sends in English are shown in Hindi. */
const isHindiPage = () => typeof document !== "undefined" && document.documentElement.lang === "hi";
function localise<T>(r: ApiResult<T>): ApiResult<T> {
  if (!isHindiPage()) return r;
  if (!r.ok) return { ...r, error: { ...r.error, message: hiMessage(r.error.message), ...(r.error.issues ? { issues: r.error.issues.map((i) => ({ ...i, message: hiMessage(i.message) })) } : {}) } };
  const d = r.data as { message?: unknown };
  return typeof d?.message === "string" ? { ...r, data: { ...r.data, message: hiMessage(d.message) } } : r;
}

export async function apiFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  return localise(await send<T>(url, init));
}

async function send<T>(url: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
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
