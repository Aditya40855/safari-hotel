const { Resend } = require('resend');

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
// Email pictures live in frontend/public/email/ and are served by the website.
const ASSETS = `${(process.env.EMAIL_ASSET_BASE || SITE).replace(/\/$/, '')}/email`;
const PHONE_DISPLAY = '+91 77425 40855';
const PHONE_TEL = 'tel:+917742540855';
const WHATSAPP = 'https://wa.me/917742540855';

// What each safari slot means. Edit here if the timings change.
const SLOT_TIMES = {
  Morning: { title: 'Morning safari', hint: 'Starts around sunrise' },
  Evening: { title: 'Evening safari', hint: 'Afternoon till sunset' },
};

// Jawai palette (same as the website).
const C = {
  page: '#f4ece0',      // sand-100
  card: '#ffffff',
  soft: '#fbf7f1',      // sand-50
  line: '#e9dcc8',      // sand-200
  ink: '#2b2420',
  muted: '#6f6761',     // stone-500
  saffron: '#ef8f35',   // saffron-500
  saffronDark: '#a84f15', // saffron-700
  dusk: '#1a1226',      // dusk-900
  duskSoft: '#2a1a33',  // dusk-800
  green: '#15803d',
  whatsapp: '#1f9d55',
};
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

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

// A button that works in Gmail, Apple Mail and Outlook.
const button = (href, label, bg, color = '#ffffff') => `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn" style="display:inline-table;margin:6px 4px;">
    <tr><td align="center" bgcolor="${bg}" style="border-radius:999px;background:${bg};">
      <a href="${href}" target="_blank" style="display:inline-block;padding:13px 24px;font-family:${SANS};font-size:14px;font-weight:700;line-height:18px;color:${color};text-decoration:none;border-radius:999px;">${label}</a>
    </td></tr>
  </table>`;

// Three-step progress: done steps are filled, the current one glows.
function tracker(steps, current) {
  const dot = (i) => {
    const done = i < current, now = i === current;
    const bg = done ? C.saffron : now ? C.dusk : '#ffffff';
    const border = done ? C.saffron : now ? C.dusk : C.line;
    const color = done || now ? '#ffffff' : C.muted;
    const mark = done ? '&#10003;' : String(i + 1);
    return `<td width="32" align="center" style="padding:0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="30" height="30" align="center" valign="middle" style="width:30px;height:30px;border-radius:50%;background:${bg};border:2px solid ${border};font-family:${SANS};font-size:13px;font-weight:700;color:${color};line-height:30px;">${mark}</td>
      </tr></table></td>`;
  };
  const bar = (i) => `<td style="padding:0 6px;"><div style="height:3px;line-height:3px;font-size:0;border-radius:3px;background:${i < current ? C.saffron : C.line};">&nbsp;</div></td>`;
  const align = ['left', 'center', 'right'];
  const label = (i) => `<td width="33%" align="${align[i]}" valign="top" style="padding-top:8px;font-family:${SANS};font-size:12px;line-height:16px;font-weight:${i === current ? 700 : 500};color:${i <= current ? C.ink : C.muted};">${steps[i]}</td>`;
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px;">
    <tr>${dot(0)}${bar(0)}${dot(1)}${bar(1)}${dot(2)}</tr>
  </table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;">
    <tr>${label(0)}${label(1)}${label(2)}</tr>
  </table>`;
}

// One fact in the booking card: small label, large value, optional hint.
const fact = (label, value, hint = '') => `
  <td class="col" width="50%" valign="top" style="padding:14px 18px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${C.muted};">${label}</div>
    <div style="font-family:${SERIF};font-size:18px;line-height:24px;color:${C.ink};margin-top:4px;">${value}</div>
    ${hint ? `<div style="font-family:${SANS};font-size:12px;line-height:16px;color:${C.muted};margin-top:2px;">${hint}</div>` : ''}
  </td>`;

const factRows = (cells) => {
  const list = cells.filter(Boolean);
  let out = '';
  for (let i = 0; i < list.length; i += 2) {
    out += `<tr>${list[i]}${list[i + 1] || '<td class="col" width="50%" style="padding:0;"></td>'}</tr>`;
  }
  return out;
};

// The "ticket": the booking at a glance.
function ticket(b, { showPhone = true, highlight = '', kicker = '' } = {}) {
  const isSafari = b.booking_type === 'safari';
  const price = money(b.amount);
  const nights = !isSafari ? nightsBetween(b.start_date, b.end_date) : 0;
  const guests = `${Number(b.guests) || 1} ${Number(b.guests) === 1 ? 'guest' : 'guests'}`;
  const cells = isSafari
    ? [
        fact('Date', esc(formatDate(b.start_date))),
        fact('Timing', esc(slotTitle(b.time_slot) || 'To be shared'), esc(b.pickup_time ? `Pickup at ${b.pickup_time}` : slotHint(b.time_slot))),
        fact('Guests', esc(guests)),
        price ? fact('Price', esc(price)) : '',
        showPhone && b.contact ? fact('Phone', esc(b.contact)) : '',
      ]
    : [
        fact('Check-in', esc(formatDate(b.start_date))),
        fact('Check-out', esc(formatDate(b.end_date || b.start_date)), nights > 0 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : ''),
        fact('Guests', esc(guests)),
        price ? fact('Price', esc(price), 'per night') : '',
        showPhone && b.contact ? fact('Phone', esc(b.contact)) : '',
      ];
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.line};border-radius:16px;background:${C.soft};border-collapse:separate;overflow:hidden;">
    <tr><td style="padding:18px 18px 14px;border-bottom:2px dashed ${C.line};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle">
          <div style="font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;color:${C.saffronDark};">${kicker || (isSafari ? 'Your safari' : 'Your stay')}</div>
          <div style="font-family:${SERIF};font-size:22px;line-height:28px;font-weight:700;color:${C.ink};margin-top:2px;">${esc(b.item_name || (isSafari ? 'Jawai Leopard Safari' : 'Jawai Stay'))}</div>
        </td>
        <td valign="middle" align="right" style="white-space:nowrap;">
          <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#ffffff;border:1px solid ${C.line};font-family:${SANS};font-size:12px;font-weight:700;color:${C.ink};">#${esc(b.id)}</span>
        </td>
      </tr></table>
    </td></tr>
    ${highlight}
    <tr><td style="padding:4px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${factRows(cells)}</table>
    </td></tr>
  </table>`;
}

// Small numbered or ticked list.
const list = (items, mark) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${items.map((t, i) => `<tr>
      <td width="34" valign="top" style="padding:7px 0;">
        <div style="width:24px;height:24px;line-height:24px;border-radius:50%;background:#fdf0e1;color:${C.saffronDark};font-family:${SANS};font-size:12px;font-weight:700;text-align:center;">${mark === 'tick' ? '&#10003;' : i + 1}</div>
      </td>
      <td valign="top" style="padding:9px 0 7px;font-family:${SANS};font-size:15px;line-height:22px;color:${C.ink};">${t}</td>
    </tr>`).join('')}
  </table>`;

const sectionTitle = (t) => `<div style="font-family:${SERIF};font-size:20px;line-height:26px;font-weight:700;color:${C.ink};margin:0 0 6px;">${t}</div>`;

const help = `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.soft};border-radius:16px;">
    <tr><td align="center" style="padding:22px 18px;">
      <div style="font-family:${SERIF};font-size:18px;color:${C.ink};font-weight:700;">Questions? We're a message away.</div>
      <div style="font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};margin:4px 0 10px;">Reply to this email, call or WhatsApp us &mdash; we usually answer quickly.</div>
      ${button(WHATSAPP, 'WhatsApp us', C.whatsapp)}${button(PHONE_TEL, `Call ${PHONE_DISPLAY}`, C.dusk)}
    </td></tr>
  </table>`;

/**
 * The shell every email shares: logo bar, optional photo with a headline band,
 * white body and the dark footer.
 */
function layout({ preheader = '', hero = '', heroAlt = '', badge = '', badgeColor = C.saffron, title = '', body = '' }) {
  const heroBlock = hero ? `
    <tr><td style="padding:0;line-height:0;font-size:0;">
      <img src="${ASSETS}/${hero}" width="600" alt="${esc(heroAlt)}" class="hero" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:20px 20px 0 0;">
    </td></tr>` : '';
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Jawai Unfiltered</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; background:${C.page}; -webkit-text-size-adjust:100%; }
  a { color:${C.saffronDark}; }
  @media only screen and (max-width:620px) {
    .wrap { width:100% !important; }
    .px { padding-left:20px !important; padding-right:20px !important; }
    .col { display:block !important; width:100% !important; box-sizing:border-box; }
    .h1 { font-size:26px !important; line-height:32px !important; }
    .hero { border-radius:0 !important; }
    .card { border-radius:0 !important; }
    .btn { display:table !important; width:100% !important; margin:8px 0 !important; }
    .btn a { display:block !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" style="padding:24px 10px 32px;" class="outer">

  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="wrap" style="width:600px;max-width:600px;">
    <!-- Logo bar -->
    <tr><td style="padding:0 6px 18px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle" width="46"><a href="${SITE}"><img src="${ASSETS}/logo.png" width="40" height="40" alt="Jawai Unfiltered" style="display:block;border:0;border-radius:10px;"></a></td>
        <td valign="middle" style="padding-left:10px;">
          <div style="font-family:${SERIF};font-size:18px;font-weight:700;letter-spacing:0.5px;color:${C.ink};">Jawai Unfiltered</div>
          <div style="font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:${C.muted};">Leopard country &middot; Rajasthan</div>
        </td>
      </tr></table>
    </td></tr>

    <tr><td>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="card" bgcolor="${C.card}" style="background:${C.card};border-radius:20px;border-collapse:separate;box-shadow:0 10px 30px rgba(42,26,51,0.08);">
        ${heroBlock}
        <!-- Headline band -->
        <tr><td class="px" bgcolor="${C.dusk}" style="background:${C.dusk};padding:26px 36px 28px;${hero ? '' : 'border-radius:20px 20px 0 0;'}">
          ${badge ? `<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${badgeColor};font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;color:#ffffff;">${badge}</span>` : ''}
          <div class="h1" style="font-family:${SERIF};font-size:30px;line-height:38px;font-weight:700;color:#ffffff;margin-top:${badge ? '14px' : '0'};">${title}</div>
        </td></tr>
        <tr><td style="height:4px;line-height:4px;font-size:0;background:${C.saffron};" bgcolor="${C.saffron}">&nbsp;</td></tr>
        <!-- Body -->
        <tr><td class="px" style="padding:30px 36px 34px;">${body}</td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:22px 6px 0;" align="center">
      <div style="font-family:${SERIF};font-size:15px;font-style:italic;color:${C.ink};">Where leopards walk the granite hills.</div>
      <div style="font-family:${SANS};font-size:12px;line-height:20px;color:${C.muted};margin-top:10px;">
        <a href="${SITE}/safaris" style="color:${C.ink};text-decoration:none;font-weight:700;">Safaris</a> &nbsp;&middot;&nbsp;
        <a href="${SITE}/hotels" style="color:${C.ink};text-decoration:none;font-weight:700;">Stays</a> &nbsp;&middot;&nbsp;
        <a href="${SITE}/jawai-guide" style="color:${C.ink};text-decoration:none;font-weight:700;">Jawai Guide</a><br>
        Jawai Bandh, Pali, Rajasthan, India &middot; <a href="${PHONE_TEL}" style="color:${C.muted};">${PHONE_DISPLAY}</a><br>
        &copy; ${new Date().getFullYear()} Jawai Unfiltered
      </div>
    </td></tr>
  </table>

</td></tr>
</table>
</body>
</html>`;
}

const p = (html, extra = '') => `<p style="margin:0 0 18px;font-family:${SANS};font-size:16px;line-height:25px;color:${C.ink};${extra}">${html}</p>`;
const gap = (h = 26) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`;

/* ----------------------------- Emails ----------------------------- */

const generateWelcomeEmail = (name) => layout({
  preheader: 'Your Jawai Unfiltered account is ready.',
  hero: 'hero-safari.jpg',
  heroAlt: 'Safari jeep on the granite hills of Jawai at golden hour',
  badge: 'Welcome',
  title: `Welcome to Jawai, ${esc(name || 'friend')}`,
  body: `
    ${p('Your account is ready. You can now book leopard safaris and stays in Jawai and keep track of every booking in one place.')}
    <div style="text-align:center;">${button(`${SITE}/safaris`, 'Explore safaris', C.saffronDark)}${button(`${SITE}/hotels`, 'See stays', C.dusk)}</div>
    ${gap(22)}${help}`,
});

// Sent the moment a guest presses "Confirm booking".
const generateBookingEmail = (b) => {
  const isSafari = b.booking_type === 'safari';
  const first = esc(String(b.name || 'there').split(' ')[0]);
  return layout({
    preheader: `We've received your ${isSafari ? 'safari' : 'stay'} request for ${formatDate(b.start_date, { day: 'numeric', month: 'short' })}. We'll confirm it soon.`,
    hero: isSafari ? 'hero-safari.jpg' : 'hero-stay.jpg',
    heroAlt: isSafari ? 'Safari jeep on the granite hills of Jawai at golden hour' : 'Sundowner set up beside Jawai lake',
    badge: '&#9679;&nbsp; Request received',
    badgeColor: C.saffronDark,
    title: isSafari ? 'Your Jawai safari request is in' : 'Your Jawai stay request is in',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(`Thank you for choosing Jawai Unfiltered. We've received your ${isSafari ? 'safari' : 'stay'} request and our team is checking availability right now. <strong>We'll confirm it as soon as possible</strong> &mdash; you'll get another email the moment it's confirmed.`)}
      ${tracker(['Requested', 'Confirmed', isSafari ? 'Safari day' : 'Check-in'], 1)}
      ${gap(24)}
      ${ticket(b)}
      ${gap(28)}
      ${sectionTitle('What happens next')}
      ${list([
        isSafari ? 'We check jeep and guide availability for your date and slot.' : 'We check room availability for your dates.',
        "You'll get a confirmation email, and we may call or WhatsApp you to finalise details.",
        'No payment is needed right now.',
      ])}
      ${gap(26)}
      ${help}`,
  });
};

// Sent when the admin presses "Confirm" in the admin panel.
const generateFinalConfirmationEmail = (b) => {
  const isSafari = b.booking_type === 'safari';
  const first = esc(String(b.name || 'there').split(' ')[0]);
  const whenShort = formatDate(b.start_date, { weekday: 'long', day: 'numeric', month: 'long' });

  // Big "when" panel inside the ticket.
  const bigTime = isSafari ? (b.pickup_time ? esc(b.pickup_time) : esc(slotTitle(b.time_slot) || '')) : '';
  const highlight = `
    <tr><td align="center" style="padding:22px 18px 18px;border-bottom:2px dashed ${C.line};background:#ffffff;">
      <div style="font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;color:${C.green};">${isSafari ? (b.pickup_time ? 'Pickup time' : 'See you on') : 'Check-in'}</div>
      <div style="font-family:${SERIF};font-size:30px;line-height:38px;font-weight:700;color:${C.ink};margin-top:4px;">${isSafari && bigTime ? bigTime : esc(whenShort)}</div>
      <div style="font-family:${SANS};font-size:14px;line-height:20px;color:${C.muted};margin-top:2px;">${isSafari ? esc(`${whenShort}${b.pickup_time && b.time_slot ? ` · ${slotTitle(b.time_slot)}` : ''}`) : esc(`until ${formatDate(b.end_date || b.start_date, { weekday: 'long', day: 'numeric', month: 'long' })}`)}</div>
    </td></tr>`;

  const tips = isSafari
    ? [
        b.pickup_time ? `Be ready 10 minutes before <strong>${esc(b.pickup_time)}</strong>. We'll share the exact pickup point on call or WhatsApp.` : "We'll share the exact pickup time and point on call or WhatsApp.",
        'Wear earthy colours &mdash; khaki, olive or brown blend in best.',
        'Bring binoculars and a camera with zoom; leopards often sit high on the rocks.',
        b.time_slot === 'Morning' ? 'Mornings in the open jeep can be chilly &mdash; carry a warm layer.' : 'Carry a light jacket &mdash; it cools down quickly after sunset.',
        'Keep a photo ID handy.',
      ]
    : [
        "Share your arrival time with us on WhatsApp so we're ready to welcome you.",
        'Keep a photo ID handy for check-in.',
        'Want a leopard safari during your stay? Just reply and we\'ll set it up.',
      ];

  return layout({
    preheader: `Confirmed for ${formatDate(b.start_date, { weekday: 'short', day: 'numeric', month: 'short' })}${isSafari && b.pickup_time ? `, pickup at ${b.pickup_time}` : ''}. See you in Jawai!`,
    hero: isSafari ? 'hero-safari.jpg' : 'hero-stay.jpg',
    heroAlt: isSafari ? 'Safari jeep on the granite hills of Jawai at golden hour' : 'Sundowner set up beside Jawai lake',
    badge: '&#10003;&nbsp; Booking confirmed',
    badgeColor: C.green,
    title: isSafari ? 'Pack your binoculars &mdash; your safari is confirmed' : 'Your Jawai stay is confirmed',
    body: `
      ${p(`Hi ${first},`, 'font-weight:700;')}
      ${p(isSafari
        ? `Great news &mdash; your leopard safari is <strong>confirmed for ${esc(whenShort)}${b.time_slot ? `, ${esc(slotTitle(b.time_slot).toLowerCase())}` : ''}${b.pickup_time ? `, pickup at ${esc(b.pickup_time)}` : ''}</strong>. Our guide and jeep are reserved for you.`
        : `Great news &mdash; your stay is <strong>confirmed from ${esc(formatDate(b.start_date))} to ${esc(formatDate(b.end_date || b.start_date))}</strong>. We can't wait to host you.`)}
      ${tracker(['Requested', 'Confirmed', isSafari ? 'Safari day' : 'Check-in'], 2)}
      ${gap(24)}
      ${ticket(b, { showPhone: false, highlight })}
      ${gap(28)}
      ${sectionTitle(isSafari ? 'Before your safari' : 'Before you arrive')}
      ${list(tips, 'tick')}
      ${gap(26)}
      ${help}`,
  });
};

// Alert to us for every new request, with one-tap call / WhatsApp to the guest.
const generateAdminBookingAlert = (b) => {
  const phone = String(b.contact || '').replace(/\D/g, '');
  const waGuest = phone ? `https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(`Hello ${b.name || ''}, this is Jawai Unfiltered about your booking #${b.id}.`)}` : '';
  return layout({
    preheader: `${b.name} · ${b.booking_type} · ${formatDate(b.start_date, { day: 'numeric', month: 'short' })}`,
    badge: 'New booking request',
    badgeColor: C.saffronDark,
    title: `${esc(b.name || 'Guest')} wants to book`,
    body: `
      ${ticket(b, { showPhone: false, kicker: b.booking_type === 'safari' ? 'Safari' : 'Stay' })}
      ${gap(18)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:${SANS};font-size:14px;line-height:22px;color:${C.ink};">
        <tr><td style="padding:4px 0;color:${C.muted};" width="110">Email</td><td style="padding:4px 0;"><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></td></tr>
        <tr><td style="padding:4px 0;color:${C.muted};">Phone</td><td style="padding:4px 0;"><a href="tel:+91${esc(phone.slice(-10))}">${esc(b.contact)}</a></td></tr>
        <tr><td style="padding:4px 0;color:${C.muted};">Account</td><td style="padding:4px 0;">${b.user_type === 'member' ? 'Logged-in member' : 'Guest (not logged in)'}</td></tr>
      </table>
      ${gap(18)}
      <div style="text-align:center;">
        ${button(`${SITE}/admin/bookings`, 'Open bookings', C.dusk)}
        ${phone ? button(waGuest, 'WhatsApp guest', C.whatsapp) : ''}
        ${phone ? button(`tel:+91${phone.slice(-10)}`, 'Call guest', C.saffronDark) : ''}
      </div>`,
  });
};

async function sendNotification(to, subject, html) {
  if (!resend) {
    console.error('❌ Email not sent: RESEND_API_KEY is missing.');
    return false;
  }
  try {
    const { data, error } = await resend.emails.send({
      from: FROM,
      to: [to],
      replyTo: REPLY_TO,
      ...(COPY_TO.length ? { bcc: COPY_TO.filter((e) => e.toLowerCase() !== String(to).toLowerCase()) } : {}),
      subject,
      html,
    });
    if (error) {
      console.error('❌ Resend API Error:', error);
      return false;
    }
    console.log('✅ Email sent via Resend:', data.id, '→', subject);
    return true;
  } catch (error) {
    console.error('❌ Notification Crash:', error.message);
    return false;
  }
}

module.exports = {
  sendNotification,
  generateBookingEmail,
  generateWelcomeEmail,
  generateFinalConfirmationEmail,
  generateAdminBookingAlert,
  ADMIN_EMAIL,
};
