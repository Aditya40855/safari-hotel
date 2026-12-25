// Rebuilds the website on Cloudflare Pages when its content changed in Admin.
//
// Google reads pages that are built ahead of time with the safaris, stays,
// sightings, reviews, gallery and themes baked in. Every 2 minutes this compares
// that content with what the last build used. When it differs, and has stopped
// changing (so ten quick edits make one build), it calls the deploy hook.
// The month is part of the comparison: pages have "this month" text, so each
// new month also rebuilds.
//
// Setting: CLOUDFLARE_DEPLOY_HOOK (Pages project > Settings > Build). Without it
// nothing runs. Anyone with that link can start builds, so it is never logged.
const crypto = require("crypto");
const tg = require("./telegram");

const LISTS = ["safaris", "hotels", "sightings", "reviews", "gallery"];
const EVERY = 2 * 60 * 1000;
const MAX_PER_DAY = 15; // the free plan allows 500 builds a month

module.exports = function startSiteRebuild({ db, port, istDate }) {
  const hook = String(process.env.CLOUDFLARE_DEPLOY_HOOK || "").trim();
  if (!/^https:\/\//.test(hook)) return { tick: async () => {} };

  let waiting = "";
  let builds = { day: "", n: 0 };
  let lastAlert = 0;

  // Asks our own public API, so this sees exactly what the build will see.
  async function read(path) {
    const res = await fetch(`http://127.0.0.1:${port}/api/${path}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`/api/${path} answered ${res.status}`);
    return res.json();
  }
  async function fingerprint() {
    const lists = await Promise.all(LISTS.map(read));
    const { pages, themes } = await read("site/themes"); // without its date, which changes daily
    return crypto.createHash("sha1").update(JSON.stringify([istDate(0).slice(0, 7), pages, themes, lists])).digest("hex");
  }

  async function tick() {
    const now = await fingerprint();
    const saved = (await db.query("SELECT last_key FROM scheduled_runs WHERE job = 'site_rebuild'")).rows[0];
    if (saved?.last_key === now) { waiting = ""; return; }
    if (waiting !== now) { waiting = now; return; } // still being edited: look again next time

    const day = istDate(0);
    if (builds.day !== day) builds = { day, n: 0 };
    if (builds.n >= MAX_PER_DAY) return; // tomorrow's first build picks it up
    try {
      const res = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`Cloudflare answered ${res.status}`);
    } catch (err) {
      console.error("❌ Website rebuild could not be started:", err.message);
      if (Date.now() - lastAlert > 6 * 3600 * 1000) {
        lastAlert = Date.now();
        tg.alertInBackground(tg.lines("⚠️ <b>Website rebuild could not be started</b>", tg.esc(err.message),
          "The website still shows the old content. Check CLOUDFLARE_DEPLOY_HOOK."), "server");
      }
      return;
    }
    builds.n += 1;
    waiting = "";
    await db.query(`INSERT INTO scheduled_runs (job, last_key, ran_at) VALUES ('site_rebuild', ?, NOW())
      ON DUPLICATE KEY UPDATE last_key = VALUES(last_key), ran_at = NOW()`, [now]);
    console.log("🔄 Content changed: website rebuild started.");
    tg.alertInBackground("🔄 <b>Website update started</b>\nThe new content is live in a few minutes.", "server");
  }

  setInterval(() => tick().catch((e) => console.error("❌ Website rebuild check:", e.message)), EVERY);
  return { tick };
};
