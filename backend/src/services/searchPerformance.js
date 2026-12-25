// Admin > Google Search: clicks, impressions, top searches and pages from
// Google Search Console (Search Analytics API), plus the sitemap status and
// a connection check. Read-only, with the same service account key as the
// index report (services/indexStatus.js):
//   GSC_CREDENTIALS_FILE=/etc/jawai/gsc-service-account.json
//   GSC_SITE_URL=sc-domain:jawaiunfiltered.com
// Google's numbers are 2-3 days behind, so the period ends 2 days ago.
// Results are cached for a few hours (Google allows plenty of calls, but
// the numbers only change once a day).
const express = require("express");
const index = require("./indexStatus");

const API = "https://searchconsole.googleapis.com/webmasters/v3";
const PERF_TTL = 3 * 3600 * 1000;
const SITEMAP_TTL = 3600 * 1000;
const STATUS_TTL = 10 * 60 * 1000;

const isoDay = (ms) => new Date(ms + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const DAY = 86400000;

// Plain-language versions of Google's errors.
function friendly(err, cfg) {
  const m = String(err.message || err);
  if (err.status === 403 || /permission/i.test(m)) {
    return `Google says this key has no access to ${cfg?.siteUrl || "the property"}. In Search Console > Settings > Users and permissions, add ${cfg?.key?.client_email || "the service account email"} as a user (Restricted is enough).`;
  }
  if (err.status === 404) return `Google does not know the property "${cfg?.siteUrl}". Check GSC_SITE_URL: it must match Search Console exactly (for a domain property: sc-domain:jawaiunfiltered.com).`;
  if (/has not been used|is disabled|SERVICE_DISABLED/i.test(m)) return "The Search Console API is switched off for this Google Cloud project. Open Google Cloud > APIs & Services > Library, search for \"Google Search Console API\" and click Enable.";
  if (/invalid_grant|sign-in failed/i.test(m)) return `Google refused the key (${m}). Make a new JSON key for the service account and put it on the server again.`;
  return m;
}

async function call(path, { method = "GET", body } = {}) {
  const cfg = index.config();
  if (!cfg) {
    const e = new Error("Not connected");
    e.notConfigured = true;
    throw e;
  }
  const token = await index.accessToken(cfg.key);
  const res = await fetch(`${API}/sites/${encodeURIComponent(cfg.siteUrl)}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(json.error?.message || `HTTP ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return json;
}

const query = (startDate, endDate, dimensions = [], rowLimit = 25) =>
  call("/searchAnalytics/query", { method: "POST", body: { startDate, endDate, dimensions, rowLimit, dataState: "all" } });

const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
const row = (r, keys = []) => {
  const out = { clicks: r.clicks || 0, impressions: r.impressions || 0, ctr: round((r.ctr || 0) * 100, 1), position: round(r.position || 0, 1) };
  keys.forEach((k, i) => { out[k] = r.keys?.[i]; });
  return out;
};
const totalsOf = (json) => (json.rows?.[0] ? row(json.rows[0]) : { clicks: 0, impressions: 0, ctr: 0, position: 0 });

async function performance(days) {
  const end = Date.now() - 2 * DAY;
  const range = { start: isoDay(end - (days - 1) * DAY), end: isoDay(end) };
  const prev = { start: isoDay(end - (2 * days - 1) * DAY), end: isoDay(end - days * DAY) };
  const [now, before, daily, queries, pages, devices, countries, prevQueries] = await Promise.all([
    query(range.start, range.end),
    query(prev.start, prev.end),
    query(range.start, range.end, ["date"], 500),
    query(range.start, range.end, ["query"], 50),
    query(range.start, range.end, ["page"], 50),
    query(range.start, range.end, ["device"], 5),
    query(range.start, range.end, ["country"], 8),
    query(prev.start, prev.end, ["query"], 250),
  ]);
  // How each top search moved against the period before.
  const before_ = new Map((prevQueries.rows || []).map((r) => [r.keys[0], r]));
  return {
    days,
    range,
    previousRange: prev,
    totals: totalsOf(now),
    previous: totalsOf(before),
    daily: (daily.rows || []).map((r) => row(r, ["date"])),
    queries: (queries.rows || []).map((r) => {
      const was = before_.get(r.keys[0]);
      return { ...row(r, ["query"]), prevClicks: was ? was.clicks : null, prevPosition: was ? round(was.position, 1) : null };
    }),
    pages: (pages.rows || []).map((r) => row(r, ["page"])),
    devices: (devices.rows || []).map((r) => row(r, ["device"])),
    countries: (countries.rows || []).map((r) => row(r, ["country"])),
    fetchedAt: new Date().toISOString(),
  };
}

module.exports = function searchPerformance({ requireAdmin }) {
  const router = express.Router();
  const cache = new Map(); // key -> { at, value }
  const cached = async (key, ttl, refresh, fn) => {
    const hit = cache.get(key);
    if (!refresh && hit && Date.now() - hit.at < ttl) return hit.value;
    const value = await fn();
    cache.set(key, { at: Date.now(), value });
    return value;
  };

  // Is Search Console connected, and does Google accept the key?
  async function status(refresh) {
    const cfg = index.config();
    const envSet = Boolean(String(process.env.GSC_CREDENTIALS_JSON || process.env.GSC_CREDENTIALS_FILE || "").trim() && String(process.env.GSC_SITE_URL || "").trim());
    const base = { envSet, keyOk: Boolean(cfg), siteUrl: cfg?.siteUrl || String(process.env.GSC_SITE_URL || ""), serviceEmail: cfg?.key?.client_email || null };
    if (!cfg) return { ...base, connected: false, error: envSet ? "The key in GSC_CREDENTIALS_JSON (or the file in GSC_CREDENTIALS_FILE) could not be read, or is not a service account key." : "" };
    try {
      const site = await cached("status", STATUS_TTL, refresh, () => call(""));
      return { ...base, connected: true, permission: site.permissionLevel || "" };
    } catch (err) {
      cache.delete("status");
      return { ...base, connected: false, error: friendly(err, cfg) };
    }
  }

  router.get("/admin/search/status", requireAdmin, async (req, res) => {
    res.json(await status(req.query.refresh === "1"));
  });

  router.get("/admin/search/performance", requireAdmin, async (req, res) => {
    const days = [7, 28, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 28;
    try {
      res.json(await cached(`perf:${days}`, PERF_TTL, req.query.refresh === "1", () => performance(days)));
    } catch (err) {
      if (err.notConfigured) return res.status(409).json({ error: "Google Search Console is not connected yet.", notConfigured: true });
      res.status(502).json({ error: friendly(err, index.config()) });
    }
  });

  router.get("/admin/search/sitemaps", requireAdmin, async (req, res) => {
    try {
      const json = await cached("sitemaps", SITEMAP_TTL, req.query.refresh === "1", () => call("/sitemaps"));
      res.json({
        sitemaps: (json.sitemap || []).map((s) => ({
          path: s.path, lastSubmitted: s.lastSubmitted || null, lastDownloaded: s.lastDownloaded || null,
          pending: Boolean(s.isPending), errors: Number(s.errors || 0), warnings: Number(s.warnings || 0),
          submitted: (s.contents || []).reduce((n, c) => n + Number(c.submitted || 0), 0),
        })),
      });
    } catch (err) {
      if (err.notConfigured) return res.status(409).json({ error: "Google Search Console is not connected yet.", notConfigured: true });
      res.status(502).json({ error: friendly(err, index.config()) });
    }
  });

  // For the dashboard: 28-day totals if already fetched or cheap to fetch.
  async function summary() {
    if (!index.config()) return { connected: false };
    try {
      const p = await cached("perf:28", PERF_TTL, false, () => performance(28));
      return { connected: true, totals: p.totals, previous: p.previous, range: p.range };
    } catch (err) {
      return { connected: false, error: friendly(err, index.config()) };
    }
  }

  return { router, summary };
};
