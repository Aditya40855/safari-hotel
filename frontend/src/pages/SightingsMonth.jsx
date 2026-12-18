// /sightings/2026-12: every sighting of one month, with a short summary.
// One strong page per month (rather than a thin page per post), so it can
// rank for searches like "Jawai leopard sightings December".
// Pre-built with that month's posts baked in (scripts/prerender.mjs).
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, ArrowRight, Rss } from "lucide-react";
import { getSightings } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import { SafariLinks } from "../components/GuidePage";
import { SightingCard } from "../components/Sightings";
import { SITE, monthKey, monthLabel, monthUrl, byMonth, monthSummary, imageSchema, niceDate } from "../lib/sightings";

export default function SightingsMonth() {
  const { month } = useParams();
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "");
  const [all, setAll] = useState(null); // every sighting, once fetched
  const [prebuilt] = useState(() => (initialData("sightings") || []).filter((s) => monthKey(s.seen_on) === month));
  const [loading, setLoading] = useState(!prebuilt.length);

  useEffect(() => {
    let alive = true;
    getSightings()
      .then((rows) => alive && Array.isArray(rows) && setAll(rows))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  const items = useMemo(
    () => (all ? all.filter((s) => monthKey(s.seen_on) === month) : prebuilt),
    [all, prebuilt, month]
  );
  // Neighbouring months that have posts (only known once the full list loads).
  const months = useMemo(() => (all ? byMonth(all).map(([k]) => k) : []), [all]);
  const idx = months.indexOf(month);
  const newer = idx > 0 ? months[idx - 1] : null;
  const older = idx >= 0 && idx < months.length - 1 ? months[idx + 1] : null;

  const label = monthLabel(month);
  const pageUrl = `${SITE}${monthUrl(month)}`;
  const summary = items.length ? monthSummary(items) : "";
  const title = `Jawai Leopard Sightings, ${label} | Jawai Unfiltered`;
  const description = items.length
    ? `${items.length} sighting${items.length === 1 ? "" : "s"} from our Jawai safaris in ${label}. ${summary} Dated posts and photos from our local team.`
    : `Leopard and wildlife sightings from our Jawai safaris in ${label}.`;
  const empty = !loading && !items.length;

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Leopard sightings in Jawai, ${label}`,
      description,
      url: pageUrl,
      inLanguage: "en-IN",
      ...(items[0] ? { dateModified: items[0].seen_on } : {}),
      isPartOf: { "@type": "CollectionPage", url: `${SITE}/sightings` },
      publisher: { "@id": `${SITE}/#business` },
      about: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
      ...(items.some((s) => s.image) ? { image: items.filter((s) => s.image).slice(0, 20).map((s) => imageSchema(s, pageUrl)) } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Recent sightings", item: `${SITE}/sightings` },
        { "@type": "ListItem", position: 3, name: label, item: pageUrl },
      ],
    },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 leading-relaxed text-stone-800 sm:py-10">
      <Helmet>
        <title>{valid ? title : "Sightings | Jawai Unfiltered"}</title>
        <meta name="description" content={description} />
        {(empty || !valid) && <meta name="robots" content="noindex" />}
        <link rel="canonical" href={pageUrl} />
        <link rel="alternate" type="application/rss+xml" title="Jawai sightings" href={`${SITE}/sightings/feed.xml`} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={pageUrl} />
        {items.find((s) => s.image) && <meta property="og:image" content={resolveImageSrc(items.find((s) => s.image).image)} />}
        {valid && items.length > 0 && schema.map((s, i) => (
          <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>
        ))}
      </Helmet>

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-stone-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-saffron-700 hover:underline">Home</Link></li>
          <li aria-hidden>›</li>
          <li><Link to="/sightings" className="hover:text-saffron-700 hover:underline">Recent sightings</Link></li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-stone-700">{label || month}</li>
        </ol>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">
          Leopard sightings in Jawai, {label || month}
        </h1>
        {items.length > 0 && (
          <>
            <p className="ju-lead mt-4 text-xl text-stone-600">
              {items.length} post{items.length === 1 ? "" : "s"} from our safaris in {label}, from {niceDate(items[items.length - 1].seen_on)} to {niceDate(items[0].seen_on)}. {summary}
            </p>
            <p className="mt-2 text-sm text-stone-500">Written by our team after each drive. Photos are our own.</p>
          </>
        )}
      </header>

      {loading && !items.length && <p className="rounded-2xl bg-white p-5 text-stone-600 ring-1 ring-stone-200/70">Loading sightings…</p>}
      {empty && (
        <p className="rounded-2xl bg-white p-5 text-stone-600 ring-1 ring-stone-200/70">
          No sightings were posted for {label || "this month"}. See the <Link to="/sightings" className="font-semibold text-saffron-700 underline">latest sightings</Link>.
        </p>
      )}
      {items.length > 0 && (
        <ol className="space-y-4">
          {items.map((s) => <SightingCard key={s.id} s={s} headingLevel={2} />)}
        </ol>
      )}

      {(newer || older) && (
        <nav aria-label="Other months" className="mt-8 flex flex-wrap justify-between gap-3 text-sm font-semibold">
          {older ? (
            <Link to={monthUrl(older)} className="inline-flex items-center gap-1 text-saffron-700 underline"><ArrowLeft size={15} aria-hidden="true" /> {monthLabel(older)}</Link>
          ) : <span />}
          {newer && (
            <Link to={monthUrl(newer)} className="inline-flex items-center gap-1 text-saffron-700 underline">{monthLabel(newer)} <ArrowRight size={15} aria-hidden="true" /></Link>
          )}
        </nav>
      )}

      <section className="mt-12 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-stone-900">Plan your own Jawai safari</h2>
        <p>
          Leopards are most active in the first and last light, so most guests take one{" "}
          <Link to="/safaris/morning-leopard-safari" className="font-medium text-saffron-700 underline">morning</Link> and one{" "}
          <Link to="/safaris/evening-leopard-safari" className="font-medium text-saffron-700 underline">evening</Link> safari.
          See the <Link to="/jawai-guide/jawai-safari-price-2026-27" className="font-medium text-saffron-700 underline">2026-27 safari prices</Link> or
          the <Link to="/jawai-guide/best-time-to-visit" className="font-medium text-saffron-700 underline">best time to visit</Link>.
        </p>
        <p className="flex items-center gap-1.5 text-sm text-stone-500">
          <Rss size={14} aria-hidden="true" /> <a href="/sightings/feed.xml" className="underline">Follow new sightings (RSS feed)</a>
        </p>
      </section>

      <SafariLinks />
    </article>
  );
}
