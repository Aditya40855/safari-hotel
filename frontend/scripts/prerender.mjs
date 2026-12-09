// Build step: render each public page to static HTML.
//   dist/index.html            -> the homepage, pre-rendered
//   dist/<path>/index.html     -> every other public page
//   dist/app.html              -> empty shell for all other URLs (login, admin, detail pages)
// nginx serves $uri/index.html when it exists, otherwise /app.html.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

export const ROUTES = [
  "/", "/safaris", "/hotels", "/price-calculator", "/celebrate", "/faq", "/contact", "/legal",
  "/jawai-guide",
  "/jawai-guide/leopard-safari-guide",
  "/jawai-guide/best-time-to-visit",
  "/jawai-guide/safari-pricing-guide",
  "/jawai-guide/jawai-vs-other-safaris",
  "/jawai-guide/jawai-safari-package",
  "/jawai-guide/jawai-safari-cost-breakdown",
  "/jawai-guide/jawai-safari-price-calculator",
  "/jawai-guide/jawai-safari-photography-guide",
  "/jawai-guide/jawai-booking-guide",
  "/jawai-guide/travel-safety",
  "/jawai-guide/price-vs-experience",
  "/jawai-guide/jawai-safari-routes",
  "/jawai-guide/travel-awareness/jawai-safari-safety",
  "/jawai-guide/travel-awareness/book-genuine-jawai-safari",
  "/jawai-guide/travel-awareness/common-booking-mistakes",
  "/jawai-guide/travel-awareness/driver-family-facilities",
  "/jawai-guide/jawai-safari-cost-for-2-4-families",
  "/jawai-guide/is-jawai-safari-worth-the-price",
  "/jawai-guide/jawai-vs-ranthambore-vs-gir",
  "/jawai-guide/why-jawai-safari-feels-personal",
  "/jawai-guide/is-jawai-safari-worth-it",
  "/jawai-guide/travel-awareness/leopard-vs-tiger-safari-safety",
];

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("dist/index.html is already pre-rendered: run the full `npm run build` again.");
}
// The unrendered shell keeps working for every URL we don't pre-render.
fs.writeFileSync(path.join(dist, "app.html"), template);


// Inline the stylesheet into pre-rendered pages: one less request before the
// first paint. Use font-display: optional for the heading font, so a late font
// never repaints the main heading (it is cached for the next page view).
const cssLink = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
const inlineCss = cssLink
  ? `<style>${fs.readFileSync(path.join(dist, cssLink[1]), "utf8").replace(/font-display:swap/g, "font-display:optional")}</style>`
  : null;

const { render } = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.mjs")).href);

let ok = 0;
for (const url of ROUTES) {
  const { html, helmet } = await render(url);
  const head = helmet
    ? [helmet.title, helmet.meta, helmet.link, helmet.script].map((h) => h.toString()).join("\n    ")
    : "";
  let page = template.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  if (inlineCss) page = page.replace(cssLink[0], inlineCss);
  // Start the app code only after the first paint. The page is already
  // complete HTML (links work as normal links), so this takes the download
  // off the critical path; React hydrates a moment later.
  page = page.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_m, src) =>
    `<script>(function(){var done=0;function go(){if(done++)return;var s=document.createElement("script");s.type="module";s.src="${src}";document.head.appendChild(s)}` +
      `try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.name==="first-contentful-paint")setTimeout(go,0)})}).observe({type:"paint",buffered:true})}catch(e){}` +
      `setTimeout(go,1500)})()</script>`
  );
  if (helmet?.title?.toString().includes("<title")) page = page.replace(/<title>[\s\S]*?<\/title>/, "");
  page = page.replace("</head>", `    ${head}\n  </head>`);
  const out = url === "/" ? path.join(dist, "index.html") : path.join(dist, url, "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  ok++;
}
console.log(`prerendered ${ok} pages`);

// ---------------------------------------------------------------------------
// sitemap.xml: every pre-rendered page plus each live safari / stay, built
// fresh on every deploy so it never goes stale. Pages whose canonical points
// elsewhere (duplicates) are left out, because Google ignores them anyway.
// ---------------------------------------------------------------------------
const SITE = "https://www.jawaiunfiltered.com";
const API = process.env.SITEMAP_API || "https://api.jawaiunfiltered.com/api";
const NOT_IN_SITEMAP = new Set(["/jawai-guide/jawai-booking-guide"]); // canonical -> /jawai-guide
const today = new Date().toISOString().slice(0, 10);

function priority(url) {
  if (url === "/") return "1.0";
  if (["/safaris", "/hotels", "/price-calculator", "/jawai-guide"].includes(url)) return "0.9";
  if (url.startsWith("/safaris/") || url.startsWith("/hotels/") || url.startsWith("/jawai-guide/")) return "0.8";
  if (url === "/legal") return "0.3";
  return "0.7";
}

async function liveListings(kind) {
  try {
    const res = await fetch(`${API}/${kind}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return (Array.isArray(rows) ? rows : []).map((r) => `/${kind}/${r.slug || r.id}`);
  } catch (e) {
    console.warn(`sitemap: could not load ${kind} (${e.message}); listed pages only`);
    return [];
  }
}

const urls = [
  ...ROUTES.filter((u) => !NOT_IN_SITEMAP.has(u)),
  ...(await liveListings("safaris")),
  ...(await liveListings("hotels")),
];
const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls
    .map((u) => `  <url>\n    <loc>${SITE}${u === "/" ? "/" : u}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority(u)}</priority>\n  </url>`)
    .join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${urls.length} URLs`);
