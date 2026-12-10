// Safety alerts for the security Telegram bot, plus a simple login lock.
//   • every admin login (who, from where, which device)
//   • 5 wrong passwords for one account or from one address in 15 minutes
//   • a logged-in non-admin trying admin pages
//   • 9 PM summary of blocked spam and failed logins (sent by jobs/daily.js)
// Counters live in memory: a restart starts them from zero, which is fine.

const tg = require('./telegram');
const { esc, lines, SITE } = tg;

const MIN = 60 * 1000;
const WINDOW = 15 * MIN;
const ALERT_AFTER = 5;   // wrong passwords before an alert
const BLOCK_AFTER = 10;  // wrong passwords from one address before it must wait

const istDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const istTime = () => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date());

// Today's numbers for the evening summary.
let counts = { day: istDay(), spam: 0, rateLimited: 0, failedLogins: 0, loginBlocked: 0, adminLogins: 0 };
function bump(key) {
  const day = istDay();
  if (counts.day !== day) counts = { day, spam: 0, rateLimited: 0, failedLogins: 0, loginBlocked: 0, adminLogins: 0 };
  counts[key] += 1;
}

// key -> list of timestamps (failed logins), and key -> last alert time.
const fails = new Map();
const lastAlert = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of fails) {
    const kept = list.filter((t) => now - t < WINDOW);
    if (kept.length) fails.set(k, kept); else fails.delete(k);
  }
  for (const [k, t] of lastAlert) if (now - t > 60 * MIN) lastAlert.delete(k);
}, 5 * MIN).unref();

const recent = (key) => (fails.get(key) || []).filter((t) => Date.now() - t < WINDOW);
// At most one alert per key per hour, so an attack doesn't flood Telegram.
function alertOnce(key, text) {
  if (lastAlert.has(key)) return;
  lastAlert.set(key, Date.now());
  tg.alertInBackground(text, 'security');
}

function device(ua = '') {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /curl|python|bot|wget/i.test(ua) ? 'script/bot' : '';
  return [browser, os].filter(Boolean).join(' on ') || 'unknown device';
}

// Before checking a password: is this address locked out for now?
function loginBlocked(ip) {
  if (recent(`ip:${ip}`).length < BLOCK_AFTER) return false;
  bump('loginBlocked');
  return true;
}

function failedLogin(email, ip, ua) {
  const now = Date.now();
  const em = String(email || '').toLowerCase().slice(0, 120);
  for (const key of [`ip:${ip}`, `email:${em}`]) fails.set(key, [...recent(key), now]);
  bump('failedLogins');
  const byEmail = recent(`email:${em}`).length;
  const byIp = recent(`ip:${ip}`).length;
  if (byEmail >= ALERT_AFTER || byIp >= ALERT_AFTER) {
    alertOnce(`fail:${byEmail >= ALERT_AFTER ? em : ip}`, lines(
      '⚠️ <b>Many wrong passwords</b>',
      `${Math.max(byEmail, byIp)} failed logins in 15 minutes`,
      '',
      `👤 Account tried: ${esc(em || '—')}`,
      `🌐 From: ${esc(ip)} · ${esc(device(ua))}`,
      `🕐 ${esc(istTime())}`,
      '',
      byIp >= BLOCK_AFTER ? '🔒 That address is now blocked from logging in for 15 minutes.' : `After ${BLOCK_AFTER} tries that address is blocked for 15 minutes.`,
      'If this wasn\'t you, nothing else is needed. If it keeps happening, change the admin password.',
    ));
  }
}

function goodLogin(user, ip, ua) {
  fails.delete(`ip:${ip}`);
  fails.delete(`email:${String(user.email || '').toLowerCase()}`);
  if (!user.is_admin) return;
  bump('adminLogins');
  tg.alertInBackground(lines(
    '🔐 <b>Admin login</b>',
    `👤 ${esc(user.name || '')} (${esc(user.email || '')})`,
    `🌐 ${esc(ip)} · ${esc(device(ua))}`,
    `🕐 ${esc(istTime())}`,
    '',
    'Not you? Change the admin password straight away.',
  ), 'security');
}

function adminDenied(userId, path, ip, ua) {
  alertOnce(`denied:${userId || ip}`, lines(
    '🚫 <b>Non-admin tried an admin page</b>',
    `👤 User #${esc(userId || '?')} · ${esc(path)}`,
    `🌐 ${esc(ip)} · ${esc(device(ua))}`,
    `🕐 ${esc(istTime())}`,
    'They were refused. Worth a look if it repeats.',
  ));
}

const spamBlocked = () => bump('spam');
const rateLimited = () => bump('rateLimited');

function dailySummary(day) {
  if (counts.day !== day) return null;
  const { spam, rateLimited: rl, failedLogins, loginBlocked: lb, adminLogins } = counts;
  if (!spam && !rl && !failedLogins && !lb) return null; // quiet day: no message
  return lines(
    `🛡️ <b>Security summary · today</b>`,
    '',
    spam ? `🤖 Spam bookings blocked: ${spam}` : null,
    rl ? `🚦 Too-many-requests blocked: ${rl}` : null,
    failedLogins ? `🔑 Wrong passwords: ${failedLogins}` : null,
    lb ? `🔒 Logins refused (address locked): ${lb}` : null,
    `🔐 Admin logins: ${adminLogins}`,
    '',
    `<a href="${SITE}/admin/bookings">Open admin →</a>`,
  );
}

module.exports = { loginBlocked, failedLogin, goodLogin, adminDenied, spamBlocked, rateLimited, dailySummary, device };
