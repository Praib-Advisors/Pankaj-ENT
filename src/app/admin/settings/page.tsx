import { requireStaff } from "@/lib/server/auth";
import { getDb, getEnv } from "@/lib/server/db";
import { ActionForm } from "@/components/admin/resource-form";
import { saveSettingAction, toggleFlagAction } from "../actions";
import { emailConfigured } from "@/lib/server/email";
import { paymentCreds } from "@/lib/server/payments";

export const metadata = { title: "Settings & features" };
type SP = Promise<{ saved?: string; error?: string }>;

export default async function Settings({ searchParams }: { searchParams: SP }) {
  const user = await requireStaff("settings.manage", "flags.manage");
  const sp = await searchParams; const db = await getDb(); const env = await getEnv();
  const settings = (await db.prepare("SELECT key, value_json, description, verified, updated_at FROM website_settings ORDER BY key").all<{ key: string; value_json: string; description: string; verified: number; updated_at: string }>()).results;
  const flags = (await db.prepare("SELECT key, enabled, description, requires FROM feature_flags ORDER BY key").all<{ key: string; enabled: number; description: string; requires: string | null }>()).results;
  const secrets: [string, boolean][] = [["Session secret", !!env.SESSION_SECRET], ["Cloudflare Turnstile", !!env.TURNSTILE_SITE_KEY && !!env.TURNSTILE_SECRET_KEY], ["Email (Resend)", emailConfigured(env)], ["Reception email", !!env.RECEPTION_EMAIL], ["SMS (MSG91)", !!env.MSG91_AUTH_KEY], ["WhatsApp Cloud API", !!env.WHATSAPP_ACCESS_TOKEN && !!env.WHATSAPP_PHONE_NUMBER_ID], ["Razorpay", Boolean(paymentCreds(env))], ["AI provider", !!env.AI_API_KEY], ["Media storage (R2)", !!env.MEDIA]];
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <h1 className="text-[26px] font-semibold text-navy">Settings & features</h1>
      {sp.saved && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Saved.</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      <section aria-labelledby="int-h"><h2 id="int-h" className="mb-3 text-lg font-semibold">Integration status</h2>
        <ul className="grid gap-2 rounded-xl bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3">{secrets.map(([n, ok]) => <li key={n} className="flex items-center justify-between text-sm"><span>{n}</span><span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${ok ? "bg-teal/15 text-teal-strong" : "bg-[#fff1e0] text-[#9a5b00]"}`}>{ok ? "Configured" : "Not configured"}</span></li>)}</ul>
        <p className="mt-2 text-[12.5px] text-muted">Environment: {env.APP_ENV}. Secret values are never shown. Features that need an unconfigured integration cannot be enabled.</p>
      </section>
      {user.permissions.has("flags.manage") && (
        <section aria-labelledby="ff-h"><h2 id="ff-h" className="mb-3 text-lg font-semibold">Feature flags</h2>
          <ul className="divide-y divide-page rounded-xl bg-white shadow-sm">{flags.map((f) => (
            <li key={f.key} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="max-w-xl"><p className="font-medium"><code className="text-[13px]">{f.key}</code></p><p className="text-sm text-body">{f.description}</p>{f.requires && <p className="text-[12px] text-[#9a5b00]">Requires: {f.requires}</p>}</div>
              <form action={toggleFlagAction.bind(null, f.key, !f.enabled)}><button className={`rounded-full px-5 py-2 text-sm font-semibold ${f.enabled ? "bg-teal text-white" : "bg-lavender text-navy"}`} aria-pressed={f.enabled === 1}>{f.enabled ? "On — click to turn off" : "Off — click to turn on"}</button></form>
            </li>))}</ul>
        </section>
      )}
      {user.permissions.has("settings.manage") && (
        <section aria-labelledby="st-h"><h2 id="st-h" className="mb-3 text-lg font-semibold">Website settings</h2>
          <p className="mb-3 text-sm text-body">Values are JSON. Tick “verified” only when the hospital has confirmed the information in writing; unverified values are shown on the public site as “to be confirmed” where relevant.</p>
          <div className="space-y-4">{settings.map((s) => (
            <ActionForm key={s.key} action={saveSettingAction.bind(null, s.key)} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold"><code>{s.key}</code></h3><span className="text-[12px] text-muted">updated {s.updated_at.slice(0, 10)}</span></div>
              <p className="mb-2 text-sm text-body">{s.description}</p>
              <textarea name="value" rows={Math.min(14, Math.max(3, s.value_json.length / 70))} defaultValue={(() => { try { return JSON.stringify(JSON.parse(s.value_json), null, 2); } catch { return s.value_json; } })()} className="field font-mono text-[12.5px]" aria-label={`${s.key} JSON`} />
              <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" name="verified" defaultChecked={s.verified === 1} className="size-4 accent-[#192273]" />Verified by the hospital</label>
            </ActionForm>))}</div>
        </section>
      )}
    </div>
  );
}
