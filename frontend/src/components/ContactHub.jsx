import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Phone, X } from "lucide-react";
import { wa, PHONE_TEL } from "@/lib/contact";
import { WhatsAppIcon } from "./booking/BookingBits";

// What the chat opens with, depending on the page the visitor is on.
function messageFor(pathname) {
  if (pathname === "/hi" || pathname.startsWith("/hi/")) return "नमस्ते Jawai Unfiltered, मुझे जवाई लेपर्ड सफारी प्लान करनी है।";
  if (pathname.startsWith("/safaris/")) return "Hi Jawai Unfiltered, I have a question about a safari.";
  if (pathname.startsWith("/hotels/")) return "Hi Jawai Unfiltered, I have a question about a stay.";
  if (pathname.startsWith("/hotels")) return "Hi Jawai Unfiltered, I'd like help finding a stay in Jawai.";
  return "Hello Jawai Unfiltered, I want to plan a Jawai leopard safari.";
}

/**
 * Floating contact buttons: WhatsApp (one tap straight into a chat) and a
 * smaller Call button. A short hint appears once per visit.
 */
const ContactHub = () => {
  const { pathname } = useLocation();
  const [hint, setHint] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("ju_chat_hint") === "1";
    } catch {
      /* ignore */
    }
    if (seen) return undefined;
    const show = setTimeout(() => {
      setHint(true);
      try {
        sessionStorage.setItem("ju_chat_hint", "1");
      } catch {
        /* ignore */
      }
    }, 8000);
    const hide = setTimeout(() => setHint(false), 16000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  return (
    <div className="ju-fab fixed bottom-5 right-4 z-[10000] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {hint && (
        <div className="relative mr-1 flex max-w-[220px] items-start gap-2 rounded-2xl border border-sand-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 shadow-lg">
          <span>
            <strong className="block">Questions? Ask us.</strong>
            We reply quickly on WhatsApp.
          </span>
          <button type="button" onClick={() => setHint(false)} aria-label="Close" className="-mr-1 -mt-0.5 text-stone-400 hover:text-stone-700">
            <X size={16} />
          </button>
        </div>
      )}

      <a
        href={PHONE_TEL}
        aria-label="Call Jawai Unfiltered"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-sand-200 bg-white text-stone-800 shadow-md transition hover:scale-105 active:scale-95"
      >
        <Phone size={19} />
      </a>

      <a
        href={wa(messageFor(pathname))}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with us on WhatsApp"
        onClick={() => setHint(false)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-[0_10px_30px_rgba(31,157,85,0.35)] transition hover:scale-105 active:scale-95"
      >
        <WhatsAppIcon className="h-8 w-8" />
      </a>
    </div>
  );
};

export default ContactHub;
