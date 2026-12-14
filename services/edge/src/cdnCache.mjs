import crypto from "node:crypto";

const STATIC_EXT_PATTERN = /\.(css|js|mjs|png|jpg|jpeg|webp|svg|ico|woff2?|map)$/i;

export function isCacheableAsset(method, pathname) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (pathname.startsWith("/_next/static/")) return true;
  if (pathname === "/favicon.ico") return true;
  return STATIC_EXT_PATTERN.test(pathname);
}

/**
 * In-memory CDN edge cache for static assets (CSS, JS, images, fonts).
 */
export class CdnCache {
  constructor({ maxEntries = 200, ttlMs = 3600_000 } = {}) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
    this.bypasses = 0;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses += 1;
      return null;
    }

    // Refresh LRU order on read.
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits += 1;
    return entry;
  }

  set(key, { statusCode, headers, body }) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    const etag = `"${crypto.createHash("sha1").update(body).digest("hex").slice(0, 16)}"`;
    const entry = {
      statusCode,
      headers,
      body,
      etag,
      storedAt: Date.now(),
      expiresAt: Date.now() + this.ttlMs,
    };

    this.store.set(key, entry);
    return entry;
  }

  recordBypass() {
    this.bypasses += 1;
  }

  stats() {
    return {
      entries: this.store.size,
      hits: this.hits,
      misses: this.misses,
      bypasses: this.bypasses,
      ttlSeconds: Math.round(this.ttlMs / 1000),
    };
  }
}
