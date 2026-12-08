import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { BedDouble, Tent, Landmark, Utensils, Car, Sparkles } from "lucide-react";
import { getCities, getHotels } from "../lib/api";
import { PageHero, SectionHeading, CTABand } from "@/components/ui";
import ListingExplorer from "@/components/ui/ListingExplorer";
import useReveal from "@/hooks/useReveal";

const SITE = "https://www.jawaiunfiltered.com";

const BUDGETS = [
  { value: "", label: "Any budget", min: 0, max: Infinity },
  { value: "u5", label: "Under ₹5k", min: 0, max: 5000 },
  { value: "5-10", label: "₹5k–10k", min: 5000, max: 10000 },
  { value: "10-20", label: "₹10k–20k", min: 10000, max: 20000 },
  { value: "20p", label: "₹20k+", min: 20000, max: Infinity },
];

const STYLES = [
  { icon: Tent, t: "Luxury tented camps", d: "Canvas suites under the hills — the classic Jawai stay." },
  { icon: Landmark, t: "Heritage stays", d: "Old havelis and forts with Rajasthani character." },
  { icon: BedDouble, t: "Boutique resorts", d: "Modern comfort, pools and big views of the dam." },
];

export default function Hotels() {
  const pageRef = useRef(null);
  const [hotels, setHotels] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([getHotels(), getCities().catch(() => [])])
      .then(([h, c]) => {
        setHotels(Array.isArray(h) ? h : []);
        setCities(Array.isArray(c) ? c : []);
      })
      .catch((err) => {
        console.error(err);
        setError("Could not load stays");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);
  useReveal(pageRef, [loading]);

  const selectedCity = searchParams.get("city") || "";
  const cityName = selectedCity ? cities.find((c) => c.slug === selectedCity)?.name || selectedCity : "Rajasthan";
  const pageUrl = `${SITE}/hotels`;

  const hotelItemList = hotels
    .filter((h) => !selectedCity || h.city_slug === selectedCity)
    .map((hotel, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE}/hotels/${hotel.slug || hotel.id}`,
      name: hotel.name,
    }));

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What makes Jawai hotels unique?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Jawai hotels offer a unique blend of rustic charm and luxury, set amidst the stunning landscapes of Rajasthan, perfect for wildlife and nature enthusiasts."
        }
      },
      {
        "@type": "Question",
        "name": "Are Jawai hotels suitable for families?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, many Jawai hotels provide family-friendly amenities and activities, ensuring a comfortable and enjoyable stay for guests of all ages."
        }
      },
      {
        "@type": "Question",
        "name": "Can I book wildlife safaris through Jawai hotels?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Most Jawai hotels offer or can arrange wildlife safaris and guided tours, allowing guests to explore the rich wildlife and scenic beauty of the region."
        }
      }
    ]
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>Luxury Heritage Stays in {cityName} | Jawai Unfiltered</title>
        <meta name="description" content={`Discover luxury heritage stays and hotels in ${cityName}. Book your perfect getaway with Jawai Unfiltered.`} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={`Luxury Heritage Stays in ${cityName} | Jawai Unfiltered`} />
        <meta property="og:description" content={`Discover luxury heritage stays and hotels in ${cityName}. Book your perfect getaway with Jawai Unfiltered.`} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={`Luxury Heritage Stays in ${cityName} | Jawai Unfiltered`} />
        <meta name="twitter:description" content={`Discover luxury heritage stays and hotels in ${cityName}. Book your perfect getaway with Jawai Unfiltered.`} />
        <script type="application/ld+json">
          {JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", "itemListElement": hotelItemList })}
        </script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <PageHero
        eyebrow="Handpicked stays"
        eyebrowIcon={Sparkles}
        title="Stays near the"
        accent="leopard hills"
        sub="Tented camps, heritage havelis and boutique resorts — each checked by our local team."
        crumbs={[{ label: "Home", to: "/" }, { label: "Stays" }]}
      >
        <ul className="flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
          {[
            [Utensils, "Meals on request"],
            [Car, "Safari pickups arranged"],
            [BedDouble, "Rooms for families"],
          ].map(([Icon, t]) => (
            <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-white/85 ring-1 ring-white/15">
              <Icon size={14} className="text-saffron-400" /> {t}
            </li>
          ))}
        </ul>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 md:px-6 pt-8">
        <ListingExplorer type="hotel" items={hotels} cities={cities} loading={loading} error={error} onRetry={load} budgets={BUDGETS} />
      </div>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading eyebrow="Find your style" title="Three ways to stay in Jawai" />
        <div className="grid gap-4 md:grid-cols-3">
          {STYLES.map(({ icon: Icon, t, d }) => (
            <div key={t} className="group rounded-3xl bg-white p-6 ring-1 ring-stone-200/70 hover:shadow-xl hover:ring-saffron-400/60 transition-all">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand-100 text-saffron-600 group-hover:bg-saffron-600 group-hover:text-white transition-colors"><Icon size={22} /></span>
              <h3 className="mt-5 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm text-stone-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <CTABand
        title="Want us to pick the stay?"
        text="Share your dates, budget and who's travelling — we'll shortlist stays that fit."
        message="Hello Jawai Unfiltered, please suggest a stay in Jawai for my trip."
      />
    </div>
  );
}
