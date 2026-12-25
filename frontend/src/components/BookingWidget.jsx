import React, { useEffect, useState } from "react";
import { createBooking, HAS_BACKEND, isServerDown } from "../lib/api";
import { wa, openWhatsApp } from "@/lib/contact";
import { rupees, inputClass, labelClass, loadSavedContact, saveContact, Reassurance, WhatsAppIcon, SendOnWhatsApp } from "./booking/BookingBits";

const today = () => new Date().toLocaleDateString("en-CA");
const nextDay = (d) => (d ? new Date(Date.parse(`${d}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) : "");
const prettyDate = (s) =>
  s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";

/** Stay booking: dates, guests and contact in one short form. Price is per night. */
export default function BookingWidget({ itemId, itemName = "stay", type, pricePerNight, onBooked }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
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
    const saved = loadSavedContact(); // returning visitor
    setName(saved.name || user?.name || "");
    setContact(saved.phone || "");
    setGuestEmail(saved.email || "");
    setIsReady(true);
  }, []);

  const nights = startDate && endDate
    ? Math.max(0, Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000))
    : 0;
  const unit = Number(pricePerNight) || 0;
  const total = unit * Math.max(1, nights);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!startDate || !endDate) return setError("Please choose your check-in and check-out dates");
    if (nights < 1) return setError("Check-out must be at least one day after check-in");

    const finalEmail = currentUser ? currentUser.email : guestEmail.trim();
    const finalName = name.trim() || currentUser?.name || "";
    if (!finalName) return setError("Please enter your name");
    const phoneDigits = String(contact).replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) return setError("Please enter a valid 10-digit mobile number");
    if (HAS_BACKEND && !finalEmail) return setError("Please enter your email for the confirmation");

    const saved = { name: finalName, phone: phoneDigits, email: currentUser ? "" : finalEmail };
    const summary = `${prettyDate(startDate)} → ${prettyDate(endDate)} · ${nights} ${nights === 1 ? "night" : "nights"} · ${rupees(total)}`;
    const message = [
      "Hi Jawai Unfiltered, I'd like to book a stay:",
      `• Stay: ${itemName}`,
      `• Check-in: ${startDate}`,
      `• Check-out: ${endDate} (${nights} ${nights === 1 ? "night" : "nights"})`,
      `• Guests: ${guests}`,
      `• Price on website: ${rupees(total)}`,
      "",
      `Name: ${finalName}`,
      `Mobile: ${phoneDigits}`,
    ].join("\n");
    if (!HAS_BACKEND) {
      saveContact(saved);
      setDone({ message, summary });
      openWhatsApp(message);
      return;
    }

    setLoading(true);
    try {
      const created = await createBooking({
        booking_type: type || "hotel",
        item_id: itemId,
        company_website: trap,
        form_ms: Date.now() - openedAt,
        start_date: startDate,
        end_date: endDate,
        guests: Number(guests),
        name: finalName,
        contact: phoneDigits,
        email: finalEmail,
      });
      saveContact(saved);
      setDone({ id: created?.id, email: finalEmail });
    } catch (err) {
      if (isServerDown(err)) setDone({ message, summary, failed: true });
      else setError(err.message || "Failed to process booking");
    } finally {
      setLoading(false);
    }
  }

  if (!isReady) return <div className="p-4 text-center text-stone-400">Loading…</div>;

  if (done?.message) {
    return <SendOnWhatsApp text={done.message} summary={done.summary} failed={done.failed} onEdit={() => setDone(null)} />;
  }

  if (done) {
    return (
      <div role="status" className="space-y-3 rounded-2xl border border-green-200 bg-white p-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-2xl text-green-700" aria-hidden="true">✓</div>
        <h3 className="text-lg font-bold text-stone-900">Booking request received</h3>
        <p className="text-sm text-stone-600">
          {prettyDate(startDate)} → {prettyDate(endDate)} · {nights} {nights === 1 ? "night" : "nights"} · {rupees(total)}
        </p>
        <p className="text-sm text-stone-600">
          We've emailed the details to <strong className="break-all">{done.email}</strong>. We'll confirm on call or WhatsApp as soon as possible.
        </p>
        <a
          href={wa(`Hi Jawai Unfiltered, I just sent booking request #${done.id} for ${itemName} (${prettyDate(startDate)} to ${prettyDate(endDate)}).`)}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f9d55] py-3 text-sm font-bold text-white"
        >
          <WhatsAppIcon /> Get a faster reply on WhatsApp
        </a>
        {onBooked && (
          <button type="button" onClick={onBooked} className="w-full rounded-xl border border-sand-200 py-3 text-base ju-btn text-stone-800">Done</button>
        )}
        <p className="text-xs text-stone-500">Booking ID #{done.id}. Can't see the email? Check your spam folder.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative space-y-4" noValidate>
      {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="st-in">Check-in</label>
          <input id="st-in" type="date" value={startDate} min={today()} onChange={(e) => { setStartDate(e.target.value); if (endDate && e.target.value >= endDate) setEndDate(""); }} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass} htmlFor="st-out">Check-out</label>
          <input id="st-out" type="date" value={endDate} min={nextDay(startDate) || today()} onChange={(e) => setEndDate(e.target.value)} className={inputClass} required />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="st-guests">Guests</label>
        <input id="st-guests" type="number" inputMode="numeric" min="1" max="50" value={guests} onChange={(e) => setGuests(e.target.value)} className={inputClass} required />
      </div>
      <div>
        <label className={labelClass} htmlFor="st-name">Your name</label>
        <input id="st-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Full name" required />
      </div>
      <div>
        <label className={labelClass} htmlFor="st-phone">Mobile number</label>
        <div className="flex">
          <span className="flex items-center rounded-l-xl border border-r-0 border-sand-200 bg-sand-50 px-3 text-base text-stone-600">+91</span>
          <input id="st-phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={15} value={contact} onChange={(e) => setContact(e.target.value)} className={`${inputClass} rounded-l-none`} placeholder="10-digit mobile" required />
        </div>
      </div>
      {HAS_BACKEND && !currentUser && (
        <div>
          <label className={labelClass} htmlFor="st-email">Email <span className="font-normal text-stone-500">(for your confirmation)</span></label>
          <input id="st-email" type="email" autoComplete="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className={inputClass} placeholder="you@example.com" required />
        </div>
      )}

      <div className="space-y-1 border-t border-sand-200 pt-4">
        <div className="flex justify-between text-sm text-stone-600">
          <span>{rupees(unit)} × {nights > 0 ? nights : 1} {nights > 1 ? "nights" : "night"}</span>
          {nights === 0 && <span className="text-xs text-stone-500">choose dates</span>}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Total</span>
          <span className="text-2xl font-black text-saffron-700">{rupees(total)}</span>
        </div>
      </div>

      <Reassurance kind="stay" />

      {error && <div className="text-sm text-red-600" role="alert">{error}</div>}

      <button disabled={loading} className="w-full rounded-xl bg-saffron-600 py-3.5 text-base ju-btn text-white shadow-md hover:bg-saffron-700 disabled:opacity-60">
        {!HAS_BACKEND ? `Send on WhatsApp · ${rupees(total)}` : loading ? "Sending…" : `Request booking · ${rupees(total)}`}
      </button>

      <a href={wa(`Hi Jawai Unfiltered, I'd like to book ${itemName}${startDate ? ` from ${prettyDate(startDate)}` : ""}${endDate ? ` to ${prettyDate(endDate)}` : ""}.`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 text-sm font-semibold text-green-800">
        <WhatsAppIcon className="h-4 w-4" /> Prefer WhatsApp? Book there instead
      </a>
    </form>
  );
}
