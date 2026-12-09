import React, { useState, useEffect } from "react";
import { createBooking } from "../lib/api";

export default function BookingWidget({ itemId, type, pricePerNight, onBooked }) {
  // --- DIRECT SOURCE STRATEGY (Synchronized with Safari Widget) ---
  const [currentUser, setCurrentUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [guestEmail, setGuestEmail] = useState(""); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  // Nights between check-in and check-out ("2026-12-20" strings).
  const nights = startDate && endDate
    ? Math.max(0, Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000))
    : 0;
  const nextDay = (d) => (d ? new Date(Date.parse(`${d}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) : "");
  const [trap, setTrap] = useState(""); // spam trap: people never see or fill this
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (err) {
      console.error("Auth sync error:", err);
    }
    setIsReady(true);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!startDate || !endDate) {
       setError("Please select dates"); 
       setLoading(false); return; 
    }
    if (nights < 1) {
      setError("Check-out must be at least one day after check-in");
      setLoading(false); return;
    }

    const finalEmail = currentUser ? currentUser.email : guestEmail;
    const finalName = currentUser ? currentUser.name : name;

    if (!finalEmail) {
      setError("Email is required for confirmation");
      setLoading(false); return;
    }

    const phoneDigits = String(contact).replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      setError("Please enter a valid 10-digit mobile number");
      setLoading(false); return;
    }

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
        contact,
        email: finalEmail 
      });
      setDone({ id: created?.id, email: finalEmail, what: "stay" });
    } catch (err) {
      setError(err.message || "Failed to process booking");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="bg-white p-5 rounded-lg shadow border border-green-200 space-y-3 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-2xl text-green-700" aria-hidden="true">✓</div>
        <h3 className="text-lg font-bold text-gray-900">Booking request received</h3>
        <p className="text-sm text-gray-600">
          We've sent the details to <strong className="break-all">{done.email}</strong>. We'll confirm your {done.what} as soon as possible and email you again once it's confirmed.
        </p>
        <p className="text-xs text-gray-500">Booking ID #{done.id}. Can't see the email? Check your spam folder.</p>
        {onBooked && (
          <button type="button" onClick={onBooked} className="w-full rounded-lg bg-saffron-600 py-2.5 text-sm font-bold text-white hover:bg-saffron-700">Done</button>
        )}
        <button type="button" onClick={() => setDone(null)} className="text-sm font-semibold text-saffron-700 hover:underline">Make another booking</button>
      </div>
    );
  }

  if (!isReady) return <div className="p-4 text-center text-gray-400">Loading...</div>;

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow border border-gray-100 space-y-4">
      {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Check-in</label>
          <input type="date" value={startDate} min={new Date().toISOString().split("T")[0]} onChange={e => setStartDate(e.target.value)} className="w-full border p-2 rounded text-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Check-out</label>
          <input type="date" value={endDate} min={nextDay(startDate) || new Date().toISOString().split("T")[0]} onChange={e => setEndDate(e.target.value)} className="w-full border p-2 rounded text-sm" required />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Guests</label>
        <input type="number" min="1" max="50" value={guests} onChange={e => setGuests(e.target.value)} className="w-full border p-2 rounded text-sm" required />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
        <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full border p-2 rounded text-sm" placeholder="Full Name" required />
      </div>

      {/* GUEST EMAIL: Only shows if NOT logged in (Logic matched to Safari) */}
      {!currentUser && (
        <div className="space-y-4 border-t pt-4 mt-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input type="email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} className="w-full border p-2 rounded text-sm" placeholder="For booking confirmation" required />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
        <input type="tel" inputMode="numeric" autoComplete="tel" maxLength={15} value={contact} onChange={e => setContact(e.target.value)} className="w-full border p-2 rounded text-sm" placeholder="10-digit Mobile Number" required />
      </div>

      <div className="mb-4 pt-2 border-t space-y-1">
        <div className="flex justify-between text-sm text-gray-600">
          <span>₹{Number(pricePerNight || 0).toLocaleString("en-IN")} × {nights > 0 ? nights : 1} {nights === 1 || nights === 0 ? "night" : "nights"}</span>
          {nights === 0 && <span className="text-xs text-gray-500">choose dates</span>}
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Total</span>
          <span className="font-bold text-xl text-saffron-700">₹{(Number(pricePerNight || 0) * Math.max(1, nights)).toLocaleString("en-IN")}</span>
        </div>
      </div>

      {error && <div className="text-red-600 text-xs mb-3">{error}</div>}

      <button disabled={loading} className="w-full bg-saffron-600 text-white font-bold py-3 rounded hover:bg-saffron-700 disabled:opacity-50">
        {loading ? "Processing..." : "Confirm Booking"}
      </button>
    </form>
  );
}