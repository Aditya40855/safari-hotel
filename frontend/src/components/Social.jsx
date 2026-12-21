// Instagram and Google review links, used in the footer, contact page,
// gallery and sightings. The QR code is the same one printed on guest bills.
import React from "react";
import { Instagram, Star } from "lucide-react";
import { GOOGLE_REVIEW_URL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../lib/contact";
import { reviewQrPath, REVIEW_QR_SIZE } from "../lib/reviewQr";

const ext = { target: "_blank", rel: "noopener noreferrer" };

// tone: "dark" on dark backgrounds (footer), "light" elsewhere
export function InstagramLink({ tone = "light", className = "", label = `@${INSTAGRAM_HANDLE}` }) {
  const look = tone === "dark"
    ? "bg-white/5 text-gray-200 ring-white/10 hover:bg-white/10 hover:text-white"
    : "bg-white text-stone-800 ring-stone-200 hover:ring-saffron-400";
  return (
    <a href={INSTAGRAM_URL} {...ext} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition ${look} ${className}`}>
      <Instagram size={16} aria-hidden="true" className={tone === "dark" ? "text-pink-300" : "text-pink-600"} />
      <span>{label}</span>
      <span className="sr-only"> on Instagram</span>
    </a>
  );
}

export function GoogleReviewLink({ tone = "light", className = "", label = "Review us on Google" }) {
  if (!GOOGLE_REVIEW_URL) return null;
  const look = tone === "dark"
    ? "bg-white/5 text-gray-200 ring-white/10 hover:bg-white/10 hover:text-white"
    : "bg-white text-stone-800 ring-stone-200 hover:ring-saffron-400";
  return (
    <a href={GOOGLE_REVIEW_URL} {...ext} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition ${look} ${className}`}>
      <Star size={16} aria-hidden="true" className="text-amber-400" fill="currentColor" />
      <span>{label}</span>
    </a>
  );
}

// Scan-to-review code for big screens (a phone scans it off the laptop).
export function ReviewQr({ size = 104, className = "" }) {
  if (!GOOGLE_REVIEW_URL) return null;
  const n = REVIEW_QR_SIZE;
  return (
    <a href={GOOGLE_REVIEW_URL} {...ext} className={`block shrink-0 rounded-xl bg-white p-1.5 ring-1 ring-stone-200 ${className}`} aria-label="QR code: review Jawai Unfiltered on Google">
      <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" focusable="false" className="block">
        <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
        <path d={reviewQrPath()} fill="#111" />
      </svg>
    </a>
  );
}
