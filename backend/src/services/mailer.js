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
const PHONE_DISPLAY = '+91 77425 40855';
const WHATSAPP = 'https://wa.me/917742540855';

// What each safari slot means. Edit here if the timings change.
const SLOT_TIMES = {
  Morning: 'Morning safari (starts around sunrise)',
  Evening: 'Evening safari (afternoon till sunset)',
};

const COLORS = {
  primary: '#1a1a1a',
  accent: '#a68546',
  green: '#15803d',
  border: '#e5e5e5',
  bgSection: '#fcfcfc',
  textMain: '#333333',
  textMuted: '#666666',
};

// Anything a customer typed must be escaped before it goes into the HTML.
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Dates come either as "2026-12-20" (from the form) or as a Date (from MySQL,
// built at local midnight). Read the calendar day itself so the timezone can
// never shift it by a day.
function formatDate(value) {
  if (!value) return '';
  let y, m, d;
  if (value instanceof Date) {
    if (isNaN(value)) return '';
    y = value.getFullYear(); m = value.getMonth() + 1; d = value.getDate();
  } else {
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return String(value);
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
  });
}

const money = (n) => (n === null || n === undefined || n === '' || isNaN(Number(n)))
  ? null : `₹${Number(n).toLocaleString('en-IN')}`;

const slotLabel = (slot) => SLOT_TIMES[slot] || slot || '';

const getBaseLayout = (content) => `
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #ffffff; color: ${COLORS.textMain}; }
        .main-container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .header { padding-bottom: 30px; border-bottom: 2px solid ${COLORS.primary}; margin-bottom: 40px; }
        .brand-name { font-size: 20px; font-weight: bold; letter-spacing: 4px; text-transform: uppercase; color: ${COLORS.primary}; margin: 0; }
        .status-header { display: inline-block; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 12px; border: 1px solid ${COLORS.border}; margin-bottom: 30px; }
        .data-grid { width: 100%; border-collapse: collapse; margin: 30px 0; border: 1px solid ${COLORS.border}; }
        .data-row { border-bottom: 1px solid ${COLORS.border}; }
        .data-label { padding: 14px 16px; font-size: 12px; font-weight: bold; text-transform: uppercase; color: ${COLORS.textMuted}; background-color: ${COLORS.bgSection}; width: 35%; }
        .data-value { padding: 14px 16px; font-size: 14px; font-weight: 500; color: ${COLORS.primary}; }
        .btn-action { display: inline-block; background-color: ${COLORS.primary}; color: #ffffff !important; padding: 16px 35px; text-decoration: none; font-size: 12px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; margin-top: 10px; }
        .note { font-size: 13px; color: ${COLORS.textMuted}; line-height: 1.6; }
        .footer { margin-top: 60px; padding-top: 30px; border-top: 1px solid ${COLORS.border}; font-size: 11px; color: #999999; }
    </style>
</head>
<body>
    <div class="main-container">
        <div class="header"><h1 class="brand-name">Jawai Unfiltered</h1></div>
        <div class="content-area">${content}</div>
        <div class="footer">
            <strong>JAWAI UNFILTERED</strong><br>
            Jawai, Pali, Rajasthan, India<br>
            ${PHONE_DISPLAY} &middot; <a href="${SITE}" style="color:#999999;">jawaiunfiltered.com</a><br><br>
            &copy; ${new Date().getFullYear()} All Rights Reserved.
        </div>
    </div>
</body>
</html>
`;

const row = (label, value, style = '') => value
  ? `<tr class="data-row"><td class="data-label">${label}</td><td class="data-value"${style ? ` style="${style}"` : ''}>${value}</td></tr>`
  : '';

const helpLine = `
  <p class="note">Questions or changes? Reply to this email, call <a href="tel:+917742540855">${PHONE_DISPLAY}</a>
  or <a href="${WHATSAPP}">message us on WhatsApp</a>.</p>`;

// The rows both booking emails share. `b` is a booking:
// { id, booking_type, item_name, start_date, end_date, time_slot, guests, contact, amount, pickup_time }
function bookingRows(b, { showPhone = true } = {}) {
  const isSafari = b.booking_type === 'safari';
  const price = money(b.amount);
  const dates = isSafari || !b.end_date || formatDate(b.end_date) === formatDate(b.start_date)
    ? row('Date', esc(formatDate(b.start_date)))
    : row('Check-in', esc(formatDate(b.start_date))) + row('Check-out', esc(formatDate(b.end_date)));
  const timing = isSafari
    ? row('Timing', esc(b.pickup_time ? `${slotLabel(b.time_slot)} – pickup at ${b.pickup_time}` : slotLabel(b.time_slot)))
    : '';
  return [
    row('Booking ID', `#${esc(b.id)}`),
    row(isSafari ? 'Safari' : 'Stay', esc(b.item_name || (isSafari ? 'Jawai Safari' : 'Jawai Stay'))),
    dates,
    timing,
    row('Guests', esc(`${b.guests || 1} ${Number(b.guests) === 1 ? 'guest' : 'guests'}`)),
    showPhone ? row('Phone', esc(b.contact)) : '',
    price ? row(isSafari ? 'Price' : 'Price per night', esc(price)) : '',
  ].join('');
}

const generateWelcomeEmail = (name) => {
  const content = `
    <div class="status-header">MEMBERSHIP ACTIVATED</div>
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 20px 0; color: ${COLORS.primary};">Greetings, ${esc(name)}.</h2>
    <p>Your account with Jawai Unfiltered is now active. You can now book safaris and stays and track your bookings in one place.</p>
    <a href="${SITE}/login" class="btn-action">Go to your account</a>
  `;
  return getBaseLayout(content);
};

// Sent the moment a guest presses "Confirm booking".
const generateBookingEmail = (b) => {
  const what = b.booking_type === 'safari' ? 'safari' : 'stay';
  const content = `
    <div class="status-header" style="color: ${COLORS.accent}; border-color: ${COLORS.accent};">REQUEST RECEIVED</div>
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 20px 0; color: ${COLORS.primary};">We have your booking request</h2>
    <p>Dear ${esc(b.name || 'Guest')}, thank you for booking with Jawai Unfiltered. Your ${what} booking request has been received.
    We are checking availability and will confirm it as soon as possible &mdash; you will get another email once it is confirmed.</p>
    <table class="data-grid">${bookingRows(b)}</table>
    <p class="note">This is not yet a confirmation. No payment is needed right now.</p>
    ${helpLine}
  `;
  return getBaseLayout(content);
};

// Sent when the admin presses "Confirm" in the admin panel.
const generateFinalConfirmationEmail = (b) => {
  const isSafari = b.booking_type === 'safari';
  const when = isSafari
    ? `on <strong>${esc(formatDate(b.start_date))}</strong>${b.time_slot ? `, <strong>${esc(slotLabel(b.time_slot))}</strong>` : ''}${b.pickup_time ? `, pickup at <strong>${esc(b.pickup_time)}</strong>` : ''}`
    : `from <strong>${esc(formatDate(b.start_date))}</strong>${b.end_date ? ` to <strong>${esc(formatDate(b.end_date))}</strong>` : ''}`;
  const content = `
    <div class="status-header" style="color: ${COLORS.green}; border-color: ${COLORS.green};">BOOKING CONFIRMED</div>
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 20px 0; color: ${COLORS.primary};">Your ${isSafari ? 'safari' : 'stay'} is confirmed</h2>
    <p>Dear ${esc(b.name || 'Guest')}, good news &mdash; your ${isSafari ? 'safari' : 'stay'} is confirmed ${when}.</p>
    <table class="data-grid">${bookingRows(b, { showPhone: false })}</table>
    ${isSafari ? '<p class="note">Please be ready 10 minutes before pickup. Our team will call or WhatsApp you with the exact pickup point.</p>' : ''}
    ${helpLine}
  `;
  return getBaseLayout(content);
};

// Short alert to us for every new request.
const generateAdminBookingAlert = (b) => getBaseLayout(`
  <div class="status-header" style="color: ${COLORS.accent}; border-color: ${COLORS.accent};">NEW BOOKING REQUEST</div>
  <table class="data-grid">
    ${row('Name', esc(b.name))}
    ${row('Email', esc(b.email))}
    ${bookingRows(b)}
    ${row('Account', esc(b.user_type === 'member' ? 'Logged-in member' : 'Guest (not logged in)'))}
  </table>
  <a href="${SITE}/admin/bookings" class="btn-action">Open bookings</a>
`);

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
