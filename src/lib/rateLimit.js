const buckets = new Map();

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-dev";
}

export function checkRateLimit(key, { max = 3, windowMs = 60 * 60 * 1000 } = {}) {
  const now = Date.now();
  const windowStart = now - windowMs;

  if (buckets.size > 500) {
    for (const [entryKey, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) buckets.delete(entryKey);
      else buckets.set(entryKey, fresh);
    }
  }

  const existing = (buckets.get(key) || []).filter((t) => t > windowStart);

  if (existing.length >= max) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  buckets.set(key, existing);
  return { allowed: true, retryAfterSeconds: 0 };
}
