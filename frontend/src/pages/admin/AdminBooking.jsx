import React, { useEffect, useMemo, useState } from "react";
import { listBookings, updateBookingStatus, setBookingPickup, deleteBooking, adminSendReviewRequest } from "../../lib/api";
import { Link } from "react-router-dom";
import AdminNav from "./AdminNav";

// Dates arrive as "2026-12-20". Compare them as text against today's local date.
const localDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD
};
const dayOnly = (v) => String(v || "").slice(0, 10);
const asDate = (v) => new Date(`${dayOnly(v)}T00:00:00`);
const fmtDay = (v) =>
  v ? asDate(v).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "—";
const fmtDayLong = (v) =>
  v ? asDate(v).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" }) : "—";
const daysFromToday = (v) => Math.round((asDate(v) - asDate(localDay(0))) / 86400000);
const nightsOf = (b) => (b.end_date ? Math.round((asDate(b.end_date) - asDate(b.start_date)) / 86400000) : 0);
const money = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "—");
const phoneOf = (b) => String(b.contact || "").replace(/\D/g, "").slice(-10);

function relative(v) {
  const d = daysFromToday(v);
  if (Number.isNaN(d)) return "";
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  return d > 0 ? `In ${d} days` : `${-d} days ago`;
}
// Today as "2026-12-20" in this browser's time zone.
function todayYmd() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
// Lists sorted by trip date get a small header per day.
const GROUPED = new Set(["pending", "today", "tomorrow", "upcoming", "past"]);

const DOT = { pending: "bg-amber-400", confirmed: "bg-green-500", cancelled: "bg-gray-300" };
const STATUS_TEXT = { pending: "text-amber-700", confirmed: "text-green-700", cancelled: "text-gray-400" };

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState(null); // chosen after first load
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [openId, setOpenId] = useState(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);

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

  // [{ day, items }] for date-sorted lists, one group otherwise.
  const groups = useMemo(() => {
    if (!GROUPED.has(filter)) return [{ day: null, items: shown }];
    const out = [];
    for (const b of shown) {
      const day = dayOnly(b.start_date);
      if (!out.length || out[out.length - 1].day !== day) out.push({ day, items: [] });
      out[out.length - 1].items.push(b);
    }
    return out;
  }, [shown, filter]);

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

  // Guests are asked automatically the day after. This is for anyone else,
  // e.g. guests from before the automatic email, or to ask again.
  async function askReview(b) {
    const again = b.review_request_sent_at ? "\n\nThey were already asked once. Only ask again if they said they would like to." : "";
    if (!window.confirm(`Email ${b.name || "this guest"} (${b.email}) asking for a review of ${b.item_name || "their trip"}?${again}`)) return;
    await run(b.id, () => adminSendReviewRequest(b.id), "Review request sent");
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

  // Delete removes the booking for good and sends no email: for tests and junk.
  async function removeMany(ids) {
    if (!ids.length) return;
    const one = ids.length === 1 ? bookings.find((b) => b.id === ids[0]) : null;
    const what = one ? `booking #${one.id} (${one.name || "no name"}, ${fmtDay(one.start_date)})` : `${ids.length} bookings`;
    if (!window.confirm(`Delete ${what} permanently?\n\nThe guest is NOT emailed. Use this for test or junk bookings.\nTo turn down a real guest, use Reject / Cancel instead.`)) return;
    setDeleting(true);
    const gone = [];
    let failed = 0;
    for (const id of ids) {
      try {
        await deleteBooking(id);
        gone.push(id);
      } catch {
        failed += 1;
      }
    }
    setBookings((prev) => prev.filter((b) => !gone.includes(b.id)));
    setPicked(new Set());
    setOpenId(null);
    if (gone.length && !failed) setSelecting(false);
    setDeleting(false);
    flash(failed ? `Deleted ${gone.length}, ${failed} failed – try again` : `Deleted ${gone.length} booking${gone.length === 1 ? "" : "s"}`);
  }

  function togglePick(id) {
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const allShownPicked = shown.length > 0 && shown.every((b) => picked.has(b.id));

  return (
    <div className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pt-6">
      <AdminNav />

      {/* Title row */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
          Bookings {counts.pending > 0 && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-xs font-bold text-amber-800">{counts.pending} pending</span>}
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setSelecting((s) => !s); setPicked(new Set()); }}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${selecting ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
          >
            {selecting ? "Done" : "Select"}
          </button>
          <button type="button" onClick={loadData} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700" aria-label="Refresh">↻</button>
        </div>
      </div>

      {/* Search + filters */}
      <div className="sticky top-0 z-10 -mx-3 mb-3 space-y-2 bg-sand-50/95 px-3 py-2 backdrop-blur sm:mx-0 sm:px-0">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, email or #ID"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
        />
        <div className="ju-noscroll -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => { setFilter(f.key); setOpenId(null); }}
              className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium ${filter === f.key ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
            >
              {f.label} <span className={filter === f.key ? "text-gray-300" : "text-gray-400"}>{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && <div role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{notice}</div>}

      {selecting && shown.length > 0 && (
        <label className="mb-2 flex items-center gap-2 px-1 text-sm text-gray-600">
          <input
            type="checkbox"
            className="h-4 w-4 accent-orange-600"
            checked={allShownPicked}
            onChange={() => setPicked(allShownPicked ? new Set() : new Set(shown.map((b) => b.id)))}
          />
          Select all {shown.length} shown
        </label>
      )}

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
        <div className="space-y-3">
          {groups.map((g) => (
            <section key={g.day || "all"}>
              {g.day && (
                <h2 className="mb-1 flex items-baseline gap-2 px-1 text-xs font-bold uppercase tracking-wide text-gray-500">
                  {fmtDayLong(g.day)}
                  <span className="font-semibold normal-case tracking-normal text-orange-700">{relative(g.day)}</span>
                  <span className="ml-auto font-medium normal-case tracking-normal text-gray-400">{g.items.length}</span>
                </h2>
              )}
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
                {g.items.map((b) => (
                  <BookingRow
                    key={b.id}
                    b={b}
                    showDate={!g.day}
                    open={openId === b.id}
                    onToggle={() => setOpenId(openId === b.id ? null : b.id)}
                    selecting={selecting}
                    picked={picked.has(b.id)}
                    onPick={() => togglePick(b.id)}
                    busy={busyId === b.id || deleting}
                    onConfirm={confirm}
                    onCancel={cancel}
                    onPickup={pickup}
                    onAskReview={askReview}
                    onDelete={() => removeMany([b.id])}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Bulk delete bar */}
      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <span className="text-sm text-gray-600">{picked.size} selected</span>
            <button
              type="button"
              disabled={!picked.size || deleting}
              onClick={() => removeMany([...picked])}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              {deleting ? "Deleting…" : `Delete ${picked.size || ""}`.trim()}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingRow({ b, showDate, open, onToggle, selecting, picked, onPick, busy, onConfirm, onCancel, onPickup, onAskReview, onDelete }) {
  const isSafari = b.booking_type === "safari";
  const phone = phoneOf(b);
  const nights = nightsOf(b);
  const when = isSafari ? b.time_slot || "Safari" : `${nights} night${nights === 1 ? "" : "s"}`;
  const guests = `${b.guests || 1} ${Number(b.guests) === 1 ? "guest" : "guests"}`;

  return (
    <li className={`${busy ? "opacity-60" : ""} ${open ? "bg-orange-50/40" : ""}`}>
      {/* Compact line: everything needed to scan the list */}
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {selecting && (
          <input type="checkbox" checked={picked} onChange={onPick} className="h-4 w-4 shrink-0 accent-orange-600" aria-label={`Select booking #${b.id}`} />
        )}
        <button type="button" onClick={selecting ? onPick : onToggle} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-expanded={open}>
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[b.status] || DOT.pending}`} title={b.status} />
          <span className="w-[4.5rem] shrink-0 text-xs leading-tight sm:w-28">
            {showDate && <span className="block font-semibold text-gray-800">{fmtDay(b.start_date)}</span>}
            <span className={`block font-semibold ${isSafari ? (b.time_slot === "Evening" ? "text-indigo-700" : "text-orange-700") : "text-sky-700"}`}>{when}</span>
            {isSafari && b.pickup_time && <span className="block text-[11px] text-green-700">⏰ {b.pickup_time}</span>}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-sm font-semibold ${b.status === "cancelled" ? "text-gray-400 line-through" : "text-gray-900"}`}>{b.name || "Unknown"}</span>
            <span className="block truncate text-xs text-gray-500">
              {b.item_name || (isSafari ? "Safari" : "Stay")} · {guests} · #{b.id}
            </span>
          </span>
          <span className="hidden w-32 shrink-0 truncate text-xs text-gray-500 lg:block">{b.contact}</span>
          <span className="shrink-0 text-right">
            <span className="block text-sm font-bold text-gray-900">{money(b.amount)}</span>
            <span className={`block text-[11px] font-semibold capitalize ${STATUS_TEXT[b.status] || ""}`}>{b.status}</span>
          </span>
        </button>
        {/* Laptop: answer a request without opening it */}
        {!selecting && b.status === "pending" && (
          <span className="hidden shrink-0 gap-1.5 md:flex">
            <button type="button" disabled={busy} onClick={() => onCancel(b)} className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">Reject</button>
            <button type="button" disabled={busy} onClick={() => onConfirm(b)} className="rounded-md bg-green-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-green-700">Confirm</button>
          </span>
        )}
        {!selecting && <span className={`shrink-0 text-gray-400 transition ${open ? "rotate-180" : ""}`} aria-hidden>▾</span>}
      </div>

      {/* Details: only for the row you open */}
      {open && !selecting && (
        <div className="space-y-2.5 px-3 pb-3 pl-8 text-sm">
          <div className="text-gray-700">
            <span className="font-medium">{fmtDayLong(b.start_date)}</span>
            {!isSafari && b.end_date && <span> → {fmtDayLong(b.end_date)}</span>}
            <span className="text-gray-400"> · {relative(b.start_date)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            {phone && <a href={`tel:+91${phone}`} className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-gray-800">📞 {b.contact}</a>}
            {phone && (
              <a
                href={`https://wa.me/91${phone}?text=${encodeURIComponent(`Hello ${b.name || ""}, this is Jawai Unfiltered about your booking #${b.id}.`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-green-300 bg-green-50 px-2.5 py-1.5 text-green-800"
              >
                WhatsApp
              </a>
            )}
            {b.email && <a href={`mailto:${b.email}`} className="max-w-full truncate rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-gray-700">✉ {b.email}</a>}
          </div>
          <div className="text-xs text-gray-500">
            {b.user_type === "member" ? "Has an account" : "Guest (no account)"} · booked {bookedAgo(b.created_at)}
          </div>
          {b.status === "cancelled" && b.cancel_reason && <p className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-800">Reason: {b.cancel_reason}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {b.status === "pending" && (
              <>
                <button type="button" disabled={busy} onClick={() => onConfirm(b)} className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-green-700">Confirm</button>
                <button type="button" disabled={busy} onClick={() => onCancel(b)} className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50">Reject</button>
              </>
            )}
            {b.status === "confirmed" && (
              <>
                {isSafari && (
                  <button type="button" disabled={busy} onClick={() => onPickup(b)} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                    {b.pickup_time ? "Change pickup" : "Set pickup"}
                  </button>
                )}
                {String(b.start_date) < todayYmd() && b.email ? (
                  <button type="button" disabled={busy} onClick={() => onAskReview(b)} className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100">
                    ⭐ {b.review_request_sent_at ? "Ask for review again" : "Ask for review"}
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => onCancel(b)} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:text-red-700">Cancel booking</button>
                )}
              </>
            )}
            {b.status === "confirmed" && (
              <>
                <Link to={`/admin/bills/new?booking=${b.id}`} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">🧾 Make bill</Link>
                {isSafari && <Link to={`/admin/driver-slips/new?booking=${b.id}`} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">🚙 Driver slip</Link>}
              </>
            )}
            {b.review_request_sent_at && <span className="text-xs text-gray-500">Review asked {bookedAgo(b.review_request_sent_at)}</span>}
            <button type="button" disabled={busy} onClick={onDelete} className="ml-auto rounded-md px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">🗑 Delete</button>
          </div>
        </div>
      )}
    </li>
  );
}
