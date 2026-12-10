// Telegram setup helper. Bots: bookings (default), daily, server, security.
//
//   node scripts/telegram-setup.js server          show the bot's name and who has pressed Start
//   node scripts/telegram-setup.js server test     send a test message through that bot
//   node scripts/telegram-setup.js preview         send today's brief and tomorrow's plan now
//
// Settings come from .env locally and /etc/jawai/backend.env on the server.
// Tokens are never printed.
require('dotenv').config({ quiet: true });
const tg = require('../src/services/telegram');

const PREFIX = { bookings: 'TELEGRAM_', daily: 'TELEGRAM_DAILY_', server: 'TELEGRAM_SERVER_', security: 'TELEGRAM_SECURITY_' };
const args = process.argv.slice(2);
const channel = PREFIX[args[0]] ? args.shift() : 'bookings';
const action = args[0] || 'info';

const TEST_TEXT = {
  bookings: '✅ <b>Bookings bot connected.</b>\nNew bookings, trip plans and cancellations arrive here.',
  daily: '✅ <b>Daily bot connected.</b>\n7 AM brief, 9 PM plan, follow-ups and the Monday report arrive here.',
  server: '✅ <b>Server bot connected.</b>\nWebsite down/up, crashes, disk, backups, certificate and email failures arrive here, plus an "all good" every morning.',
  security: '✅ <b>Security bot connected.</b>\nAdmin logins, wrong passwords, server logins and the evening security summary arrive here.',
};

async function preview() {
  const db = require('../src/db');
  const startDailyJobs = require('../src/jobs/daily');
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (v) => (v instanceof Date && !isNaN(v) ? `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}` : v);
  const plainBooking = (row) => ({ ...row, start_date: ymd(row.start_date), end_date: ymd(row.end_date) });
  const istDate = (o = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + o * 86400000));
  const BOOKING_LIST_SQL = `SELECT b.*, COALESCE(s.name, h.name) AS item_name FROM bookings b
    LEFT JOIN safaris s ON b.booking_type = 'safari' AND s.id = b.item_id
    LEFT JOIN hotels h ON b.booking_type = 'hotel' AND h.id = b.item_id`;
  const jobs = startDailyJobs({ db, istDate, plainBooking, BOOKING_LIST_SQL });
  for (const [name, build] of [['morning brief', jobs.morningBrief], ['evening plan', jobs.eveningPlan]]) {
    const ok = await tg.sendTelegram(`🧪 <i>Preview</i>\n\n${await build()}`, 'daily');
    console.log(`${name}: ${ok ? 'sent' : 'failed'}`);
  }
  process.exit(0);
}

async function main() {
  if (action === 'preview') return preview();
  const prefix = PREFIX[channel];
  const token = String(process.env[`${prefix}BOT_TOKEN`] || (channel === 'daily' ? process.env.TELEGRAM_BOT_TOKEN : '') || '').trim();
  if (!token) {
    console.error(`${prefix}BOT_TOKEN is not set.`);
    process.exit(1);
  }
  const me = await (await fetch(`https://api.telegram.org/bot${token}/getMe`)).json();
  if (!me.ok) {
    console.error('The bot token was not accepted by Telegram:', me.description);
    process.exit(1);
  }
  console.log(`${channel} bot: @${me.result.username}`);

  if (action === 'test') {
    const ok = await tg.sendTelegram(TEST_TEXT[channel], channel);
    console.log(ok ? 'Test message sent.' : 'Test message failed (see error above).');
    process.exit(ok ? 0 : 1);
  }

  const updates = await (await fetch(`https://api.telegram.org/bot${token}/getUpdates`)).json();
  const chats = new Map();
  for (const u of updates.result || []) {
    const c = (u.message || u.edited_message || u.my_chat_member || {}).chat;
    if (c) chats.set(c.id, [c.first_name, c.last_name, c.username && `@${c.username}`, c.title].filter(Boolean).join(' '));
  }
  if (!chats.size) {
    console.log(`Nobody has pressed Start yet. Open Telegram, search @${me.result.username}, press Start, then run this again.`);
    return;
  }
  for (const [id, name] of chats) console.log(`Chat id ${id}  (${name})`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
