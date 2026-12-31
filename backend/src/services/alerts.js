// Telegram messages about customers (bookings, trip plans, cancellations,
// reviews, contact messages, sign-ups) that must never get lost.
//
// Each message is first saved in telegram_outbox, then sent straight away. If
// Telegram is down, or the bot is not set up yet, it stays in the table and is
// tried again within 20 seconds, then less and less often, for 7 days.
//
// Also Admin > Telegram alerts: is each bot working, and a test button.
const express = require("express");
const tg = require("./telegram");

const { esc, lines, SITE } = tg;
const KEEP_TRYING_DAYS = 7;
const WAIT_MINUTES = [0, 1, 2, 5, 15, 30]; // after the 1st, 2nd, ... failure; then hourly

const BOTS = [
  { key: "bookings", name: "Bookings bot", about: "New bookings, trip plans, contact messages, cancellations and reviews. Sent the moment they happen.", vars: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"], needed: true },
  { key: "daily", name: "Daily plan bot", about: "7 AM brief, 9 PM plan for tomorrow, reminders to reply, Monday report. Uses the bookings bot if it has no token of its own.", vars: ["TELEGRAM_DAILY_BOT_TOKEN"] },
  { key: "server", name: "Server bot", about: "Email failures, database backup problems, website updates.", vars: ["TELEGRAM_SERVER_BOT_TOKEN"] },
  { key: "security", name: "Security bot", about: "Admin logins, wrong passwords, blocked spam.", vars: ["TELEGRAM_SECURITY_BOT_TOKEN"] },
];
const TEST_TEXT = {
  bookings: "✅ <b>Bookings bot is working.</b>\nNew bookings and messages from the website arrive here.",
  daily: "✅ <b>Daily plan bot is working.</b>\nThe 7 AM brief, 9 PM plan and reminders arrive here.",
  server: "✅ <b>Server bot is working.</b>\nEmail, backup and website problems arrive here.",
  security: "✅ <b>Security bot is working.</b>\nAdmin logins and wrong passwords arrive here.",
};

// Telegram's own error, in words that say what to do.
function explain(error) {
  const e = String(error || "");
  if (/unauthorized|not found$/i.test(e) && !/chat/i.test(e)) return "Telegram does not accept this token. Copy it again from @BotFather.";
  if (/chat not found/i.test(e)) return "The bot cannot write to this chat id. Open the bot in Telegram, press Start, and check the chat id.";
  if (/blocked by the user/i.test(e)) return "This bot is blocked in Telegram. Open it and press Restart.";
  if (/can't initiate|bot can't send/i.test(e)) return "Open the bot in Telegram and press Start first.";
  return e || "Telegram did not answer. Please try again.";
}

module.exports = function createAlerts({ db, requireAdmin }) {
  const ready = db.query(`
    CREATE TABLE IF NOT EXISTS telegram_outbox (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      text       TEXT NOT NULL,
      tries      INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      next_try   DATETIME NOT NULL,
      sent_at    DATETIME NULL,
      last_error VARCHAR(300) NULL,
      INDEX idx_waiting (sent_at, next_try)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`).catch((e) => console.error("❌ telegram_outbox table:", e.message));

  async function deliver(id) {
    if (!tg.telegramEnabled("bookings")) return; // stays saved until the bot is set up
    // Claim it, so the repeating job and a fresh booking never send the same one twice.
    const claim = await db.query(
      `UPDATE telegram_outbox SET tries = tries + 1, next_try = NOW() + INTERVAL 1 HOUR
       WHERE id = ? AND sent_at IS NULL AND next_try <= NOW()`, [id]);
    if (!claim.rows.affectedRows) return;
    const row = (await db.query(
      "SELECT text, tries, created_at, TIMESTAMPDIFF(MINUTE, created_at, NOW()) AS late FROM telegram_outbox WHERE id = ?", [id])).rows[0];
    const when = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const text = row.late >= 10 ? `🕐 <i>Delayed: this came in on ${esc(when.format(new Date(row.created_at)))}</i>\n\n${row.text}` : row.text;
    const { sent, errors } = await tg.sendDetailed(text, "bookings");
    if (sent) return void await db.query("UPDATE telegram_outbox SET sent_at = NOW(), last_error = NULL WHERE id = ?", [id]);
    const wait = WAIT_MINUTES[row.tries - 1] ?? 60;
    await db.query("UPDATE telegram_outbox SET next_try = NOW() + INTERVAL ? MINUTE, last_error = ? WHERE id = ?",
      [wait, String(errors[0] || "").slice(0, 300), id]);
  }

  // Fire and forget: never delays or breaks the booking that caused it.
  function notify(text) {
    (async () => {
      await ready;
      let id;
      try {
        id = (await db.query("INSERT INTO telegram_outbox (text, next_try) VALUES (?, NOW())", [text])).rows.insertId;
      } catch (e) {
        console.error("❌ Could not save a Telegram message:", e.message);
        return tg.sendTelegram(text, "bookings"); // at least try once
      }
      await deliver(id);
    })().catch((e) => console.error("❌ Telegram message:", e.message));
  }

  let busy = false;
  async function sendWaiting() {
    if (busy || !tg.telegramEnabled("bookings")) return;
    busy = true;
    try {
      const due = await db.query(
        `SELECT id FROM telegram_outbox WHERE sent_at IS NULL AND next_try <= NOW()
           AND created_at > NOW() - INTERVAL ${KEEP_TRYING_DAYS} DAY ORDER BY id LIMIT 20`);
      for (const { id } of due.rows) {
        await deliver(id);
        await new Promise((r) => setTimeout(r, 1100)); // Telegram allows about one a second per chat
      }
      // They hold names and phone numbers: not kept longer than needed.
      await db.query("DELETE FROM telegram_outbox WHERE created_at < NOW() - INTERVAL 30 DAY");
    } finally {
      busy = false;
    }
  }
  const run = () => sendWaiting().catch((e) => console.error("❌ Telegram outbox:", e.message));
  setTimeout(run, 10 * 1000);
  setInterval(run, 20 * 1000);

  // ---- Admin > Telegram alerts ----------------------------------------------
  const router = express.Router();

  // Everyone who pressed Start or wrote to the bot lately: where the chat id comes from.
  async function findChats(token) {
    const r = await tg.call(token, "getUpdates");
    const found = new Map();
    for (const u of r.result || []) {
      const c = (u.message || u.edited_message || u.my_chat_member || {}).chat;
      if (c) found.set(c.id, [c.first_name, c.last_name, c.title, c.username && `@${c.username}`].filter(Boolean).join(" "));
    }
    return [...found].map(([id, name]) => ({ id: String(id), name }));
  }

  async function checkBot(bot) {
    const { token, chats, ownToken } = tg.settings(bot.key);
    const out = { ...bot, tokenSet: Boolean(token), shared: Boolean(token) && !ownToken, username: "", chats: [], found: [], problem: "", ok: false };
    if (!token) return { ...out, problem: bot.needed ? "TELEGRAM_BOT_TOKEN is not set, so you get no message about bookings." : "" };
    const me = await tg.call(token, "getMe");
    if (!me.ok) return { ...out, problem: out.shared ? "Works as soon as the bookings bot does." : explain(me.description) };
    out.username = me.result.username;
    out.chats = await Promise.all(chats.map(async (id) => {
      const c = await tg.call(token, "getChat", { chat_id: id });
      return { id, name: c.ok ? [c.result.first_name, c.result.last_name, c.result.title].filter(Boolean).join(" ") : "", problem: c.ok ? "" : explain(c.description) };
    }));
    out.ok = out.chats.some((c) => !c.problem);
    if (!chats.length) out.problem = "TELEGRAM_CHAT_ID is not set, so the bot does not know whom to write to.";
    if (!out.ok && out.shared) return { ...out, chats: [], problem: "Works as soon as the bookings bot does." };
    if (!out.ok) out.found = await findChats(token);
    return out;
  }

  router.get("/admin/telegram", requireAdmin, async (req, res) => {
    try {
      await ready;
      const [bots, waiting, last] = await Promise.all([
        Promise.all(BOTS.map(checkBot)),
        db.query(`SELECT COUNT(*) AS n FROM telegram_outbox WHERE sent_at IS NULL AND created_at > NOW() - INTERVAL ${KEEP_TRYING_DAYS} DAY`),
        db.query("SELECT MAX(sent_at) AS at FROM telegram_outbox"),
      ]);
      res.json({ bots, waiting: Number(waiting.rows[0].n), lastSent: last.rows[0].at });
    } catch (err) {
      console.error("❌ Telegram status:", err.message);
      res.status(500).json({ error: "Could not check the Telegram bots" });
    }
  });

  router.post("/admin/telegram/test", requireAdmin, async (req, res) => {
    const bot = BOTS.find((b) => b.key === req.body?.bot);
    if (!bot) return res.status(400).json({ error: "Unknown bot" });
    const { token, chats } = tg.settings(bot.key);
    if (!token || !chats.length) return res.status(400).json({ error: "This bot is not set up yet" });
    const { sent, errors } = await tg.sendDetailed(TEST_TEXT[bot.key], bot.key);
    if (!sent) return res.status(502).json({ error: explain(errors[0]) });
    res.json({ sent });
    if (bot.key === "bookings") run();
  });

  // ---- Contact page ----------------------------------------------------------
  function contactText(m) {
    return lines(
      `💬 <b>New message from the website</b>`,
      m.topic ? `About: ${esc(m.topic)}` : null,
      "",
      esc(m.message),
      "",
      m.dates ? `📅 ${esc(m.dates)}` : null,
      m.guests ? `👥 ${esc(m.guests)}` : null,
      `👤 ${esc(m.name)}`,
      m.phone ? tg.phoneLines(m.phone) : "📞 No number given. They may write to you on WhatsApp.",
      "",
      `<a href="${SITE}/contact">Sent from the contact page</a>`,
    );
  }

  // For the dashboard warning: set up, and nothing stuck after a failed try.
  async function working() {
    if (!tg.telegramEnabled("bookings")) return false;
    const r = await db.query(`SELECT COUNT(*) AS n FROM telegram_outbox WHERE sent_at IS NULL AND last_error IS NOT NULL
      AND created_at > NOW() - INTERVAL ${KEEP_TRYING_DAYS} DAY`);
    return Number(r.rows[0].n) === 0;
  }

  return { notify, router, contactText, working };
};
