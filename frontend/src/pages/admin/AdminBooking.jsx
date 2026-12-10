import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listBookings, updateBookingStatus, setBookingPickup } from "../../lib/api";
import UserBadge from "../../components/UserBadge";

// Dates arrive as "2026-12-20". Compare them as text against today's local date.
const localDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD
};
const dayOnly = (v) => String(v || "").slice(0, 10);
const asDate = (v) => new Date(`${dayOnly(v)}T00:00:00`);
const fmtDay = (v) =>
  v ? asDate(v).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—";
const daysFromToday = (v) => Math.round((asDate(v) - asDate(localDay(0))) / 86400000);
const nightsOf = (b) => (b.end_date ? Math.round((asDate(b.end_date) - asDate(b.start_date)) / 86400000) : 0);
const money = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "—");

function relative(v) {
  const d = daysFromToday(v);
  if (Number.isNaN(d)) return "";
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  return d > 0 ? `In ${d} days` : `${-d} days ago`;
}
function bookedAgo(ts) {
  const t = new Date(ts).getTime();
  if (!t) return "";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

const FILTERS = [
  { key: "pending", label: "Pending" },
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
];

const isActive = (b) => b.status !== "cancelled";
const MATCH = {
  pending: (b) => b.status === "pending",
  today: (b) => isActive(b) && dayOnly(b.start_date) === localDay(0),
  tomorrow: (b) => isActive(b) && dayOnly(b.start_date) === localDay(1),
  upcoming: (b) => isActive(b) && dayOnly(b.start_date) >= localDay(0),
  past: (b) => isActive(b) && dayOnly(b.start_date) < localDay(0),
  cancelled: (b) => b.status === "cancelled",
  all: () => true,
};
const slotOrder = (b) => (b.time_slot === "Morning" ? 0 : b.time_slot === "Evening" ? 1 : 2);
const byTripDate = (a, b) => dayOnly(a.start_date).localeCompare(dayOnly(b.start_date)) || slotOrder(a) - slotOrder(b);
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);
const SORT = { pending: byTripDate, today: byTripDate, tomorrow: byTripDate, upcoming: byTripDate, past: (a, b) => -byTripDate(a, b), cancelled: byNewest, all: byNewest };

const STATUS_STYLE = {
  confirmed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
};

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState(null); // chosen after first load
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setLoadError("");
      const data = await listBookings();
      const list = Array.isArray(data) ? data : [];
      setBookings(list);
      setFilter((f) => f || (list.some(MATCH.pending) ? "pending" : "upcoming"));
    } catch (err) {
      setLoadError(err?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }

  const counts = useMemo(() => {
    const c = {};
    for (const f of FILTERS) c[f.key] = bookings.filter(MATCH[f.key]).length;
    return c;
  }, [bookings]);

  const shown = useMemo(() => {
    const f = filter || "all";
    const q = query.trim().toLowerCase().replace(/^#/, "");
    const digits = q.replace(/\D/g, "");
    return bookings
      .filter(MATCH[f])
      .filter((b) => {
        if (!q) return true;
        return (
          String(b.id) === q ||
          String(b.name || "").toLowerCase().includes(q) ||
          String(b.email || "").toLowerCase().includes(q) ||
          String(b.item_name || "").toLowerCase().includes(q) ||
          (digits.length >= 3 && String(b.contact || "").includes(digits))
        );
      })
      .sort(SORT[f]);
  }, [bookings, filter, query]);

  function flash(text) {
    setNotice(text);
    setTimeout(() => setNotice(""), 4000);
  }

  function replace(updated) {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
  }

  async function confirm(b) {
    let pickup = "";
    if (b.booking_type === "safari") {
      const answer = window.prompt(
        `Confirm #${b.id} – ${b.item_name || "safari"}, ${fmtDay(b.start_date)} (${b.time_slot || "safari"}).\nThe guest gets a confirmation email.\n\nPickup time (optional, e.g. 6:15 AM):`,
        b.pickup_time || ""
      );
      if (answer === null) return;
      pickup = answer.trim();
    } else if (!window.confirm(`Confirm #${b.id} – ${b.item_name || "stay"}? The guest gets a confirmation email.`)) return;
    await run(b.id, () => updateBookingStatus(b.id, "confirmed", { pickup_time: pickup }), "Confirmed – email sent to guest");
  }

  async function cancel(b) {
    const rejecting = b.status === "pending";
    const answer = window.prompt(
      `${rejecting ? "Reject request" : "Cancel booking"} #${b.id} – ${b.name}, ${fmtDay(b.start_date)}.\nThe guest gets an email.\n\nReason for the guest (optional, e.g. "Morning slot is full on this date"):`,
      ""
    );
    if (answer === null) return;
    await run(b.id, () => updateBookingStatus(b.id, "cancelled", { reason: answer.trim() }), rejecting ? "Rejected – guest informed" : "Cancelled – guest informed");
  }

  async function pickup(b) {
    const answer = window.prompt(`Pickup time for #${b.id} (${fmtDay(b.start_date)}, ${b.time_slot || "safari"}).\nThe guest gets an updated confirmation email.`, b.pickup_time || "");
    if (answer === null || !answer.trim()) return;
    await run(b.id, () => setBookingPickup(b.id, answer.trim()), "Pickup time saved – email sent");
  }

  async function run(id, action, okText) {
    setBusyId(id);
    try {
      const updated = await action();
      if (updated && updated.id) replace(updated);
      flash(okText);
    } catch (err) {
      alert(err?.message || "Could not update the booking");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-3 pb-28 pt-5 sm:px-6 sm:pt-8">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Bookings</h1>
          <p className="text-sm text-gray-500">Confirm requests, set pickup times and contact guests.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link to="/admin/inventory" className="rounded-lg bg-gray-800 px-3 py-2 font-medium text-white">Inventory</Link>
          <Link to="/admin/booking-requests" className="rounded-lg bg-emerald-700 px-3 py-2 font-medium text-white">Safari requests</Link>
          <Link to="/admin/hotels/new" className="rounded-lg bg-blue-600 px-3 py-2 font-medium text-white">+ Hotel</Link>
          <Link to="/admin/safaris/new" className="rounded-lg bg-orange-600 px-3 py-2 font-medium text-white">+ Safari</Link>
        </div>
      </div>

      {/* Quick numbers */}
      <div className="mb-4 grid grid-cols-4 gap-2">
        {[
          ["pending", "Pending", "text-amber-700"],
          ["today", "Today", "text-gray-900"],
          ["tomorrow", "Tomorrow", "text-gray-900"],
          ["upcoming", "Upcoming", "text-gray-900"],
        ].map(([key, label, color]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-xl border bg-white p-2.5 text-left shadow-sm transition sm:p-3 ${filter === key ? "border-orange-400 ring-2 ring-orange-100" : "border-gray-200"}`}
          >
            <div className={`text-xl font-bold sm:text-2xl ${color}`}>{counts[key] ?? 0}</div>
            <div className="text-[11px] font-medium text-gray-500 sm:text-xs">{label}</div>
          </button>
        ))}
      </div>

      {/* Search + filters */}
      <div className="sticky top-0 z-10 -mx-3 mb-3 space-y-2 bg-sand-50/95 px-3 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:px-0">
        <div className="flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email or #ID"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <button type="button" onClick={loadData} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700" aria-label="Refresh">
            ↻
          </button>
        </div>
        <div className="ju-noscroll -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${filter === f.key ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
            >
              {f.label} <span className={filter === f.key ? "text-gray-300" : "text-gray-400"}>{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && <div role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{notice}</div>}

      {loading ? (
        <div className="p-10 text-center text-gray-500">Loading bookings…</div>
      ) : loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {loadError} <button onClick={loadData} className="ml-2 font-semibold underline">Try again</button>
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {query ? "No bookings match your search." : "Nothing here right now."}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((b) => (
            <BookingCard key={b.id} b={b} busy={busyId === b.id} onConfirm={confirm} onCancel={cancel} onPickup={pickup} />
          ))}
        </div>
      )}
    </div>
  );
}

function BookingCard({ b, busy, onConfirm, onCancel, onPickup }) {
  const isSafari = b.booking_type === "safari";
  const phone = String(b.contact || "").replace(/\D/g, "").slice(-10);
  const nights = nightsOf(b);
  const rel = relative(b.start_date);
  const soon = rel === "Today" || rel === "Tomorrow";

  return (
    <article className={`rounded-xl border bg-white p-4 shadow-sm ${b.status === "pending" ? "border-amber-200" : "border-gray-200"} ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${STATUS_STYLE[b.status] || STATUS_STYLE.pending}`}>{b.status}</span>
          <span className="font-mono text-xs text-gray-400">#{b.id}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-gray-600">{isSafari ? "safari" : "stay"}</span>
        </div>
        <div className="text-right font-bold text-gray-900">{money(b.amount)}</div>
      </div>

      <h3 className="mt-2 font-semibold leading-snug text-gray-900">{b.item_name || (isSafari ? "Safari" : "Stay")}</h3>

      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-700">
        <span className="font-medium">{fmtDay(b.start_date)}</span>
        {rel && <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${soon ? "bg-orange-100 text-orange-800" : "bg-gray-100 text-gray-600"}`}>{rel}</span>}
        {isSafari && b.time_slot && <span className="text-indigo-700">· {b.time_slot}</span>}
        {isSafari && b.pickup_time && <span className="font-semibold text-green-700">· Pickup {b.pickup_time}</span>}
        {!isSafari && b.end_date && <span className="text-gray-500">→ {fmtDay(b.end_date)} ({nights} {nights === 1 ? "night" : "nights"})</span>}
      </div>

      <div className="mt-3 flex items-center gap-2 text-sm">
        <span className="font-semibold text-gray-900">{b.name || "Unknown"}</span>
        <UserBadge type={b.user_type} />
        <span className="text-gray-500">· {b.guests || 1} {Number(b.guests) === 1 ? "guest" : "guests"}</span>
      </div>

      <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
        {phone && <a href={`tel:+91${phone}`} className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-gray-800">📞 {b.contact}</a>}
        {phone && (
          <a
            href={`https://wa.me/91${phone}?text=${encodeURIComponent(`Hello ${b.name || ""}, this is Jawai Unfiltered about your booking #${b.id}.`)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-green-300 bg-green-50 px-2.5 py-1.5 text-green-800"
          >
            WhatsApp
          </a>
        )}
        {b.email && <a href={`mailto:${b.email}`} className="max-w-full truncate rounded-lg border border-gray-300 px-2.5 py-1.5 text-gray-700">✉ {b.email}</a>}
      </div>

      {b.status === "cancelled" && b.cancel_reason && <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-800">Reason: {b.cancel_reason}</p>}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <span className="text-[11px] text-gray-400">Booked {bookedAgo(b.created_at)}</span>
        <div className="flex gap-2">
          {b.status === "pending" && (
            <>
              <button type="button" disabled={busy} onClick={() => onCancel(b)} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50">Reject</button>
              <button type="button" disabled={busy} onClick={() => onConfirm(b)} className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-green-700">Confirm</button>
            </>
          )}
          {b.status === "confirmed" && (
            <>
              {isSafari && (
                <button type="button" disabled={busy} onClick={() => onPickup(b)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                  {b.pickup_time ? "Change pickup" : "Set pickup"}
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => onCancel(b)} className="rounded-lg px-2 py-1.5 text-sm text-gray-500 hover:text-red-700">Cancel</button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
