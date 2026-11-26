import type { Db } from "./mongo";
import { isDuplicateKey } from "./mongo";

/**
 * Fixed-window rate limiter: one atomic find-and-update per request.
 * Returns true when the request is allowed.
 */
export async function rateLimit(db: Db, key: string, limit: number, windowSeconds: number, now = Date.now()): Promise<boolean> {
  const windowStart = Math.floor(now / 1000 / windowSeconds) * windowSeconds;
  for (let attempt = 0; ; attempt++) {
    try {
      const row = await db.c("rate_limits").findOneAndUpdate(
        { _id: key },
        [{ $set: { count: { $cond: [{ $eq: ["$window_start", windowStart] }, { $add: ["$count", 1] }, 1] }, window_start: windowStart, id: key } }],
        { upsert: true, returnDocument: "after" },
      );
      return Number(row?.count ?? 1) <= limit;
    } catch (e) {
      if (attempt >= 2 || !isDuplicateKey(e)) throw e; // two first requests for a new key
    }
  }
}
