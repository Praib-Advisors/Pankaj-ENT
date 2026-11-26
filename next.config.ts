import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

/**
 * URL strategy
 * - English pages keep the existing unprefixed, trailing-slash URLs of pankajent.com
 *   (e.g. /ear-surgery-in-lucknow/) so indexed URLs are preserved.
 * - Hindi pages live under /hi/...
 * - Internally every public page is rendered by app/[lang]/...; an afterFiles rewrite maps
 *   unprefixed paths to /en/... (afterFiles runs after static files and static routes such as
 *   /admin and /api, but before dynamic routes).
 * - Direct /en/... requests are 301-redirected to the unprefixed URL to avoid duplicate content.
 */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://checkout.razorpay.com" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://res.cloudinary.com",
      "font-src 'self' data:",
      "media-src 'self' blob:",
      "connect-src 'self' https://challenges.cloudflare.com https://api.razorpay.com",
      "frame-src https://www.google.com https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Bundle the MongoDB driver into the server build. As an "external" package it is linked with symlinks,
  // which fails on Windows and is not resolved reliably by the Cloudflare Worker bundle.
  transpilePackages: ["mongodb", "bson", "mongodb-connection-string-url"],
  poweredByHeader: false,
  devIndicators: false, // the dev badge overlaps the assistant button in local screenshots/tests
  turbopack: { root: process.cwd() },
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [480, 828, 1200, 1920],
    imageSizes: [96, 256],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/portal/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      // The trailing slash must be explicit: the Cloudflare Worker uses the destination as written,
      // which would otherwise cause a second redirect.
      { source: "/en/:path+", destination: "/:path+/", permanent: true },
      // Legacy pankajent.com URLs (see docs/seo-migration-plan.md)
      { source: "/case-details/", destination: "/facilities-diagnostics/", permanent: true },
      { source: "/blog/", destination: "/health-education/", permanent: true },
      { source: "/tympanoplasty-in-lucknow/", destination: "/ear-surgery-in-lucknow/", permanent: true },
      { source: "/thyroidectomy-in-lucknow/", destination: "/neck-cancer-surgery-in-lucknow/", permanent: true },
      { source: "/can-ear-wax-cause-pain/", destination: "/health-education/", permanent: false },
      { source: "/is-sinus-curable-without-surgery/", destination: "/health-education/", permanent: false },
      { source: "/category/:slug*", destination: "/health-education/", permanent: true },
      { source: "/author/:slug*", destination: "/about-us/", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: "/en/" },
        { source: "/:path((?!hi(?:/|$)|en(?:/|$)|api(?:/|$)|admin(?:/|$)|_next(?:/|$)|media(?:/|$)).*)", destination: "/en/:path" },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;

// Gives `next dev` access to the Cloudflare bindings and local secrets through getCloudflareContext().
initOpenNextCloudflareForDev();
