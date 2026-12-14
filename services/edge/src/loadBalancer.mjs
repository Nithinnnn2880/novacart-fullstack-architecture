/**
 * Round-robin Load Balancer with passive health checks and cooldown recovery.
 */
export class LoadBalancer {
  constructor(upstreamUrls, { cooldownMs = 15_000 } = {}) {
    if (!Array.isArray(upstreamUrls) || upstreamUrls.length === 0) {
      throw new Error("LoadBalancer requires at least one upstream URL.");
    }

    this.cooldownMs = cooldownMs;
    this.cursor = 0;
    this.nodes = upstreamUrls.map((rawUrl, index) => {
      const parsed = new URL(rawUrl.trim());
      return {
        id: `origin-${index + 1}`,
        url: parsed.origin,
        healthy: true,
        unhealthyUntil: 0,
        requests: 0,
        failures: 0,
      };
    });
  }

  nextNode(excludeIds = new Set()) {
    const now = Date.now();
    const total = this.nodes.length;

    for (let i = 0; i < total; i += 1) {
      const idx = (this.cursor + i) % total;
      const node = this.nodes[idx];

      if (!node.healthy && now >= node.unhealthyUntil) {
        node.healthy = true;
      }

      if (node.healthy && !excludeIds.has(node.id)) {
        this.cursor = (idx + 1) % total;
        node.requests += 1;
        return node;
      }
    }

    // Fallback: if all nodes are in cooldown, try the next non-excluded node anyway.
    for (let i = 0; i < total; i += 1) {
      const idx = (this.cursor + i) % total;
      const node = this.nodes[idx];
      if (!excludeIds.has(node.id)) {
        this.cursor = (idx + 1) % total;
        node.requests += 1;
        return node;
      }
    }

    return null;
  }

  markFailure(nodeId) {
    const node = this.nodes.find((item) => item.id === nodeId);
    if (!node) return;
    node.failures += 1;
    node.healthy = false;
    node.unhealthyUntil = Date.now() + this.cooldownMs;
  }

  markSuccess(nodeId) {
    const node = this.nodes.find((item) => item.id === nodeId);
    if (!node) return;
    node.healthy = true;
    node.unhealthyUntil = 0;
  }

  stats() {
    const now = Date.now();
    return this.nodes.map((node) => ({
      id: node.id,
      url: node.url,
      healthy: node.healthy || now >= node.unhealthyUntil,
      requests: node.requests,
      failures: node.failures,
    }));
  }
}
