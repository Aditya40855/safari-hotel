const { Resend } = require('resend');
const { intlDigits, prettyPhone } = require('./phone');

// The API key lives in /etc/jawai/backend.env (RESEND_API_KEY). Without it we
// log a warning instead of crashing, so bookings still save.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Sender, reply-to and admin inbox all come from EMAIL_USER in backend.env.
const SENDER = (process.env.EMAIL_USER || 'info@jawaiunfiltered.com').trim();
const FROM = `Jawai Unfiltered <${SENDER}>`;
const REPLY_TO = SENDER;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || SENDER).trim();
// Optional: a hidden copy (BCC) of every email goes here, e.g. the owner's Gmail.
// Comma-separated for more than one address.
const COPY_TO = String(process.env.EMAIL_COPY_TO || '')
  .split(',').map((e) => e.trim()).filter(Boolean);


const SITE = 'https://www.jawaiunfiltered.com';
const PHONE_DISPLAY = '+91 77425 40855';
const PHONE_TEL = 'tel:+917742540855';
const WHATSAPP = 'https://wa.me/917742540855';

// What each safari slot means. Edit here if the timings change.
const SLOT_TIMES = {
  Morning: { title: 'Morning safari', hint: 'Starts around sunrise' },
  Evening: { title: 'Evening safari', hint: 'Afternoon till sunset' },
};

// Light Jawai palette: cream sand, leopard gold and spots, granite text.
// No images at all, so the emails open instantly on any phone.
const C = {
  page: '#faf5ec',      // warm cream
  card: '#ffffff',
  soft: '#fdf8f0',      // very light sand
  line: '#efe3cf',      // sand border
  ink: '#2b2420',       // granite text
  muted: '#7a6f66',
  gold: '#d9a05b',      // leopard coat
  spot: '#8a5a2b',      // leopard spot
  accent: '#b85614',    // saffron for links and labels
  accentSoft: '#fdf0e1',
  green: '#15803d',
  greenSoft: '#e9f6ee',
  whatsapp: '#1f9d55',
};
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

// Anything a customer typed must be escaped before it goes into the HTML.
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Dates come either as "2026-12-20" (from the form) or as a Date (from MySQL,
// built at local midnight). Read the calendar day itself so the timezone can
// never shift it by a day.
function dayParts(value) {
  if (!value) return null;
  if (value instanceof Date) {
    if (isNaN(value)) return null;
    return [value.getFullYear(), value.getMonth() + 1, value.getDate()];
  }
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
// Refund rule (same as the website policy page): full refund if cancelled
// 24 hours before a weekday safari, 2 days before a Saturday / Sunday safari.
function cancelNotice(value) {
  const p = dayParts(value);
  const day = p ? new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() : -1;
  return day === 0 || day === 6 ? '2 days' : '24 hours';
}
function formatDate(value, opts = { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) {
  const p = dayParts(value);
  if (!p) return value ? String(value) : '';
  return new Date(Date.UTC(p[0], p[1] - 1, p[2])).toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts });
}
function nightsBetween(a, b) {
  const pa = dayParts(a), pb = dayParts(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}

const money = (n) => (n === null || n === undefined || n === '' || isNaN(Number(n)))
  ? null : `₹${Number(n).toLocaleString('en-IN')}`;

const slotTitle = (slot) => (SLOT_TIMES[slot] ? SLOT_TIMES[slot].title : slot || '');
const slotHint = (slot) => (SLOT_TIMES[slot] ? SLOT_TIMES[slot].hint : '');

/* ------------------------------------------------------------------ */
/* Building blocks (tables + inline styles: what every inbox supports) */
/* ------------------------------------------------------------------ */

// A row of leopard "spots": small dots drawn with CSS, no image to load.
function spots() {
  const sizes = [6, 10, 7, 12, 8, 10, 6];
  return `<div style="line-height:12px;font-size:0;text-align:center;padding:2px 0;">${sizes.map((s, i) =>
    `<span style="display:inline-block;width:${s}px;height:${s}px;border-radius:50%;background:${i % 2 ? C.spot : C.gold};margin:0 5px;vertical-align:middle;opacity:${i % 2 ? 0.55 : 0.7};"></span>`).join('')}</div>`;
}

const p = (html, extra = '') => `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.ink};${extra}">${html}</p>`;
const gap = (h = 24) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`;

// Full-width, thumb-friendly button.
const button = (href, label, { bg, color = '#ffffff', border = bg } = {}) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;">
    <tr><td align="center" bgcolor="${bg}" style="border-radius:12px;background:${bg};border:1.5px solid ${border};">
      <a href="${href}" target="_blank" style="display:block;padding:14px 18px;font-family:${SANS};font-size:16px;font-weight:700;line-height:20px;color:${color};text-decoration:none;border-radius:12px;">${label}</a>
    </td></tr>
  </table>`;

// Status chip, e.g. "Request received" or "Confirmed".
const chip = (text, color, bg) =>
  `<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${bg};font-family:${SANS};font-size:12px;letter-spacing:0.6px;font-weight:700;color:${color};">${text}</span>`;

// Three-step progress: Requested → Confirmed → Safari day.
function tracker(steps, current) {
  const dot = (i) => {
    const done = i < current, now = i === current;
    const bg = done ? C.gold : now ? C.ink : '#ffffff';
    const border = done ? C.gold : now ? C.ink : C.line;
    const color = done || now ? '#ffffff' : C.muted;
    return `<td width="28" align="center" style="padding:0;">
      <div style="width:24px;height:24px;line-height:24px;border-radius:50%;background:${bg};border:2px solid ${border};font-family:${SANS};font-size:12px;font-weight:700;color:${color};text-align:center;">${done ? '&#10003;' : i + 1}</div></td>`;
  };
  const bar = (i) => `<td style="padding:0 4px;"><div style="height:3px;line-height:3px;font-size:0;border-radius:3px;background:${i < current ? C.gold : C.line};">&nbsp;</div></td>`;
  const align = ['left', 'center', 'right'];
  const label = (i) => `<td width="33%" align="${align[i]}" valign="top" style="padding-top:6px;font-family:${SANS};font-size:12px;line-height:16px;font-weight:${i === current ? 700 : 500};color:${i <= current ? C.ink : C.muted};">${steps[i]}</td>`;
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${dot(0)}${bar(0)}${dot(1)}${bar(1)}${dot(2)}</tr></table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;"><tr>${label(0)}${label(1)}${label(2)}</tr></table>`;
}

// One line of the booking card: label on the left, value on the right.
// Single column, so it reads the same on a phone and a laptop.
const detail = (label, value, hint = '', last = false) => value ? `
  <tr>
    <td valign="top" style="padding:12px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};">${label}</td>
    <td valign="top" align="right" style="padding:12px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font-family:${SANS};font-size:15px;line-height:20px;font-weight:700;color:${C.ink};">${value}${hint ? `<div style="font-weight:400;font-size:12px;color:${C.muted};">${hint}</div>` : ''}</td>
  </tr>` : '';

// The booking at a glance.
function bookingCard(b, { showPhone = true, kicker = '' } = {}) {
  const isSafari = b.booking_type === 'safari';
  const price = money(b.amount);
  const nights = !isSafari ? nightsBetween(b.start_date, b.end_date) : 0;
  const guests = `${Number(b.guests) || 1} ${Number(b.guests) === 1 ? 'guest' : 'guests'}`;
  const rows = (isSafari
    ? [
        ['Date', esc(formatDate(b.start_date))],
        ['Timing', esc(slotTitle(b.time_slot) || 'To be shared'), esc(b.pickup_time ? `Pickup at ${b.pickup_time}` : slotHint(b.time_slot))],
        ['Guests', esc(guests)],
        price ? ['Price', esc(price), (() => {
          const jeeps = Math.max(1, Math.ceil((Number(b.guests) || 1) / 7));
          return jeeps > 1 ? esc(`${jeeps} jeeps × ${money(Math.round(Number(b.amount) / jeeps))}`) : '1 jeep · up to 7 people';
        })()] : null,
        showPhone && b.contact ? ['Phone', esc(b.contact)] : null,
      ]
    : [
        ['Check-in', esc(formatDate(b.start_date))],
        ['Check-out', esc(formatDate(b.end_date || b.start_date)), nights > 0 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : ''],
        ['Guests', esc(guests)],
        price ? ['Total', esc(price), nights > 0 ? esc(`${money(Math.round(Number(b.amount) / nights))} × ${nights} ${nights === 1 ? 'night' : 'nights'}`) : ''] : null,
        showPhone && b.contact ? ['Phone', esc(b.contact)] : null,
      ]).filter(Boolean);
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.line};border-radius:14px;background:${C.soft};border-collapse:separate;">
    <tr><td style="padding:16px 16px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="top">
          <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.accent};">${kicker || (isSafari ? 'Your safari' : 'Your stay')}</div>
          <div style="font-family:${SERIF};font-size:20px;line-height:26px;font-weight:700;color:${C.ink};margin-top:2px;">${esc(b.item_name || (isSafari ? 'Jawai Leopard Safari' : 'Jawai Stay'))}</div>
        </td>
        <td valign="top" align="right" style="white-space:nowrap;padding-left:8px;">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#ffffff;border:1px solid ${C.line};font-family:${SANS};font-size:12px;font-weight:700;color:${C.ink};">#${esc(b.id)}</span>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:0 16px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${rows.map((r, i) => detail(r[0], r[1], r[2] || '', i === rows.length - 1)).join('')}
      </table>
    </td></tr>
  </table>`;
}

// Small list with numbers or ticks.
const list = (items, tick = false) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${items.map((t, i) => `<tr>
      <td width="32" valign="top" style="padding:6px 0;">
        <div style="width:22px;height:22px;line-height:22px;border-radius:50%;background:${C.accentSoft};color:${C.accent};font-family:${SANS};font-size:12px;font-weight:700;text-align:center;">${tick ? '&#10003;' : i + 1}</div>
      </td>
      <td valign="top" style="padding:7px 0 6px;font-family:${SANS};font-size:15px;line-height:22px;color:${C.ink};">${t}</td>
    </tr>`).join('')}
  </table>`;

const sectionTitle = (t) => `<div style="font-family:${SERIF};font-size:18px;line-height:24px;font-weight:700;color:${C.ink};margin:0 0 4px;">${t}</div>`;

const help = `
  <div style="border-top:1px solid ${C.line};padding-top:22px;">
    ${sectionTitle('Questions? We\'re a message away')}
    <div style="font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};margin:0 0 14px;">Reply to this email, or reach us directly:</div>
    ${button(WHATSAPP, 'Chat on WhatsApp', { bg: C.whatsapp })}
    ${button(PHONE_TEL, `Call ${PHONE_DISPLAY}`, { bg: '#ffffff', color: C.ink, border: C.line })}
  </div>`;

/**
 * The shell every email shares: wordmark, white card with a gold top edge,
 * and a quiet footer. Mobile first: one column, max 560px wide.
 */
function layout({ preheader = '', chipHtml = '', title = '', body = '', footerNote = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Jawai Unfiltered</title>
<style>
  body { margin:0; padding:0; background:${C.page}; -webkit-text-size-adjust:100%; }
  a { color:${C.accent}; }
  @media only screen and (max-width:600px) {
    .outer { padding:14px 8px 24px !important; }
    .px { padding-left:18px !important; padding-right:18px !important; }
    .h1 { font-size:24px !important; line-height:30px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" class="outer" style="padding:28px 12px 36px;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <!-- Wordmark -->
    <tr><td align="center" style="padding:0 0 16px;">
      <div style="font-size:26px;line-height:30px;">&#128006;</div>
      <div style="font-family:${SERIF};font-size:20px;line-height:26px;font-weight:700;letter-spacing:0.4px;color:${C.ink};margin-top:2px;">Jawai Unfiltered</div>
      <div style="font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.muted};margin-top:2px;">Leopard country &middot; Rajasthan</div>
    </td></tr>

    <!-- Card -->
    <tr><td bgcolor="${C.card}" style="background:${C.card};border-radius:18px;border:1px solid ${C.line};border-top:4px solid ${C.gold};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:26px 30px 30px;">
          ${chipHtml}
          <div class="h1" style="font-family:${SERIF};font-size:27px;line-height:34px;font-weight:700;color:${C.ink};margin:${chipHtml ? '14px' : '0'} 0 18px;">${title}</div>
          ${body}
        </td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td align="center" style="padding:22px 10px 0;">
      ${spots()}
      <div style="font-family:${SERIF};font-size:14px;font-style:italic;color:${C.ink};margin-top:10px;">Where leopards walk the granite hills.</div>
      <div style="font-family:${SANS};font-size:12px;line-height:20px;color:${C.muted};margin-top:8px;">
        <a href="${SITE}/safaris" style="color:${C.ink};text-decoration:none;font-weight:700;">Safaris</a> &nbsp;&middot;&nbsp;
        <a href="${SITE}/hotels" style="color:${C.ink};text-decoration:none;font-weight:700;">Stays</a> &nbsp;&middot;&nbsp;
        <a href="${SITE}/jawai-guide" style="color:${C.ink};text-decoration:none;font-weight:700;">Jawai Guide</a><br>
        Jawai Bandh, Pali, Rajasthan &middot; <a href="${PHONE_TEL}" style="color:${C.muted};">${PHONE_DISPLAY}</a><br>
        &copy; ${new Date().getFullYear()} Jawai Unfiltered
      </div>${footerNote ? `
      <div style="font-family:${SANS};font-size:12px;line-height:18px;color:${C.muted};margin-top:10px;">${footerNote}</div>` : ''}
    </td></tr>
  </table>

</td></tr>
</table>
</body>
</html>`;
}

/* ----------------------------- Emails ----------------------------- */

const generateWelcomeEmail = (name) => layout({
  preheader: 'Your Jawai Unfiltered account is ready.',
  chipHtml: chip('Welcome', C.accent, C.accentSoft),
  title: `Welcome to Jawai, ${esc(name || 'friend')}`,
  body: `
    ${p('Your account is ready. You can now book leopard safaris and stays in Jawai and keep track of every booking in one place.')}
    ${spots()}
    ${gap(18)}
    ${button(`${SITE}/safaris`, 'Explore safaris', { bg: C.ink })}
    ${button(`${SITE}/hotels`, 'See stays', { bg: '#ffffff', color: C.ink, border: C.line })}`,
});

// Sent the moment a guest presses "Confirm booking".
const generateBookingEmail = (b) => {
  const isSafari = b.booking_type === 'safari';
  const first = esc(String(b.name || 'there').split(' ')[0]);
  return layout({
    preheader: `We've received your ${isSafari ? 'safari' : 'stay'} request for ${formatDate(b.start_date, { day: 'numeric', month: 'short' })}. We'll confirm it soon.`,
    chipHtml: chip('&#9679;&nbsp; Request received', C.accent, C.accentSoft),
    title: isSafari ? 'Your safari request is in' : 'Your stay request is in',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(`Thank you for choosing Jawai Unfiltered. We've received your ${isSafari ? 'safari' : 'stay'} request and are checking availability. <strong>We'll confirm it as soon as possible</strong> &mdash; you'll get another email once it's confirmed.`)}
      ${tracker(['Requested', 'Confirmed', isSafari ? 'Safari day' : 'Check-in'], 1)}
      ${gap(22)}
      ${bookingCard(b)}
      ${gap(24)}
      ${sectionTitle('What happens next')}
      ${list([
        isSafari ? 'We check jeep and guide availability for your date and slot.' : 'We check room availability for your dates.',
        "You'll get a confirmation email, and we may call or WhatsApp you to finalise details.",
        isSafari
          ? `No payment now. Once we confirm, a small amount secures your jeep &mdash; fully refundable if you cancel at least ${cancelNotice(b.start_date)} before, or you can move it to another safari.`
          : 'No payment is needed right now.',
      ])}
      ${gap(22)}
      ${help}`,
  });
};

// Sent when the admin presses "Confirm" in the admin panel.
const generateFinalConfirmationEmail = (b, { updated = false } = {}) => {
  const isSafari = b.booking_type === 'safari';
  const first = esc(String(b.name || 'there').split(' ')[0]);
  const longDay = (v) => formatDate(v, { weekday: 'long', day: 'numeric', month: 'long' });

  // The one thing they need to remember, shown big.
  const big = isSafari
    ? { label: b.pickup_time ? 'Pickup time' : 'See you on', value: b.pickup_time || longDay(b.start_date),
        sub: b.pickup_time ? `${longDay(b.start_date)}${b.time_slot ? ` · ${slotTitle(b.time_slot)}` : ''}` : slotTitle(b.time_slot) }
    : { label: 'Check-in', value: longDay(b.start_date), sub: `until ${longDay(b.end_date || b.start_date)}` };
  const highlight = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.greenSoft};border-radius:14px;">
      <tr><td align="center" style="padding:18px 14px;">
        <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.green};">${big.label}</div>
        <div style="font-family:${SERIF};font-size:28px;line-height:34px;font-weight:700;color:${C.ink};margin-top:4px;">${esc(big.value)}</div>
        ${big.sub ? `<div style="font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};margin-top:2px;">${esc(big.sub)}</div>` : ''}
      </td></tr>
    </table>`;

  const tips = isSafari
    ? [
        b.pickup_time ? `Be ready 10 minutes before <strong>${esc(b.pickup_time)}</strong>. We'll share the exact pickup point on call or WhatsApp.` : "We'll share the exact pickup time and point on call or WhatsApp.",
        'Wear earthy colours &mdash; khaki, olive or brown blend in best.',
        'Bring binoculars and a camera with zoom; leopards often sit high on the rocks.',
        b.time_slot === 'Morning' ? 'Mornings in the open jeep can be chilly &mdash; carry a warm layer.' : 'Carry a light jacket &mdash; it cools down quickly after sunset.',
        'Keep a photo ID handy.',
        `Change of plans? Cancel at least ${cancelNotice(b.start_date)} before for a full refund within 48 hours, or move it to another safari.`,
      ]
    : [
        "Share your arrival time with us on WhatsApp so we're ready to welcome you.",
        'Keep a photo ID handy for check-in.',
        "Want a leopard safari during your stay? Just reply and we'll set it up.",
      ];

  return layout({
    preheader: `Confirmed for ${formatDate(b.start_date, { weekday: 'short', day: 'numeric', month: 'short' })}${isSafari && b.pickup_time ? `, pickup at ${b.pickup_time}` : ''}. See you in Jawai!`,
    chipHtml: chip(updated ? '&#9201;&nbsp; Pickup time updated' : '&#10003;&nbsp; Booking confirmed', C.green, C.greenSoft),
    title: updated ? 'Your pickup time is set' : isSafari ? 'Your safari is confirmed' : 'Your stay is confirmed',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(isSafari
        ? `Great news &mdash; your leopard safari is <strong>confirmed for ${esc(longDay(b.start_date))}${b.time_slot ? `, ${esc(slotTitle(b.time_slot).toLowerCase())}` : ''}${b.pickup_time ? `, pickup at ${esc(b.pickup_time)}` : ''}</strong>. Your guide and jeep are reserved.`
        : `Great news &mdash; your stay is <strong>confirmed from ${esc(formatDate(b.start_date))} to ${esc(formatDate(b.end_date || b.start_date))}</strong>. We can't wait to host you.`)}
      ${highlight}
      ${gap(20)}
      ${tracker(['Requested', 'Confirmed', isSafari ? 'Safari day' : 'Check-in'], 2)}
      ${gap(22)}
      ${bookingCard(b, { showPhone: false })}
      ${gap(24)}
      ${sectionTitle(isSafari ? 'Before your safari' : 'Before you arrive')}
      ${list(tips, true)}
      ${gap(22)}
      ${help}`,
  });
};

// Sent when the admin rejects a request (was pending) or cancels a confirmed booking.
const generateCancellationEmail = (b, { rejected = false, reason = '' } = {}) => {
  const isSafari = b.booking_type === 'safari';
  const first = esc(String(b.name || 'there').split(' ')[0]);
  const kind = isSafari ? 'safari' : 'stay';
  const on = isSafari ? `on ${formatDate(b.start_date, { weekday: 'long', day: 'numeric', month: 'long' })}` : `from ${formatDate(b.start_date)}`;
  const reasonBox = reason ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.soft};border-left:3px solid ${C.gold};border-radius:8px;">
      <tr><td style="padding:12px 14px;font-family:${SANS};font-size:15px;line-height:22px;color:${C.ink};">${esc(reason)}</td></tr>
    </table>${gap(18)}` : '';
  return layout({
    preheader: rejected
      ? `We couldn't confirm your ${kind} request ${on}. Reply and we'll help you pick another time.`
      : `Your ${kind} ${on} has been cancelled.`,
    chipHtml: chip(rejected ? 'Not available' : 'Booking cancelled', '#9f1239', '#fdecee'),
    title: rejected ? `We couldn't confirm this ${kind}` : `Your ${kind} has been cancelled`,
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(rejected
        ? `We're sorry &mdash; we couldn't confirm your ${kind} request <strong>${esc(on)}</strong>.`
        : `Your ${kind} booking <strong>${esc(on)}</strong> has been cancelled.`)}
      ${reasonBox}
      ${bookingCard(b, { showPhone: false })}
      ${gap(20)}
      ${p(rejected
        ? `Other dates or a different ${isSafari ? 'slot' : 'stay'} often work. Message us and we'll find you the best option.`
        : 'If this is unexpected, or you would like to book another date, just reply or message us.')}
      ${help}`,
  });
};

// Sent the day before a confirmed safari.
const generateReminderEmail = (b) => {
  const first = esc(String(b.name || 'there').split(' ')[0]);
  const longDay = formatDate(b.start_date, { weekday: 'long', day: 'numeric', month: 'long' });
  const highlight = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.accentSoft};border-radius:14px;">
      <tr><td align="center" style="padding:18px 14px;">
        <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.accent};">${b.pickup_time ? 'Tomorrow · pickup at' : 'Tomorrow'}</div>
        <div style="font-family:${SERIF};font-size:28px;line-height:34px;font-weight:700;color:${C.ink};margin-top:4px;">${esc(b.pickup_time || slotTitle(b.time_slot) || longDay)}</div>
        <div style="font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};margin-top:2px;">${esc(`${longDay}${b.pickup_time && b.time_slot ? ` · ${slotTitle(b.time_slot)}` : ''}`)}</div>
      </td></tr>
    </table>`;
  return layout({
    preheader: `Your Jawai safari is tomorrow${b.pickup_time ? ` — pickup at ${b.pickup_time}` : ''}.`,
    chipHtml: chip('&#128006;&nbsp; Safari tomorrow', C.accent, C.accentSoft),
    title: 'See you tomorrow in leopard country',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(`Just a friendly reminder &mdash; your leopard safari is <strong>tomorrow</strong>. Here is everything you need.`)}
      ${highlight}
      ${gap(22)}
      ${bookingCard(b, { showPhone: false })}
      ${gap(24)}
      ${sectionTitle('Quick checklist')}
      ${list([
        b.pickup_time ? `Be ready 10 minutes before <strong>${esc(b.pickup_time)}</strong>.` : "We'll share your exact pickup time and point on call or WhatsApp.",
        'Earthy-coloured clothes, binoculars and a camera with zoom.',
        b.time_slot === 'Morning' ? 'A warm layer &mdash; early mornings in the open jeep are chilly.' : 'A light jacket for after sunset.',
        'Photo ID and some water.',
      ], true)}
      ${gap(22)}
      ${help}`,
  });
};

// Sent once, the day after a safari or check-out: asks for an honest review.
// `link` opens the review form on our website already filled in (name, email,
// what they did, month). Each star in the email opens it with that rating.
// Everyone gets the same email whatever they might think, and the Google
// button (if GOOGLE_REVIEW_URL is set) is offered to every guest, never only
// to happy ones: Google does not allow picking who is asked.
const generateReviewRequestEmail = (b, { link, googleUrl = '' }) => {
  const first = esc(String(b.name || 'there').split(' ')[0]);
  const isSafari = b.booking_type === 'safari';
  const what = esc(b.item_name || (isSafari ? 'safari' : 'stay'));
  const when = formatDate(isSafari ? b.start_date : (b.end_date || b.start_date), { day: 'numeric', month: 'long' });
  const star = (n) => `<a href="${esc(`${link}&stars=${n}`)}" target="_blank" title="${n} star${n > 1 ? 's' : ''}" style="display:inline-block;padding:0 3px;font-size:36px;line-height:40px;color:${C.gold};text-decoration:none;">&#9733;</a>`;
  const stars = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.accentSoft};border-radius:14px;">
      <tr><td align="center" style="padding:18px 10px 16px;">
        <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.accent};">Tap a star to rate us</div>
        <div style="margin-top:6px;white-space:nowrap;">${[1, 2, 3, 4, 5].map(star).join('')}</div>
        <div style="font-family:${SANS};font-size:12px;line-height:16px;color:${C.muted};margin-top:2px;">1 = poor &nbsp;·&nbsp; 5 = wonderful</div>
      </td></tr>
    </table>`;
  return layout({
    preheader: `How was ${isSafari ? 'your safari' : 'your stay'} in Jawai? Two minutes, one honest review.`,
    chipHtml: chip('&#128006;&nbsp; Thank you for visiting', C.accent, C.accentSoft),
    title: isSafari ? 'How was your safari?' : 'How was your stay?',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(`Thank you for joining us for your <strong>${what}</strong> on ${esc(when)}. We hope Jawai was kind to you.`)}
      ${p(`Would you tell other travellers how it went? Good or not so good, an honest review helps them plan, and it tells us what to keep and what to fix.`)}
      ${stars}
      ${gap(18)}
      ${button(link, 'Write my review', { bg: C.ink })}
      ${googleUrl ? button(googleUrl, 'Review us on Google', { bg: '#ffffff', color: C.ink, border: C.line }) : ''}
      ${gap(8)}
      ${p(`It takes about two minutes. You can add up to 3 photos. Only your first name and initial are shown, never your email. Because you booked with us, your review gets a <strong>Verified guest</strong> badge.`, `font-size:14px;line-height:21px;color:${C.muted};`)}
      ${p(`If something went wrong, just reply to this email and it comes straight to us. This is the only time we will ask for a review.`, `font-size:14px;line-height:21px;color:${C.muted};`)}
      ${p(`Thank you,<br/>Team Jawai Unfiltered`, `font-size:14px;line-height:21px;color:${C.muted};margin:0;`)}`,
  });
};

// Alert to us for every new request, with one-tap call / WhatsApp to the guest.
const generateAdminBookingAlert = (b) => {
  const phone = intlDigits(b.contact);
  const waGuest = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${b.name || ''}, this is Jawai Unfiltered about your booking #${b.id}.`)}` : '';
  return layout({
    preheader: `${b.name} · ${b.booking_type} · ${formatDate(b.start_date, { day: 'numeric', month: 'short' })}`,
    chipHtml: chip('New booking request', C.accent, C.accentSoft),
    title: `${esc(b.name || 'Guest')} wants to book`,
    body: `
      ${bookingCard(b, { showPhone: false, kicker: b.booking_type === 'safari' ? 'Safari' : 'Stay' })}
      ${gap(14)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${detail('Email', `<a href="mailto:${esc(b.email)}" style="color:${C.accent};">${esc(b.email)}</a>`)}
        ${detail('Phone', phone ? `<a href="tel:+${phone}" style="color:${C.accent};">${esc(prettyPhone(b.contact))}</a>` : esc(b.contact))}
        ${detail('Account', b.user_type === 'member' ? 'Logged-in member' : 'Guest (not logged in)', '', true)}
      </table>
      ${gap(18)}
      ${phone ? button(waGuest, 'WhatsApp guest', { bg: C.whatsapp }) : ''}
      ${phone ? button(`tel:+${phone}`, 'Call guest', { bg: '#ffffff', color: C.ink, border: C.line }) : ''}
      ${button(`${SITE}/admin/bookings`, 'Open bookings', { bg: C.ink })}`,
  });
};

/* ------------------------------------------------------------------ */
/* Emails written in Admin > Email                                     */
/* ------------------------------------------------------------------ */

// "You got this email because..." + unsubscribe link, for emails sent by hand.
const unsubscribeNote = (url) =>
  `You received this because you booked, enquired or signed up with Jawai Unfiltered.<br><a href="${esc(url)}" style="color:${C.muted};">Unsubscribe</a> from these emails.`;

// Text typed in the admin page -> safe HTML paragraphs.
// A blank line starts a new paragraph; {name} becomes the guest's first name.
function typedText(text, first) {
  return String(text || '').replace(/\r/g, '').trim()
    .split(/\n\s*\n/).filter(Boolean)
    .map((para) => p(esc(para).replace(/\{name\}/gi, first).replace(/\n/g, '<br>')))
    .join('');
}

// "Please review us", sent by hand to anyone (not tied to one booking).
const generateAskReviewEmail = ({ name = '', link, googleUrl = '', note = '', unsubscribeUrl }) => {
  const first = esc(String(name || '').trim().split(/\s+/)[0] || 'there');
  const star = (n) => `<a href="${esc(`${link}&stars=${n}`)}" target="_blank" title="${n} star${n > 1 ? 's' : ''}" style="display:inline-block;padding:0 3px;font-size:36px;line-height:40px;color:${C.gold};text-decoration:none;">&#9733;</a>`;
  return layout({
    preheader: 'Two minutes, one honest review: it helps other travellers find Jawai.',
    chipHtml: chip('&#11088;&nbsp; Your review matters', C.accent, C.accentSoft),
    title: 'Would you review us?',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${note ? typedText(note, first) : `
      ${p('Thank you for being part of the Jawai Unfiltered story. We are a small local team, and reviews from real guests are how new travellers find us and trust us.')}
      ${p('Would you take two minutes to share your experience? Good or not so good, every honest word helps.')}`}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.accentSoft};border-radius:14px;">
        <tr><td align="center" style="padding:18px 10px 16px;">
          <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.accent};">Tap a star to rate us</div>
          <div style="margin-top:6px;white-space:nowrap;">${[1, 2, 3, 4, 5].map(star).join('')}</div>
          <div style="font-family:${SANS};font-size:12px;line-height:16px;color:${C.muted};margin-top:2px;">1 = poor &nbsp;·&nbsp; 5 = wonderful</div>
        </td></tr>
      </table>
      ${gap(18)}
      ${button(link, 'Write my review', { bg: C.ink })}
      ${googleUrl ? button(googleUrl, 'Review us on Google', { bg: '#ffffff', color: C.ink, border: C.line }) : ''}
      ${gap(8)}
      ${p('You can add up to 3 photos. Only your first name and initial are shown, never your email. If you booked with us, use the same email to get the <strong>Verified guest</strong> badge.', `font-size:14px;line-height:21px;color:${C.muted};`)}
      ${p('Thank you,<br/>Team Jawai Unfiltered', `font-size:14px;line-height:21px;color:${C.muted};margin:0;`)}`,
    footerNote: unsubscribeUrl ? unsubscribeNote(unsubscribeUrl) : '',
  });
};

// Any email written in the admin page: heading, message, optional button.
const generateCustomEmail = ({ name = '', heading = '', message = '', buttonLabel = '', buttonUrl = '', unsubscribeUrl }) => {
  const first = esc(String(name || '').trim().split(/\s+/)[0] || 'there');
  const startsWithGreeting = /^\s*(hi|hello|dear|namaste)\b/i.test(message);
  return layout({
    preheader: String(message || '').replace(/\{name\}/gi, first).replace(/\s+/g, ' ').slice(0, 110),
    title: esc(heading).replace(/\{name\}/gi, first),
    body: `
      ${startsWithGreeting ? '' : p(`Hi ${first},`, 'font-weight:700;')}
      ${typedText(message, first)}
      ${buttonLabel && buttonUrl ? `${gap(6)}${button(esc(buttonUrl), esc(buttonLabel), { bg: C.ink })}` : ''}
      ${gap(10)}
      ${help}`,
    footerNote: unsubscribeUrl ? unsubscribeNote(unsubscribeUrl) : '',
  });
};

// Tell the server bot when emails fail (at most once every 30 minutes),
// so a broken email key is noticed the same day, not weeks later.
let lastEmailAlert = 0;
function emailFailed(subject, reason) {
  if (Date.now() - lastEmailAlert < 30 * 60 * 1000) return;
  lastEmailAlert = Date.now();
  const tg = require('./telegram'); // loaded here to keep the two files independent
  tg.alertInBackground(tg.lines(
    '📧 <b>Email failed to send</b>',
    `Subject: ${tg.esc(String(subject || '').slice(0, 140))}`,
    `Reason: ${tg.esc(String(reason || 'unknown').slice(0, 300))}`,
    '',
    'Guests may not be getting booking emails. Check the Resend key / account.',
  ), 'server');
}

// opts.copy = false: no hidden copy to EMAIL_COPY_TO (bulk emails from Admin > Email).
// opts.headers: extra email headers, e.g. List-Unsubscribe.
async function sendNotification(to, subject, html, opts = {}) {
  if (!resend) {
    console.error('❌ Email not sent: RESEND_API_KEY is missing.');
    emailFailed(subject, 'RESEND_API_KEY is missing on the server');
    return false;
  }
  try {
    const { data, error } = await resend.emails.send({
      from: FROM,
      to: [to],
      replyTo: REPLY_TO,
      ...(opts.headers ? { headers: opts.headers } : {}),
      ...(COPY_TO.length && opts.copy !== false ? { bcc: COPY_TO.filter((e) => e.toLowerCase() !== String(to).toLowerCase()) } : {}),
      subject,
      html,
    });
    if (error) {
      console.error('❌ Resend API Error:', error);
      emailFailed(subject, error.message || error.name || JSON.stringify(error));
      return false;
    }
    console.log('✅ Email sent via Resend:', data.id, '→', subject);
    return true;
  } catch (error) {
    console.error('❌ Notification Crash:', error.message);
    emailFailed(subject, error.message);
    return false;
  }
}

module.exports = {
  sendNotification,
  generateBookingEmail,
  generateWelcomeEmail,
  generateFinalConfirmationEmail,
  generateAdminBookingAlert,
  generateCancellationEmail,
  generateReminderEmail,
  generateReviewRequestEmail,
  generateAskReviewEmail,
  generateCustomEmail,
  ADMIN_EMAIL,
};
