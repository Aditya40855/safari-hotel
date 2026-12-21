// Sighting card, and the "latest sightings" strip used on the home page and
// the safari pages (fresh, dated content on the pages Google visits most).
import React, { useEffect, useState } from "react";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../lib/contact";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Binoculars } from "lucide-react";
import { getSightings } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "./SafeImage";
import { TIME, niceDate, shortDate, photoAlt, sightingAnchor, sightingRate, rateSentence, monthKey, monthUrl } from "../lib/sightings";

// One sighting, full width (sightings pages).
export function SightingCard({ s, headingLevel = 3 }) {
  const t = TIME[s.time_of_day] || TIME.other;
  const H = `h${headingLevel}`;
  return (
    <li id={sightingAnchor(s)} className="scroll-mt-24 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200/70 sm:flex">
      {s.image && (
        <img src={resolveImageSrc(s.image)} alt={photoAlt(s)} loading="lazy"
          className="h-56 w-full object-cover sm:h-auto sm:w-60 sm:shrink-0" />
      )}
      <div className="p-4 sm:p-5">
        <H className="font-display text-lg font-semibold text-stone-900">{s.title}</H>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
          <time dateTime={s.seen_on}>{niceDate(s.seen_on)}</time>
          <span className="inline-flex items-center gap-1"><t.Icon size={14} aria-hidden="true" /> {t.label}</span>
          {s.area && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden="true" /> {s.area}</span>}
        </p>
        {s.note && <p className="mt-2 whitespace-pre-line text-stone-700">{s.note}</p>}
      </div>
    </li>
  );
}

// Big number box: "Leopards seen on 23 of our last 30 safari days".
export function SightingRate({ rate, className = "" }) {
  if (!rate) return null;
  const pct = Math.round((rate.seen / rate.days) * 100);
  return (
    <div className={`flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200/70 ${className}`}>
      <div className="shrink-0 text-center">
        <div className="font-display text-3xl font-semibold text-saffron-700">{rate.seen}/{rate.days}</div>
        <div className="text-xs text-stone-500">safari days</div>
      </div>
      <p className="text-sm text-stone-700">
        <strong className="text-stone-900">Leopard seen on {pct}% of our recent safari days.</strong>{" "}
        {rateSentence(rate)} Counted from our own sightings log.
      </p>
    </div>
  );
}

// Strip of the newest sightings. `timeOfDay` ("morning" / "evening") keeps
// only that safari's posts when there are enough of them.
export function LatestSightings({ title = "Latest sightings in Jawai", timeOfDay = null, limit = 3, headingId = "latest-sightings", className = "" }) {
  const [items, setItems] = useState(() => initialData("sightings") || []);
  useEffect(() => {
    let alive = true;
    getSightings().then((rows) => alive && Array.isArray(rows) && setItems(rows)).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!items.length) return null;

  const own = timeOfDay ? items.filter((s) => s.time_of_day === timeOfDay) : items;
  const shown = (own.length >= limit ? own : items).slice(0, limit);
  const rate = sightingRate(items);

  return (
    <section aria-labelledby={headingId} className={className}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={headingId} className="font-display text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-stone-600">
            {rate ? rateSentence(rate) : "Posted by our team after each safari."}
          </p>
        </div>
        <span className="flex flex-wrap items-center gap-4">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-stone-600 underline underline-offset-4 hover:text-saffron-700">
            Instagram @{INSTAGRAM_HANDLE}
          </a>
          <Link to="/sightings" className="inline-flex items-center gap-1 text-sm font-semibold text-saffron-700 underline underline-offset-4">
            All sightings <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </span>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s) => {
          const t = TIME[s.time_of_day] || TIME.other;
          return (
            <li key={s.id}>
              <Link to={`${monthUrl(monthKey(s.seen_on))}#${sightingAnchor(s)}`}
                className="group block h-full overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200/70 transition hover:ring-saffron-500">
                {s.image ? (
                  <img src={resolveImageSrc(s.image)} alt={photoAlt(s)} loading="lazy" className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-24 items-center justify-center bg-sand-100 text-saffron-700"><Binoculars size={28} aria-hidden="true" /></div>
                )}
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-saffron-700">
                    <time dateTime={s.seen_on}>{shortDate(s.seen_on)}</time> · {t.label}
                  </p>
                  <p className="mt-1 font-semibold text-stone-900 group-hover:underline">{s.title}</p>
                  {s.area && <p className="mt-1 flex items-center gap-1 text-sm text-stone-500"><MapPin size={13} aria-hidden="true" /> {s.area}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
