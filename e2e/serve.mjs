// Minimal static file server for the demo build. Usage: node e2e/serve.mjs <dir> [port]
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SECURITY_HEADERS } from "../src/app.js";

const root = path.resolve(process.argv[2] || "demo/out");
const port = Number(process.argv[3] || 4173);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };

http
  .createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.resolve(root, "." + p);
    if (!file.startsWith(root)) return res.writeHead(403).end();
    try {
      const body = await readFile(file);
      // Same security headers as the Worker, so a CSP problem shows up in the browser test.
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", ...SECURITY_HEADERS }).end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  })
  .listen(port, () => console.log(`serving ${root} on http://127.0.0.1:${port}/`));
