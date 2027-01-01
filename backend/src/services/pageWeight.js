// Warns on the server Telegram bot when a page gets too heavy for phones.
//
// Once a day this opens the live website's photo pages the way a phone does and
// adds up what loads before anyone scrolls or presses play: the page, its code
// and its pictures. A message is sent only when something is over the limits,
// and again only when the list of problems changes.
//
// No settings needed: it runs on Railway's production service. For tests:
// PAGE_WEIGHT_SITE. PAGE_WEIGHT=off switches it off.
const zlib = require("zlib");
const tg = require("./telegram");

const EVERY = 30 * 60 * 1000;
const AFTER_HOUR = 11; // India time
const PAGE_LIMIT = 2 * 1024 * 1024;
const PICTURE_LIMIT = 400 * 1024;
const PAGES = ["/", "/safaris", "/hotels", "/sightings", "/gallery", "/gallery/videos"];
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
const kb = (n) => `${Math.round(n / 1024)} KB`;
const unescape = (s) => s.replace(/&amp;/g, "&");
const attr = (tag, name) => unescape((new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag) || [])[1] || "");

module.exports = function startPageWeight({ db, istDate, istHour }) {
  const testing = Boolean(process.env.PAGE_WEIGHT_SITE);
  const on = process.env.PAGE_WEIGHT !== "off" && (testing || process.env.RAILWAY_ENVIRONMENT_NAME === "production");
  const site = String(process.env.PAGE_WEIGHT_SITE || tg.SITE).replace(/\/+$/, "");
  const sizes = new Map(); // address -> bytes, for one check

  // A short network problem must not cost the day's check: one more try after 5 seconds.
  async function get(url, method = "GET") {
    const ask = () => fetch(url, { method, signal: AbortSignal.timeout(20000) });
    try {
      return await ask();
    } catch {
      await new Promise((done) => setTimeout(done, 5000));
      return ask();
    }
  }
  async function text(url) {
    const res = await get(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res.text();
  }
  const zipped = (s) => zlib.gzipSync(s).length; // what travels over the network
  async function pictureSize(url) {
    if (!sizes.has(url)) {
      const res = await get(url, "HEAD");
      sizes.set(url, res.ok ? Number(res.headers.get("content-length")) || 0 : 0);
    }
    return sizes.get(url);
  }
  async function codeSize(url) {
    if (!sizes.has(url)) sizes.set(url, zipped(await text(url)));
    return sizes.get(url);
  }

  async function weigh(path) {
    const html = await text(`${site}${path}`);
    const full = (src) => new URL(src, `${site}/`).href;
    const pictures = new Set();
    for (const [tag] of html.matchAll(/<img\s[^>]*>/gi)) {
      const src = attr(tag, "src");
      if (src && !src.startsWith("data:")) pictures.add(full(src));
    }
    let videoLoads = false;
    for (const [tag] of html.matchAll(/<video\s[^>]*>/gi)) {
      if (attr(tag, "poster")) pictures.add(full(attr(tag, "poster")));
      if (attr(tag, "preload") !== "none") videoLoads = true;
    }
    const code = new Set([...html.matchAll(/["'](\/assets\/[^"']+\.(?:js|css))["']/g)].map((m) => full(m[1])));
    const files = [];
    for (const url of pictures) files.push({ url, size: await pictureSize(url) });
    let total = zipped(html) + files.reduce((n, f) => n + f.size, 0);
    for (const url of code) total += await codeSize(url);
    return { path, total, videoLoads, files: files.sort((a, b) => b.size - a.size) };
  }

  // The newest photo page and video page too: every upload makes one.
  async function pagesToCheck() {
    const { pages } = JSON.parse(await text(`${site}/page-state.json`));
    const newest = (start) => Object.keys(pages || {}).filter((p) => p.startsWith(start))
      .sort((a, b) => parseInt(b.slice(start.length), 10) - parseInt(a.slice(start.length), 10)).slice(0, 1);
    return [...PAGES.filter((p) => !pages || pages[p]), ...newest("/gallery/photo/"), ...newest("/gallery/video/")];
  }

  async function check() {
    sizes.clear();
    const problems = [];
    const report = [];
    for (const path of await pagesToCheck()) {
      const w = await weigh(path);
      report.push(w);
      const big = w.files.filter((f) => f.size > PICTURE_LIMIT);
      if (w.total > PAGE_LIMIT) problems.push(`• ${path}: ${mb(w.total)} (limit ${mb(PAGE_LIMIT)})`);
      if (w.videoLoads) problems.push(`• ${path}: a video loads before anyone presses play`);
      for (const f of big.slice(0, 3)) problems.push(`• ${path}: one picture is ${kb(f.size)}: ${decodeURIComponent(f.url.split("/").pop())}`);
    }
    return { problems, report };
  }

  // true the first time this value is seen for this job
  async function isNew(job, value) {
    await db.query("INSERT IGNORE INTO scheduled_runs (job, last_key, ran_at) VALUES (?, '', NOW())", [job]);
    const r = await db.query("UPDATE scheduled_runs SET last_key = ?, ran_at = NOW() WHERE job = ? AND last_key <> ?", [value, job, value]);
    return r.rows.affectedRows === 1;
  }

  async function tick() {
    if (!testing && istHour() < AFTER_HOUR) return null;
    if (!testing && !(await isNew("page_weight", istDate(0)))) return null;
    const { problems, report } = await check();
    const heaviest = report.reduce((a, b) => (b.total > a.total ? b : a));
    console.log(`⚖️ Page sizes: ${report.length} checked, heaviest ${heaviest.path} ${mb(heaviest.total)}, ${problems.length} problem(s).`);
    // scheduled_runs holds a short key, so the list of problems is stored as its checksum.
    const key = problems.length ? String(zlib.crc32 ? zlib.crc32(problems.join("\n").replace(/[\d.]+ [KM]B/g, "")) : problems.length) : "ok";
    if (await isNew("page_weight_alert", key) && problems.length) {
      tg.alertInBackground(tg.lines("⚖️ <b>Some website pages are getting heavy</b>", "They may open slowly on phones.", "",
        problems.slice(0, 10).map(tg.esc), "", "Ask Claude to look at these pages."), "server");
    }
    return { problems, report };
  }

  if (on && !testing) {
    setInterval(() => tick().catch((e) => console.error("❌ Page size check:", e.message)), EVERY).unref();
  }
  return { tick, check };
};
