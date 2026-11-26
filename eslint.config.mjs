import webVitals from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", ".open-next/**", ".wrangler/**", "node_modules/**", "research/**", "public/sw.js", "cloudflare-env.d.ts", "next-env.d.ts", "scripts/**"] },
  ...webVitals,
  ...ts,
];
export default config;
