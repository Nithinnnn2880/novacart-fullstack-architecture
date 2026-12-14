import http from "node:http";
import https from "node:https";
import { createEdgeHandler } from "./edgeHandler.mjs";
import { loadTlsCredentials } from "./tls.mjs";

const HTTP_PORT = Number(process.env.EDGE_HTTP_PORT || 8080);
const HTTPS_PORT = Number(process.env.EDGE_HTTPS_PORT || 8443);
const REDIRECT_HTTPS = process.env.EDGE_REDIRECT_HTTPS === "true";
const UPSTREAMS = (process.env.EDGE_UPSTREAMS || "http://127.0.0.1:3000")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

let tlsCreds = null;
try {
  tlsCreds = loadTlsCredentials();
} catch (err) {
  console.warn("[edge] TLS disabled:", err instanceof Error ? err.message : err);
}

const handler = createEdgeHandler({
  upstreams: UPSTREAMS,
  httpsPort: HTTPS_PORT,
  redirectHttpToHttps: REDIRECT_HTTPS,
  tlsEnabled: Boolean(tlsCreds),
});

const httpServer = http.createServer((req, res) => {
  void handler(req, res, { isTls: false });
});

httpServer.listen(HTTP_PORT, () => {
  console.log(`[edge] HTTP proxy listening on http://localhost:${HTTP_PORT}`);
  console.log(`[edge] Upstream pool: ${UPSTREAMS.join(", ")}`);
});

if (tlsCreds) {
  const httpsServer = https.createServer(
    {
      key: tlsCreds.key,
      cert: tlsCreds.cert,
      minVersion: "TLSv1.2",
    },
    (req, res) => {
      void handler(req, res, { isTls: true });
    }
  );

  httpsServer.listen(HTTPS_PORT, () => {
    console.log(`[edge] HTTPS (TLS termination) listening on https://localhost:${HTTPS_PORT}`);
  });
}
