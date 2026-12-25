// Google index report: is each page of the sitemap in Google?
//
// Once a day (08:00 India time) every URL in sitemap.xml is checked with the
// Search Console URL Inspection API (read-only; 2,000 checks a day are free).
// Results are kept in the index_status table, shown in Admin > Indexing, and
// the server Telegram bot gets a message when something changed (plus a full
// summary every Monday).
//
// This only READS the status. Google has no API to request indexing for normal
// pages (the Indexing API is for job posts and live videos only), so the admin
// page links each page to Search Console, where "Request indexing" is one click.
//
// Settings in /etc/jawai/backend.env (never in git):
//   GSC_CREDENTIALS_JSON={...}                                  service account key, its whole text (Railway)
//   GSC_CREDENTIALS_FILE=/etc/jawai/gsc-service-account.json   or a file with it
//   GSC_SITE_URL=sc-domain:jawaiunfiltered.com                  property, exactly as in Search Console
//   INDEX_CHECK_HOUR=8                                          optional, India time
// Without them nothing runs, and the admin page shows the setup steps.

const fs = require('fs');
const crypto = require('crypto');
const tg = require('./telegram');

const SITE = tg.SITE;
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

function config() {
  const file = String(process.env.GSC_CREDENTIALS_FILE || '').trim();
  const siteUrl = String(process.env.GSC_SITE_URL || '').trim();
  const json = String(process.env.GSC_CREDENTIALS_JSON || '').trim();
  if (!(json || file) || !siteUrl) return null;
  try {
    const key = JSON.parse(json || fs.readFileSync(file, 'utf8'));
    if (!key.client_email || !key.private_key) return null;
    return { key, siteUrl };
  } catch {
    return null;
  }
}

// Short-lived Google access token from the service account (signed JWT).
let cachedToken = null;
async function accessToken(key) {
  if (cachedToken && cachedToken.expires > Date.now() + 60000) return cachedToken.value;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: key.client_email, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  })}`;
  const signature = crypto.createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error(`Google sign-in failed: ${json.error_description || json.error || res.status}`);
  cachedToken = { value: json.access_token, expires: Date.now() + (json.expires_in || 3600) * 1000 };
  return cachedToken.value;
}

async function inspect(url, siteUrl, token) {
  const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inspectionUrl: url, siteUrl }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json.error?.message || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return json.inspectionResult?.indexStatusResult || {};
}

// Page URLs from the live sitemap (<loc> only, not <image:loc>).
async function sitemapUrls() {
  const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'User-Agent': 'Mozilla/5.0 (JawaiIndexReport)' } });
  if (!res.ok) throw new Error(`sitemap.xml returned ${res.status}`);
  const xml = await res.text();
  return [...new Set([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')))];
}

// "Submitted and indexed" etc. -> our three buckets.
function bucket(r) {
  if (r.verdict === 'PASS') return 'indexed';
  if (/discovered|unknown to google|url is unknown/i.test(r.coverageState || '')) return 'waiting';
  return 'not_indexed';
}

module.exports = function startIndexReport({ db, istDate, istHour }) {
  let running = false;
  let lastError = '';

  async function ensureTable() {
    await db.query(`
      CREATE TABLE IF NOT EXISTS index_status (
        url             VARCHAR(500) PRIMARY KEY,
        status          VARCHAR(12) NOT NULL,
        verdict         VARCHAR(20) NULL,
        coverage_state  VARCHAR(200) NULL,
        indexing_state  VARCHAR(60) NULL,
        page_fetch      VARCHAR(60) NULL,
        robots_txt      VARCHAR(30) NULL,
        google_canonical VARCHAR(500) NULL,
        last_crawl      DATETIME NULL,
        indexed_since   DATE NULL,
        in_sitemap      TINYINT(1) NOT NULL DEFAULT 1,
        checked_at      DATETIME NULL,
        error           VARCHAR(300) NULL
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  }
  const ready = ensureTable().catch((e) => console.error('❌ index_status table:', e.message));

  // Check every sitemap page. Returns { total, indexed, changes } or throws.
  async function checkAll() {
    const cfg = config();
    if (!cfg) throw new Error('Not set up yet (GSC_CREDENTIALS_JSON / GSC_SITE_URL)');
    if (running) throw new Error('A check is already running');
    running = true;
    lastError = '';
    try {
      await ready;
      const urls = await sitemapUrls();
      if (!urls.length) throw new Error('No pages found in sitemap.xml');
      const before = new Map((await db.query('SELECT url, status FROM index_status')).rows.map((r) => [r.url, r.status]));
      const token = await accessToken(cfg.key);
      const changes = { nowIndexed: [], dropped: [] };
      let failed = 0;
      for (const url of urls) {
        try {
          const r = await inspect(url, cfg.siteUrl, token);
          const status = bucket(r);
          const crawl = r.lastCrawlTime ? new Date(r.lastCrawlTime) : null;
          await db.query(
            `INSERT INTO index_status (url, status, verdict, coverage_state, indexing_state, page_fetch, robots_txt,
                google_canonical, last_crawl, indexed_since, in_sitemap, checked_at, error)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NULL)
             ON DUPLICATE KEY UPDATE status = VALUES(status), verdict = VALUES(verdict), coverage_state = VALUES(coverage_state),
               indexing_state = VALUES(indexing_state), page_fetch = VALUES(page_fetch), robots_txt = VALUES(robots_txt),
               google_canonical = VALUES(google_canonical), last_crawl = VALUES(last_crawl),
               indexed_since = IF(VALUES(status) = 'indexed', COALESCE(indexed_since, VALUES(indexed_since)), NULL),
               in_sitemap = 1, checked_at = NOW(), error = NULL`,
            [url, status, r.verdict || null, (r.coverageState || '').slice(0, 200) || null, r.indexingState || null,
              r.pageFetchState || null, r.robotsTxtState || null, (r.googleCanonical || '').slice(0, 500) || null,
              crawl && !isNaN(crawl) ? crawl : null, status === 'indexed' ? istDate(0) : null]
          );
          const was = before.get(url);
          if (status === 'indexed' && was && was !== 'indexed') changes.nowIndexed.push(url);
          if (status !== 'indexed' && was === 'indexed') changes.dropped.push(url);
        } catch (e) {
          // 401/403: wrong property or the robot is not a user in Search Console. Stop, all would fail.
          if (e.status === 401 || e.status === 403) throw new Error(`Google refused access: ${e.message}`);
          failed++;
          await db.query(
            `INSERT INTO index_status (url, status, in_sitemap, checked_at, error) VALUES (?, 'error', 1, NOW(), ?)
             ON DUPLICATE KEY UPDATE checked_at = NOW(), error = VALUES(error), in_sitemap = 1`,
            [url, String(e.message).slice(0, 300)]
          );
        }
        await new Promise((r) => setTimeout(r, 400)); // well under Google's 600 a minute
      }
      // Pages that left the sitemap stay listed, marked as such.
      const list = urls.map(() => '?').join(',');
      await db.query(`UPDATE index_status SET in_sitemap = 0 WHERE url NOT IN (${list})`, urls);
      const counts = (await db.query(
        "SELECT status, COUNT(*) AS n FROM index_status WHERE in_sitemap = 1 GROUP BY status")).rows;
      const n = Object.fromEntries(counts.map((c) => [c.status, Number(c.n)]));
      return { total: urls.length, indexed: n.indexed || 0, waiting: n.waiting || 0, notIndexed: n.not_indexed || 0, failed, changes, firstRun: before.size === 0 };
    } catch (e) {
      lastError = e.message;
      throw e;
    } finally {
      running = false;
    }
  }

  const path = (u) => u.replace(/^https?:\/\/[^/]+/, '') || '/';

  async function reportText(result, { full }) {
    const notIn = (await db.query(
      "SELECT url, status, coverage_state FROM index_status WHERE in_sitemap = 1 AND status <> 'indexed' ORDER BY status, url")).rows;
    const { changes } = result;
    const news = changes.nowIndexed.length || changes.dropped.length;
    if (!full && !news) return null; // nothing new today
    return tg.lines(
      `🔎 <b>Google index</b>: ${result.indexed} of ${result.total} pages indexed`,
      changes.nowIndexed.length ? `✅ Newly indexed: ${changes.nowIndexed.map((u) => tg.esc(path(u))).join(', ')}` : null,
      changes.dropped.length ? `⚠️ Dropped out: ${changes.dropped.map((u) => tg.esc(path(u))).join(', ')}` : null,
      full && notIn.length ? [
        '',
        `Not indexed yet (${notIn.length}):`,
        notIn.slice(0, 15).map((r) => `• ${tg.esc(path(r.url))}: ${tg.esc(r.coverage_state || r.status)}`),
        notIn.length > 15 ? `…and ${notIn.length - 15} more` : null,
      ] : null,
      result.failed ? `(${result.failed} could not be checked)` : null,
      '',
      `Details: ${SITE}/admin/indexing`,
    );
  }

  // Daily run, claimed in scheduled_runs so it happens once per day.
  const HOUR = Number(process.env.INDEX_CHECK_HOUR) || 8;
  async function tick() {
    if (!config() || istHour() !== HOUR) return;
    const today = istDate(0);
    await db.query("INSERT IGNORE INTO scheduled_runs (job, last_key, ran_at) VALUES ('index_report', '', NOW())");
    const claim = await db.query("UPDATE scheduled_runs SET last_key = ?, ran_at = NOW() WHERE job = 'index_report' AND last_key <> ?", [today, today]);
    if (claim.rows.affectedRows !== 1) return;
    try {
      const result = await checkAll();
      const monday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(new Date()) === 'Mon';
      const text = await reportText(result, { full: monday || result.firstRun });
      if (text) await tg.sendTelegram(text, 'server');
    } catch (e) {
      console.error('❌ Index report failed:', e.message);
      tg.alertInBackground(tg.lines('🔎 <b>Google index check failed</b>', tg.esc(e.message)), 'server');
    }
  }
  setInterval(() => tick().catch((e) => console.error('❌ Index report tick:', e.message)), 10 * 60 * 1000);

  return {
    configured: () => Boolean(config()),
    siteUrl: () => (config() || {}).siteUrl || String(process.env.GSC_SITE_URL || ''),
    running: () => running,
    lastError: () => lastError,
    checkAll,
    reportText,
  };
};

// Shared with services/searchPerformance.js (same key, same read-only scope).
module.exports.config = config;
module.exports.accessToken = accessToken;
