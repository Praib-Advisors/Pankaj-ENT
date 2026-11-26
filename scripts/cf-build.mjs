// Builds the Cloudflare Worker and guarantees that local secrets are not packed into it.
// OpenNext copies values from local .env files into the Worker bundle; deployed secrets must come only from
// `wrangler secret put`. This script empties that copy and then fails if any local secret is still in the output.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const build = spawnSync("npx", ["opennextjs-cloudflare", "build"], { stdio: "inherit", shell: process.platform === "win32" });
if (build.status !== 0) process.exit(build.status ?? 1);

const envModule = path.join(".open-next", "cloudflare", "next-env.mjs");
if (fs.existsSync(envModule)) fs.writeFileSync(envModule, "export const production = {};\nexport const development = {};\nexport const test = {};\n");
// Next.js also copies .env files next to the server code; remove every such copy from the output.
const removeEnvCopies = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) removeEnvCopies(p);
    else if (/^\.(env|dev\.vars)(\..+)?$/.test(entry.name)) fs.rmSync(p);
  }
};
removeEnvCopies(".open-next");

const SECRET_NAME = /(SECRET|TOKEN|PASSWORD|API_KEY|AUTH_KEY|URI|ACCESS_KEY)$/;
const secrets = [];
for (const file of fs.readdirSync(".").filter((f) => /^\.(env|dev\.vars)(\..+)?$/.test(f) && !f.endsWith(".example"))) {
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    const value = m?.[2]?.trim().replace(/^["']|["']$/g, "");
    if (m && value && value.length >= 12 && SECRET_NAME.test(m[1])) secrets.push({ name: m[1], value });
  }
}

const leaks = [];
const scan = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) { scan(p); continue; }
    if (fs.statSync(p).size > 40 * 1024 * 1024) continue;
    const content = fs.readFileSync(p);
    for (const s of secrets) if (content.includes(s.value)) leaks.push(`${s.name} found in ${p}`);
  }
};
scan(".open-next");
if (leaks.length) {
  console.error("\nBUILD REJECTED: local secrets are inside the Worker bundle (do not deploy):\n  " + leaks.slice(0, 10).join("\n  "));
  fs.rmSync(".open-next", { recursive: true, force: true });
  process.exit(1);
}
console.log(`Secret check passed: none of ${secrets.length} local secret value(s) are in the Worker bundle.`);
