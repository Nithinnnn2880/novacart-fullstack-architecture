import http from "node:http";
import https from "node:https";
import { CdnCache, isCacheableAsset } from "./cdnCache.mjs";
import { loadDnsZone, resolveHost } from "./dns.mjs";
import { LoadBalancer } from "./loadBalancer.mjs";
import { WafMonitor } from "./waf.mjs";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
]);

function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large for edge inspection"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function forwardToUpstream({ req, bodyBuffer, targetNode, isTls }) {
  return new Promise((resolve, reject) => {
    const upstreamUrl = new URL(req.url || "/", targetNode.url);
    const client = upstreamUrl.protocol === "https:" ? https : http;

    const headers = {};
    for (const [key, value] of Object.entries(req.headers)) {
      if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase()) && value !== undefined) {
        headers[key] = value;
      }
    }

    const remoteAddr = req.socket.remoteAddress || "127.0.0.1";
    const priorFor = req.headers["x-forwarded-for"];
    headers["x-forwarded-for"] = priorFor ? `${priorFor}, ${remoteAddr}` : remoteAddr;
    headers["x-forwarded-proto"] = isTls ? "https" : "http";
    headers["x-forwarded-host"] = req.headers.host || "localhost";
    headers["x-edge-node"] = "novacart-edge-01";
    headers["host"] = upstreamUrl.host;

    const proxyReq = client.request(
      upstreamUrl,
      {
        method: req.method,
        headers,
      },
      (proxyRes) => {
        const chunks = [];
        proxyRes.on("data", (chunk) => chunks.push(chunk));
        proxyRes.on("end", () => {
          resolve({
            statusCode: proxyRes.statusCode || 502,
            headers: proxyRes.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );

    proxyReq.on("error", reject);
    if (bodyBuffer.length > 0) {
      proxyReq.write(bodyBuffer);
    }
    proxyReq.end();
  });
}

export function createEdgeHandler({
  upstreams,
  httpsPort = 8443,
  redirectHttpToHttps = false,
  tlsEnabled = true,
} = {}) {
  const loadBalancer = new LoadBalancer(upstreams);
  const cdnCache = new CdnCache();
  const waf = new WafMonitor();

  return async function handleEdgeRequest(req, res, { isTls = false } = {}) {
    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    // Optional HTTP -> HTTPS enforcement when TLS termination is active.
    if (!isTls && redirectHttpToHttps && tlsEnabled && parsedUrl.pathname !== "/_edge/status") {
      const hostName = (req.headers.host || "localhost").split(":")[0];
      const location = `https://${hostName}:${httpsPort}${parsedUrl.pathname}${parsedUrl.search}`;
      res.writeHead(301, { Location: location });
      res.end();
      return;
    }

    // Layer 2 Diagnostics Endpoints
    if (parsedUrl.pathname === "/_edge/status") {
      sendJson(res, 200, {
        layer: "Layer 2 — Edge & Traffic Layer",
        tlsTermination: { enabled: tlsEnabled, requestEncrypted: isTls, httpsPort },
        dnsZone: loadDnsZone(),
        loadBalancer: loadBalancer.stats(),
        cdnCache: cdnCache.stats(),
        waf: waf.stats(),
      });
      return;
    }

    if (parsedUrl.pathname === "/_edge/dns") {
      const hostQuery = parsedUrl.searchParams.get("host") || req.headers.host || "novacart.local";
      const resolution = await resolveHost(hostQuery);
      sendJson(res, resolution.error ? 404 : 200, resolution);
      return;
    }

    let bodyBuffer = Buffer.alloc(0);
    if (req.method !== "GET" && req.method !== "HEAD") {
      try {
        bodyBuffer = await readBody(req);
      } catch (err) {
        sendJson(res, 413, { error: err instanceof Error ? err.message : "Body too large" });
        return;
      }
    }

    // 1. WAF Inspection (SQLi, XSS, Path Traversal, Malicious Bots)
    const wafVerdict = waf.inspect({
      url: req.url || "/",
      headers: req.headers,
      bodyText: bodyBuffer.toString("utf8"),
    });

    if (!wafVerdict.allowed) {
      sendJson(
        res,
        403,
        {
          error: "Blocked by NovaCart Edge WAF",
          ruleId: wafVerdict.ruleId,
          category: wafVerdict.category,
        },
        { "X-Edge-WAF": `BLOCKED:${wafVerdict.ruleId}` }
      );
      return;
    }

    // 2. CDN Static Asset Cache Lookup
    const cacheable = isCacheableAsset(req.method || "GET", parsedUrl.pathname);
    const cacheKey = `${req.method}:${parsedUrl.pathname}${parsedUrl.search}`;

    if (cacheable) {
      const cached = cdnCache.get(cacheKey);
      if (cached) {
        const ageSeconds = Math.floor((Date.now() - cached.storedAt) / 1000);
        if (req.headers["if-none-match"] === cached.etag) {
          res.writeHead(304, {
            etag: cached.etag,
            "cache-control": "public, max-age=3600, stale-while-revalidate=60",
            "x-edge-cache": "HIT",
            "x-edge-waf": "PASS",
            age: String(ageSeconds),
          });
          res.end();
          return;
        }

        res.writeHead(cached.statusCode, {
          ...cached.headers,
          etag: cached.etag,
          "cache-control": "public, max-age=3600, stale-while-revalidate=60",
          "x-edge-cache": "HIT",
          "x-edge-waf": "PASS",
          age: String(ageSeconds),
        });
        res.end(cached.body);
        return;
      }
    } else {
      cdnCache.recordBypass();
    }

    // 3. Load Balancer & Reverse Proxy with Failover
    const tried = new Set();
    let lastError = null;

    while (tried.size < loadBalancer.nodes.length) {
      const node = loadBalancer.nextNode(tried);
      if (!node) break;
      tried.add(node.id);

      try {
        const upstreamRes = await forwardToUpstream({
          req,
          bodyBuffer,
          targetNode: node,
          isTls,
        });
        loadBalancer.markSuccess(node.id);

        const responseHeaders = { ...upstreamRes.headers };
        delete responseHeaders["transfer-encoding"];
        responseHeaders["x-edge-waf"] = "PASS";
        responseHeaders["x-edge-upstream"] = `${node.id} (${node.url})`;
        responseHeaders["x-edge-tls"] = isTls ? "terminated-tls" : "plain-http";

        if (cacheable && upstreamRes.statusCode >= 200 && upstreamRes.statusCode < 300) {
          const stored = cdnCache.set(cacheKey, {
            statusCode: upstreamRes.statusCode,
            headers: responseHeaders,
            body: upstreamRes.body,
          });
          responseHeaders["etag"] = stored.etag;
          responseHeaders["cache-control"] = "public, max-age=3600, stale-while-revalidate=60";
          responseHeaders["x-edge-cache"] = "MISS";
        } else {
          responseHeaders["x-edge-cache"] = "BYPASS";
        }

        res.writeHead(upstreamRes.statusCode, responseHeaders);
        res.end(upstreamRes.body);
        return;
      } catch (err) {
        loadBalancer.markFailure(node.id);
        lastError = err;
      }
    }

    sendJson(res, 502, {
      error: "Bad Gateway: all upstream origin servers are unreachable.",
      details: lastError instanceof Error ? lastError.message : "Upstream failure",
    });
  };
}
