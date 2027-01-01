// Build step: render each public page to static HTML.
//   dist/index.html            -> the homepage, pre-rendered
//   dist/<path>/index.html     -> every other public page
//   dist/safaris/<slug>/...    -> each live safari / stay, with its data baked in
//   dist/app.html              -> empty shell for all other URLs (login, admin, new detail pages)
// nginx serves $uri/index.html when it exists, otherwise /app.html.
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

export const ROUTES = [
  "/", "/safaris", "/hotels", "/price-calculator", "/celebrate", "/faq", "/contact", "/about", "/legal", "/sightings", "/gallery", "/gallery/videos",
  "/jawai-guide",
  "/jawai-guide/leopard-safari-guide",
  "/jawai-guide/best-time-to-visit",
  "/jawai-guide/safari-pricing-guide",
  "/jawai-guide/jawai-safari-price-2026-27",
  "/jawai-guide/jawai-vs-other-safaris",
  "/jawai-guide/jawai-safari-package",
  "/jawai-guide/jawai-safari-price-calculator",
  "/jawai-guide/jawai-safari-photography-guide",
  "/jawai-guide/travel-safety",
  "/jawai-guide/how-to-reach-jawai",
  "/jawai-guide/jawai-2-day-itinerary",
  "/jawai-guide/what-to-expect-on-jawai-safari",
  "/jawai-guide/jawai-safari-timings",
  "/jawai-guide/things-to-do-in-jawai",
  "/jawai-guide/jawai-bird-watching",
  "/jawai-guide/jawai-safari-rules",
  "/jawai-guide/rabari-shepherds-and-leopards",
  "/jawai-guide/udaipur-to-jawai",
  "/jawai-guide/ahmedabad-to-jawai",
  "/jawai-guide/gir-vs-jawai",
  "/jawai-guide/new-year-in-jawai",
  "/jawai-guide/diwali-in-jawai",
  "/jawai-guide/winter-safari-in-jawai",
  "/hi/jawai-guide/safari-pricing-guide",
  "/hi/jawai-guide/best-time-to-visit",
  "/hi/jawai-guide/how-to-reach-jawai",
  "/hi/jawai-guide/jawai-vs-ranthambore-vs-gir",
  "/hi/jawai-guide/jawai-vs-other-safaris",
  "/hi/jawai-guide/new-year-in-jawai",
  "/hi/jawai-guide/diwali-in-jawai",
  "/hi/jawai-guide/winter-safari-in-jawai",
  "/jawai-guide/price-vs-experience",
  "/jawai-guide/jawai-safari-routes",
  "/jawai-guide/travel-awareness/jawai-safari-safety",
  "/jawai-guide/travel-awareness/book-genuine-jawai-safari",
  "/jawai-guide/travel-awareness/common-booking-mistakes",
  "/jawai-guide/travel-awareness/driver-family-facilities",
  "/jawai-guide/jawai-safari-cost-for-2-4-families",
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
// Cloudflare Pages serves 404.html (with a real 404 status) for addresses that
// have no file. The app then shows the page if it exists, for example a
// sighting posted after this build, or "page not found".
fs.writeFileSync(path.join(dist, "404.html"), template);

const { render, API_BASE, ASSET_BASE, HAS_BACKEND, SAFARIS, SEASON_STORIES, PAGE_SIZE, categoryCounts, itemPath, nearItems } = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.mjs")).href);


// Inline the stylesheet into pre-rendered pages: one less request before the
// first paint. Use font-display: optional for the heading font, so a late font
// never repaints the main heading (it is cached for the next page view).
const cssLink = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
const inlineCss = cssLink
  ? `<style>${fs.readFileSync(path.join(dist, cssLink[1]), "utf8").replace(/font-display:swap/g, "font-display:optional")}</style>`
  : null;

// Live safaris / stays from the API: used for the sitemap, and baked into
// /safaris so its cards and photos are in the HTML before any JS runs.
// Without a backend (VITE_API_URL not set): the safaris built into the site,
// and empty lists for the rest.
const API = process.env.SITEMAP_API || API_BASE;
console.log(API ? `backend: ${API}` : "no backend set (VITE_API_URL): using the built-in safaris");
const failed = [];
// On Cloudflare the backend may be restarting at this very moment (one merge can
// update both), so a failed request is tried again for about a minute.
async function getLive(path) {
  for (let left = process.env.CF_PAGES ? 5 : 0; ; left--) {
    try {
      const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (left <= 0) throw e;
      console.warn(`${path}: ${e.message}, trying again in 12 seconds`);
      await new Promise((r) => setTimeout(r, 12000));
    }
  }
}
async function liveRows(kind) {
  if (!API) return kind === "safaris" ? SAFARIS : [];
  try {
    const rows = await getLive(kind);
    if (!Array.isArray(rows)) throw new Error("not a list");
    return rows;
  } catch (e) {
    // null (not []) so a failed fetch never bakes "no stays" into a page
    failed.push(kind);
    console.warn(`could not load ${kind} from the API (${e.message}); continuing without them`);
    return null;
  }
}
// Site themes (Admin > Site themes): which theme each page group has today.
// Baked into every page, so the strip and colours are in the HTML. If they
// cannot be loaded, none are baked in and the pages ask in the browser (the
// message must not say "could not load": rebuild-site.sh refuses to publish
// a build that does, and a missing theme is no reason to hold back the site).
async function liveThemes() {
  if (!API) return undefined;
  try {
    const json = await getLive("site/themes");
    if (!json || typeof json !== "object" || !json.pages) throw new Error("unexpected answer");
    return { pages: json.pages, themes: json.themes || {} };
  } catch (e) {
    console.warn(`site themes not baked in (${e.message})`);
    return undefined;
  }
}
const siteThemes = await liveThemes();
const live = { safaris: await liveRows("safaris"), hotels: await liveRows("hotels"), sightings: await liveRows("sightings"), reviews: await liveRows("reviews"), gallery: await liveRows("gallery") };

// On Cloudflare Pages a failed build leaves the current site online, which is
// better than publishing one without its safaris, reviews or photos.
if (process.env.CF_PAGES && failed.length) {
  throw new Error(`Could not load ${failed.join(", ")} from ${API}. The live site is unchanged. Check that the backend is running (or remove VITE_API_URL to build without it), then deploy again.`);
}

// Sightings grouped by month ("2026-12" -> posts), newest month first.
const sightingMonths = new Map();
for (const s of live.sightings || []) {
  const k = String(s.seen_on || "").slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(k)) continue;
  if (!sightingMonths.has(k)) sightingMonths.set(k, []);
  sightingMonths.get(k).push(s);
}
const MONTH_KEYS = [...sightingMonths.keys()].sort().reverse();
// Enough recent posts for the "latest" strip and the sighting rate (last 30 safari days).
const recentSightings = (live.sightings || []).slice(0, 40);

// Data baked into specific pages, so their cards (and photos) are in the HTML.
const galleryPhotos = (live.gallery || []).filter((g) => g.kind === "photo");
const galleryVideos = (live.gallery || []).filter((g) => g.kind === "video");
const PAGE_DATA = {
  "/safaris": live.safaris?.length ? { safaris: live.safaris } : null,
  "/hotels": live.hotels ? { hotels: live.hotels } : null, // an empty list shows "coming soon"
  "/sightings": live.sightings
    ? { sightings: live.sightings.slice(0, 60), sightingMonths: MONTH_KEYS.map((k) => [k, sightingMonths.get(k).length]) }
    : null,
  // Homepage shows the first 4 of each, the newest guest reviews and sightings
  "/": live.safaris && live.hotels
    ? {
      safaris: live.safaris.slice(0, 4), hotels: live.hotels.slice(0, 4), reviews: live.reviews || [], reviewsKey: "all", sightings: recentSightings,
      ...(live.gallery ? { gallery: live.gallery.slice(0, 8), galleryCounts: [galleryPhotos.length, galleryVideos.length] } : {}),
    }
    : null,
};

// Gallery: /gallery gets the newest photos, /gallery/videos the newest videos,
// both with the numbers for the buttons; the browser asks for more when a
// visitor does. Every photo / video also gets its own page (what Google Images
// and video search link to) with links to its neighbours.
const GALLERY_ROUTES = [];
const galleryRedirects = [];
if (live.gallery) {
  const forPage = ({ old_slugs, ...g }) => g;
  const items = live.gallery.map(forPage);
  for (const [url, list] of [["/gallery", items.filter((g) => g.kind === "photo")], ["/gallery/videos", items.filter((g) => g.kind === "video")]]) {
    PAGE_DATA[url] = {
      gallery: list.slice(0, PAGE_SIZE), galleryCounts: [galleryPhotos.length, galleryVideos.length], galleryCategories: categoryCounts(list),
    };
  }
  if (PAGE_DATA["/"]?.gallery) PAGE_DATA["/"].gallery = items.slice(0, 8);
  for (const g of items) {
    const url = itemPath(g);
    GALLERY_ROUTES.push(url);
    const { prev, next, related } = nearItems(items, g);
    PAGE_DATA[url] = { gallery: [g], galleryNear: [prev, next], galleryRelated: related };
  }
  // Season pages: their gallery photos (components/GuidePhoto.jsx).
  for (const s of SEASON_STORIES) {
    const photos = s.photos.map((id) => items.find((g) => g.id === id) || { id, gone: true });
    for (const p of photos) if (p.gone) console.warn(`${s.en}: gallery item ${p.id} no longer exists, shown without it`);
    for (const url of [s.en, s.hi]) PAGE_DATA[url] = { guidePhotos: photos };
  }
  // An item renamed in Admin gets a new address: its old ones lead to it.
  for (const g of live.gallery) {
    const url = itemPath(g);
    for (const s of String(g.old_slugs || "").split(",")) {
      const old = `/gallery/${g.kind}/${g.id}-${s}`;
      if (/^[a-z0-9_-]+$/.test(s) && old !== url) galleryRedirects.push(`${old} ${url} 301`);
    }
  }
}
// Cloudflare Pages reads at most 2,000 of these lines; the newest items come
// first. They go at the top: below a rule with "*" only 100 would count.
if (galleryRedirects.length) {
  const file = path.join(dist, "_redirects");
  const lines = galleryRedirects.slice(0, 1500);
  fs.writeFileSync(file, `# Gallery items that were renamed (added by scripts/prerender.mjs)\n${lines.join("\n")}\n\n${fs.readFileSync(file, "utf8")}`);
  console.log(`_redirects: ${lines.length} address(es) of renamed gallery items`);
}

// One page per month with sightings: /sightings/2026-12
const MONTH_ROUTES = MONTH_KEYS.map((k) => `/sightings/${k}`);
for (const k of MONTH_KEYS) PAGE_DATA[`/sightings/${k}`] = { sightings: sightingMonths.get(k) };

// Each safari / stay gets its own pre-built page with its data baked in, so
// Google sees the full page (heading, text, price, schema) without JavaScript.
// A safari added later falls back to the app shell until the next deploy.
const DETAIL_ROUTES = [];
for (const [kind, key] of [["safaris", "safari"], ["hotels", "hotel"]]) {
  for (const row of live[kind] || []) {
    const url = `/${kind}/${row.slug || row.id}`;
    DETAIL_ROUTES.push(url);
    // approved reviews of this safari / stay (also used for its star rating in the schema)
    const reviews = (live.reviews || []).filter((r) => r.item_type === key && String(r.item_id) === String(row.id));
    PAGE_DATA[url] = { [key]: row, reviews, reviewsKey: `${key}:${row.id}`, ...(key === "safari" ? { sightings: recentSightings } : {}) };
  }
}

const DEFAULT_SHARE_IMAGE = "https://www.jawaiunfiltered.com/default-share-image.jpg";

// Real "last changed" dates for the sitemap. Each page gets a fingerprint of
// its content (text, head tags, baked-in data; not the site theme, menu, footer
// or JS file names). A page keeps its old date until its content changes.
// Each build publishes its fingerprints as /page-state.json, and the next build
// reads them from the live site. The backend reads the same file to tell Bing
// which pages changed (backend/src/services/indexNow.js).
// PAGE_STATE (a file) or LIVE_PAGE_STATE (an address) replace that for tests.
const today = new Date().toISOString().slice(0, 10);
const LIVE_STATE = process.env.LIVE_PAGE_STATE || (process.env.CF_PAGES ? "https://www.jawaiunfiltered.com/page-state.json" : "");
async function livePageState() {
  for (let left = 2; ; left--) {
    try {
      const res = await fetch(LIVE_STATE, { signal: AbortSignal.timeout(8000), headers: { "Cache-Control": "no-cache" } });
      if (res.status === 404) return {}; // the first build with fingerprints
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).pages || {};
    } catch (e) {
      if (left <= 0) {
        console.warn(`live fingerprints not loaded (${e.message}): every page gets today's date`);
        return {};
      }
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}
let prevState = {};
if (LIVE_STATE) prevState = await livePageState();
try {
  if (process.env.PAGE_STATE) prevState = JSON.parse(fs.readFileSync(process.env.PAGE_STATE, "utf8"));
} catch {
  // no saved fingerprints yet: every page counts as changed today
}
const nextState = {};
const changedUrls = [];

// Photos per page for the image sitemap (Google Images).
const SITE_ORIGIN = "https://www.jawaiunfiltered.com";
const absImage = (src) =>
  typeof src === "string" && src ? (src.startsWith("http") ? src : `${src.startsWith("/uploads") ? ASSET_BASE || SITE_ORIGIN : SITE_ORIGIN}${src.startsWith("/") ? "" : "/"}${src}`) : null;
const imageList = (images) => {
  let list = images;
  if (typeof list === "string") {
    try { list = JSON.parse(list); } catch { list = [list]; }
  }
  return (Array.isArray(list) ? list : []).map(absImage).filter(Boolean).slice(0, 10);
};
const PAGE_IMAGES = {};
for (const [kind, key] of [["safaris", "safari"], ["hotels", "hotel"]]) {
  for (const row of live[kind] || []) PAGE_IMAGES[`/${kind}/${row.slug || row.id}`] = imageList(row.images);
}
PAGE_IMAGES["/sightings"] = (live.sightings || []).map((s) => absImage(s.image)).filter(Boolean).slice(0, 20);
PAGE_IMAGES["/gallery"] = galleryPhotos.map((g) => absImage(g.image_large || g.image)).filter(Boolean).slice(0, 1000);
for (const s of SEASON_STORIES) {
  for (const url of [s.en, s.hi]) PAGE_IMAGES[url] = (PAGE_DATA[url]?.guidePhotos || []).map((g) => absImage(g.image_large || g.image)).filter(Boolean);
}
const GALLERY_VIDEO = {};
for (const g of live.gallery || []) {
  if (g.kind === "video") GALLERY_VIDEO[itemPath(g)] = g;
  else PAGE_IMAGES[itemPath(g)] = [absImage(g.image_large || g.image)].filter(Boolean);
}
for (const k of MONTH_KEYS) PAGE_IMAGES[`/sightings/${k}`] = sightingMonths.get(k).map((s) => absImage(s.image)).filter(Boolean).slice(0, 50);

// The month the pages are built for ("2026-12", India time). Pages with
// month-aware text (src/lib/season.js) read it while rendering, and the same
// value goes into every page so the browser shows exactly the built text.
// The server rebuilds when a new month starts (rebuild-site.sh).
const BUILD_MONTH = process.env.BUILD_MONTH || new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 7);
globalThis.__JU_MONTH__ = BUILD_MONTH;
const monthScript = `<script>window.__JU_MONTH__="${BUILD_MONTH}"</script>`;
// Today's themes for every page group, the same in every page, so moving to
// another page shows its theme at once.
globalThis.__JU_THEMES__ = siteThemes;
const themesScript = siteThemes ? `<script>window.__JU_THEMES__=${JSON.stringify(siteThemes).replace(/</g, "\\u003c")}</script>` : "";

// Open the connections to the backend early (saves a handshake). Browsers use
// one connection for pictures and another (crossorigin) for data.
const apiOrigin = HAS_BACKEND ? new URL(API_BASE).origin : "";
const preconnect = apiOrigin ? `<link rel="preconnect" href="${apiOrigin}"><link rel="preconnect" href="${apiOrigin}" crossorigin>` : "";

// _headers: let the browser talk to the backend, wherever it is hosted.
const headersFile = path.join(dist, "_headers");
const API_IN_CSP = "https://api.jawaiunfiltered.com";
const extraOrigins = [...new Set([apiOrigin, ASSET_BASE ? new URL(ASSET_BASE).origin : ""])].filter((o) => o && o !== API_IN_CSP);
if (extraOrigins.length) {
  const text = fs.readFileSync(headersFile, "utf8");
  fs.writeFileSync(headersFile, text.replaceAll(API_IN_CSP, [API_IN_CSP, ...extraOrigins].join(" ")));
}

let ok = 0;
const PAGE_HTML = {}; // for llms-full.txt below
for (const url of [...ROUTES, ...DETAIL_ROUTES, ...MONTH_ROUTES, ...GALLERY_ROUTES]) {
  globalThis.__JU_DATA__ = PAGE_DATA[url] || undefined;
  const { html, helmet } = await render(url);
  // The same page without a site theme, for its fingerprint (see below).
  globalThis.__JU_THEMES__ = undefined;
  const plain = siteThemes ? await render(url) : { html, helmet };
  globalThis.__JU_THEMES__ = siteThemes;
  globalThis.__JU_DATA__ = undefined;
  const dataScript = PAGE_DATA[url]
    ? `<script>window.__JU_DATA__=${JSON.stringify(PAGE_DATA[url]).replace(/</g, "\\u003c")}</script>`
    : "";
  const headOf = (h) => (h ? [h.title, h.meta, h.link, h.script].map((x) => x.toString()).join("\n    ") : "");
  const head = headOf(helmet);
  // Only the page's own content: a festival theme, or a new link in the menu or
  // footer, is not a change of every page.
  const own = plain.html.slice(plain.html.indexOf("<main"), plain.html.lastIndexOf("</main>"));
  if (own.length < 200) throw new Error(`${url}: no <main> content found`);
  const fp = crypto.createHash("sha256").update(own).update(headOf(plain.helmet)).update(dataScript).digest("hex").slice(0, 20);
  if (prevState[url]?.fp === fp) {
    nextState[url] = prevState[url];
  } else {
    nextState[url] = { fp, lastmod: today };
    changedUrls.push(url);
  }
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
  // Hindi pages: <html lang="hi"> (set by components/Language.jsx)
  if (/lang="hi"/.test(helmet?.htmlAttributes?.toString() || "")) page = page.replace('<html lang="en">', '<html lang="hi">');
  // Pages that set no share image of their own get the default one, so
  // links shared on WhatsApp / Facebook always show a photo.
  if (!head.includes('property="og:image"')) {
    page = page.replace("</head>", `    <meta property="og:image" content="${DEFAULT_SHARE_IMAGE}"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:image" content="${DEFAULT_SHARE_IMAGE}"/>\n  </head>`);
  }
  if (preconnect) page = page.replace("<head>", `<head>\n  ${preconnect}`);
  // When the page's content last changed, for search engines and AI assistants
  // (they prefer recent pages). Pages that state their own date keep it.
  const dateScript = head.includes('"dateModified"') ? "" : `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "WebPage", "@id": `${SITE_ORIGIN}${url}#webpage`, url: `${SITE_ORIGIN}${url}`,
    dateModified: nextState[url].lastmod, inLanguage: page.includes('<html lang="hi">') ? "hi-IN" : "en-IN",
    isPartOf: { "@id": `${SITE_ORIGIN}/#website` }, publisher: { "@id": `${SITE_ORIGIN}/#business` },
  })}</script>`;
  // Cloudflare hides email addresses from everything that does not run
  // JavaScript, which includes AI assistants. Ours is meant to be found.
  page = page.replace("<body>", "<body><!--email_off-->").replace("</body>", "<!--/email_off--></body>");
  PAGE_HTML[url] = html;
  page = page.replace("</head>", `    ${head}\n    ${dateScript}\n    ${monthScript}${themesScript}${dataScript ? "\n    " + dataScript : ""}\n  </head>`);
  // /contact is saved as contact.html, not contact/index.html: Cloudflare Pages
  // would send visitors of the second one to /contact/, a different address.
  const out = path.join(dist, url === "/" ? "index.html" : `${url}.html`);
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
const NOT_IN_SITEMAP = new Set([]); // pages whose canonical points elsewhere
function priority(url) {
  if (url === "/") return "1.0";
  if (["/safaris", "/hotels", "/price-calculator", "/jawai-guide"].includes(url)) return "0.9";
  if (url.startsWith("/safaris/") || url.startsWith("/hotels/") || url.startsWith("/jawai-guide/")) return "0.8";
  if (url === "/legal") return "0.3";
  if (url.startsWith("/sightings/")) return "0.6";
  if (url.startsWith("/gallery/photo/") || url.startsWith("/gallery/video/")) return "0.5";
  return "0.7";
}

const urls = [...ROUTES.filter((u) => !NOT_IN_SITEMAP.has(u)), ...DETAIL_ROUTES, ...MONTH_ROUTES, ...GALLERY_ROUTES];
const xmlEscape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Video sitemap entry: lets Google show our videos in video search.
function videoTag(g) {
  const thumb = absImage(g.image_large || g.image);
  const where = g.youtube_id
    ? `<video:player_loc>https://www.youtube.com/embed/${xmlEscape(g.youtube_id)}</video:player_loc>`
    : `<video:content_loc>${xmlEscape(absImage(g.video))}</video:content_loc>`;
  if (!thumb || (!g.youtube_id && !g.video)) return "";
  const desc = g.caption || `${g.title}, filmed on safari in Jawai, Rajasthan.`;
  return `\n    <video:video><video:thumbnail_loc>${xmlEscape(thumb)}</video:thumbnail_loc><video:title>${xmlEscape(g.title)}</video:title>` +
    `<video:description>${xmlEscape(desc.slice(0, 2000))}</video:description>${where}` +
    (g.duration ? `<video:duration>${Math.round(g.duration)}</video:duration>` : "") +
    `<video:publication_date>${xmlEscape(g.created || g.taken_on)}T09:00:00+05:30</video:publication_date></video:video>`;
}
const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n` +
  urls
    .map((u) => {
      const images = (PAGE_IMAGES[u] || []).map((src) => `\n    <image:image><image:loc>${xmlEscape(src)}</image:loc></image:image>`).join("");
      const videos = GALLERY_VIDEO[u] ? videoTag(GALLERY_VIDEO[u]) : ""; // on each video's own page
      return `  <url>\n    <loc>${SITE}${u === "/" ? "/" : u}</loc>\n    <lastmod>${nextState[u]?.lastmod || today}</lastmod>\n    <priority>${priority(u)}</priority>${images}${videos}\n  </url>`;
    })
    .join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${urls.length} URLs`);

// ---------------------------------------------------------------------------
// /sightings/feed.xml: RSS feed of the newest sightings. Feed readers and
// Google (it can be added in Search Console as a sitemap) pick up new posts
// from it quickly. Each item links to its month page.
// ---------------------------------------------------------------------------
if (live.sightings) {
  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  // "2026-12-14" -> "Mon, 14 Dec 2026 12:00:00 +0530" (RFC 822, India time)
  const rfc822 = (ymd) => {
    const [y, m, d] = String(ymd).split("-").map(Number);
    const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${day}, ${String(d).padStart(2, "0")} ${MONTH_NAMES[m - 1]} ${y} 12:00:00 +0530`;
  };
  const TIMES = { morning: "Morning safari", evening: "Evening safari" };
  const items = live.sightings.slice(0, 30).map((s) => {
    const link = `${SITE}/sightings/${String(s.seen_on).slice(0, 7)}#s-${s.id}`;
    const desc = [TIMES[s.time_of_day], s.area, s.note].filter(Boolean).join(" · ");
    const img = absImage(s.image);
    return `    <item>
      <title>${xmlEscape(s.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="false">jawai-sighting-${s.id}</guid>
      <pubDate>${rfc822(s.seen_on)}</pubDate>
      <description>${xmlEscape(desc)}</description>${img ? `
      <enclosure url="${xmlEscape(img)}" type="image/${img.endsWith(".png") ? "png" : img.match(/\.jpe?g$/) ? "jpeg" : "webp"}" length="0"/>` : ""}
    </item>`;
  });
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Jawai leopard sightings | Jawai Unfiltered</title>
    <link>${SITE}/sightings</link>
    <atom:link href="${SITE}/sightings/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Leopard and wildlife sightings from our Jawai safaris, posted by our local team.</description>
    <language>en-in</language>${live.sightings[0] ? `
    <lastBuildDate>${rfc822(live.sightings[0].seen_on)}</lastBuildDate>` : ""}
${items.join("\n")}
  </channel>
</rss>
`;
  fs.mkdirSync(path.join(dist, "sightings"), { recursive: true });
  fs.writeFileSync(path.join(dist, "sightings", "feed.xml"), feed);
  console.log(`sightings/feed.xml: ${items.length} items`);
}

// ---------------------------------------------------------------------------
// llms.txt: short facts about the business for AI assistants, with the prices
// and stays the website has right now (text: scripts/llms-template.txt).
// llms-full.txt: the text of the main pages and guides in one plain file.
// ---------------------------------------------------------------------------
const rupee = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const priceLines = (live.safaris || []).map((s) => {
  const full = Number(s.price);
  const off = Number(s.discount_percent) || 0;
  const now = Math.round(full - (full * off) / 100);
  return `  - ${s.name}: ${rupee(now)} per jeep${off ? ` (${off}% off the usual ${rupee(full)})` : ""}, ${String(s.duration || "").toLowerCase()}`;
});
const stays = live.hotels || [];
const stayText = stays.length
  ? stays.slice(0, 20).map((h) => h.name).join(", ")
  : "arranged by our team on request; usual rates per room per night are eco ₹4,500–₹5,500, heritage ₹7,500–₹9,500 and luxury ₹10,000–₹14,000";
const longDate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const llms = fs.readFileSync(path.join(root, "scripts", "llms-template.txt"), "utf8")
  .replaceAll("{{DATE}}", longDate)
  .replace("{{PRICES}}", priceLines.join("\n") || "  - see https://www.jawaiunfiltered.com/safaris")
  .replace("{{STAYS}}", stayText);
if (llms.includes("{{")) throw new Error("llms-template.txt has a {{word}} the build does not know");
fs.writeFileSync(path.join(dist, "llms.txt"), llms);

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'", nbsp: " " };
function pageText(html) {
  const start = html.indexOf("<h1");
  const end = html.lastIndexOf("<footer");
  return html.slice(Math.max(start, 0), end > start ? end : undefined)
    .replace(/<(script|style|svg|form|button|nav|select|iframe|video)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .replace(/<h([1-6])[^>]*>/g, (_m, n) => `\n\n${"#".repeat(Math.min(Number(n) + 1, 6))} `)
    .replace(/<li[^>]*>/g, "\n- ")
    .replace(/<\/t[dh]>\s*(?=<t[dh])/g, " | ")
    .replace(/<\/dt>/g, ": ")
    .replace(/<br\s*\/?>|<(p|div|section|tr|dl|ul|ol|table|header|figure|details|summary|article|blockquote|dt)\b[^>]*>|<\/(p|div|section|h[1-6]|tr|li|dd|summary)>/g, "\n")
    .replace(/([^\s(])(<\/[^>]+>(?:<[^>]+>)*)(?=[\p{L}\p{N}₹])/gu, "$1 ") // two labels side by side
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x27|#39|amp|lt|gt|quot|nbsp);/g, (_m, e) => ENTITIES[e])
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && l !== "-" && !/^#+$/.test(l)) // no empty bullets or headings
    .join("\n")
    .replace(/\n(#+ )/g, "\n\n$1");
}
const FULL_TEXT = ["/about", "/safaris", ...DETAIL_ROUTES, "/faq", "/legal", "/sightings", "/celebrate", "/contact", ...ROUTES.filter((u) => u.includes("/jawai-guide"))];
const full = [
  llms.split("\n## ")[0].trim(),
  ...FULL_TEXT.map((u) => `---\n\nPage: ${SITE}${u}\nLast changed: ${nextState[u].lastmod}\n\n${pageText(PAGE_HTML[u])}`),
].join("\n\n") + "\n";
fs.writeFileSync(path.join(dist, "llms-full.txt"), full);
console.log(`llms.txt and llms-full.txt (${Math.round(Buffer.byteLength(full) / 1024)} KB, ${FULL_TEXT.length} pages)`);

// Fingerprints of this build: published for the next build and the backend
// (see above), and kept next to this script with the list of changed pages.
fs.writeFileSync(path.join(root, ".page-state.next.json"), JSON.stringify(nextState));
fs.writeFileSync(path.join(dist, "page-state.json"), JSON.stringify({ built: new Date().toISOString(), pages: nextState }));
fs.writeFileSync(path.join(root, ".changed-pages.txt"), changedUrls.join("\n") + (changedUrls.length ? "\n" : ""));
console.log(`changed pages: ${changedUrls.length} of ${Object.keys(nextState).length}`);
