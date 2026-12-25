import React, { useEffect, useMemo, useState } from "react";
import { createBooking, HAS_BACKEND, isServerDown } from "../lib/api";
import { wa, openWhatsApp } from "@/lib/contact";
import {
  JEEP_SEATS, jeepsFor, rupees, inputClass, labelClass,
  loadSavedContact, saveContact, Reassurance, WhatsAppIcon, SendOnWhatsApp,
} from "./booking/BookingBits";

// Local calendar date as "2026-12-20".
const ymd = (d) => d.toLocaleDateString("en-CA");
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};
const prettyDate = (s) =>
  s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";

const SLOTS = [
  { key: "Morning", icon: "🌅", hint: "Sunrise" },
  { key: "Evening", icon: "🌇", hint: "Till sunset" },
];
const MAX_GUESTS = JEEP_SEATS * 4;

/**
 * Safari booking in two short steps:
 *   1. date, slot, guests (live jeep total)
 *   2. name, phone, email -> request (or a WhatsApp message, without a backend)
 * Safaris are priced per jeep (up to 7 people each).
 */
export default function BookingWidgetSafariSingleDay({ itemId, itemName = "safari", price, onBooked }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const [step, setStep] = useState(1);
  const [date, setDate] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  const [timeSlot, setTimeSlot] = useState("Morning");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [remembered, setRemembered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [trap, setTrap] = useState(""); // spam trap: people never see or fill this
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    let user = null;
    try {
      const savedUser = localStorage.getItem("user");
      if (savedUser) user = JSON.parse(savedUser);
    } catch (err) {
      console.error("Auth sync error:", err);
    }
    setCurrentUser(user);
    // Returning visitor: fill in what they typed last time.
    const saved = loadSavedContact();
    setName(saved.name || user?.name || "");
    setContact(saved.phone || "");
    setGuestEmail(saved.email || "");
    setRemembered(Boolean(saved.name || saved.phone));
    setIsReady(true);
  }, []);

  const quickDays = useMemo(() => [0, 1, 2, 3, 4].map((n) => {
    const d = addDays(n);
    return {
      value: ymd(d),
      top: n === 0 ? "Today" : n === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" }),
      bottom: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    };
  }), []);
  const isQuickDay = quickDays.some((q) => q.value === date);

  const jeeps = jeepsFor(guests);
  const unit = Number(price) || 0;
  const total = unit * jeeps;
  const summary = `${prettyDate(date)} · ${timeSlot} · ${guests} ${Number(guests) === 1 ? "person" : "people"}`;
  const waText = date
    ? `Hi Jawai Unfiltered, I'd like to book the ${itemName} on ${prettyDate(date)} (${timeSlot}) for ${guests} people.`
    : `Hi Jawai Unfiltered, I'd like to book the ${itemName}.`;

  function next(e) {
    e.preventDefault();
    setError("");
    if (!date) return setError("Please choose a date");
    setStep(2);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const finalEmail = currentUser ? currentUser.email : guestEmail.trim();
    const finalName = name.trim() || currentUser?.name || "";
    if (!finalName) return setError("Please enter your name");
    const phoneDigits = String(contact).replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) return setError("Please enter a valid 10-digit mobile number");
    if (HAS_BACKEND && !finalEmail) return setError("Please enter your email for the confirmation");

    const saved = { name: finalName, phone: phoneDigits, email: currentUser ? "" : finalEmail };
    const message = [
      "Hi Jawai Unfiltered, I'd like to book a safari:",
      `• Safari: ${itemName}`,
      `• Date: ${new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
      `• Time: ${timeSlot}`,
      `• People: ${guests} (${jeeps} ${jeeps === 1 ? "jeep" : "jeeps"})`,
      `• Price on website: ${rupees(total)}`,
      "",
      `Name: ${finalName}`,
      `Mobile: ${phoneDigits}`,
    ].join("\n");
    if (!HAS_BACKEND) {
      saveContact(saved);
      setDone({ message, summary, total });
      openWhatsApp(message);
      return;
    }

    setLoading(true);
    try {
      const created = await createBooking({
        booking_type: "safari",
        item_id: itemId,
        company_website: trap,
        form_ms: Date.now() - openedAt,
        start_date: date,
        end_date: date,
        guests: Number(guests),
        time_slot: timeSlot,
        name: finalName,
        contact: phoneDigits,
        email: finalEmail,
      });
      saveContact(saved);
      setDone({ id: created?.id, email: finalEmail, summary, total });
    } catch (err) {
      if (isServerDown(err)) setDone({ message, summary, total, failed: true });
      else setError(err.message || "Failed to book safari");
    } finally {
      setLoading(false);
    }
  }

  if (!isReady) return <div className="p-4 text-center text-stone-400">Loading…</div>;

  if (done?.message) {
    return <SendOnWhatsApp text={done.message} summary={`${done.summary} · ${rupees(done.total)}`} failed={done.failed} onEdit={() => setDone(null)} />;
  }

  if (done) {
    return (
      <div role="status" className="space-y-3 rounded-2xl border border-green-200 bg-white p-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-2xl text-green-700" aria-hidden="true">✓</div>
        <h3 className="text-lg font-bold text-stone-900">Booking request received</h3>
        <p className="text-sm text-stone-600">{done.summary} · {rupees(done.total)}</p>
        <p className="text-sm text-stone-600">
          We've emailed the details to <strong className="break-all">{done.email}</strong>. We'll confirm on call or WhatsApp as soon as possible.
        </p>
        <a
          href={wa(`Hi Jawai Unfiltered, I just sent booking request #${done.id} for the ${itemName} (${done.summary}).`)}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f9d55] py-3 text-sm font-bold text-white"
        >
          <WhatsAppIcon /> Get a faster reply on WhatsApp
        </a>
        {currentUser && onBooked && (
          <button type="button" onClick={onBooked} className="w-full rounded-xl border border-sand-200 py-3 text-base ju-btn text-stone-800">View my bookings</button>
        )}
        <p className="text-xs text-stone-500">Booking ID #{done.id}. Can't see the email? Check your spam folder.</p>
        <button type="button" onClick={() => { setDone(null); setStep(1); }} className="text-sm font-semibold text-saffron-700 hover:underline">Make another booking</button>
      </div>
    );
  }

  return (
    <form onSubmit={step === 1 ? next : handleSubmit} className="relative space-y-5" noValidate>
      {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>

      {/* Step indicator */}
      <ol className="flex items-center gap-2 text-xs font-semibold text-stone-500" aria-label="Booking steps">
        <li className={step === 1 ? "text-saffron-700" : ""}>1. Date &amp; guests</li>
        <li aria-hidden="true" className="h-px flex-1 bg-sand-200" />
        <li className={step === 2 ? "text-saffron-700" : ""}>2. Your details</li>
      </ol>

      {step === 1 ? (
        <>
          {/* Date */}
          <fieldset>
            <legend className={labelClass}>When?</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {quickDays.map((q) => (
                <button
                  key={q.value}
                  type="button"
                  onClick={() => { setDate(q.value); setShowCalendar(false); setError(""); }}
                  aria-pressed={date === q.value}
                  className={`rounded-xl border px-1 py-2 text-center transition ${date === q.value ? "border-saffron-500 bg-saffron-50 ring-2 ring-saffron-500/20" : "border-sand-200 bg-white"}`}
                >
                  <span className="block text-xs font-bold text-stone-900">{q.top}</span>
                  <span className="block text-[11px] text-stone-500">{q.bottom}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCalendar(true)}
                aria-pressed={Boolean(showCalendar || (date && !isQuickDay))}
                className={`rounded-xl border px-1 py-2 text-center transition ${date && !isQuickDay ? "border-saffron-500 bg-saffron-50 ring-2 ring-saffron-500/20" : "border-sand-200 bg-white"}`}
              >
                <span className="block text-xs font-bold text-stone-900">📅 {date && !isQuickDay ? prettyDate(date) : "Other"}</span>
                <span className="block text-[11px] text-stone-500">{date && !isQuickDay ? "change" : "pick date"}</span>
              </button>
            </div>
            {showCalendar && (
              <input
                type="date"
                aria-label="Safari date"
                value={date}
                min={ymd(new Date())}
                onChange={(e) => { setDate(e.target.value); setError(""); }}
                className={`${inputClass} mt-2`}
              />
            )}
          </fieldset>

          {/* Slot */}
          <fieldset>
            <legend className={labelClass}>Morning or evening?</legend>
            <div className="grid grid-cols-2 gap-2">
              {SLOTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setTimeSlot(s.key)}
                  aria-pressed={timeSlot === s.key}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${timeSlot === s.key ? "border-saffron-500 bg-saffron-50 ring-2 ring-saffron-500/20" : "border-sand-200 bg-white"}`}
                >
                  <span className="block text-sm font-bold text-stone-900">{s.icon} {s.key}</span>
                  <span className="block text-xs text-stone-500">{s.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Guests */}
          <div>
            <span className={labelClass} id="guests-label">How many people?</span>
            <div className="flex items-center justify-between rounded-xl border border-sand-200 bg-white p-1.5" role="group" aria-labelledby="guests-label">
              <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} className="h-10 w-12 rounded-lg bg-sand-100 text-xl font-bold text-stone-800 disabled:opacity-40" aria-label="One person fewer">−</button>
              <div className="text-center">
                <div className="text-lg font-bold text-stone-900" aria-live="polite">{guests}</div>
                <div className="text-[11px] text-stone-500">{jeeps} {jeeps === 1 ? "jeep" : "jeeps"} · up to {JEEP_SEATS} per jeep</div>
              </div>
              <button type="button" onClick={() => setGuests((g) => Math.min(MAX_GUESTS, g + 1))} disabled={guests >= MAX_GUESTS} className="h-10 w-12 rounded-lg bg-sand-100 text-xl font-bold text-stone-800 disabled:opacity-40" aria-label="One person more">+</button>
            </div>
          </div>

          {/* Total */}
          <div className="flex items-end justify-between border-t border-sand-200 pt-4">
            <div className="text-sm text-stone-600">
              {rupees(unit)} × {jeeps} {jeeps === 1 ? "jeep" : "jeeps"}
            </div>
            <div className="text-right">
              <div className="text-xs text-stone-500">Total</div>
              <div className="text-2xl font-black text-saffron-700">{rupees(total)}</div>
            </div>
          </div>

          {error && <div className="text-sm text-red-600" role="alert">{error}</div>}

          <button className="w-full rounded-xl bg-saffron-600 py-3.5 text-base ju-btn text-white shadow-md hover:bg-saffron-700 active:scale-[0.99]">
            Continue
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-sand-50 px-3.5 py-3 text-sm">
            <div>
              <div className="font-semibold text-stone-900">{summary}</div>
              <div className="text-stone-600">{jeeps} {jeeps === 1 ? "jeep" : "jeeps"} · <strong>{rupees(total)}</strong></div>
            </div>
            <button type="button" onClick={() => setStep(1)} className="shrink-0 text-sm font-semibold text-saffron-700 underline">Change</button>
          </div>

          {remembered && <p className="text-xs text-stone-500">Welcome back! We filled in your details from last time.</p>}

          <div>
            <label className={labelClass} htmlFor="bk-name">Your name</label>
            <input id="bk-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Full name" required />
          </div>
          <div>
            <label className={labelClass} htmlFor="bk-phone">Mobile number</label>
            <div className="flex">
              <span className="flex items-center rounded-l-xl border border-r-0 border-sand-200 bg-sand-50 px-3 text-base text-stone-600">+91</span>
              <input id="bk-phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={15} value={contact} onChange={(e) => setContact(e.target.value)} className={`${inputClass} rounded-l-none`} placeholder="10-digit mobile" required />
            </div>
          </div>
          {HAS_BACKEND && !currentUser && (
            <div>
              <label className={labelClass} htmlFor="bk-email">Email <span className="font-normal text-stone-500">(for your confirmation)</span></label>
              <input id="bk-email" type="email" autoComplete="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className={inputClass} placeholder="you@example.com" required />
            </div>
          )}

          <Reassurance kind="safari" date={date} />

          {error && <div className="text-sm text-red-600" role="alert">{error}</div>}

          {HAS_BACKEND ? (
            <>
              <button disabled={loading} className="w-full rounded-xl bg-saffron-600 py-3.5 text-base ju-btn text-white shadow-md hover:bg-saffron-700 disabled:opacity-60">
                {loading ? "Sending…" : `Request booking · ${rupees(total)}`}
              </button>
              <a href={wa(waText)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 text-sm font-semibold text-green-800">
                <WhatsAppIcon className="h-4 w-4" /> Prefer WhatsApp? Book there instead
              </a>
            </>
          ) : (
            <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] py-3.5 text-base ju-btn text-white shadow-md hover:brightness-105">
              <WhatsAppIcon /> Send on WhatsApp · {rupees(total)}
            </button>
          )}
        </>
      )}
    </form>
  );
}
