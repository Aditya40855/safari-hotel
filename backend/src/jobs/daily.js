// Scheduled Telegram messages for the owner (India time):
//   07:00        morning brief: today's safaris and check-ins, what's waiting
//   10/13/16/19  follow-up nudge, only if requests have waited 3+ hours
//   21:00        tomorrow's plan, with missing pickup times and pending ones
//   21:00        security summary (spam blocked, failed logins) if any
//   Mon 09:00    weekly report
// Each message is claimed in the scheduled_runs table before it is sent,
// so a restart or a second server can never send it twice.

const tg = require('../services/telegram');
const security = require('../services/security');

const { esc, money, dayLabel, lines, SITE } = tg;

module.exports = function startDailyJobs({ db, istDate, plainBooking, BOOKING_LIST_SQL }) {
  const istParts = () => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false, weekday: 'short' })
        .formatToParts(new Date()).map((x) => [x.type, x.value])
    );
    return { hour: Number(p.hour) % 24, weekday: p.weekday };
  };

  // true once per job + key (e.g. "morning" + "2026-12-20").
  async function claim(job, key) {
    await db.query('INSERT IGNORE INTO scheduled_runs (job, last_key, ran_at) VALUES (?, ?, NOW())', [job, '']);
    const r = await db.query('UPDATE scheduled_runs SET last_key = ?, ran_at = NOW() WHERE job = ? AND last_key <> ?', [key, job, key]);
    return r.rows.affectedRows === 1;
  }
  async function release(job) {
    await db.query("UPDATE scheduled_runs SET last_key = '' WHERE job = ?", [job]);
  }

  const bookingsOn = async (day) => {
    const r = await db.query(
      `${BOOKING_LIST_SQL} WHERE b.status IN ('pending','confirmed') AND b.start_date = ?`, [day]);
    return r.rows.map(plainBooking);
  };
  const pendingList = async () => {
    const r = await db.query(`${BOOKING_LIST_SQL} WHERE b.status = 'pending' AND b.start_date >= ? ORDER BY b.created_at`, [istDate(0)]);
    return r.rows.map(plainBooking);
  };
  const newPlans = async (olderThanHours = 0) => {
    const r = await db.query(
      `SELECT id, guest_name, guest_phone, stay_name, safari_name, created_at FROM booking_requests
       WHERE status = 'new' AND created_at <= NOW() - INTERVAL ? HOUR ORDER BY created_at`, [olderThanHours]);
    return r.rows;
  };

  const phoneShort = (v) => {
    const d = String(v || '').replace(/\D/g, '').slice(-10);
    return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : esc(v || '');
  };
  const waited = (ts) => {
    const h = Math.floor((Date.now() - new Date(ts).getTime()) / 3600000);
    return h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${h} h` : 'under 1 h';
  };
  const jeepsOf = (b) => Math.max(1, Math.ceil((Number(b.guests) || 1) / 7));

  function safariLine(b) {
    const ok = b.status === 'confirmed';
    return `• ${ok ? (b.pickup_time ? `⏰ ${esc(b.pickup_time)}` : '⚠️ no pickup time') : '⏳ pending'} · <b>${esc(b.name)}</b> · ${b.guests} guest${b.guests > 1 ? 's' : ''}${jeepsOf(b) > 1 ? ` (${jeepsOf(b)} jeeps)` : ''}\n   ${esc(b.item_name || 'Safari')} · ${phoneShort(b.contact)}`;
  }
  function dayPlan(list) {
    const safaris = list.filter((b) => b.booking_type === 'safari');
    const stays = list.filter((b) => b.booking_type === 'hotel');
    const slot = (name) => safaris.filter((b) => (b.time_slot || 'Morning') === name)
      .sort((a, b) => String(a.pickup_time || '').localeCompare(String(b.pickup_time || '')));
    const morning = slot('Morning');
    const evening = slot('Evening');
    const jeeps = safaris.filter((b) => b.status === 'confirmed').reduce((n, b) => n + jeepsOf(b), 0);
    return lines(
      safaris.length
        ? `🐆 <b>${safaris.length} safari${safaris.length > 1 ? 's' : ''}</b> · ${jeeps} jeep${jeeps === 1 ? '' : 's'} confirmed`
        : '🐆 No safaris booked.',
      morning.length ? ['', '🌅 <b>Morning</b>', morning.map(safariLine)] : null,
      evening.length ? ['', '🌇 <b>Evening</b>', evening.map(safariLine)] : null,
      stays.length ? ['', `🏨 <b>Check-ins: ${stays.length}</b>`,
        stays.map((b) => `• ${b.status === 'confirmed' ? '✅' : '⏳'} <b>${esc(b.name)}</b> · ${esc(b.item_name || 'Stay')} · ${b.guests} guests · ${phoneShort(b.contact)}`)] : null,
    );
  }

  // 07:00 – today
  async function morningBrief() {
    const today = await bookingsOn(istDate(0));
    const pending = await pendingList();
    const plans = await newPlans(0);
    return lines(
      `☀️ <b>Good morning! Today · ${esc(dayLabel(istDate(0)))}</b>`,
      '',
      dayPlan(today),
      '',
      pending.length
        ? `⏳ <b>${pending.length} request${pending.length > 1 ? 's' : ''} waiting for your reply</b> (oldest ${waited(pending[0].created_at)})`
        : '✅ No requests waiting.',
      plans.length ? `🧮 ${plans.length} new trip plan${plans.length > 1 ? 's' : ''} to call back` : null,
      '',
      `<a href="${SITE}/admin/bookings">Open bookings →</a>`,
    );
  }

  // 21:00 – tomorrow
  async function eveningPlan() {
    const list = await bookingsOn(istDate(1));
    const noPickup = list.filter((b) => b.booking_type === 'safari' && b.status === 'confirmed' && !b.pickup_time).length;
    const pending = list.filter((b) => b.status === 'pending').length;
    return lines(
      `🌙 <b>Tomorrow · ${esc(dayLabel(istDate(1)))}</b>`,
      '',
      dayPlan(list),
      noPickup || pending ? '' : null,
      noPickup ? `⚠️ ${noPickup} confirmed safari${noPickup > 1 ? 's have' : ' has'} no pickup time – set it so the guest gets it.` : null,
      pending ? `⏳ ${pending} still pending for tomorrow – confirm or reject tonight.` : null,
      list.length ? ['', `<a href="${SITE}/admin/bookings">Open bookings →</a>`] : null,
    );
  }

  // 10/13/16/19 – only when something has waited 3+ hours
  async function nudge() {
    const old = (await pendingList()).filter((b) => Date.now() - new Date(b.created_at).getTime() >= 3 * 3600000);
    const plans = await newPlans(3);
    if (!old.length && !plans.length) return null;
    return lines(
      `⏰ <b>Waiting for your reply</b>`,
      old.length ? ['', ...old.slice(0, 8).map((b) =>
        `• #${b.id} <b>${esc(b.name)}</b> · ${esc(b.item_name || (b.booking_type === 'safari' ? 'Safari' : 'Stay'))} · ${esc(dayLabel(b.start_date))}${b.time_slot ? ` ${esc(b.time_slot)}` : ''} · waiting ${waited(b.created_at)}\n   ${phoneShort(b.contact)}`),
        old.length > 8 ? `…and ${old.length - 8} more` : null] : null,
      plans.length ? ['', `🧮 <b>${plans.length} trip plan${plans.length > 1 ? 's' : ''} not called back</b>`,
        ...plans.slice(0, 5).map((p) => `• ${esc(p.guest_name || 'No name')} · ${phoneShort(p.guest_phone)} · waiting ${waited(p.created_at)}`)] : null,
      '',
      `<a href="${SITE}/admin/bookings">Open bookings →</a>`,
    );
  }

  // Monday 09:00 – last Monday..Sunday compared with the week before
  async function weeklyReport() {
    const from = istDate(-7), to = istDate(0), prevFrom = istDate(-14);
    const week = async (a, b) => {
      const r = await db.query(
        `SELECT booking_type, status, amount FROM bookings WHERE created_at >= ? AND created_at < ?`, [a, b]);
      const rows = r.rows;
      const confirmed = rows.filter((x) => x.status === 'confirmed');
      return {
        total: rows.length,
        safaris: rows.filter((x) => x.booking_type === 'safari').length,
        stays: rows.filter((x) => x.booking_type === 'hotel').length,
        confirmed: confirmed.length,
        cancelled: rows.filter((x) => x.status === 'cancelled').length,
        value: confirmed.reduce((n, x) => n + (Number(x.amount) || 0), 0),
      };
    };
    const now = await week(from, to);
    const before = await week(prevFrom, from);
    const plans = (await db.query(
      `SELECT status, COUNT(*) AS n FROM booking_requests WHERE created_at >= ? AND created_at < ? GROUP BY status`, [from, to])).rows;
    const planTotal = plans.reduce((n, p) => n + Number(p.n), 0);
    const converted = Number((plans.find((p) => p.status === 'converted') || {}).n || 0);
    const top = (await db.query(
      `SELECT COALESCE(s.name, h.name) AS name, COUNT(*) AS n FROM bookings b
       LEFT JOIN safaris s ON b.booking_type = 'safari' AND s.id = b.item_id
       LEFT JOIN hotels h ON b.booking_type = 'hotel' AND h.id = b.item_id
       WHERE b.created_at >= ? AND b.created_at < ? GROUP BY name ORDER BY n DESC LIMIT 1`, [from, to])).rows[0];
    const coming = (await db.query(
      `SELECT COUNT(*) AS n FROM bookings WHERE status = 'confirmed' AND start_date >= ? AND start_date < ?`, [istDate(0), istDate(7)])).rows[0];
    const trend = (a, b) => (a > b ? `↑ from ${b}` : a < b ? `↓ from ${b}` : 'same as last week');
    return lines(
      `📊 <b>Weekly report · ${esc(dayLabel(from))} – ${esc(dayLabel(istDate(-1)))}</b>`,
      '',
      `📥 Requests: <b>${now.total}</b> (${now.safaris} safari, ${now.stays} stay) · ${trend(now.total, before.total)}`,
      `✅ Confirmed: <b>${now.confirmed}</b> · ${money(now.value) || '₹0'}`,
      `❌ Rejected / cancelled: ${now.cancelled}`,
      `🧮 Trip plans: ${planTotal}${planTotal ? ` · ${converted} converted` : ''}`,
      top && top.name ? `🏆 Most booked: ${esc(top.name)} (${top.n})` : null,
      '',
      `🗓️ Coming up this week: <b>${Number(coming?.n || 0)}</b> confirmed booking${Number(coming?.n) === 1 ? '' : 's'}`,
    );
  }

  async function send(job, key, build, channel = 'daily') {
    if (!tg.telegramEnabled(channel)) return;
    if (!(await claim(job, key))) return;
    try {
      const text = await build();
      if (!text) return; // nothing to say this time
      const ok = await tg.sendTelegram(text, channel);
      if (!ok) await release(job); // try again on the next check
    } catch (e) {
      await release(job).catch(() => {});
      throw e;
    }
  }

  async function tick() {
    const { hour, weekday } = istParts();
    const today = istDate(0);
    if (hour === 7) await send('morning_brief', today, morningBrief);
    if ([10, 13, 16, 19].includes(hour)) await send('nudge', `${today}-${hour}`, nudge);
    if (hour === 21) await send('evening_plan', today, eveningPlan);
    if (hour === 21) await send('security_summary', today, () => security.dailySummary(today), 'security');
    if (weekday === 'Mon' && hour === 9) await send('weekly_report', today, weeklyReport);
  }

  const run = () => tick().catch((e) => console.error('❌ Daily Telegram job error:', e.message));
  setTimeout(run, 90 * 1000);
  setInterval(run, 5 * 60 * 1000);

  // Exposed for scripts/telegram-setup.js preview and tests.
  return { morningBrief, eveningPlan, nudge, weeklyReport, send };
};
