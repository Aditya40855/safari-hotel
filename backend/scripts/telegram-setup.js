// Telegram setup helper.
//
// 1. Find your chat id (after you have sent /start to your bot):
//      TELEGRAM_BOT_TOKEN=... node scripts/telegram-setup.js
// 2. Send a test alert once TELEGRAM_CHAT_ID is set too:
//      node scripts/telegram-setup.js test
//
// On the server the settings come from /etc/jawai/backend.env. The token is
// never printed.
require('dotenv').config();
const { sendTelegram } = require('../src/services/telegram');

const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set.');
  process.exit(1);
}

async function main() {
  const me = await (await fetch(`https://api.telegram.org/bot${token}/getMe`)).json();
  if (!me.ok) {
    console.error('The bot token was not accepted by Telegram:', me.description);
    process.exit(1);
  }
  console.log(`Bot: @${me.result.username}`);

  if (process.argv[2] === 'test') {
    const ok = await sendTelegram('✅ <b>Jawai Unfiltered alerts are working.</b>\nNew bookings and trip plans will arrive here.');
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
    console.log(`No messages yet. Open Telegram, search @${me.result.username}, press Start (or send "hi"), then run this again.`);
    return;
  }
  for (const [id, name] of chats) console.log(`Chat id ${id}  (${name})`);
  console.log('Put that number in TELEGRAM_CHAT_ID.');
}

main().catch((e) => { console.error(e.message); process.exit(1); });
