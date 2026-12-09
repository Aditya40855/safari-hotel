// src/pages/Safaris.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { CarFront, Sunrise, Binoculars, Coffee, Mountain, Users, Camera } from "lucide-react";
import { getSafaris } from "../lib/api";
import { initialData } from "../lib/initialData";
import { PageHero, SectionHeading, CTABand } from "@/components/ui";
import ListingExplorer from "@/components/ui/ListingExplorer";
import useReveal from "@/hooks/useReveal";

const SITE = "https://www.jawaiunfiltered.com";

const STEPS = [
  { icon: Sunrise, t: "Early start", d: "Pickup before sunrise or in the late afternoon, when leopards are most active." },
  { icon: Binoculars, t: "Tracking the hills", d: "Your tracker scans the granite ridges, caves and paw prints on the trails." },
  { icon: Mountain, t: "Quiet time at the rocks", d: "When a leopard shows up, we wait patiently — no chasing, no crowding." },
  { icon: Coffee, t: "Chai & the drive back", d: "A short break with a view, then back to your stay. Drives are about 3–4 hours." },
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

  const jsonLdCollectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Safari Adventures",
    "description": "Explore the wild with our expert-guided tours.",
    "url": canonicalUrl
  };

  const jsonLdItemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Safari Adventures List",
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

  // FAQPage schema
  const jsonLdFAQPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How can I book a safari tour?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "You can book a safari tour directly through our website by selecting your preferred safari and following the booking process."
        }
      },
      {
        "@type": "Question",
        "name": "Are the safari tours safe?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, all our safari tours are guided by experienced professionals who prioritize your safety and well-being throughout the trip."
        }
      },
      {
        "@type": "Question",
        "name": "What is the best time to go on a safari?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "The best time for a safari depends on the region, but generally the dry season offers the best wildlife viewing opportunities."
        }
      },
      {
        "@type": "Question",
        "name": "What is included in the safari packages?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Our safari packages typically include accommodation, guided tours, meals, and transportation within the safari area."
        }
      },
      {
        "@type": "Question",
        "name": "Can I customize my safari itinerary?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, we offer customizable safari itineraries to suit your preferences and interests."
        }
      }
    ]
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>Safari Adventures | Safari Tours, Wildlife Safaris & Jawai Experiences</title>
        <meta name="description" content="Discover amazing safari tours, wildlife safaris, and Jawai adventures with expert guides. Book your wild tour today and explore nature like never before." />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content="Safari Adventures | Safari Tours, Wildlife Safaris & Jawai Experiences" />
        <meta property="og:description" content="Discover amazing safari tours, wildlife safaris, and Jawai adventures with expert guides. Book your wild tour today and explore nature like never before." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Safari Adventures | Safari Tours, Wildlife Safaris & Jawai Experiences" />
        <meta name="twitter:description" content="Discover amazing safari tours, wildlife safaris, and Jawai adventures with expert guides. Book your wild tour today and explore nature like never before." />
        <script type="application/ld+json">{JSON.stringify(jsonLdCollectionPage)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdItemList)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdBreadcrumbList)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdFAQPage)}</script>
      </Helmet>

      {/* Invisible semantic SEO section for rich keywords */}
      <section aria-hidden="true" className="sr-only">
        <h2>Safari Adventures Keywords</h2>
        <p>
          Safari, wildlife tours, guided safaris, nature exploration, adventure travel, eco-tourism, safari booking, wild tours, safari destinations, safari packages, safari holidays, safari experiences, safari vacations, safari tours, safari wildlife, safari lodges, safari guides, safari trips, safari expeditions.
        </p>
      </section>
      <section aria-hidden="true" className="sr-only">
        <h2>Internal Link Keywords</h2>
        <p>
          Safari Tours in Jawai, Book Wildlife Safaris, Best Safari Packages, Guided Safari Trips, Affordable Safari Holidays, Luxury Safari Lodges, Safari Tour Deals, Family Safari Adventures, Eco-Friendly Safari Tours, Safari Vacation Planning.
        </p>
      </section>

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

      <CTABand
        title="Not sure which safari to pick?"
        text="Tell us your dates and group — we'll suggest the best slot and route for you."
        message="Hello Jawai Unfiltered, please help me choose a Jawai safari."
      />
    </div>
  );
}
