// Telegram alerts for the owner: a short message for every new booking,
// price-calculator request, guest cancellation and signup.
//
// Settings (only in /etc/jawai/backend.env on the server, never in git):
//   TELEGRAM_BOT_TOKEN  the token BotFather gives you
//   TELEGRAM_CHAT_ID    your chat id (several: comma separated)
// If either is missing, alerts are simply skipped.

const SITE = 'https://www.jawaiunfiltered.com';

function settings() {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chats = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  return { token, chats };
}
const telegramEnabled = () => { const s = settings(); return Boolean(s.token && s.chats.length); };

// Telegram HTML mode needs these three escaped.
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const money = (n) => (n == null || n === '' || isNaN(Number(n)) ? '' : `₹${Number(n).toLocaleString('en-IN')}`);

function dayLabel(v) {
  const m = v instanceof Date ? [v.getFullYear(), v.getMonth() + 1, v.getDate()]
    : (String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/) || []).slice(1).map(Number);
  if (m.length !== 3 || m.some(isNaN)) return v ? String(v) : '';
  return new Date(Date.UTC(m[0], m[1] - 1, m[2]))
    .toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/,/g, '');
}

// "9876543210" -> "+91 98765 43210" (Telegram makes it tappable) and a WhatsApp link.
function phoneLines(raw) {
  const digits = String(raw || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (!/^\d{10}$/.test(digits)) return raw ? [`📞 ${esc(raw)}`] : [];
  return [`📞 +91 ${digits.slice(0, 5)} ${digits.slice(5)} · <a href="https://wa.me/91${digits}">WhatsApp</a>`];
}

// Joins message lines; '' makes a blank line between sections, null / false skip a line.
const lines = (...parts) => parts.flat()
  .filter((x) => x !== null && x !== undefined && x !== false)
  .join('\n').replace(/\n{3,}/g, '\n\n').trim();

async function sendTelegram(text) {
  const { token, chats } = settings();
  if (!token || !chats.length) return false;
  let ok = true;
  for (const chat_id of chats) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        ok = false;
        const body = await res.json().catch(() => ({}));
        console.error(`❌ Telegram alert failed (${res.status}): ${body.description || 'unknown error'}`);
      }
    } catch (e) {
      ok = false;
      console.error('❌ Telegram alert failed:', e.message);
    }
  }
  return ok;
}

// New safari or hotel booking from the website.
function bookingText(b) {
  const safari = b.booking_type === 'safari';
  const guests = Number(b.guests) || 1;
  const jeeps = Math.max(1, Math.ceil(guests / 7));
  const nights = b.nights || 0;
  return lines(
    `${safari ? '🐆' : '🏨'} <b>New ${safari ? 'safari' : 'stay'} request #${esc(b.id)}</b>`,
    `<b>${esc(b.item_name || (safari ? 'Safari' : 'Stay'))}</b>`,
    '',
    safari
      ? `📅 ${esc(dayLabel(b.start_date))}${b.time_slot ? ` · ${esc(b.time_slot)}` : ''}`
      : `📅 ${esc(dayLabel(b.start_date))} → ${esc(dayLabel(b.end_date))}${nights ? ` (${nights} night${nights > 1 ? 's' : ''})` : ''}`,
    `👥 ${guests} guest${guests > 1 ? 's' : ''}${safari ? ` · ${jeeps} jeep${jeeps > 1 ? 's' : ''}` : ''}`,
    b.amount ? `💰 ${money(b.amount)}` : null,
    '',
    `👤 ${esc(b.name)}${b.user_type === 'member' ? ' (has an account)' : ''}`,
    phoneLines(b.contact),
    b.email ? `✉️ ${esc(b.email)}` : null,
    '',
    `<a href="${SITE}/admin/bookings">Open bookings to confirm →</a>`,
  );
}

// Trip plan sent from the price calculator (r = mapBookingRequest shape).
function requestText(r) {
  const guests = [r.adults ? `${r.adults} adult${r.adults > 1 ? 's' : ''}` : null,
    r.children ? `${r.children} child${r.children > 1 ? 'ren' : ''}` : null].filter(Boolean).join(' + ');
  const est = r.estimate && r.estimate.min != null
    ? `${money(r.estimate.min)} – ${money(r.estimate.max)}` : money(r.estimated_total);
  return lines(
    `🧮 <b>New trip plan #${esc(r.id)}</b> (price calculator${r.source === 'price_calculator_budget_help' ? ', wants budget help' : ''})`,
    '',
    r.stay_name ? `🏨 ${esc(r.stay_name)}${r.nights ? ` · ${r.nights} night${r.nights > 1 ? 's' : ''}` : ''}` : null,
    r.safari_name ? `🐆 ${esc(r.safari_name)}` : null,
    guests ? `👥 ${esc(guests)}` : null,
    r.extras && r.extras.length ? `➕ ${esc(r.extras.join(', '))}` : null,
    r.budget_amount ? `🎯 Budget: up to ${money(r.budget_amount)}` : null,
    est ? `💰 Estimate: ${est}` : null,
    '',
    r.guest_name ? `👤 ${esc(r.guest_name)}` : null,
    phoneLines(r.guest_phone),
    r.guest_email ? `✉️ ${esc(r.guest_email)}` : null,
    '',
    `<a href="${SITE}/admin/booking-requests">Open trip plans →</a>`,
  );
}

// A guest removed their own booking from "My bookings".
function guestCancelText(b) {
  const safari = b.booking_type === 'safari';
  return lines(
    `❌ <b>Guest cancelled ${safari ? 'safari' : 'stay'} #${esc(b.id)}</b>`,
    `<b>${esc(b.item_name || (safari ? 'Safari' : 'Stay'))}</b>`,
    `📅 ${esc(dayLabel(b.start_date))}${b.time_slot ? ` · ${esc(b.time_slot)}` : ''}${!safari && b.end_date ? ` → ${esc(dayLabel(b.end_date))}` : ''}`,
    `👥 ${Number(b.guests) || 1} · was ${esc(b.status || 'pending')}`,
    b.amount ? `💰 ${money(b.amount)}` : null,
    '',
    `👤 ${esc(b.name)}`,
    phoneLines(b.contact),
    b.email ? `✉️ ${esc(b.email)}` : null,
    b.status === 'confirmed' ? '\n⚠️ It was confirmed: free the jeep / room and settle any refund.' : null,
  );
}

function signupText(u) {
  return lines(
    '👋 <b>New account on the website</b>',
    `👤 ${esc(u.name || '')}`,
    phoneLines(u.phone),
    u.email ? `✉️ ${esc(u.email)}` : null,
  );
}

// Fire and forget: never delays or breaks the request that triggered it.
function alertInBackground(text) {
  if (!telegramEnabled()) return;
  setImmediate(() => { sendTelegram(text).catch(() => {}); });
}

module.exports = {
  sendTelegram,
  telegramEnabled,
  alertInBackground,
  bookingText,
  requestText,
  guestCancelText,
  signupText,
};
