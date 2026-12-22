// Stops a deployment while wrangler.jsonc still has values that must be filled in. Reads files only.
//   node scripts/check-deploy-config.mjs staging|production|redesign
//   node scripts/check-deploy-config.mjs production --print-site-url
import fs from "node:fs";

const target = process.argv[2];
if (!["staging", "production", "redesign"].includes(target)) {
  console.error("Usage: node scripts/check-deploy-config.mjs staging|production|redesign");
  process.exit(2);
}

// Remove // and /* */ comments without touching strings (URLs contain "//").
const raw = fs.readFileSync("wrangler.jsonc", "utf8");
const config = JSON.parse(raw.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_m, str) => str ?? ""));
const env = config.env?.[target];
const problems = [];

if (!env) problems.push(`wrangler.jsonc has no env.${target} block`);
else {
  const db = env.d1_databases?.find((d) => d.binding === "DB");
  if (!db) problems.push("DB (D1) binding is missing");
  else if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(db.database_id) || /^0{8}-/.test(db.database_id)) {
    problems.push(`env.${target}.d1_databases[0].database_id is not filled in (found "${db.database_id}"). Copy it from: npx wrangler d1 create ${db.database_name}`);
  }
  // R2 is optional on staging (preview without uploads) and required for production.
  for (const binding of target === "production" ? ["MEDIA", "PRIVATE_FILES"] : []) {
    if (!env.r2_buckets?.some((b) => b.binding === binding && b.bucket_name)) problems.push(`${binding} (R2) bucket binding is missing`);
  }
  // The redesign Worker is a preview: it runs as "staging" (not indexed by search engines).
  const appEnv = target === "redesign" ? "staging" : target;
  if (env.vars?.APP_ENV !== appEnv) problems.push(`env.${target}.vars.APP_ENV must be "${appEnv}"`);
  const url = env.vars?.SITE_URL ?? "";
  if (!/^https:\/\/[^/\s]+\/?$/.test(url) || /localhost|example\./.test(url)) problems.push(`env.${target}.vars.SITE_URL must be the real https address of this environment (found "${url}")`);
  if (env.vars && Object.keys(env.vars).some((k) => /SECRET|TOKEN|PASSWORD|API_KEY|AUTH_KEY/.test(k))) problems.push("Secrets must not be in wrangler.jsonc vars; use: npx wrangler secret put NAME --env " + target);

  // The redesign shares the staging database on purpose; production must never share one with either.
  const other = target === "redesign" ? null : config.env?.[target === "staging" ? "production" : "staging"]?.d1_databases?.[0]?.database_id;
  if (db && other && db.database_id === other && !other.startsWith("REPLACE")) problems.push("staging and production must not share one D1 database");
}

if (problems.length) {
  console.error(`Deployment to ${target} is blocked:\n` + problems.map((p) => `  - ${p}`).join("\n"));
  console.error("\nSee docs/deployment-data-sheet.md");
  process.exit(1);
}
if (process.argv.includes("--print-site-url")) console.log(env.vars.SITE_URL);
else console.log(`wrangler.jsonc is ready for ${target} (${env.vars.SITE_URL}). Secrets are not checked here; verify with: npx wrangler secret list --env ${target}`);
