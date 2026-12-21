// Self-hosted version: a plain Node.js HTTP server with a SQLite file.
// Usage: node selfhost/server.mjs   (settings come from environment variables, see README)

import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { handle, maintenance } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { openD1 } from "./d1-sqlite.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "..", "public");
const env = { ...process.env };
const port = Number(process.env.PORT || 8080);
const dbFile = process.env.DB_FILE || path.resolve(here, "..", "data", "honeypot.sqlite");
// "cloudflare" trusts CF-Connecting-IP and CF-IPCountry, "proxy" trusts the first X-Forwarded-For entry.
const trust = (process.env.TRUST_PROXY || "").toLowerCase();

if (dbFile !== ":memory:") await import("node:fs").then((fs) => fs.mkdirSync(path.dirname(dbFile), { recursive: true }));
env.DB = openD1(dbFile);

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon" };

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    const file = path.resolve(publicDir, "." + decodeURIComponent(url.pathname));
    if (!file.startsWith(publicDir + path.sep)) return new Response("Not found", { status: 404 });
    try {
      const body = await readFile(file);
      return new Response(body, { headers: { "content-type": TYPES[path.extname(file)] || "application/octet-stream" } });
    } catch {
      return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
    }
  },
};

function clientInfo(req) {
  let ip = req.socket.remoteAddress || "";
  let country = null;
  if (trust === "cloudflare") {
    ip = req.headers["cf-connecting-ip"] || ip;
    country = req.headers["cf-ipcountry"] || null;
  } else if (trust === "proxy" && req.headers["x-forwarded-for"]) {
    ip = String(req.headers["x-forwarded-for"]).split(",")[0].trim();
  }
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return { ip, country, asn: null, asOrg: null, proto: `HTTP/${req.httpVersion}`, tls: null };
}

const server = http.createServer(async (req, res) => {
  try {
    const host = req.headers.host || `localhost:${port}`;
    const url = `http://${host}${req.url}`;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
    const hasBody = !["GET", "HEAD"].includes(req.method);
    const request = new Request(url, { method: req.method, headers, body: hasBody ? req : undefined, duplex: hasBody ? "half" : undefined });
    const pending = [];
    const ctx = { waitUntil: (p) => pending.push(p) };
    const response = await handle(request, env, ctx, clientInfo(req), assets);
    const outHeaders = {};
    response.headers.forEach((v, k) => (outHeaders[k] = v));
    res.writeHead(response.status, outHeaders);
    if (response.body && req.method !== "HEAD") {
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } else res.end();
    await Promise.allSettled(pending);
  } catch (err) {
    console.error("request failed:", err && err.message);
    if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain" });
    res.end("Internal error");
  }
});

server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(port, () => console.log(`web-honeypot listening on port ${port}`));

const cfg = loadConfig(env);
setInterval(() => maintenance(env.DB, cfg, Date.now()).catch((e) => console.error("maintenance failed:", e.message)), 6 * 3600000).unref();

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
