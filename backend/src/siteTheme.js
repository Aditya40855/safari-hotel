// Admin > Home theme: festive / occasion looks for the home page
// (Christmas, New Year, Diwali, Holi, every Sunday, ...).
//
// Each theme is a row: which occasion (preset: decides colours, icon and
// the light effect, drawn by the frontend), the visible text (top ribbon,
// headline, message, button) and when it shows:
//   schedule 'dates'  between starts_on and ends_on (India dates, inclusive)
//   schedule 'weekly' every week on one weekday (0 = Sunday ... 6 = Saturday)
//   schedule 'manual' only while switched on with "Show now"
// "Show now" (pinned) wins over every schedule; at most one theme is pinned.
// Otherwise a dated theme wins over a weekly one, and of two dated themes
// the one that started last.
//
// GET /api/site/theme is public: the home page reads it, the site build
// bakes it into the pre-rendered home page, and rebuild-site.sh watches it,
// so a change (or a date starting) is on the live site within ~5 minutes.
const express = require("express");

const PRESETS = ["christmas", "newyear", "diwali", "holi", "sankranti", "weekend", "monsoon", "holiday", "custom"];
const SCHEDULES = ["dates", "weekly", "manual"];

const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);

// The button may go to a page of this site ("/safaris") or a full https link.
function cleanLink(v) {
  const s = clean(v, 200);
  if (!s) return "";
  if (/^\/(?!\/)[\w\-./?=&#%]*$/.test(s)) return s;
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return null;
}

// India date and weekday now (the server runs in UTC).
function istToday() {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000);
  return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay() };
}

const COLUMNS = `id, preset, name, ribbon, headline, message, cta_label, cta_url, schedule,
  DATE_FORMAT(starts_on, '%Y-%m-%d') AS starts_on, DATE_FORMAT(ends_on, '%Y-%m-%d') AS ends_on,
  weekday, effects, pinned, updated_at`;

const shape = (r) => ({
  id: r.id, preset: r.preset, name: r.name, ribbon: r.ribbon, headline: r.headline, message: r.message,
  cta_label: r.cta_label, cta_url: r.cta_url, schedule: r.schedule, starts_on: r.starts_on, ends_on: r.ends_on,
  weekday: r.weekday === null ? null : Number(r.weekday), effects: Boolean(r.effects), pinned: Boolean(r.pinned), updated_at: r.updated_at,
});

// Only what the website needs (no internal name or schedule).
const publicTheme = (t) => (t ? {
  id: t.id, preset: t.preset, ribbon: t.ribbon, headline: t.headline, message: t.message,
  cta_label: t.cta_label, cta_url: t.cta_url, effects: t.effects,
} : null);

// Which theme (if any) shows today, and why.
function pickLive(themes, today = istToday()) {
  const pinned = themes.find((t) => t.pinned);
  if (pinned) return { theme: pinned, reason: "pinned" };
  const dated = themes
    .filter((t) => t.schedule === "dates" && t.starts_on && t.ends_on && t.starts_on <= today.date && today.date <= t.ends_on)
    .sort((a, b) => (a.starts_on < b.starts_on ? 1 : a.starts_on > b.starts_on ? -1 : b.id - a.id));
  if (dated.length) return { theme: dated[0], reason: "dates" };
  const weekly = themes.filter((t) => t.schedule === "weekly" && t.weekday === today.weekday).sort((a, b) => b.id - a.id);
  if (weekly.length) return { theme: weekly[0], reason: "weekly" };
  return { theme: null, reason: "none" };
}

function readTheme(body) {
  const preset = PRESETS.includes(body.preset) ? body.preset : "custom";
  const schedule = SCHEDULES.includes(body.schedule) ? body.schedule : "dates";
  const weekday = Number.isInteger(Number(body.weekday)) && Number(body.weekday) >= 0 && Number(body.weekday) <= 6 ? Number(body.weekday) : null;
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
    weekday: schedule === "weekly" ? weekday : null,
    effects: body.effects === false ? 0 : 1,
  };
  if (!t.headline) return { problem: "Write a headline." };
  if (!t.name) t.name = t.headline.slice(0, 80);
  if (t.cta_url === null) return { problem: "The button link must be a page of this site (starting with /) or a full https:// link." };
  if (t.cta_url && !t.cta_label) return { problem: "Write the button text, or clear the button link." };
  if (t.cta_label && !t.cta_url) t.cta_url = "/price-calculator";
  if (schedule === "dates") {
    if (!t.starts_on || !t.ends_on) return { problem: "Pick the first and last day." };
    if (t.ends_on < t.starts_on) return { problem: "The last day is before the first day." };
  }
  if (schedule === "weekly" && t.weekday === null) return { problem: "Pick the day of the week." };
  return { theme: t };
}

module.exports = function siteTheme({ db, requireAdmin }) {
  const router = express.Router();

  const ready = db.query(`
    CREATE TABLE IF NOT EXISTS home_themes (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      preset     VARCHAR(20) NOT NULL DEFAULT 'custom',
      name       VARCHAR(80) NOT NULL,
      ribbon     VARCHAR(90) NOT NULL DEFAULT '',
      headline   VARCHAR(90) NOT NULL,
      message    VARCHAR(400) NOT NULL DEFAULT '',
      cta_label  VARCHAR(40) NOT NULL DEFAULT '',
      cta_url    VARCHAR(200) NOT NULL DEFAULT '',
      schedule   VARCHAR(10) NOT NULL DEFAULT 'dates',
      starts_on  DATE NULL,
      ends_on    DATE NULL,
      weekday    TINYINT NULL,
      effects    TINYINT(1) NOT NULL DEFAULT 1,
      pinned     TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`).catch((e) => console.error("❌ home_themes table:", e.message));

  async function allThemes() {
    await ready;
    return (await db.query(`SELECT ${COLUMNS} FROM home_themes ORDER BY id DESC`)).rows.map(shape);
  }

  // Public: the theme showing on the home page today (or null).
  router.get("/site/theme", async (req, res) => {
    try {
      const { theme } = pickLive(await allThemes());
      res.set("Cache-Control", "public, max-age=60");
      res.json({ theme: publicTheme(theme) });
    } catch (err) {
      console.error("theme:", err.message);
      res.json({ theme: null });
    }
  });

  router.get("/admin/themes", requireAdmin, async (req, res) => {
    try {
      const themes = await allThemes();
      const today = istToday();
      const live = pickLive(themes, today);
      res.json({ today: today.date, weekday: today.weekday, liveId: live.theme?.id || null, liveReason: live.reason, themes });
    } catch (err) {
      res.status(500).json({ error: "Could not load the themes" });
    }
  });

  router.post("/admin/themes", requireAdmin, async (req, res) => {
    const { theme: t, problem } = readTheme(req.body || {});
    if (problem) return res.status(400).json({ error: problem });
    try {
      await ready;
      const r = await db.query(
        `INSERT INTO home_themes (preset, name, ribbon, headline, message, cta_label, cta_url, schedule, starts_on, ends_on, weekday, effects)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.preset, t.name, t.ribbon, t.headline, t.message, t.cta_label, t.cta_url, t.schedule, t.starts_on, t.ends_on, t.weekday, t.effects]);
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
           schedule = ?, starts_on = ?, ends_on = ?, weekday = ?, effects = ? WHERE id = ?`,
        [t.preset, t.name, t.ribbon, t.headline, t.message, t.cta_label, t.cta_url, t.schedule, t.starts_on, t.ends_on, t.weekday, t.effects, req.params.id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Theme not found" });
      res.json({ ok: true });
    } catch (err) {
      console.error("theme save:", err.message);
      res.status(500).json({ error: "Could not save the theme" });
    }
  });

  // { pinned: true } shows this theme now, whatever the dates; false stops that.
  router.post("/admin/themes/:id/pin", requireAdmin, async (req, res) => {
    try {
      await ready;
      const found = (await db.query("SELECT id FROM home_themes WHERE id = ?", [req.params.id])).rows[0];
      if (!found) return res.status(404).json({ error: "Theme not found" });
      await db.query("UPDATE home_themes SET pinned = 0 WHERE pinned = 1");
      if (req.body?.pinned) await db.query("UPDATE home_themes SET pinned = 1 WHERE id = ?", [req.params.id]);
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

  return { router, liveTheme: async () => pickLive(await allThemes()) };
};

module.exports.pickLive = pickLive;
