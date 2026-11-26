// Stops a deployment while wrangler.jsonc still has values that must be filled in. Reads files only.
//   node scripts/check-deploy-config.mjs staging|production
//   node scripts/check-deploy-config.mjs production --print-site-url
import fs from "node:fs";

const target = process.argv[2];
if (!["staging", "production"].includes(target)) {
  console.error("Usage: node scripts/check-deploy-config.mjs staging|production");
  process.exit(2);
}

// Remove // and /* */ comments without touching strings (URLs contain "//").
const raw = fs.readFileSync("wrangler.jsonc", "utf8");
const config = JSON.parse(raw.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_m, str) => str ?? ""));
const env = config.env?.[target];
const problems = [];

if (!env) problems.push(`wrangler.jsonc has no env.${target} block`);
else {
  if (env.vars?.APP_ENV !== target) problems.push(`env.${target}.vars.APP_ENV must be "${target}"`);
  const url = env.vars?.SITE_URL ?? "";
  if (!/^https:\/\/[^/\s]+\/?$/.test(url) || /localhost|example\./.test(url)) problems.push(`env.${target}.vars.SITE_URL must be the real https address of this environment (found "${url}")`);
  if (env.vars && Object.keys(env.vars).some((k) => /SECRET|TOKEN|PASSWORD|API_KEY|AUTH_KEY|MONGODB_URI/.test(k))) problems.push("Secrets must not be in wrangler.jsonc vars; use: npx wrangler secret put NAME --env " + target);
}

if (problems.length) {
  console.error(`Deployment to ${target} is blocked:\n` + problems.map((p) => `  - ${p}`).join("\n"));
  console.error("\nSee docs/deployment-data-sheet.md");
  process.exit(1);
}
if (process.argv.includes("--print-site-url")) console.log(env.vars.SITE_URL);
else console.log(`wrangler.jsonc is ready for ${target} (${env.vars.SITE_URL}). Secrets are not checked here (MONGODB_URI, MONGODB_DB and SESSION_SECRET are required); verify with: npx wrangler secret list --env ${target}`);
