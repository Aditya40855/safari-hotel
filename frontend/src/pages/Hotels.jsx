import React, { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { BedDouble, Tent, Landmark, Utensils, Car, Sparkles } from "lucide-react";
import { getHotels } from "../lib/api";
import { initialData } from "../lib/initialData";
import { Link } from "react-router-dom";
import { PageHero, SectionHeading, CTABand, AccordionItem } from "@/components/ui";
import ListingExplorer from "@/components/ui/ListingExplorer";
import useReveal from "@/hooks/useReveal";

const SITE = "https://www.jawaiunfiltered.com";
const TITLE = "Hotels in Jawai: Safari Stays & Prices | Jawai Unfiltered";
const DESCRIPTION = "Hotels in Jawai, Rajasthan: eco stays from ₹4,500 a night, heritage stays and luxury safari lodges near the leopard hills. Compare and book with a local team.";

const BUDGETS = [
  { value: "", label: "Any budget", min: 0, max: Infinity },
  { value: "u5", label: "Under ₹5k", min: 0, max: 5000 },
  { value: "5-10", label: "₹5k–10k", min: 5000, max: 10000 },
  { value: "10-20", label: "₹10k–20k", min: 10000, max: 20000 },
  { value: "20p", label: "₹20k+", min: 20000, max: Infinity },
];

// Same room rates as the price calculator (backend/price-calculator/data/stays.json).
const RATES = [
  ["Eco heritage stay", "₹4,500–₹5,500", "Simple heritage-style rooms in nature. Best for budget trips and groups."],
  ["Heritage stay", "₹7,500–₹9,500", "A traditional property with home-style Rajasthani meals. Our most popular choice."],
  ["Luxury safari lodge", "₹10,000–₹14,000", "Premium rooms, a private sit-out and fine dining. For special trips."],
];

const WHO = [
  ["Couples", "A heritage stay or a luxury lodge with a private sit-out for quiet evenings after the safari."],
  ["Families with children", "A stay with family rooms, simple meals on request and a short drive to the safari start, so early mornings are easy."],
  ["Photographers", "Stay close to the hills and book two or three drives, including the 5-hour Special Private Safari."],
  ["Groups of friends", "An eco or heritage stay keeps rooms affordable, and up to 7 of you can share one safari jeep."],
];

const CHECKS = [
  "Are meals included, or charged separately?",
  "How far is the stay from where the safari starts?",
  "Is there hot water and a heater or blankets for December and January nights?",
  "Can they help with railway station or airport pickup?",
  "What are the cancellation terms for the room?",
];

export const HOTEL_FAQS = [
  {
    q: "How much does a hotel in Jawai cost per night?",
    a: "Rooms in Jawai cost about ₹4,500–₹5,500 a night in an eco heritage stay, ₹7,500–₹9,500 in a heritage stay, and ₹10,000–₹14,000 in a luxury safari lodge. Prices are per room for two adults.",
  },
  {
    q: "How many nights should I stay in Jawai?",
    a: "Two nights is ideal. It gives you an evening and a morning safari, which are the two best chances to see a leopard, with time to rest in between. Three nights suits photographers.",
  },
  {
    q: "Can I book a safari with my stay?",
    a: "Yes. We plan the stay and the safaris together, share the pickup time for each safari, and can arrange railway station or airport transfers for ₹1,500.",
  },
  {
    q: "Which stay in Jawai is best for families?",
    a: "Pick a stay with family rooms and a short drive to the safari start, so early mornings are easy for children. Tell us your children's ages and we will suggest a few that fit.",
  },
  {
    q: "What is the cancellation policy for hotels in Jawai?",
    a: "Each stay has its own cancellation terms, and we share them with you before you confirm the booking. Safari cancellations follow our own policy: a full refund if you cancel 24 hours before a weekday safari or 2 days before a weekend one.",
  },
  {
    q: "When should I book a stay in Jawai?",
    a: "October to March is the busy season, and weekends and holidays fill up first. Booking a few weeks ahead gives you the widest choice.",
  },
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
    mainEntity: HOTEL_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESCRIPTION} />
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

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-5xl px-4 md:px-6">
        <SectionHeading eyebrow="Prices" title="How much does a hotel in Jawai cost?" sub="Per room, per night, for two adults. These are the rates our price calculator uses for the 2026–27 season." />
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[32rem] border-collapse overflow-hidden rounded-2xl bg-white text-sm ring-1 ring-stone-200/70">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-stone-500">
                <th scope="col" className="px-4 py-3">Type of stay</th>
                <th scope="col" className="px-4 py-3">Per night</th>
                <th scope="col" className="px-4 py-3">What it is like</th>
              </tr>
            </thead>
            <tbody>
              {RATES.map(([t, p, d]) => (
                <tr key={t} className="border-t border-stone-100 align-top">
                  <th scope="row" className="px-4 py-3 text-left font-semibold text-stone-900">{t}</th>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-saffron-700">{p}</td>
                  <td className="px-4 py-3 text-stone-600">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-stone-600">
          A typical trip is 2 nights with two safaris. For a couple in a heritage stay that comes to about ₹22,200–₹30,200 in
          total, safaris included. See every price in our <Link to="/jawai-guide/jawai-safari-price-2026-27" className="font-semibold text-saffron-700 underline">Jawai safari price guide for 2026–27</Link>,
          or work out your own trip with the <Link to="/price-calculator" className="font-semibold text-saffron-700 underline">price calculator</Link>.
        </p>
      </section>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-5xl px-4 md:px-6">
        <SectionHeading eyebrow="Choosing" title="Which Jawai stay is right for you?" />
        <div className="grid gap-3 sm:grid-cols-2">
          {WHO.map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
              <h3 className="font-display text-lg font-semibold text-stone-900">{t}</h3>
              <p className="mt-1 text-stone-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-xl font-semibold text-stone-900">How many nights should you stay?</h3>
            <p className="mt-2 text-stone-600">
              Two nights is the sweet spot. Arrive by afternoon for an evening safari, rest, then go out again the next
              morning. Leopards are most active at first and last light, so two drives roughly double your chances. Our{" "}
              <Link to="/jawai-guide/jawai-2-day-itinerary" className="font-semibold text-saffron-700 underline">2-day Jawai itinerary</Link> shows how to plan it, and{" "}
              <Link to="/jawai-guide/how-to-reach-jawai" className="font-semibold text-saffron-700 underline">how to reach Jawai</Link> covers trains and roads.
            </p>
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold text-stone-900">What to check before you book</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-600">
              {CHECKS.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-3xl px-4 md:px-6" aria-labelledby="hotel-faq">
        <h2 id="hotel-faq" className="mb-6 font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">Questions about staying in Jawai</h2>
        <div className="space-y-3">
          {HOTEL_FAQS.map((f, i) => (
            <AccordionItem key={f.q} id={`hotel-faq-${i}`} question={f.q}>{f.a}</AccordionItem>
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
