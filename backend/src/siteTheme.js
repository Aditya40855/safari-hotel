// Admin > Themes: festival and style looks for the website (Christmas,
// Diwali, Sketchbook, Manga action, Kids' crayon, Night safari, ...), each
// on the pages you choose.
//
// A theme is a row: its look (preset: colours, sketches, garland and light
// effect, all drawn by the frontend: frontend/src/themes/), the visible text
// (top strip; headline, message and button of the home page card), which
// pages it decorates, how much decoration, and when it shows:
//   schedule 'always'  every day while it is switched on
//   schedule 'dates'   between starts_on and ends_on (India dates, inclusive)
//   schedule 'weekly'  on chosen weekdays (0 = Sunday ... 6 = Saturday)
// Several themes can be live at once on different pages. For each page the
// winner is: "Show now" (pinned) > dated > weekly > every day; then a theme
// that names the page beats one set to "All pages"; then the newest.
//
// GET /api/site/themes is public: { pages: { home: 3, guide: 5 }, themes: { 3: {...} } }.
// The site build bakes each page's theme into its HTML and rebuild-site.sh
// watches this endpoint, so a change (or a date starting) is live within
// about 5 minutes. GET /api/site/theme (home only) stays for older builds.
const express = require("express");

// Page groups (keep in step with frontend/src/themes/core.js PAGE_GROUPS).
const GROUPS = ["home", "safaris", "stays", "guide", "gallery", "sightings", "celebrate", "planner", "faq", "about", "contact", "other"];
const SCHEDULES = ["always", "dates", "weekly"];
const DECOR = ["full", "light", "strip"];
const LEVEL = { pinned: 4, dates: 3, weekly: 2, always: 1 };

const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
const flag = (v, dflt) => (v === undefined || v === null ? dflt : v === true || v === 1 || v === "1" || v === "true");

// The button may go to a page of this site ("/safaris") or a full https link.
function cleanLink(v) {
  const s = clean(v, 200);
  if (!s) return "";
  if (/^\/(?!\/)[\w\-./?=&#%]*$/.test(s)) return s;
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return null;
}

function cleanPages(v) {
  const list = Array.isArray(v) ? v : String(v || "").split(",");
  const set = new Set(list.map((p) => String(p).trim()).filter((p) => p === "*" || GROUPS.includes(p)));
  return set.has("*") ? ["*"] : GROUPS.filter((g) => set.has(g));
}

function cleanWeekdays(v) {
  const list = Array.isArray(v) ? v : String(v ?? "").split(",");
  return [...new Set(list.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
}

// India date and weekday, today or a few days ahead (the server runs in UTC).
function istDay(offset = 0) {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000 + offset * 86400000);
  return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay() };
}

const COLUMNS = `id, preset, name, ribbon, headline, message, cta_label, cta_url, schedule,
  DATE_FORMAT(starts_on, '%Y-%m-%d') AS starts_on, DATE_FORMAT(ends_on, '%Y-%m-%d') AS ends_on,
  weekdays, pages, effects, decor, recolor, show_card, active, pinned, pinned_at, updated_at`;

const shape = (r) => ({
  id: r.id, preset: r.preset, name: r.name, ribbon: r.ribbon, headline: r.headline, message: r.message,
  cta_label: r.cta_label, cta_url: r.cta_url, schedule: r.schedule, starts_on: r.starts_on, ends_on: r.ends_on,
  weekdays: cleanWeekdays(r.weekdays), pages: cleanPages(r.pages), effects: Boolean(r.effects), decor: DECOR.includes(r.decor) ? r.decor : "full",
  recolor: Boolean(r.recolor), show_card: Boolean(r.show_card), active: Boolean(r.active), pinned: Boolean(r.pinned),
  pinned_at: r.pinned_at, updated_at: r.updated_at,
});

// Only what the website needs (no internal name or schedule).
const publicTheme = (t) => ({
  id: t.id, preset: t.preset, ribbon: t.ribbon, headline: t.headline, message: t.message, cta_label: t.cta_label,
  cta_url: t.cta_url, effects: t.effects, decor: t.decor, recolor: t.recolor, show_card: t.show_card,
});

// How strongly a theme claims a day (0: not that day).
function level(t, day) {
  if (!t.active && !t.pinned) return 0;
  if (t.pinned) return LEVEL.pinned;
  if (t.schedule === "dates") return t.starts_on && t.ends_on && t.starts_on <= day.date && day.date <= t.ends_on ? LEVEL.dates : 0;
  if (t.schedule === "weekly") return t.weekdays.includes(day.weekday) ? LEVEL.weekly : 0;
  return t.schedule === "always" ? LEVEL.always : 0;
}
// Newest wins a tie: the last "Show now", the latest start, the newest theme.
const recency = (t) => `${t.pinned_at ? new Date(t.pinned_at).toISOString() : ""}|${t.starts_on || ""}|${String(t.id).padStart(9, "0")}`;

// { home: theme, guide: theme, ... } for one day.
function resolve(themes, day) {
  const out = {};
  for (const g of GROUPS) {
    let best = null;
    let bestKey = "";
    for (const t of themes) {
      const named = t.pages.includes(g);
      if (!named && !t.pages.includes("*")) continue;
      const lv = level(t, day);
      if (!lv) continue;
      const key = `${lv}|${named ? 1 : 0}|${recency(t)}`;
      if (!best || key > bestKey) { best = t; bestKey = key; }
    }
    if (best) out[g] = best;
  }
  return out;
}

function readTheme(body) {
  let schedule = body.schedule;
  let active = flag(body.active, true);
  if (schedule === "manual") { schedule = "always"; active = false; } // older admin screens
  if (!SCHEDULES.includes(schedule)) schedule = "always";
  const preset = /^[a-z][a-z0-9-]{1,23}$/.test(String(body.preset || "")) ? body.preset : "custom";
  let weekdays = cleanWeekdays(body.weekdays ?? body.weekday);
  const t = {
    preset,
    name: clean(body.name, 80),
    ribbon: clean(body.ribbon, 90),
    headline: clean(body.headline, 90),
    message: clean(body.message, 400),
    cta_label: clean(body.cta_label, 40),
    cta_url: cleanLink(body.cta_url),
    schedule,
    starts_on: schedule === "dates" ? ymd(body.starts_on) : null,
    ends_on: schedule === "dates" ? ymd(body.ends_on) : null,
    weekdays: schedule === "weekly" ? weekdays.join(",") : null,
    pages: cleanPages(body.pages ?? "home").join(","),
    effects: flag(body.effects, true) ? 1 : 0,
    decor: DECOR.includes(body.decor) ? body.decor : "full",
    recolor: flag(body.recolor, true) ? 1 : 0,
    show_card: flag(body.show_card, true) ? 1 : 0,
    active: active ? 1 : 0,
  };
  if (!t.name) t.name = (t.headline || t.ribbon || preset).slice(0, 80);
  if (!t.pages) return { problem: "Pick at least one page to decorate." };
  if (t.cta_url === null) return { problem: "The button link must be a page of this site (starting with /) or a full https:// link." };
  if (t.cta_url && !t.cta_label) return { problem: "Write the button text, or clear the button link." };
  if (t.cta_label && !t.cta_url) t.cta_url = "/price-calculator";
  if (t.show_card && t.pages.split(",").some((p) => p === "home" || p === "*") && !t.headline) {
    return { problem: "Write a headline for the home page card, or switch the card off." };
  }
  if (schedule === "dates") {
    if (!t.starts_on || !t.ends_on) return { problem: "Pick the first and last day." };
    if (t.ends_on < t.starts_on) return { problem: "The last day is before the first day." };
  }
  if (schedule === "weekly" && !weekdays.length) return { problem: "Pick at least one day of the week." };
  return { theme: t };
}

module.exports = function siteTheme({ db, requireAdmin }) {
  const router = express.Router();

  // Table, plus the columns added since the first version (home page only).
  async function migrate() {
    await db.query(`
      CREATE TABLE IF NOT EXISTS home_themes (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        preset     VARCHAR(24) NOT NULL DEFAULT 'custom',
        name       VARCHAR(80) NOT NULL,
        ribbon     VARCHAR(90) NOT NULL DEFAULT '',
        headline   VARCHAR(90) NOT NULL DEFAULT '',
        message    VARCHAR(400) NOT NULL DEFAULT '',
        cta_label  VARCHAR(40) NOT NULL DEFAULT '',
        cta_url    VARCHAR(200) NOT NULL DEFAULT '',
        schedule   VARCHAR(10) NOT NULL DEFAULT 'always',
        starts_on  DATE NULL,
        ends_on    DATE NULL,
        weekday    TINYINT NULL,
        effects    TINYINT(1) NOT NULL DEFAULT 1,
        pinned     TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    const have = new Set((await db.query(
      "SELECT COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'home_themes'",
    )).rows.map((r) => r.c));
    const add = [
      ["pages", "VARCHAR(300) NOT NULL DEFAULT 'home'"],
      ["weekdays", "VARCHAR(20) NULL"],
      ["decor", "VARCHAR(8) NOT NULL DEFAULT 'full'"],
      ["recolor", "TINYINT(1) NOT NULL DEFAULT 1"],
      ["show_card", "TINYINT(1) NOT NULL DEFAULT 1"],
      ["active", "TINYINT(1) NOT NULL DEFAULT 1"],
      ["pinned_at", "DATETIME NULL"],
    ].filter(([c]) => !have.has(c));
    for (const [c, def] of add) await db.query(`ALTER TABLE home_themes ADD COLUMN ${c} ${def}`);
    if (add.some(([c]) => c === "weekdays")) {
      // first version: one weekday, and 'manual' = only while pinned
      await db.query("UPDATE home_themes SET weekdays = CAST(weekday AS CHAR) WHERE schedule = 'weekly' AND weekday IS NOT NULL");
      await db.query("UPDATE home_themes SET schedule = 'always', active = pinned WHERE schedule = 'manual'");
      await db.query("UPDATE home_themes SET pinned_at = updated_at WHERE pinned = 1");
      await db.query("ALTER TABLE home_themes MODIFY preset VARCHAR(24) NOT NULL DEFAULT 'custom'");
    }
  }
  const ready = migrate().catch((e) => console.error("❌ home_themes table:", e.message));

  async function allThemes() {
    await ready;
    return (await db.query(`SELECT ${COLUMNS} FROM home_themes ORDER BY id DESC`)).rows.map(shape);
  }

  // Public: the theme on each page today.
  router.get("/site/themes", async (req, res) => {
    try {
      const today = istDay();
      const live = resolve(await allThemes(), today);
      const pages = {};
      const themes = {};
      for (const [g, t] of Object.entries(live)) {
        pages[g] = t.id;
        themes[t.id] = publicTheme(t);
      }
      res.set("Cache-Control", "public, max-age=60");
      res.json({ date: today.date, pages, themes });
    } catch (err) {
      console.error("themes:", err.message);
      res.json({ date: istDay().date, pages: {}, themes: {} });
    }
  });

  // Older builds: the home page theme only.
  router.get("/site/theme", async (req, res) => {
    try {
      const t = resolve(await allThemes(), istDay()).home;
      res.set("Cache-Control", "public, max-age=60");
      res.json({ theme: t ? publicTheme(t) : null });
    } catch (err) {
      res.json({ theme: null });
    }
  });

  router.get("/admin/themes", requireAdmin, async (req, res) => {
    try {
      const themes = await allThemes();
      const ids = (m) => Object.fromEntries(Object.entries(m).map(([g, t]) => [g, t.id]));
      const plan = Array.from({ length: 7 }, (_, i) => {
        const day = istDay(i);
        return { ...day, pages: ids(resolve(themes, day)) };
      });
      res.json({ today: plan[0].date, weekday: plan[0].weekday, groups: GROUPS, live: plan[0].pages, plan, themes });
    } catch (err) {
      res.status(500).json({ error: "Could not load the themes" });
    }
  });

  const VALUES = (t) => [t.preset, t.name, t.ribbon, t.headline, t.message, t.cta_label, t.cta_url, t.schedule, t.starts_on, t.ends_on,
    t.weekdays, t.pages, t.effects, t.decor, t.recolor, t.show_card, t.active];

  router.post("/admin/themes", requireAdmin, async (req, res) => {
    const { theme: t, problem } = readTheme(req.body || {});
    if (problem) return res.status(400).json({ error: problem });
    try {
      await ready;
      const r = await db.query(
        `INSERT INTO home_themes (preset, name, ribbon, headline, message, cta_label, cta_url, schedule, starts_on, ends_on,
           weekdays, pages, effects, decor, recolor, show_card, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, VALUES(t));
      res.status(201).json({ id: r.rows.insertId });
    } catch (err) {
      console.error("theme save:", err.message);
      res.status(500).json({ error: "Could not save the theme" });
    }
  });

  router.put("/admin/themes/:id", requireAdmin, async (req, res) => {
    const { theme: t, problem } = readTheme(req.body || {});
    if (problem) return res.status(400).json({ error: problem });
    try {
      await ready;
      const r = await db.query(
        `UPDATE home_themes SET preset = ?, name = ?, ribbon = ?, headline = ?, message = ?, cta_label = ?, cta_url = ?,
           schedule = ?, starts_on = ?, ends_on = ?, weekdays = ?, pages = ?, effects = ?, decor = ?, recolor = ?, show_card = ?, active = ?
         WHERE id = ?`, [...VALUES(t), req.params.id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Theme not found" });
      res.json({ ok: true });
    } catch (err) {
      console.error("theme save:", err.message);
      res.status(500).json({ error: "Could not save the theme" });
    }
  });

  // { pinned: true } shows this theme now on its pages, whatever the schedule.
  router.post("/admin/themes/:id/pin", requireAdmin, async (req, res) => {
    try {
      await ready;
      const on = Boolean(req.body?.pinned);
      const r = await db.query(
        on ? "UPDATE home_themes SET pinned = 1, pinned_at = NOW(), active = 1 WHERE id = ?" : "UPDATE home_themes SET pinned = 0, pinned_at = NULL WHERE id = ?",
        [req.params.id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Theme not found" });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: "Could not change the theme" });
    }
  });

  // { active: false } switches a theme off (it keeps its settings).
  router.post("/admin/themes/:id/active", requireAdmin, async (req, res) => {
    try {
      await ready;
      const on = Boolean(req.body?.active);
      const r = await db.query(
        on ? "UPDATE home_themes SET active = 1 WHERE id = ?" : "UPDATE home_themes SET active = 0, pinned = 0, pinned_at = NULL WHERE id = ?",
        [req.params.id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Theme not found" });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: "Could not change the theme" });
    }
  });

  router.delete("/admin/themes/:id", requireAdmin, async (req, res) => {
    try {
      await ready;
      await db.query("DELETE FROM home_themes WHERE id = ?", [req.params.id]);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: "Could not delete the theme" });
    }
  });

  // For the admin dashboard: which pages are decorated today, and with what.
  async function liveSummary() {
    const live = resolve(await allThemes(), istDay());
    const byTheme = new Map();
    for (const [g, t] of Object.entries(live)) {
      if (!byTheme.has(t.id)) byTheme.set(t.id, { id: t.id, name: t.name, preset: t.preset, pinned: t.pinned, pages: [] });
      byTheme.get(t.id).pages.push(g);
    }
    return { pagesThemed: Object.keys(live).length, totalPages: GROUPS.length, themes: [...byTheme.values()] };
  }

  return { router, liveSummary };
};

module.exports.resolve = resolve;
module.exports.GROUPS = GROUPS;
