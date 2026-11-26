import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache is configured: public pages are rendered per request from D1
// so CMS changes appear immediately. Add an R2 incremental cache here if ISR is adopted.
export default defineCloudflareConfig({});
