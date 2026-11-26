// Resets the LOCAL development D1 database only (.wrangler/state/v3/d1), then re-applies migrations and the dev seed.
// Refuses to run unless the target folder is inside this project's .wrangler directory.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const target = path.resolve(root, ".wrangler/state/v3/d1");
if (!target.startsWith(path.resolve(root, ".wrangler"))) throw new Error("Unexpected path");
if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
console.log("Local D1 state removed:", target);
execSync("npx wrangler d1 migrations apply DB --local", { stdio: "inherit" });
execSync("npx wrangler d1 execute DB --local --file=seed/dev-seed.sql", { stdio: "inherit" });
console.log("Local database recreated with migrations + dev seed.");
