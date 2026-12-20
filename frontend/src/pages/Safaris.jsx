// src/pages/Safaris.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { CarFront, Sunrise, Binoculars, Coffee, Mountain, Users, Camera } from "lucide-react";
import { getSafaris } from "../lib/api";
import { initialData } from "../lib/initialData";
import { PageHero, SectionHeading, CTABand } from "@/components/ui";
import ListingExplorer from "@/components/ui/ListingExplorer";
import useReveal from "@/hooks/useReveal";
import SeasonNote from "@/components/SeasonNote";
import { monthInfo, SAFARI_TIMES } from "@/lib/season";

const SITE = "https://www.jawaiunfiltered.com";

const SAFARI_FAQS = [
  { q: "What time do Jawai safaris start?", a: `Morning safaris start between ${SAFARI_TIMES.morning} and evening safaris between ${SAFARI_TIMES.evening}. We confirm your exact pickup time the day before.` },
  { q: "How long is a Jawai leopard safari?", a: `A morning or evening safari takes about ${SAFARI_TIMES.duration}. The Special Private Safari takes about 5 hours.` },
  { q: "How many people fit in one safari jeep?", a: "One open jeep seats up to 7 people. The price is per jeep, so a group of 1 to 7 pays the same." },
  { q: "How much does a Jawai safari cost?", a: "Morning and evening safaris cost about ₹3,600–₹5,600 per jeep, and the Special Private Safari about ₹5,000–₹7,000 per jeep." },
  { q: "How do I book a safari?", a: "Send a free booking request on the safari's page or message us on WhatsApp. We confirm your slot, and a small confirmation amount secures the jeep." },
  { q: "Will I see a leopard?", a: "No one can guarantee a wild animal, but Jawai has a high chance of leopard sightings. One evening and one morning safari gives you the best chance." },
];

const STEPS = [
  { icon: Sunrise, t: "Early start", d: "Pickup around 5:30–6:00 AM, or 3:30–4:00 PM for the evening drive, when leopards are most active." },
  { icon: Binoculars, t: "Tracking the hills", d: "Your tracker scans the granite ridges, caves and paw prints on the trails." },
  { icon: Mountain, t: "Quiet time at the rocks", d: "When a leopard shows up, we wait patiently — no chasing, no crowding." },
  { icon: Coffee, t: "Chai & the drive back", d: "A short break with a view, then back to your stay. Drives take about 2–3 hours." },
];

export default function Safaris() {
  const pageRef = useRef(null);
  // Safaris baked into the page at build time, so cards and photos show
  // before any API call. We still refresh from the API in the background.
  const [prebuilt] = useState(() => initialData("safaris"));
  const [safaris, setSafaris] = useState(prebuilt || []);
  const [loading, setLoading] = useState(!prebuilt);
  const [error, setError] = useState("");

  const load = useCallback((quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    getSafaris()
      .then((list) => setSafaris(Array.isArray(list) ? list : []))
      .catch((err) => {
        console.error("Failed to load safaris:", err);
        if (!quiet) setError("Could not load safaris"); // keep showing the prebuilt list
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(Boolean(prebuilt)); }, [load, prebuilt]);
  useReveal(pageRef, [loading]);

  const canonicalUrl = `${SITE}/safaris`;

  const month = monthInfo();
  const title = "Jawai Leopard Safaris: Morning, Evening & Private";
  const description = `Book a Jawai leopard safari in an open jeep (up to 7 people) with a local tracker. ${month.name} timings: morning ${SAFARI_TIMES.morning}, evening ${SAFARI_TIMES.evening}, ${SAFARI_TIMES.duration}.`;

  const jsonLdCollectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": title,
    "description": description,
    "url": canonicalUrl,
    "inLanguage": "en-IN",
    "isPartOf": { "@id": `${SITE}/#website` },
    "about": { "@type": "Place", "name": "Jawai, Pali district, Rajasthan, India" },
  };

  const jsonLdItemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Jawai leopard safaris",
    "url": canonicalUrl,
    "itemListElement": safaris.map((s, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "url": `${canonicalUrl}/${s.slug || s.id}`,
      "name": s.name || s.title || `Safari ${s.id}`
    }))
  };

  const jsonLdBreadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE}/` },
      { "@type": "ListItem", "position": 2, "name": "Safaris", "item": canonicalUrl }
    ]
  };

  // The same questions are shown on the page (Google wants FAQ markup to match visible text).
  const jsonLdFAQPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": SAFARI_FAQS.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } })),
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <script type="application/ld+json">{JSON.stringify(jsonLdCollectionPage)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdItemList)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdBreadcrumbList)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdFAQPage)}</script>
      </Helmet>

      <PageHero
        eyebrow="Jeep safaris"
        eyebrowIcon={CarFront}
        title="Leopard safaris in"
        accent="Jawai"
        sub="Open jeeps, local trackers and the granite hills at golden hour. Pick a safari below — we confirm your slot on WhatsApp."
        crumbs={[{ label: "Home", to: "/" }, { label: "Safaris" }]}
      >
        <ul className="flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
          {[
            [Sunrise, "Morning & evening slots"],
            [Users, "Private jeeps"],
            [Camera, "Photographer friendly"],
          ].map(([Icon, t]) => (
            <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-white/85 ring-1 ring-white/15">
              <Icon size={14} className="text-saffron-400" /> {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 md:px-6 pt-5 sm:pt-8">
        <ListingExplorer type="safari" items={safaris} loading={loading} error={error} onRetry={load} />
      </div>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading eyebrow="What to expect" title="A morning in leopard country" sub="Every drive is different, but most follow this rhythm." />
        <ol className="ju-noscroll -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, t, d }, i) => (
            <li key={t} className="relative w-[78%] shrink-0 snap-start rounded-3xl bg-white p-6 ring-1 ring-stone-200/70 sm:w-auto">
              <span className="absolute right-5 top-4 font-display text-5xl font-semibold text-sand-200">0{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand-100 text-saffron-700"><Icon size={22} /></span>
              <h3 className="mt-5 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm text-stone-500">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SeasonNote compact />
      </div>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-4xl px-4 md:px-6" aria-labelledby="safari-faq">
        <SectionHeading eyebrow="Good to know" title={<span id="safari-faq">Jawai safari questions</span>} />
        <div className="divide-y divide-stone-200 rounded-3xl bg-white ring-1 ring-stone-200/70">
          {SAFARI_FAQS.map((f) => (
            <details key={f.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-stone-900">
                {f.q}
                <span aria-hidden="true" className="text-saffron-700 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CTABand
        title="Not sure which safari to pick?"
        text="Tell us your dates and group — we'll suggest the best slot and route for you."
        message="Hello Jawai Unfiltered, please help me choose a Jawai safari."
      />
    </div>
  );
}
