import React, { useEffect, useState } from "react";
import { wa, openWhatsApp } from "@/lib/contact";

// Safaris are priced per jeep; one jeep seats up to 7 people.
export const JEEP_SEATS = 7;
export const jeepsFor = (guests) => Math.max(1, Math.ceil((Number(guests) || 1) / JEEP_SEATS));
export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Refund rule: full refund if cancelled 24 hours before a weekday safari,
// 2 days before a Saturday / Sunday safari. Keep in step with the policy page
// (LegalPages.jsx) and the emails (backend mailer.js).
export const isWeekend = (ymd) => {
  if (!ymd) return false;
  const day = new Date(`${ymd}T12:00:00`).getDay();
  return day === 0 || day === 6;
};
export const cancelRule = (ymd) =>
  !ymd ? "24h before (2 days for Sat/Sun)" : isWeekend(ymd) ? "2 days before (weekend)" : "24 hours before";

// Shared look for booking inputs: 16px text so phones don't zoom in.
export const inputClass =
  "w-full rounded-xl border border-sand-200 bg-white px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-saffron-500 focus:outline-none focus:ring-2 focus:ring-saffron-500/20";
// The country code button in front of the phone number.
export const codeClass =
  "rounded-l-xl border border-r-0 border-sand-200 bg-sand-50 px-3 text-base text-stone-700 focus-within:border-saffron-500 focus-within:ring-2 focus-within:ring-saffron-500/40";
export const labelClass = "mb-1.5 block text-sm font-semibold text-stone-800";

// Name / phone / email remembered on this device after a booking, so a
// returning visitor doesn't have to type them again. Nothing leaves the browser.
const CONTACT_KEY = "ju_contact";
export function loadSavedContact() {
  try {
    return JSON.parse(localStorage.getItem(CONTACT_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
export function saveContact(c) {
  try {
    localStorage.setItem(CONTACT_KEY, JSON.stringify({ name: c.name || "", phone: c.phone || "", email: c.email || "" }));
  } catch {
    /* private mode: fine to skip */
  }
}

// The promises next to the booking button. Keep them true to how we work.
export function Reassurance({ kind = "safari", date = "" }) {
  const items =
    kind === "safari"
      ? [
          ["No payment now", "Send a request; nothing is charged."],
          ["Confirmed on call / WhatsApp", "Then a small amount secures your jeep."],
          ["Free cancellation", `Full refund if you cancel ${cancelRule(date)}. Or move it to another day.`],
        ]
      : [
          ["No payment now", "Send a request; nothing is charged."],
          ["Confirmed on call / WhatsApp", "We check availability and get back to you."],
        ];
  return (
    <ul className="space-y-1.5 rounded-xl bg-green-50 px-3.5 py-3 text-sm">
      {items.map(([title, text]) => (
        <li key={title} className="flex gap-2 text-green-900">
          <span aria-hidden="true" className="font-bold text-green-700">✓</span>
          <span>
            <strong className="font-semibold">{title}</strong> <span className="text-green-800/80">· {text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function WhatsAppIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.46 9.48-9.46a9.4 9.4 0 0 1 6.69 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.22-4.25 9.45-9.46 9.45zm8.05-17.5A11.3 11.3 0 0 0 12.04.66C5.77.66.66 5.76.66 12.03c0 2 .52 3.96 1.52 5.69L.57 23.6l6.02-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.27 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.9-3.33-8.04z" />
    </svg>
  );
}

/**
 * After the form, when the request goes by WhatsApp: because the site has no
 * backend (WhatsApp was just opened), or because sending failed (`failed`).
 */
export function SendOnWhatsApp({ text, summary, failed = false, onEdit }) {
  return (
    <div role="status" className="space-y-3 rounded-2xl border border-green-200 bg-white p-5 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700"><WhatsAppIcon className="h-6 w-6" /></div>
      <h3 className="text-lg font-bold text-stone-900">{failed ? "Please send it on WhatsApp" : "One last step: press send in WhatsApp"}</h3>
      {summary && <p className="text-sm text-stone-600">{summary}</p>}
      <p className="text-sm text-stone-600">
        {failed
          ? "Our booking form isn't responding right now, so we haven't received your request. Your details are ready in a WhatsApp message."
          : "We've written the message with your details. We receive your request once you send it, and reply there to confirm."}
      </p>
      <button type="button" onClick={() => openWhatsApp(text)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] py-3 text-sm font-bold text-white">
        <WhatsAppIcon /> {failed ? "Send on WhatsApp" : "Open WhatsApp again"}
      </button>
      <button type="button" onClick={onEdit} className="text-sm font-semibold text-saffron-700 hover:underline">Change my details</button>
    </div>
  );
}

/**
 * Bar fixed to the bottom of the screen on phones: price + "Book now" +
 * WhatsApp. It hides itself while the booking form (targetId) is on screen.
 */
export function StickyBookBar({ price, note, onBook, waText, targetId, bookLabel = "Book now" }) {
  const [formVisible, setFormVisible] = useState(false);

  useEffect(() => {
    document.body.dataset.bookbar = "1"; // lets the floating chat button sit above the bar
    return () => {
      delete document.body.dataset.bookbar;
    };
  }, []);

  useEffect(() => {
    const el = targetId && document.getElementById(targetId);
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-[9000] border-t border-sand-200 bg-white/95 px-4 pt-3 shadow-[0_-8px_24px_rgba(42,26,51,0.08)] backdrop-blur transition-transform duration-300 md:hidden ${formVisible ? "translate-y-full" : "translate-y-0"}`}
      style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      aria-hidden={formVisible}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-lg font-black leading-tight text-stone-900">{price}</div>
          {note && <div className="truncate text-xs text-stone-500">{note}</div>}
        </div>
        <a
          href={wa(waText)}
          target="_blank"
          rel="noreferrer"
          tabIndex={formVisible ? -1 : 0}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1f9d55] text-white"
          aria-label="Book on WhatsApp"
        >
          <WhatsAppIcon className="h-6 w-6" />
        </a>
        <button
          type="button"
          onClick={onBook}
          tabIndex={formVisible ? -1 : 0}
          className="h-12 shrink-0 rounded-xl bg-saffron-600 px-6 text-base font-bold text-white shadow-md active:scale-[0.98]"
        >
          {bookLabel}
        </button>
      </div>
    </div>
  );
}
