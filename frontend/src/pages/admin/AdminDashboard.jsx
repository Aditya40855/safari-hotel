// Admin home: today at a glance. What is waiting for you, today's and
// tomorrow's safaris (website bookings and bills), quick actions, and how the
// website is doing (site themes, Google). Data: /api/admin/overview and
// /api/admin/search/summary (backend adminOverview.js).
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck, ClipboardList, Star, Wallet, ReceiptText, CarFront, Binoculars, Sparkles, Search, ArrowRight,
  Sunrise, Sunset, Clock, Users, ArrowUpRight, ArrowDownRight, CircleAlert, Plus,
} from "lucide-react";
import { adminOverview, adminSearchSummary } from "../../lib/api";
import { coreOf, GLYPH_OF, PAGE_GROUPS } from "../../themes/core";
import { Glyph } from "../../components/theme/SiteTheme";

const rupees = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
const longDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(new Date())) % 24;
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function WaitingTile({ to, icon: Icon, n, label, empty, tone = "orange", extra }) {
  const active = n > 0;
  return (
    <Link
      to={to}
      className={`group flex flex-col rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow ${
        active ? (tone === "rose" ? "border-rose-200 bg-rose-50/60" : "border-orange-200 bg-orange-50/60") : "border-stone-200 bg-white"
      }`}
    >
      <span className="flex items-center justify-between">
        <Icon size={20} aria-hidden className={active ? (tone === "rose" ? "text-rose-600" : "text-orange-600") : "text-stone-400"} />
        <ArrowRight size={16} aria-hidden className="text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-stone-500" />
      </span>
      <span className="mt-3 text-3xl font-semibold tabular-nums text-stone-900">{extra ?? n}</span>
      <span className={`mt-0.5 text-sm ${active ? "font-medium text-stone-800" : "text-stone-500"}`}>{active ? label : empty}</span>
    </Link>
  );
}

const SLOT = {
  morning: ["Morning", Sunrise],
  evening: ["Evening", Sunset],
  "full-day": ["Full day", Clock],
};
function slotOf(t) {
  const s = String(t.slot || "").toLowerCase();
  if (s.includes("morn")) return SLOT.morning;
  if (s.includes("even") || s.includes("after")) return SLOT.evening;
  if (s.includes("full")) return SLOT["full-day"];
  return [t.slot || "Time not set", Clock];
}

function TripList({ title, day, trips, slips }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-stone-900">{title}</h2>
        <span className="text-sm text-stone-500">{longDay(day)}</span>
      </div>
      {!trips.length ? (
        <p className="mt-3 rounded-xl bg-stone-50 px-3 py-4 text-center text-sm text-stone-500">No safaris booked.</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {trips.map((t) => {
            const [slot, SlotIcon] = slotOf(t);
            return (
              <li key={`${t.source}-${t.id}`} className="flex items-center gap-3 py-2.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sand-100 text-orange-700"><SlotIcon size={18} aria-hidden /></span>
                <Link to={t.link} className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-stone-900">{t.name}</span>
                  <span className="block truncate text-sm text-stone-500">
                    {slot}{t.pickup ? ` · pickup ${t.pickup}` : ""} · <Users size={13} className="inline -mt-0.5" aria-hidden /> {t.guests} · {t.what}
                  </span>
                </Link>
                {t.status === "pending" ? (
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">To confirm</span>
                ) : !t.pickup ? (
                  <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">No pickup time</span>
                ) : (
                  <Link
                    to={t.source === "bill" ? `/admin/driver-slips/new?bill=${t.id}` : `/admin/driver-slips/new?booking=${t.id}`}
                    className="shrink-0 rounded-lg border border-stone-200 px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    title="Make a driver slip for this safari"
                  >
                    Driver slip
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2 text-xs text-stone-500">{slips ? `${slips} driver slip${slips > 1 ? "s" : ""} made for this day.` : "No driver slips made for this day yet."}</p>
    </section>
  );
}

function QuickAction({ to, icon: Icon, label }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-orange-300 hover:bg-orange-50">
      <Plus size={15} aria-hidden className="text-orange-600" />
      <Icon size={16} aria-hidden className="text-stone-500" /> {label}
    </Link>
  );
}

function GoogleCard() {
  const [s, setS] = useState(null);
  useEffect(() => { adminSearchSummary().then(setS).catch(() => setS({ connected: false })); }, []);
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  return (
    <Link to="/admin/search" className="group block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow sm:p-5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-stone-900"><Search size={17} aria-hidden className="text-blue-600" /> Google Search</span>
        <ArrowRight size={16} aria-hidden className="text-stone-300 group-hover:text-stone-500" />
      </div>
      {!s && <div className="mt-3 h-12 animate-pulse rounded-lg bg-stone-100" />}
      {s && !s.connected && (
        <p className="mt-3 flex gap-2 text-sm text-stone-600">
          <CircleAlert size={17} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
          {s.error ? s.error : "Not connected yet. Open to see the 10-minute setup."}
        </p>
      )}
      {s?.connected && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[["Clicks", s.totals.clicks, s.previous.clicks], ["Times shown", s.totals.impressions, s.previous.impressions]].map(([label, v, prev]) => {
            const d = pct(v, prev);
            return (
              <div key={label}>
                <p className="text-2xl font-semibold tabular-nums text-stone-900">{v.toLocaleString("en-IN")}</p>
                <p className="text-xs text-stone-500">{label}, last 28 days</p>
                {d !== null && d !== 0 && (
                  <p className={`mt-0.5 flex items-center gap-0.5 text-xs font-medium ${d > 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {d > 0 ? <ArrowUpRight size={13} aria-hidden /> : <ArrowDownRight size={13} aria-hidden />}{d > 0 ? "+" : "−"}{Math.abs(d)}%
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Link>
  );
}

export default function AdminDashboard() {
  const [o, setO] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { adminOverview().then(setO).catch((e) => setError(e.message || "Could not load")); }, []);

  const themes = o?.themes;
  const groupName = Object.fromEntries(PAGE_GROUPS);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <header>
        <h1 className="text-2xl font-bold text-stone-900">{greeting()}</h1>
        <p className="mt-0.5 text-sm text-stone-500">{o ? longDay(o.today) : "\u00a0"} · here is what needs you today.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        <QuickAction to="/admin/bills/new" icon={ReceiptText} label="New bill" />
        <QuickAction to="/admin/driver-slips/new" icon={CarFront} label="Driver slip" />
        <QuickAction to="/admin/sightings" icon={Binoculars} label="Sighting" />
      </div>

      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {!o && !error && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-stone-100" />)}</div>}

      {o && (
        <>
          {o.telegramOn === false && (
            <Link to="/admin/telegram" className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 hover:bg-rose-100">
              <CircleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-rose-600" />
              <span><strong>Telegram alerts are not working.</strong> You are not told about new bookings on your phone. Open to fix it.</span>
            </Link>
          )}
          <section aria-label="Waiting for you" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <WaitingTile to="/admin/bookings" icon={CalendarCheck} n={o.pendingBookings} label={`booking${o.pendingBookings === 1 ? "" : "s"} to confirm`} empty="No bookings waiting" tone="rose" />
            <WaitingTile to="/admin/booking-requests" icon={ClipboardList} n={o.newTripPlans} label={`new trip plan${o.newTripPlans === 1 ? "" : "s"} to answer`} empty="No new trip plans" />
            <WaitingTile to="/admin/reviews" icon={Star} n={o.pendingReviews} label={`review${o.pendingReviews === 1 ? "" : "s"} to approve`} empty="No reviews waiting" />
            <WaitingTile
              to="/admin/bills"
              icon={Wallet}
              n={o.balanceDue.amount}
              extra={rupees(o.balanceDue.amount)}
              label={`still to collect on ${o.balanceDue.bills} bill${o.balanceDue.bills === 1 ? "" : "s"}`}
              empty="Nothing left to collect"
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <TripList title="Today's safaris" day={o.today} trips={o.todayTrips} slips={o.driverSlips.today} />
            <TripList title="Tomorrow's safaris" day={o.tomorrow} trips={o.tomorrowTrips} slips={o.driverSlips.tomorrow} />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Link to="/admin/theme" className="group block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow sm:p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-stone-900"><Sparkles size={17} aria-hidden className="text-orange-600" /> Site themes</span>
                <ArrowRight size={16} aria-hidden className="text-stone-300 group-hover:text-stone-500" />
              </div>
              {themes?.themes?.length ? (
                <>
                  <ul className="mt-3 space-y-2.5">
                    {themes.themes.slice(0, 3).map((t) => {
                      const core = coreOf(t.preset);
                      return (
                        <li key={t.id} className="flex items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: core.stripBg, color: core.stripAccent }}>
                            <Glyph name={GLYPH_OF[t.preset]} size={18} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-stone-900">{t.name}</span>
                            <span className="block truncate text-xs text-stone-500">
                              {t.pages.length === themes.totalPages ? "All pages" : t.pages.map((g) => groupName[g] || g).join(", ")}
                              {t.pinned ? " · shown now" : ""}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 text-xs text-stone-500">{themes.pagesThemed} of {themes.totalPages} page groups decorated today</p>
                </>
              ) : (
                <p className="mt-3 text-sm text-stone-600">Normal look on every page. Add a festival or a style theme, for all pages or a few.</p>
              )}
            </Link>

            <GoogleCard />

            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <span className="flex items-center gap-2 text-sm font-semibold text-stone-900"><ReceiptText size={17} aria-hidden className="text-stone-500" /> Bills this month</span>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-stone-900">{rupees(o.billsThisMonth.total)}</p>
              <p className="text-xs text-stone-500">{o.billsThisMonth.count} bill{o.billsThisMonth.count === 1 ? "" : "s"} made since the 1st</p>
              {o.index.total > 0 && (
                <Link to="/admin/search#indexing" className="mt-3 block text-xs text-stone-600 hover:underline">
                  {o.index.indexed} of {o.index.total} website pages are in Google
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
