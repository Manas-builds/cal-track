import "server-only";

// Simple in-memory per-user limiter (per server instance). Swap for Upstash/Redis in production.
const hits = new Map<string, number[]>();

export function rateLimit(userId: string, perMinute = 10, perDay = 60): string | null {
  const now = Date.now();
  const list = (hits.get(userId) ?? []).filter((t) => now - t < 86_400_000);
  if (list.filter((t) => now - t < 60_000).length >= perMinute) return "Too many requests. Try again in a minute.";
  if (list.length >= perDay) return "Daily AI limit reached. Try again tomorrow.";
  list.push(now);
  hits.set(userId, list);
  return null;
}
