import fs from "node:fs";
import { ensureDevCertificate } from "../scripts/gen-cert.mjs";

export function loadTlsCredentials() {
  const { keyPath, certPath } = ensureDevCertificate();
  return {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
    keyPath,
    certPath,
  };
}
