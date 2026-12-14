import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CERTS_DIR = path.resolve(__dirname, "../certs");
const KEY_PATH = path.join(CERTS_DIR, "localhost.key");
const CERT_PATH = path.join(CERTS_DIR, "localhost.crt");

function derLen(len) {
  if (len < 128) return Buffer.from([len]);
  const bytes = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derTag(tag, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(content);
  return Buffer.concat([Buffer.from([tag]), derLen(buf.length), buf]);
}

function derSeq(...items) {
  return derTag(0x30, Buffer.concat(items));
}

function derSet(...items) {
  return derTag(0x31, Buffer.concat(items));
}

function derInt(bufOrNum) {
  let buf = typeof bufOrNum === "number" ? Buffer.from([bufOrNum]) : Buffer.from(bufOrNum);
  if (buf[0] & 0x80) buf = Buffer.concat([Buffer.from([0x00]), buf]);
  return derTag(0x02, buf);
}

function derOid(oid) {
  const parts = oid.split(".").map(Number);
  const out = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i += 1) {
    let v = parts[i];
    const tmp = [v & 0x7f];
    while (v >= 128) {
      v >>= 7;
      tmp.unshift((v & 0x7f) | 0x80);
    }
    out.push(...tmp);
  }
  return derTag(0x06, Buffer.from(out));
}

function derUtcTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  const str =
    String(date.getUTCFullYear()).slice(-2) +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z";
  return derTag(0x17, Buffer.from(str, "ascii"));
}

function derBitString(buf) {
  return derTag(0x03, Buffer.concat([Buffer.from([0x00]), buf]));
}

function buildSelfSignedCertPem(publicKeyPem, privateKeyPem) {
  const spkiDer = crypto
    .createPublicKey(publicKeyPem)
    .export({ type: "spki", format: "der" });

  // sha256WithRSAEncryption OID: 1.2.840.113549.1.1.11
  const sigAlg = derSeq(derOid("1.2.840.113549.1.1.11"), Buffer.from([0x05, 0x00]));
  const cnAttr = derSet(
    derSeq(derOid("2.5.4.3"), derTag(0x0c, Buffer.from("novacart.local", "utf8")))
  );
  const name = derSeq(cnAttr);

  const now = new Date();
  const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const validity = derSeq(derUtcTime(now), derUtcTime(nextYear));
  const serial = derInt(crypto.randomBytes(8).map((b, i) => (i === 0 ? b & 0x7f : b)));

  // SubjectAltName extension (OID 2.5.29.17) for localhost, novacart.local, 127.0.0.1
  const sanSeq = derSeq(
    derTag(0x82, Buffer.from("localhost", "ascii")),
    derTag(0x82, Buffer.from("novacart.local", "ascii")),
    derTag(0x82, Buffer.from("cdn.novacart.local", "ascii")),
    derTag(0x82, Buffer.from("api.novacart.local", "ascii")),
    derTag(0x87, Buffer.from([127, 0, 0, 1]))
  );
  const sanExt = derSeq(derOid("2.5.29.17"), derTag(0x04, sanSeq));
  const extensions = derTag(0xa3, derSeq(sanExt));

  const tbsCertificate = derSeq(
    derTag(0xa0, derInt(2)), // v3
    serial,
    sigAlg,
    name,
    validity,
    name,
    spkiDer,
    extensions
  );

  const signer = crypto.createSign("SHA256");
  signer.update(tbsCertificate);
  const signature = signer.sign(privateKeyPem);

  const certDer = derSeq(tbsCertificate, sigAlg, derBitString(signature));
  const b64 = certDer.toString("base64").match(/.{1,64}/g).join("\n");
  return `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n`;
}

export function ensureDevCertificate() {
  if (fs.existsSync(KEY_PATH) && fs.existsSync(CERT_PATH)) {
    return { keyPath: KEY_PATH, certPath: CERT_PATH, generated: false };
  }

  fs.mkdirSync(CERTS_DIR, { recursive: true });
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const certPem = buildSelfSignedCertPem(publicKey, privateKey);
  fs.writeFileSync(KEY_PATH, privateKey, "utf8");
  fs.writeFileSync(CERT_PATH, certPem, "utf8");

  return { keyPath: KEY_PATH, certPath: CERT_PATH, generated: true };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = ensureDevCertificate();
  console.log(
    result.generated
      ? `Generated self-signed TLS cert at ${result.certPath}`
      : `Using existing TLS cert at ${result.certPath}`
  );
}
