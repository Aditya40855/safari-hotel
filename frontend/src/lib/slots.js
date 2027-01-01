// Which safaris can still be booked, in India time (a guest may be anywhere).

// Hour when a day's safari is gone: the latest start in lib/season.js
// (5:30–6:00 AM, 3:30–4:00 PM). The server checks the same hours (SLOT_CLOSES
// in backend/src/server.js): change both together.
const CLOSES = { Morning: 6, Evening: 16 };

// India is always 5½ hours ahead of UTC, with no summer time.
const inIndia = (now) => new Date(now.getTime() + 330 * 60000);

// The date in India, n days from now: "2026-12-20".
export const indiaDay = (now = new Date(), n = 0) => {
  const d = inIndia(now);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const slotOpen = (day, slot, now = new Date()) => {
  const today = indiaDay(now);
  return day > today || (day === today && inIndia(now).getUTCHours() < CLOSES[slot]);
};

// "Evening Leopard Safari" runs only in the evening; private and bird
// watching safaris run at both times.
export const slotsFor = (safariName) => {
  const fixed = ["Morning", "Evening"].filter((s) => new RegExp(s, "i").test(safariName || ""));
  return fixed.length === 1 ? fixed : ["Morning", "Evening"];
};
