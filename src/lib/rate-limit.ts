const SIGN_IN = { max: 5, window: 60_000 };
/** One person's photo uploads: 20 in 10 minutes. */
export const UPLOADS = { max: 20, window: 10 * 60_000 };
const BLOCK = 15 * 60_000;

type Entry = { hits: number[]; blockedUntil: number; window: number };

// On globalThis so every route in this server process shares the counts, also across dev hot reloads.
// shortcut: counts live in one server process and reset with it; move them to a shared store when several instances must agree.
const store = globalThis as typeof globalThis & { rateLimits?: Map<string, Entry> };
const entries = (store.rateLimits ??= new Map<string, Entry>());

/** Counts one request. False once a key goes over its limit (5 in a minute by default), and then for 15 minutes. */
export function allowRequest(key: string, now = Date.now(), { max, window } = SIGN_IN) {
  if (entries.size >= 10_000) {
    for (const [k, e] of entries) if (e.blockedUntil <= now && e.hits.every((t) => t <= now - e.window)) entries.delete(k);
  }
  const entry = entries.get(key) ?? { hits: [], blockedUntil: 0, window };
  if (entry.blockedUntil > now) return false;
  entry.hits = entry.hits.filter((t) => t > now - window);
  if (entry.hits.length >= max) {
    entry.hits = [];
    entry.blockedUntil = now + BLOCK;
    return false;
  }
  entry.hits.push(now);
  entries.set(key, entry);
  return true;
}
