// Tells Bing (and the other IndexNow search engines) which pages changed.
//
// ChatGPT search and Copilot also find pages through Bing, so this helps there
// too. Google does not use IndexNow; it reads the sitemap.
//
// Every website build publishes /page-state.json: a fingerprint of each page's
// content (frontend/scripts/prerender.mjs). Every 5 minutes this reads the copy
// that is live and compares it with what was last sent. So a page is only sent
// after its new version is online, only when its content really changed, and
// again later if a send failed. Pages that were removed are sent once as well.
//
// No settings needed: it runs on Railway's production service. For tests:
// INDEXNOW_ENDPOINT and INDEXNOW_SITE. INDEXNOW=off switches it off.
const tg = require("./telegram");

const EVERY = 5 * 60 * 1000;
const WAIT_AFTER_ERROR = 60 * 60 * 1000;
const MAX_URLS = 10000; // the most IndexNow accepts in one request
const trimUrl = (v) => String(v || "").trim().replace(/\/+$/, "");

module.exports = function startIndexNow({ db }) {
  const testing = Boolean(process.env.INDEXNOW_ENDPOINT);
  const on = process.env.INDEXNOW !== "off" && (testing || process.env.RAILWAY_ENVIRONMENT_NAME === "production");
  if (!on) return { tick: async () => {} };

  const endpoint = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
  const site = trimUrl(process.env.INDEXNOW_SITE) || tg.SITE;
  const keyUrl = `${site}/indexnow-key.txt`;
  let table = null;
  let notBefore = 0;
  let failures = 0;
  let running = false;

  const get = (url) => fetch(url, { signal: AbortSignal.timeout(20000), headers: { "Cache-Control": "no-cache" } });

  // { "/safaris": "fingerprint", ... } of the live site; null before the first build that has it.
  async function livePages() {
    const res = await get(`${site}/page-state.json`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`page-state.json answered ${res.status}`);
    const { pages } = await res.json();
    const list = Object.entries(pages || {}).filter(([url, p]) => /^\/[^\s]{0,240}$/.test(url) && p && typeof p.fp === "string");
    if (!list.length || list.length > MAX_URLS) throw new Error(`page-state.json lists ${list.length} pages`);
    return new Map(list.map(([url, p]) => [url, p.fp.slice(0, 40)]));
  }

  async function send(paths) {
    const key = (await (await get(keyUrl)).text()).trim();
    if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error("indexnow-key.txt is missing on the website");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(site).host, key, keyLocation: keyUrl, urlList: paths.map((p) => `${site}${p}`) }),
      signal: AbortSignal.timeout(30000),
    });
    // 200: received. 202: received, key still being checked.
    if (res.status !== 200 && res.status !== 202) throw new Error(`IndexNow answered ${res.status}`);
  }

  async function check() {
    table = table || db.query(`CREATE TABLE IF NOT EXISTS indexnow_pages (
      url     VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin PRIMARY KEY,
      fp      VARCHAR(40) NOT NULL,
      sent_at DATETIME NOT NULL
    )`).catch((e) => { table = null; throw e; });
    await table;

    const live = await livePages();
    if (!live) return;
    const sent = new Map((await db.query("SELECT url, fp FROM indexnow_pages")).rows.map((r) => [r.url, r.fp]));
    const changed = [...live].filter(([url, fp]) => sent.get(url) !== fp).map(([url]) => url);
    const removed = [...sent.keys()].filter((url) => !live.has(url));
    const all = [...changed, ...removed].slice(0, MAX_URLS);
    if (!all.length) return;

    await send(all);
    for (const url of all) {
      if (live.has(url)) {
        await db.query(`INSERT INTO indexnow_pages (url, fp, sent_at) VALUES (?, ?, NOW())
          ON DUPLICATE KEY UPDATE fp = VALUES(fp), sent_at = NOW()`, [url, live.get(url)]);
      } else {
        await db.query("DELETE FROM indexnow_pages WHERE url = ?", [url]);
      }
    }

    console.log(`🔎 Bing told about ${all.length} page(s).`);
    const names = all.slice(0, 6).map((p) => `• ${tg.esc(p === "/" ? "Homepage" : p)}`);
    if (all.length > names.length) names.push(`…and ${all.length - names.length} more`);
    tg.alertInBackground(tg.lines(
      sent.size ? "✅ <b>Website update is live</b>" : "✅ <b>Automatic Bing updates are on</b>",
      `Bing was told about ${all.length} ${all.length === 1 ? "page" : "pages"}:`,
      ...names,
    ), "server");
  }

  async function tick() {
    if (running || Date.now() < notBefore) return;
    running = true;
    try {
      await check();
      failures = 0;
    } catch (err) {
      failures += 1;
      notBefore = Date.now() + (testing ? 0 : WAIT_AFTER_ERROR);
      console.error("❌ Bing update:", err.message);
      // One failure is usually a passing problem: it is tried again in an hour.
      if (failures === 3) {
        tg.alertInBackground(tg.lines("⚠️ <b>Bing could not be told about website changes</b>", tg.esc(err.message),
          "The website itself is fine. It keeps trying every hour."), "server");
      }
    } finally {
      running = false;
    }
  }

  if (!testing) {
    setTimeout(tick, 60 * 1000).unref();
    setInterval(tick, EVERY).unref();
  }
  return { tick };
};
