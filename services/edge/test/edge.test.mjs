import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";
import test from "node:test";
import { resolveHost } from "../src/dns.mjs";
import { createEdgeHandler } from "../src/edgeHandler.mjs";
import { loadTlsCredentials } from "../src/tls.mjs";

function startMockOrigin(name) {
  let hits = 0;
  const server = http.createServer((req, res) => {
    hits += 1;
    if (req.url === "/_next/static/app.css") {
      res.writeHead(200, { "Content-Type": "text/css" });
      res.end("body { color: white; }");
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        origin: name,
        hits,
        forwardedProto: req.headers["x-forwarded-proto"],
        forwardedFor: req.headers["x-forwarded-for"],
      })
    );
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        getHits: () => hits,
        close: () =>
          new Promise((r) => {
            server.closeAllConnections?.();
            server.close(r);
          }),
      });
    });
  });
}

test("DNS resolves local edge domains and external hosts", async () => {
  const local = await resolveHost("novacart.local:8443");
  assert.equal(local.source, "local-edge-zone");
  assert.equal(local.address, "127.0.0.1");

  const cdn = await resolveHost("cdn.novacart.local");
  assert.equal(cdn.type, "CNAME");
  assert.equal(cdn.address, "127.0.0.1");
});

test("Edge WAF blocks SQLi, XSS, path traversal, and scanner bots; CDN caches static assets; LB distributes and fails over; TLS terminates HTTPS", async () => {
  const origin1 = await startMockOrigin("origin-a");
  const origin2 = await startMockOrigin("origin-b");

  const handler = createEdgeHandler({
    upstreams: [origin1.url, origin2.url],
    tlsEnabled: true,
  });

  const httpEdge = http.createServer((req, res) => void handler(req, res, { isTls: false }));
  const tlsCreds = loadTlsCredentials();
  const httpsEdge = https.createServer(
    { key: tlsCreds.key, cert: tlsCreds.cert },
    (req, res) => void handler(req, res, { isTls: true })
  );

  await new Promise((r) => httpEdge.listen(0, "127.0.0.1", r));
  await new Promise((r) => httpsEdge.listen(0, "127.0.0.1", r));

  const httpBase = `http://127.0.0.1:${httpEdge.address().port}`;
  const httpsPort = httpsEdge.address().port;

  try {
    // 1. WAF blocks SQLi, XSS, Path Traversal, Bot
    const sqliRes = await fetch(`${httpBase}/api/products?q=' OR 1=1 --`);
    assert.equal(sqliRes.status, 403);
    assert.match(sqliRes.headers.get("x-edge-waf") || "", /^BLOCKED:WAF-SQLI/);

    const xssRes = await fetch(`${httpBase}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "<script>alert(1)</script>" }),
    });
    assert.equal(xssRes.status, 403);
    assert.match(xssRes.headers.get("x-edge-waf") || "", /^BLOCKED:WAF-XSS/);

    const lfiRes = await fetch(`${httpBase}/../../etc/passwd`);
    assert.equal(lfiRes.status, 403);

    const botRes = await fetch(`${httpBase}/api/products`, {
      headers: { "User-Agent": "sqlmap/1.7" },
    });
    assert.equal(botRes.status, 403);

    // 2. Load Balancer distributes round-robin across origin-1 and origin-2
    const r1 = await (await fetch(`${httpBase}/api/products`)).json();
    const r2 = await (await fetch(`${httpBase}/api/products`)).json();
    assert.notEqual(r1.origin, r2.origin);

    // 3. CDN caches static assets (MISS -> HIT)
    const cssMiss = await fetch(`${httpBase}/_next/static/app.css`);
    assert.equal(cssMiss.status, 200);
    assert.equal(cssMiss.headers.get("x-edge-cache"), "MISS");
    const etag = cssMiss.headers.get("etag");
    assert.ok(etag);

    const hitsBefore = origin1.getHits() + origin2.getHits();
    const cssHit = await fetch(`${httpBase}/_next/static/app.css`);
    assert.equal(cssHit.status, 200);
    assert.equal(cssHit.headers.get("x-edge-cache"), "HIT");
    assert.equal(origin1.getHits() + origin2.getHits(), hitsBefore);

    // 4. SSL/TLS Termination over HTTPS sets x-forwarded-proto=https
    const tlsJson = await new Promise((resolve, reject) => {
      const req = https.get(
        {
          host: "127.0.0.1",
          port: httpsPort,
          path: "/api/products",
          rejectUnauthorized: false,
        },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              edgeTls: res.headers["x-edge-tls"],
              body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
            })
          );
        }
      );
      req.on("error", reject);
    });
    assert.equal(tlsJson.status, 200);
    assert.equal(tlsJson.edgeTls, "terminated-tls");
    assert.equal(tlsJson.body.forwardedProto, "https");

    // 5. Load Balancer fails over automatically if origin2 goes down
    await origin2.close();
    const afterFail = await fetch(`${httpBase}/api/products`);
    assert.equal(afterFail.status, 200);
    const afterFailBody = await afterFail.json();
    assert.equal(afterFailBody.origin, "origin-a");
  } finally {
    await origin1.close().catch(() => {});
    await origin2.close().catch(() => {});
    httpEdge.closeAllConnections?.();
    httpsEdge.closeAllConnections?.();
    await new Promise((r) => httpEdge.close(r));
    await new Promise((r) => httpsEdge.close(r));
  }
});
