// Read-only smoke test for a running deployment (local preview, staging or production).
// It only sends GET requests plus requests that must be rejected, so it creates no data.
//   node scripts/smoke-test.mjs https://staging.example.com [--production]
const base = (process.argv[2] ?? "http://localhost:8787").replace(/\/$/, "");
const isProduction = process.argv.includes("--production");
let failed = 0;
let passed = 0;

function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
}

async function get(path, init = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(30_000), ...init });
      return { status: res.status, headers: res.headers, body: await res.text() };
    } catch (e) {
      if (attempt >= 3) return { status: 0, headers: new Headers(), body: String(e) };
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

const pages = [
  "/", "/about-us/", "/specialities/", "/doctors/", "/doctors/dr-pankaj-srivastava/", "/facilities-diagnostics/",
  "/insurance-tpa/", "/ayushman-bharat/", "/patient-information/", "/gallery/", "/contact-us/", "/book-appointment/",
  "/appointment-status/", "/opd-queue/", "/faqs/", "/health-education/", "/symptom-guide/", "/ent-anatomy/",
  "/hearing-check/", "/ear-surgery-in-lucknow/", "/nose-surgery-in-lucknow/", "/throat-surgery-in-lucknow/",
  "/privacy-policy/", "/portal/", "/admin/login/", "/offline/", "/hi/", "/hi/about-us/", "/hi/book-appointment/",
];

for (const p of pages) {
  const r = await get(p);
  check(`page ${p}`, r.status === 200 && /<h1[\s>]/i.test(r.body), `status ${r.status}`);
}

const home = await get("/");
check("English home has lang=en", /<html[^>]*lang="en/.test(home.body));
const hi = await get("/hi/");
check("Hindi home has lang=hi and Devanagari text", /<html[^>]*lang="hi/.test(hi.body) && /[ऀ-ॿ]/.test(hi.body));

for (const h of ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "x-frame-options"]) {
  check(`header ${h}`, home.headers.has(h));
}
check("no x-powered-by Next.js header", !/next/i.test(home.headers.get("x-powered-by") ?? ""));

for (const [from, to] of [["/en/about-us/", "/about-us/"], ["/blog/", "/health-education/"], ["/case-details/", "/facilities-diagnostics/"], ["/about-us", "/about-us/"]]) {
  const r = await get(from);
  const loc = r.headers.get("location") ?? "";
  check(`redirect ${from} -> ${to}`, [301, 307, 308, 302].includes(r.status) && new URL(loc, base).pathname === to, `status ${r.status} location ${loc}`);
}

const missing = await get("/this-page-does-not-exist/");
check("unknown URL returns 404", missing.status === 404, `status ${missing.status}`);

const admin = await get("/admin/");
check("admin requires sign-in", [302, 303, 307].includes(admin.status) || /\/admin\/login/.test(admin.body), `status ${admin.status}`);
check("admin is not indexable", /noindex/.test(admin.headers.get("x-robots-tag") ?? ""));

const exportCsv = await get("/admin/appointments/export/");
check("appointment export is blocked without sign-in", !(exportCsv.status === 200 && /text\/csv/.test(exportCsv.headers.get("content-type") ?? "")), `status ${exportCsv.status}`);

const robots = await get("/robots.txt");
if (isProduction) check("robots.txt allows indexing and lists the sitemap", robots.status === 200 && /Sitemap:/i.test(robots.body) && !/^Disallow: \/$/m.test(robots.body), robots.body.slice(0, 200));
else check("robots.txt blocks indexing outside production", robots.status === 200 && /^Disallow: \/$/m.test(robots.body), robots.body.slice(0, 200));

const sitemap = await get("/sitemap.xml");
check("sitemap.xml has URLs", sitemap.status === 200 && /<loc>/.test(sitemap.body), `status ${sitemap.status}`);

for (const p of ["/manifest.webmanifest", "/sw.js", "/icon-192.png", "/favicon-48.png"]) {
  const r = await get(p);
  check(`static ${p}`, r.status === 200, `status ${r.status}`);
}

const img = home.body.match(/\/media\/[^"'\s,\\)?]+\.(?:webp|jpg|png|svg)/)?.[0];
if (img) {
  const r = await get(img);
  check(`home page image loads (${img})`, r.status === 200, `status ${r.status}`);
} else check("home page references a /media image", false);

const queue = await get("/api/public/opd-queue/");
check("OPD queue API responds with JSON", queue.status === 200 && queue.body.trim().startsWith("{"), `status ${queue.status} ${queue.body.slice(0, 160)}`);

const cross = await get("/api/public/appointments/", { method: "POST", headers: { "content-type": "application/json", origin: "https://attacker.example" }, body: "{}" });
check("cross-origin booking POST is rejected", cross.status === 403, `status ${cross.status} ${cross.body.slice(0, 160)}`);

const retention = await get("/api/internal/retention/", { method: "POST" });
check("retention job is closed without its secret", [401, 503].includes(retention.status), `status ${retention.status}`);

const hook = await get("/api/webhooks/razorpay/", { method: "POST", body: "{}" });
check("payment webhook rejects unsigned calls", [400, 401, 503].includes(hook.status), `status ${hook.status}`);

console.log(`\n${passed} passed, ${failed} failed (${base})`);
process.exit(failed ? 1 : 0);
