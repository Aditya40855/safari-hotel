// /sightings: a log of recent wildlife sightings on our safaris, posted by the
// team from the admin panel (/admin/sightings). The list is baked into the
// pre-built page (scripts/prerender.mjs), so Google sees fresh dated content.
import React, { useEffect, useMemo, useState } from "react";
import { InstagramLink } from "../components/Social";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { CalendarDays, Rss } from "lucide-react";
import { getSightings } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import { SafariLinks } from "../components/GuidePage";
import { SightingCard, SightingRate } from "../components/Sightings";
import {
  SITE, niceDate, monthKey, monthLabel, monthUrl, byMonth, sightingRate, rateSentence, imageSchema,
} from "../lib/sightings";

const PAGE_URL = `${SITE}/sightings`;
const SHOW_LATEST = 15;

const TITLE = "Recent Leopard Sightings in Jawai | Jawai Unfiltered";
const DESCRIPTION =
  "Latest leopard and wildlife sightings from our Jawai safaris, posted by our local team with dates, places and photos, plus how often leopards are seen.";

export default function Sightings() {
  const [prebuilt] = useState(() => initialData("sightings"));
  const [prebuiltMonths] = useState(() => initialData("sightingMonths"));
  const [items, setItems] = useState(prebuilt || []);
  const [months, setMonths] = useState(prebuiltMonths || []);
  const [loading, setLoading] = useState(!prebuilt);

  useEffect(() => {
    getSightings()
      .then((rows) => {
        if (!Array.isArray(rows)) return;
        setItems(rows);
        setMonths(byMonth(rows).map(([k, list]) => [k, list.length]));
      })
      .catch(() => {}) // keep the pre-built list
      .finally(() => setLoading(false));
  }, []);

  const latest = items[0]?.seen_on;
  const rate = useMemo(() => sightingRate(items), [items]);
  const shown = items.slice(0, SHOW_LATEST);
  const chances = rate
    ? `${rateSentence(rate)} No sighting of a wild animal can ever be promised, but taking one morning and one evening safari gives you the best chance, because leopards are most active in the first and last light.`
    : "Jawai has one of the highest leopard sighting rates in India, because the leopards live on open granite hills rather than in thick forest. No sighting of a wild animal can ever be promised, but taking one morning and one evening safari gives you the best chance.";

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Recent leopard sightings in Jawai",
      description: DESCRIPTION,
      url: PAGE_URL,
      inLanguage: "en-IN",
      ...(latest ? { dateModified: latest } : {}),
      publisher: { "@id": `${SITE}/#business` },
      about: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
      ...(shown.some((s) => s.image) ? { image: shown.filter((s) => s.image).slice(0, 10).map((s) => imageSchema(s, `${SITE}${monthUrl(monthKey(s.seen_on))}`)) } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [{
        "@type": "Question",
        name: "What are the chances of seeing a leopard in Jawai?",
        acceptedAnswer: { "@type": "Answer", text: chances },
      }],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Recent sightings", item: PAGE_URL },
      ],
    },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 leading-relaxed text-stone-800 sm:py-10">
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={PAGE_URL} />
        <link rel="alternate" type="application/rss+xml" title="Jawai sightings" href={`${SITE}/sightings/feed.xml`} />
        {items[0]?.image && <meta property="og:image" content={resolveImageSrc(items[0].image)} />}
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>
        ))}
      </Helmet>

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-stone-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-saffron-700 hover:underline">Home</Link></li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-stone-700">Recent sightings</li>
        </ol>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">
          Recent leopard sightings in Jawai
        </h1>
        {latest && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-500">
            <CalendarDays size={15} aria-hidden="true" /> Latest sighting: {niceDate(latest)} · posted by the Jawai Unfiltered team
          </p>
        )}
        <p className="mt-4 text-lg text-stone-600">
          What our guests have seen on recent safaris in Jawai, written up by our team after each drive. Wild animals
          move freely here, so no sighting is ever promised, but this log shows what a normal week in the hills looks like.
        </p>
      </header>

      <SightingRate rate={rate} className="mb-8" />

      <section aria-labelledby="log-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="log-heading" className="font-display text-2xl font-semibold text-stone-900">Latest sightings</h2>
          <InstagramLink label="Reels on Instagram" />
        </div>
        {items.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-stone-600 ring-1 ring-stone-200/70">
            {loading ? "Loading the latest sightings…" : "New sightings are posted here after our safaris. Check back soon, or ask us on WhatsApp what was seen this week."}
          </p>
        ) : (
          <ol className="space-y-4">
            {shown.map((sg) => <SightingCard key={sg.id} s={sg} />)}
          </ol>
        )}
      </section>

      {months.length > 0 && (
        <section aria-labelledby="archive-heading" className="mt-12">
          <h2 id="archive-heading" className="font-display text-2xl font-semibold text-stone-900">Sightings by month</h2>
          <p className="mt-1 text-stone-600">Every post, kept month by month: a record of what Jawai is like through the seasons.</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {months.map(([k, n]) => (
              <li key={k}>
                <Link to={monthUrl(k)} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 ring-1 ring-stone-200/70 hover:ring-saffron-500">
                  <span className="font-semibold text-stone-900">{monthLabel(k)}</span>
                  <span className="text-sm text-stone-500">{n} post{n === 1 ? "" : "s"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12 space-y-3" aria-labelledby="chances-heading">
        <h2 id="chances-heading" className="font-display text-2xl font-semibold text-stone-900">What are the chances of seeing a leopard in Jawai?</h2>
        <p>{chances}</p>
      </section>

      <section className="mt-12 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-stone-900">What can you see on a Jawai safari?</h2>
        <p>
          Jawai is best known for its leopards, which live on the granite hills among Rabari villages and temples rather
          than inside a fenced national park. Besides leopards, guests often see mugger crocodiles along Jawai Dam, and
          the dam draws more than 150 bird species, with many migrant birds from October to March. Striped hyenas and
          jungle cats are seen now and then, mostly around dawn and dusk.
        </p>
        <h2 className="pt-4 font-display text-2xl font-semibold text-stone-900">How to give yourself the best chance</h2>
        <ul className="ml-5 list-disc space-y-1">
          <li>Book one <Link to="/safaris/evening-leopard-safari" className="font-medium text-saffron-700 underline">evening</Link> and one <Link to="/safaris/morning-leopard-safari" className="font-medium text-saffron-700 underline">morning</Link> safari: leopards are most active in the first and last light.</li>
          <li>Come between October and March, when the weather is pleasant and leopards often sit out on the warm rocks on cool mornings. See the <Link to="/jawai-guide/best-time-to-visit" className="font-medium text-saffron-700 underline">best time to visit</Link> and <Link to="/jawai-guide/winter-safari-in-jawai" className="font-medium text-saffron-700 underline">winter safaris in Jawai</Link>.</li>
          <li>Stay quiet and seated during a sighting; leopards stay longer when the jeep is calm. More in <Link to="/jawai-guide/what-to-expect-on-jawai-safari" className="font-medium text-saffron-700 underline">what to expect on a Jawai safari</Link>.</li>
        </ul>
      </section>

      <p className="mt-8 flex items-center gap-1.5 text-sm text-stone-500">
        <Rss size={14} aria-hidden="true" />
        <a href="/sightings/feed.xml" className="underline">Follow new sightings (RSS feed)</a>
      </p>

      <SafariLinks />
    </article>
  );
}
