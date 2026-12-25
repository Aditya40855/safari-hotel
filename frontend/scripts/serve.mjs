// Quick local preview of the production build: the file itself, else
// <path>.html (pre-rendered page), else 404.html, like Cloudflare Pages.
// Responses are gzipped. It does not read _redirects or _headers; to test
// those too: npx wrangler pages dev dist
// Usage: npm run build && npm run preview   ->  http://localhost:4173
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".webmanifest": "application/manifest+json",
};

const isFile = (p) => p.startsWith(dist) && fs.existsSync(p) && fs.statSync(p).isFile();

http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const appOnly = /^\/(login|signup|bookings|admin)(\/|$)/.test(url);
    const page = url === "/" ? "index.html" : `${url.replace(/\/$/, "")}.html`;
    const found = appOnly ? path.join(dist, "app.html") : [path.join(dist, url), path.join(dist, page)].find(isFile);
    const file = found || path.join(dist, "404.html");
    const ext = path.extname(file);
    const headers = {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "Cache-Control": url.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
    };
    let body = fs.readFileSync(file);
    if (/gzip/.test(req.headers["accept-encoding"] || "") && /text|javascript|json|svg|xml|manifest/.test(headers["Content-Type"])) {
      body = zlib.gzipSync(body, { level: 9 });
      headers["Content-Encoding"] = "gzip";
    }
    res.writeHead(found ? 200 : 404, headers);
    res.end(body);
  })
  .listen(PORT, () => console.log(`Production preview: http://localhost:${PORT}`));
