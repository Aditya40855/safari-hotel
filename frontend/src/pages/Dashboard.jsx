import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays, Users, CarFront, BedDouble, Ticket, Clock3, CheckCircle2, XCircle, Compass, MessageCircle, Calculator, Trash2,
} from "lucide-react";
import { listBookings, getHotelById, getSafariById, deleteBooking } from "../lib/api";
import SafeImage from "@/components/SafeImage";
import { PageHero, Chips, EmptyState, PLACEHOLDER, parseImages } from "@/components/ui";
import { wa } from "@/lib/contact";

function fmt(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return d;
  }
}

const STATUS = {
  pending: { label: "Awaiting confirmation", cls: "bg-amber-100 text-amber-800", icon: Clock3 },
  confirmed: { label: "Confirmed", cls: "bg-emerald-100 text-emerald-800", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", cls: "bg-rose-100 text-rose-700", icon: XCircle },
};

function daysUntil(d) {
  if (!d) return null;
  const start = new Date(d);
  if (Number.isNaN(start.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);
  return Math.round((start - today) / 86400000);
}

function BookingCard({ b, onCancel, busy }) {
  const st = STATUS[b.status] || STATUS.confirmed;
  const StIcon = st.icon;
  const TypeIcon = b.booking_type === "hotel" ? BedDouble : CarFront;
  const left = daysUntil(b.start_date);
  const guests = Number(b.guests) || 1;

  return (
    <article className="ju-pop overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm">
      <div className="flex flex-col sm:flex-row">
        <div className="relative h-44 sm:h-auto sm:w-56 shrink-0 bg-dusk-800">
          <SafeImage src={b.image} alt={b.item_name} fallback={PLACEHOLDER} className="h-full w-full object-cover" />
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-800">
            <TypeIcon size={13} /> {b.booking_type === "hotel" ? "Stay" : "Safari"}
          </span>
          {left != null && left >= 0 && b.status !== "cancelled" && (
            <span className="absolute bottom-3 left-3 rounded-full bg-saffron-500 px-3 py-1 text-xs font-bold text-dusk-950">
              {left === 0 ? "Today!" : left === 1 ? "Tomorrow" : `In ${left} days`}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-stone-900">{b.item_name}</h3>
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${st.cls}`}>
              <StIcon size={13} /> {st.label}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-sand-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-stone-500"><CalendarDays size={13} /> Dates</dt>
              <dd className="mt-0.5 font-semibold text-stone-800">
                {fmt(b.start_date)}
                {b.end_date ? ` → ${fmt(b.end_date)}` : ""}
              </dd>
            </div>
            <div className="rounded-2xl bg-sand-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-stone-500"><Users size={13} /> Guests</dt>
              <dd className="mt-0.5 font-semibold text-stone-800">{guests} guest{guests > 1 ? "s" : ""}</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
            <span className="mr-auto text-xs text-stone-400">Booking #{b.id} · made {fmt(b.created_at)}</span>
            <a
              href={wa(`Hello Jawai Unfiltered, I have a question about my booking #${b.id} (${b.item_name}).`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/10 px-4 py-2 text-sm font-semibold text-[#128C7E] hover:bg-[#25D366]/20"
            >
              <MessageCircle size={15} /> Ask us
            </a>
            {b.status !== "cancelled" && (
              <button
                onClick={() => onCancel(b)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 size={15} /> {busy ? "Cancelling…" : "Cancel"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    async function fetchAll() {
      try {
        const data = await listBookings();
        const enriched = await Promise.all(
          (data || []).map(async (booking) => {
            let details = {};
            try {
              if (booking.booking_type === "hotel") details = await getHotelById(booking.item_id);
              else if (booking.booking_type === "safari") details = await getSafariById(booking.item_id);
            } catch (err) {
              console.warn("Could not load item details", err);
            }
            const images = parseImages(details?.images);
            return {
              ...booking,
              item_name: details?.name || details?.title || `${booking.booking_type} #${booking.item_id}`,
              image: images[0] || null,
            };
          })
        );
        if (mounted.current) setBookings(enriched);
      } catch (err) {
        console.error(err);
        if (mounted.current) setError("Could not load bookings");
      } finally {
        if (mounted.current) setLoading(false);
      }
    }
    fetchAll();
    return () => { mounted.current = false; };
  }, []);

  const counts = useMemo(() => {
    const c = { all: bookings.length, upcoming: 0, pending: 0, cancelled: 0 };
    bookings.forEach((b) => {
      if (b.status === "pending") c.pending++;
      if (b.status === "cancelled") c.cancelled++;
      const d = daysUntil(b.start_date);
      if (b.status !== "cancelled" && d != null && d >= 0) c.upcoming++;
    });
    return c;
  }, [bookings]);

  const filtered = useMemo(() => {
    const list = bookings.filter((b) => {
      if (filter === "upcoming") return b.status !== "cancelled" && (daysUntil(b.start_date) ?? -1) >= 0;
      if (filter === "pending") return b.status === "pending";
      if (filter === "cancelled") return b.status === "cancelled";
      return true;
    });
    return list.sort((a, b) => new Date(a.start_date || 0) - new Date(b.start_date || 0));
  }, [bookings, filter]);

  const next = useMemo(
    () =>
      bookings
        .filter((b) => b.status !== "cancelled" && (daysUntil(b.start_date) ?? -1) >= 0)
        .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))[0],
    [bookings]
  );

  async function handleCancel(b) {
    if (!window.confirm(`Cancel your booking for ${b.item_name}?`)) return;
    setBusyId(b.id);
    try {
      await deleteBooking(b.id);
      setBookings((prev) => prev.filter((x) => x.id !== b.id));
    } catch (err) {
      console.error(err);
      alert("We couldn't cancel this booking. Please try again or message us on WhatsApp.");
    } finally {
      setBusyId(null);
    }
  }

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();
  const firstName = (user?.name || user?.email?.split("@")[0] || "traveller").split(" ")[0];
  const nextIn = next ? daysUntil(next.start_date) : null;

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      <PageHero
        eyebrow="My trips"
        eyebrowIcon={Ticket}
        title={`Namaste, ${firstName}`}
        sub={
          next
            ? `Your next adventure — ${next.item_name} — is ${nextIn === 0 ? "today" : nextIn === 1 ? "tomorrow" : `in ${nextIn} days`}.`
            : "All your safaris and stays in one place."
        }
        scene={false}
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {[
            ["Total", counts.all],
            ["Upcoming", counts.upcoming],
            ["Pending", counts.pending],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/15">
              <div className="font-display text-3xl font-semibold">{loading ? "–" : v}</div>
              <div className="text-[11px] uppercase tracking-widest text-white/60">{l}</div>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="mx-auto max-w-4xl px-4 md:px-6 -mt-6 relative z-10">
        <div className="rounded-2xl bg-white p-3 shadow-lg ring-1 ring-stone-200/70">
          <Chips
            label="Filter bookings"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "upcoming", label: "Upcoming", count: counts.upcoming },
              { value: "pending", label: "Pending", count: counts.pending },
              { value: "cancelled", label: "Cancelled", count: counts.cancelled },
            ]}
          />
        </div>

        <div className="mt-6 grid gap-4">
          {loading ? (
            [1, 2].map((i) => <div key={i} className="h-56 rounded-3xl bg-stone-200/70 animate-pulse" />)
          ) : error ? (
            <EmptyState icon={XCircle} title="We couldn't load your trips" text="Please refresh the page. If it keeps happening, message us on WhatsApp." />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Compass}
              title={bookings.length ? "Nothing here" : "Your first adventure awaits"}
              text={bookings.length ? "No bookings match this filter." : "Book a leopard safari or a stay and it will show up here."}
            >
              <Link to="/safaris" className="inline-flex items-center gap-2 rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">
                <CarFront size={17} /> Browse safaris
              </Link>
              <Link to="/price-calculator" className="inline-flex items-center gap-2 rounded-2xl bg-saffron-500 px-6 py-3 font-semibold text-dusk-950">
                <Calculator size={17} /> Plan a trip
              </Link>
            </EmptyState>
          ) : (
            filtered.map((b) => <BookingCard key={b.id} b={b} onCancel={handleCancel} busy={busyId === b.id} />)
          )}
        </div>
      </div>
    </div>
  );
}
