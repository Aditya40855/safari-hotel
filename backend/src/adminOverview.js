// Admin home (dashboard): what needs doing today, in one request.
// Today's and tomorrow's safaris (website bookings plus bills made in the
// admin), what is waiting for an answer, money still to collect, and the
// state of the home theme and the Google index report.
const express = require("express");

const istDate = (offsetDays = 0) => new Date(Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400000).toISOString().slice(0, 10);
const num = (v) => Number(v || 0);

module.exports = function adminOverview({ db, requireAdmin, liveTheme, searchSummary }) {
  const router = express.Router();

  // Quietly 0 / [] when a table does not exist yet (fresh database).
  const rows = (sql, params = []) => db.query(sql, params).then((r) => r.rows).catch(() => []);

  async function trips(day) {
    const [bookings, bills] = await Promise.all([
      rows(
        `SELECT b.id, b.booking_type, b.name, b.guests, b.time_slot, b.pickup_time, b.status, b.contact,
                COALESCE(s.name, h.name) AS item_name
         FROM bookings b
         LEFT JOIN safaris s ON b.booking_type = 'safari' AND s.id = b.item_id
         LEFT JOIN hotels h ON b.booking_type = 'hotel' AND h.id = b.item_id
         WHERE b.start_date = ? AND b.status IN ('pending', 'confirmed')
         ORDER BY b.id`, [day]),
      rows(
        `SELECT id, bill_no, guest_name, guests, children, hotel, safari_slot, pickup_time, booking_id
         FROM bills WHERE safari_date = ? ORDER BY pickup_time, id`, [day]),
    ]);
    const fromBooking = new Set(bookings.map((b) => b.id));
    return [
      ...bookings.map((b) => ({
        source: "booking", id: b.id, name: b.name || "Guest", guests: num(b.guests), slot: b.time_slot || "",
        pickup: b.pickup_time || "", what: b.item_name || (b.booking_type === "hotel" ? "Stay" : "Safari"),
        status: b.status, phone: b.contact || "", link: "/admin/bookings",
      })),
      ...bills.filter((b) => !b.booking_id || !fromBooking.has(b.booking_id)).map((b) => ({
        source: "bill", id: b.id, name: b.guest_name, guests: num(b.guests) + num(b.children), slot: b.safari_slot || "",
        pickup: b.pickup_time || "", what: b.hotel ? `From ${b.hotel}` : b.bill_no, status: "bill", link: `/admin/bills/${b.id}`,
      })),
    ];
  }

  router.get("/admin/overview", requireAdmin, async (req, res) => {
    const today = istDate();
    const tomorrow = istDate(1);
    const monthStart = `${today.slice(0, 7)}-01`;
    try {
      const [todayTrips, tomorrowTrips, pending, plans, reviews, balance, monthBills, slips, index, themeState] = await Promise.all([
        trips(today),
        trips(tomorrow),
        rows("SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending' AND start_date >= ?", [today]),
        rows("SELECT COUNT(*) AS n FROM booking_requests WHERE status = 'new'"),
        rows("SELECT COUNT(*) AS n FROM reviews WHERE status = 'pending'"),
        rows("SELECT COUNT(*) AS n, COALESCE(SUM(total - advance_paid), 0) AS due FROM bills WHERE total > advance_paid AND (safari_date IS NULL OR safari_date >= ?)", [today]),
        rows("SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS total FROM bills WHERE bill_date >= ?", [monthStart]),
        rows("SELECT SUM(trip_date = ?) AS today, SUM(trip_date = ?) AS tomorrow FROM driver_slips WHERE trip_date IN (?, ?)", [today, tomorrow, today, tomorrow]),
        rows("SELECT COUNT(*) AS total, SUM(status = 'indexed') AS indexed, MAX(checked_at) AS checked FROM index_status WHERE in_sitemap = 1"),
        liveTheme().catch(() => ({ theme: null, reason: "none" })),
      ]);
      const t = themeState.theme;
      res.json({
        today, tomorrow,
        todayTrips, tomorrowTrips,
        pendingBookings: num(pending[0]?.n),
        newTripPlans: num(plans[0]?.n),
        pendingReviews: num(reviews[0]?.n),
        balanceDue: { bills: num(balance[0]?.n), amount: num(balance[0]?.due) },
        billsThisMonth: { count: num(monthBills[0]?.n), total: num(monthBills[0]?.total) },
        driverSlips: { today: num(slips[0]?.today), tomorrow: num(slips[0]?.tomorrow) },
        index: { total: num(index[0]?.total), indexed: num(index[0]?.indexed), checkedAt: index[0]?.checked || null },
        theme: t ? { id: t.id, name: t.name, preset: t.preset, reason: themeState.reason } : null,
      });
    } catch (err) {
      console.error("overview:", err.message);
      res.status(500).json({ error: "Could not load the overview" });
    }
  });

  // Google numbers for the dashboard (separate: the first call can take a few seconds).
  router.get("/admin/search/summary", requireAdmin, async (req, res) => {
    res.json(await searchSummary());
  });

  return router;
};
