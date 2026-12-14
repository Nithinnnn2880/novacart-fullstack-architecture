import dns from "node:dns/promises";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DNS_CONFIG_PATH = path.resolve(__dirname, "../config/dns-records.json");

export function loadDnsZone() {
  const raw = fs.readFileSync(DNS_CONFIG_PATH, "utf8");
  return JSON.parse(raw);
}

/**
 * Resolves a hostname using local edge DNS zone records first,
 * falling back to system DNS lookup for external domains.
 */
export async function resolveHost(rawHost) {
  const host = String(rawHost || "localhost")
    .split(":")[0]
    .trim()
    .toLowerCase();

  const zone = loadDnsZone();
  const localMatch = zone.records.find((record) => record.host === host);

  if (localMatch) {
    return {
      host,
      source: "local-edge-zone",
      type: localMatch.type,
      address: localMatch.resolvedIp || localMatch.value,
      ttlSeconds: zone.ttlSeconds,
      role: localMatch.role,
    };
  }

  try {
    const result = await dns.lookup(host);
    return {
      host,
      source: "system-dns",
      type: result.family === 6 ? "AAAA" : "A",
      address: result.address,
      ttlSeconds: 60,
      role: "External resolution",
    };
  } catch (err) {
    return {
      host,
      source: "unresolved",
      error: err instanceof Error ? err.message : "DNS lookup failed",
    };
  }
}
