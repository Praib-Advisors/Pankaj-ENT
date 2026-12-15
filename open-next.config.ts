import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Use the bundled prerenders for routes such as /offline/. The Worker caches
// anonymous CMS-backed HTML separately, keyed by the current CMS revision.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
