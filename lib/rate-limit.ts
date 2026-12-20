/**
 * Token bucket: each user has `size` tokens, and gets `perSecond` new ones.
 * It allows a short burst but not constant heavy use.
 * In memory, so it counts per server process. Use Redis for many servers.
 */
export function createRateLimiter(size: number, perSecond: number, now = Date.now) {
  const buckets = new Map<string, { tokens: number; at: number }>();
  return (user: string): { ok: true } | { ok: false; retryAfter: number } => {
    const time = now();
    const old = buckets.get(user) ?? { tokens: size, at: time };
    const tokens = Math.min(size, old.tokens + ((time - old.at) / 1000) * perSecond);
    if (buckets.size > 10_000) buckets.clear(); // a simple guard against endless growth
    if (tokens < 1) {
      buckets.set(user, { tokens, at: time });
      return { ok: false, retryAfter: Math.ceil((1 - tokens) / perSecond) };
    }
    buckets.set(user, { tokens: tokens - 1, at: time });
    return { ok: true };
  };
}
