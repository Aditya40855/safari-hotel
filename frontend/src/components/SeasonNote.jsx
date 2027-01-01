// "Jawai this month": safari timings, sunrise / sunset, weather, what to wear
// and tips for the current month. The text changes by itself every month (see
// lib/season.js), which keeps the pages that show it fresh for Google and
// useful for guests planning a trip now.
import React from "react";
import { Link } from "react-router-dom";
import { Sunrise, Sunset, Thermometer, Shirt, Clock, ArrowRight, Sparkles } from "lucide-react";
import { monthInfo, SAFARI_TIMES } from "../lib/season";

// compact: tiles only. narrow: two tiles per row (inside an article column).
// headingAs: "h3" when the block sits under another h2.
export default function SeasonNote({ compact = false, narrow = false, showLinks = true, headingAs = "h2", className = "" }) {
  const Heading = headingAs;
  const m = monthInfo();
  const tiles = [
    { icon: Clock, label: "Morning safari", value: SAFARI_TIMES.morning, sub: `${SAFARI_TIMES.duration}` },
    { icon: Clock, label: "Evening safari", value: SAFARI_TIMES.evening, sub: `${SAFARI_TIMES.duration}` },
    { icon: Sunrise, label: "Sunrise · sunset", value: `${m.sunrise} · ${m.sunset}`, sub: `Mid-${m.name}, Jawai` },
    { icon: Thermometer, label: "Typical temperature", value: m.day, sub: `Mornings ${m.morning}` },
  ];

  return (
    <section aria-labelledby={`season-${m.key}`} className={`rounded-3xl bg-white p-5 ring-1 ring-stone-200/70 sm:p-8 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-700">Jawai this month</span>
        <span className="rounded-full bg-saffron-50 px-2.5 py-0.5 text-xs font-semibold text-saffron-700 ring-1 ring-saffron-400/40">{m.season}</span>
      </div>
      <Heading id={`season-${m.key}`} className="mt-2 font-display text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
        Leopard safaris in Jawai in {m.label}
      </Heading>
      <p className="mt-2 text-base text-stone-600 sm:text-lg">{m.weather}</p>

      <ul className={`mt-5 grid list-none! grid-cols-2 gap-2.5 ${narrow ? "" : "lg:grid-cols-4"}`}>
        {tiles.map((t) => (
          <li key={t.label} className="ml-0! rounded-2xl bg-sand-50 p-3 ring-1 ring-stone-200/60 sm:p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
              <t.icon size={14} className="text-saffron-700" aria-hidden="true" /> {t.label}
            </p>
            <p className="mt-1 text-base font-bold text-stone-900 sm:text-lg">{t.value}</p>
            <p className="text-xs text-stone-500">{t.sub}</p>
          </li>
        ))}
      </ul>

      {!compact && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <Sparkles size={15} className="text-saffron-700" aria-hidden="true" /> Good to know in {m.name}
            </h3>
            <ul className="mt-2 list-none! space-y-1.5 text-stone-700">
              {m.highlights.map((h) => (
                <li key={h} className="ml-0! flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-500" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                <Shirt size={15} className="text-saffron-700" aria-hidden="true" /> What to wear
              </h3>
              <p className="mt-1 text-stone-700">{m.wear}</p>
            </div>
            <p className="rounded-2xl bg-saffron-50 px-4 py-3 text-stone-800 ring-1 ring-saffron-400/30">
              <strong>Local tip:</strong> {m.tip}
            </p>
          </div>
        </div>
      )}

      <p className="mt-4 text-sm text-stone-500">
        Pickup times shift a little with sunrise and sunset and your hotel's distance; we confirm the exact time the day before.
      </p>

      {showLinks && (
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <Link to="/jawai-guide/jawai-safari-timings" className="inline-flex items-center gap-1 text-saffron-700 hover:underline">
            Jawai safari timings <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/jawai-guide/best-time-to-visit" className="inline-flex items-center gap-1 text-saffron-700 hover:underline">
            Best time to visit Jawai <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/safaris" className="inline-flex items-center gap-1 text-saffron-700 hover:underline">
            See safaris and prices <ArrowRight size={14} aria-hidden="true" />
          </Link>
          {[11, 12, 1, 2].includes(m.month) && (
            <Link to="/jawai-guide/winter-safari-in-jawai" className="inline-flex items-center gap-1 text-saffron-700 hover:underline">
              Winter safaris in Jawai <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
