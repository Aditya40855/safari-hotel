// /sightings: a log of recent wildlife sightings on our safaris, posted by the
// team from the admin panel (/admin/sightings). The list is baked into the
// pre-built page (scripts/prerender.mjs), so Google sees fresh dated content.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { CalendarDays, MapPin, Sunrise, Sunset, Binoculars } from "lucide-react";
import { getSightings } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import { SafariLinks } from "../components/GuidePage";

const SITE = "https://www.jawaiunfiltered.com";
const PAGE_URL = `${SITE}/sightings`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// "2026-12-10" -> "10 December 2026" (no Intl, so server and browser match)
const niceDate = (ymd) => {
  const [y, m, d] = String(ymd || "").split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : "";
};
const monthYear = (ymd) => niceDate(ymd).replace(/^\d+ /, "");
const TIME = {
  morning: { label: "Morning safari", Icon: Sunrise },
  evening: { label: "Evening safari", Icon: Sunset },
  other: { label: "Sighting", Icon: Binoculars },
};

const TITLE = "Recent Leopard Sightings in Jawai | Jawai Unfiltered";
const DESCRIPTION =
  "Latest leopard and wildlife sightings from our Jawai safaris, posted by our local team with dates and photos. See what guests are seeing this season.";

export default function Sightings() {
  const [prebuilt] = useState(() => initialData("sightings"));
  const [items, setItems] = useState(prebuilt || []);
  const [loading, setLoading] = useState(!prebuilt);

  useEffect(() => {
    getSightings()
      .then((rows) => Array.isArray(rows) && setItems(rows))
      .catch(() => {}) // keep the pre-built list
      .finally(() => setLoading(false));
  }, []);

  const latest = items[0]?.seen_on;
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

      <section aria-labelledby="log-heading">
        <h2 id="log-heading" className="mb-4 font-display text-2xl font-semibold text-stone-900">
          {latest ? `Sightings log, ${monthYear(latest)}` : "Sightings log"}
        </h2>
        {items.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-stone-600 ring-1 ring-stone-200/70">
            {loading ? "Loading the latest sightings…" : "New sightings are posted here after our safaris. Check back soon, or ask us on WhatsApp what was seen this week."}
          </p>
        ) : (
          <ol className="space-y-4">
            {items.map((s) => {
              const t = TIME[s.time_of_day] || TIME.other;
              return (
                <li key={s.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200/70 sm:flex">
                  {s.image && (
                    <img
                      src={resolveImageSrc(s.image)}
                      alt={`${s.title}, Jawai, ${niceDate(s.seen_on)}`}
                      loading="lazy"
                      className="h-52 w-full object-cover sm:h-auto sm:w-56 sm:shrink-0"
                    />
                  )}
                  <div className="p-4 sm:p-5">
                    <h3 className="font-display text-lg font-semibold text-stone-900">{s.title}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
                      <time dateTime={s.seen_on}>{niceDate(s.seen_on)}</time>
                      <span className="inline-flex items-center gap-1"><t.Icon size={14} aria-hidden="true" /> {t.label}</span>
                      {s.area && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden="true" /> {s.area}</span>}
                    </p>
                    {s.note && <p className="mt-2 whitespace-pre-line text-stone-700">{s.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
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
          <li>Come between October and March, when the weather is pleasant and leopards often sit out on the warm rocks on cool mornings. See the <Link to="/jawai-guide/best-time-to-visit" className="font-medium text-saffron-700 underline">best time to visit</Link>.</li>
          <li>Stay quiet and seated during a sighting; leopards stay longer when the jeep is calm. More in <Link to="/jawai-guide/what-to-expect-on-jawai-safari" className="font-medium text-saffron-700 underline">what to expect on a Jawai safari</Link>.</li>
        </ul>
      </section>

      <SafariLinks />
    </article>
  );
}
