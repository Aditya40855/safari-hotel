import React, { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { BedDouble, Tent, Landmark, Utensils, Car, Sparkles } from "lucide-react";
import { getHotels } from "../lib/api";
import { initialData } from "../lib/initialData";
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
  // Stays baked into the page at build time (can be an empty list, which shows
  // "coming soon" straight away). We still refresh from the API after loading.
  const [prebuilt] = useState(() => initialData("hotels"));
  const [hotels, setHotels] = useState(prebuilt || []);
  const [loading, setLoading] = useState(!prebuilt);
  const [error, setError] = useState("");

  const load = useCallback((quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    getHotels()
      .then((h) => setHotels(Array.isArray(h) ? h : []))
      .catch((err) => {
        console.error(err);
        if (!quiet) setError("Could not load stays"); // keep showing the prebuilt list
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(Boolean(prebuilt)); }, [load, prebuilt]);
  useReveal(pageRef, [loading]);

  const cityName = "Jawai";
  const pageUrl = `${SITE}/hotels`;

  const hotelItemList = hotels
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
        <meta name="description" content={`Handpicked heritage stays, eco lodges and luxury safari resorts in ${cityName}, Rajasthan, close to the leopard hills. Plan your stay with a local team.`} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={`Luxury Heritage Stays in ${cityName} | Jawai Unfiltered`} />
        <meta property="og:description" content={`Handpicked heritage stays, eco lodges and luxury safari resorts in ${cityName}, Rajasthan, close to the leopard hills. Plan your stay with a local team.`} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={`Luxury Heritage Stays in ${cityName} | Jawai Unfiltered`} />
        <meta name="twitter:description" content={`Handpicked heritage stays, eco lodges and luxury safari resorts in ${cityName}, Rajasthan, close to the leopard hills. Plan your stay with a local team.`} />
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

      <div className="mx-auto max-w-7xl px-4 md:px-6 pt-5 sm:pt-8">
        <ListingExplorer type="hotel" items={hotels} loading={loading} error={error} onRetry={load} budgets={BUDGETS} />
      </div>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading eyebrow="Find your style" title="Three ways to stay in Jawai" />
        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          {STYLES.map(({ icon: Icon, t, d }) => (
            <div key={t} className="group flex items-start gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200/70 hover:shadow-xl hover:ring-saffron-400/60 transition-all md:block md:rounded-3xl md:p-6">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sand-100 text-saffron-700 group-hover:bg-saffron-600 group-hover:text-white transition-colors md:h-12 md:w-12"><Icon size={22} aria-hidden="true" /></span>
              <div>
                <h3 className="font-display text-lg font-semibold md:mt-5 md:text-xl">{t}</h3>
                <p className="mt-1 text-sm text-stone-500 md:mt-1.5">{d}</p>
              </div>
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
