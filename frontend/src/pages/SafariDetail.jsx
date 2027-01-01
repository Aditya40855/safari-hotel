import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { getSafariById, HAS_BACKEND } from "../lib/api";
import { resolveImageSrc } from "../components/SafeImage";
import { wa } from "../lib/contact";
import NotFound from "./NotFound";
import { initialItem } from "../lib/initialData";
import BookingWidgetSafariSingleDay from "../components/BookingWidgetSafariSingleDay";
import GuestReviews, { bakedReviews, reviewSummary } from "../components/GuestReviews";
import { useAuth } from "../context/AuthContext";
import Price from "../components/Price";
import { Helmet } from "react-helmet-async";
import { metaDescription } from "../lib/seoText";
import { LatestSightings } from "../components/Sightings";
import { timeOfSafari, absUrl } from "../lib/sightings";
import { StickyBookBar, JEEP_SEATS, rupees } from "../components/booking/BookingBits";


import "../lib/fonts.js";
export default function SafariDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Pre-built pages carry this safari in the HTML (see scripts/prerender.mjs),
  // so the page shows at once and Google reads it without running JS.
  const [safari, setSafari] = useState(() => initialItem("safari", id));
  const [loading, setLoading] = useState(() => !initialItem("safari", id));
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    // still fetch fresh data, but keep showing the pre-built copy meanwhile
    if (!initialItem("safari", id)) setLoading(true);
    setError("");

    getSafariById(id)
      .then((data) => { if (mounted) setSafari(data || null); })
      .catch((err) => {
        console.error("Failed to load safari:", err);
        // keep the pre-built copy if a refresh fails
        if (mounted && !initialItem("safari", id) && err?.status !== 404) setError("Could not load safari details.");
      })
      .finally(() => mounted && setLoading(false));

    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="p-12 text-center text-gray-500">Loading safari details…</div>;
  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-stone-900">We couldn't load this safari</h1>
        <p className="mt-2 text-stone-600">Please try again in a minute, or <a href={wa()} target="_blank" rel="noreferrer" className="font-semibold text-saffron-700 underline">ask us on WhatsApp</a>.</p>
      </div>
    );
  }
  if (!safari) return <NotFound title="We couldn't find that safari" />;

  const discount = Number(safari.discount_percent || safari.discount || 0);
  const finalPrice =
    discount > 0
      ? Math.round(safari.price - (safari.price * discount) / 100)
      : safari.price;

  // --- IMAGE RESOLUTION (SAFE & CONSISTENT) ---

  const mainImg = resolveImageSrc(Array.isArray(safari?.images) ? safari.images[0] : "");

  // --- SEO HELPER CONSTANTS ---
  const safariName = safari.name || safari.title || "Safari";
  const seoTitle = `${safariName}${/safari/i.test(safariName) ? "" : " Safari"} in Jawai | Jawai Unfiltered`;
  const safeDescription = safari.description ? safari.description.replace(/(<([^>]+)>)/gi, "").trim() : "";
  const seoDescription = metaDescription(safeDescription, "Experience the best safari tours in Jawai with Jawai Unfiltered.", 158, "Open jeep for up to 7 people in Jawai, Rajasthan.");
  // Always the www address and the safari's name (not /safaris/2), so Google sees one URL per safari.
  const canonicalUrl = `https://www.jawaiunfiltered.com/safaris/${safari.slug || safari.id}`;
  const imageUrl = absUrl(mainImg);

  // Price details for Google (Product -> price can show in results) and for AI
  // assistants (TouristTrip). Both point to the business defined in index.html.
  const SITE = "https://www.jawaiunfiltered.com";
  const allImages = (Array.isArray(safari.images) && safari.images.length ? safari.images : [mainImg]).map((src) => absUrl(String(src)));
  const now = new Date();
  // prices are reviewed each season: valid until the next 31 March
  const priceValidUntil = `${now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear()}-03-31`;
  const offer = {
    "@type": "Offer",
    url: canonicalUrl,
    price: String(finalPrice),
    priceCurrency: "INR",
    priceValidUntil,
    availability: "https://schema.org/InStock",
    description: `Price per jeep for up to ${JEEP_SEATS} people`,
    seller: { "@id": `${SITE}/#business` },
  };
  // Star rating for Google, only from real approved reviews of this safari
  // that are already in the page (pre-built). None yet: no rating at all.
  const pageReviews = bakedReviews(`safari:${safari.id}`) || [];
  const stats = reviewSummary(pageReviews);
  const ratingSchema = stats.count
    ? {
        aggregateRating: { "@type": "AggregateRating", ratingValue: stats.avg, reviewCount: stats.count, bestRating: 5, worstRating: 1 },
        review: pageReviews.slice(0, 5).map((r) => ({
          "@type": "Review",
          author: { "@type": "Person", name: r.name },
          reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          reviewBody: r.comment,
          ...(r.created_at ? { datePublished: String(r.created_at).slice(0, 10) } : {}),
        })),
      }
    : {};
  const jsonLdProduct = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: `${safariName} in Jawai`,
    description: safeDescription || seoDescription,
    image: allImages,
    sku: safari.slug || String(safari.id),
    category: "Wildlife safari",
    brand: { "@type": "Brand", name: "Jawai Unfiltered" },
    offers: offer,
    ...ratingSchema,
  };
  // "3 Hours" -> "PT3H" (the format schema.org expects)
  const hoursMatch = String(safari.duration || "").match(/(\d+(?:\.\d+)?)\s*h/i);
  const isoHours = hoursMatch ? `PT${hoursMatch[1].replace(/\.0+$/, "")}H` : null;
  const jsonLdTrip = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": `${canonicalUrl}#trip`,
    name: `${safariName} in Jawai`,
    description: safeDescription || seoDescription,
    url: canonicalUrl,
    image: allImages,
    touristType: ["Wildlife lovers", "Photographers", "Families"],
    ...(isoHours ? { duration: isoHours } : {}),
    itinerary: {
      "@type": "Place",
      name: "Jawai, Pali district, Rajasthan",
      geo: { "@type": "GeoCoordinates", latitude: 25.09, longitude: 73.15 },
    },
    provider: { "@id": `${SITE}/#business` },
    offers: offer,
  };

  // FAQ: answers the questions that stop people booking (price, payment, cancelling).
  const faqs = [
    {
      q: "Is the price per person or per jeep?",
      a: `Per jeep. One jeep seats up to ${JEEP_SEATS} people, so a group of 1 to ${JEEP_SEATS} pays ${rupees(finalPrice)} in total. Bigger groups simply get more jeeps.`,
    },
    {
      q: "Do I have to pay to book?",
      a: "No. Sending a booking request is free. Once we confirm your safari on call or WhatsApp, you pay a small confirmation amount to secure your jeep.",
    },
    {
      q: "Can I cancel?",
      a: "Yes. Cancel at least 24 hours before a weekday safari, or 2 days before a Saturday or Sunday safari, and you get a full refund within 48 hours. You can also move the amount to another safari instead.",
    },
    {
      q: "How long is the safari?",
      a: safari.duration
        ? `This safari takes about ${safari.duration}.`
        : "Most safaris take 3 to 4 hours, depending on the slot you choose.",
    },
    {
      q: "When is the best time to visit Jawai for a safari?",
      a: "October to March has the most pleasant weather and frequent leopard sightings, but safaris run all year round.",
    },
    !/bird/i.test(`${safari.slug} ${safari.name}`) && {
      q: "Will I definitely see a leopard?",
      a: "No one can promise a sighting of a wild animal, but Jawai has a high chance of leopard sightings. Taking one evening and one morning safari gives you the best chance. See our recent sightings page for what guests have seen lately.",
    },
    {
      q: "Can children join the safari?",
      a: "Yes. There is no strict age limit, but the jeep ride over rocky tracks can be bumpy, so tell us your children's ages when you book and we will plan around them. Children take a seat in the jeep like adults.",
    },
    {
      q: "What should I wear and bring?",
      a: "Earth-coloured clothes and closed shoes. From October to March, carry a warm layer, as mornings are cold in an open jeep. In summer, bring a cap, sunglasses and water. Binoculars and a camera with a zoom lens help.",
    },
    {
      q: "What if the safari is cancelled because of weather?",
      a: "If we or the forest department cancel a safari, for example because of heavy rain, you choose between a full refund and a free new date.",
    },
    {
      q: "How will I get my confirmation?",
      a: HAS_BACKEND
        ? "You get an email straight away saying we have your request. Once we confirm, you get a confirmation email and a call or WhatsApp with your pickup time."
        : "You send your request on WhatsApp, and we confirm your safari and pickup time there or by phone.",
    },
  ];
  const faqList = faqs.filter(Boolean);
  const jsonLdFaq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqList.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  const scrollToBooking = () => {
    document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jsonLdBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.jawaiunfiltered.com/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Safaris",
        "item": "https://www.jawaiunfiltered.com/safaris"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": safari.name || safari.title,
        "item": canonicalUrl
      }
    ]
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-28 pt-8 sm:px-6 md:grid-cols-2 md:pb-12 md:pt-12">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:image" content={imageUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(jsonLdProduct)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdTrip)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdBreadcrumb)}</script>
        <script type="application/ld+json">{JSON.stringify(jsonLdFaq)}</script>
      </Helmet>

      <StickyBookBar
        price={`${rupees(finalPrice)} / jeep`}
        note={`Up to ${JEEP_SEATS} people · no payment now`}
        onBook={scrollToBooking}
        targetId="book"
        waText={`Hi Jawai Unfiltered, I'd like to book the ${safariName}.`}
      />
      
      {/* LEFT COLUMN: Image & Info */}
      <div>
        <div className="w-full h-80 sm:h-96 bg-gray-100 rounded-xl overflow-hidden shadow-sm border mb-6">
          <img
            src={mainImg}
            alt={safari.name || safari.title || "Safari"}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/images/jawai-placeholder.svg";
            }}
          />
        </div>

        <h1 className="text-3xl font-bold text-gray-900">{safari.name || safari.title}</h1>
        <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
            <span className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded capitalize">
                Jawai, Rajasthan
            </span>
            {safari.duration && <span>⏱ {safari.duration}</span>}
        </div>

        {/* Phones: price and a Book button right away, not after the description */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-white p-4 md:hidden">
          <div>
            <div className="text-xl font-black text-stone-900">{rupees(finalPrice)} <span className="text-sm font-semibold text-stone-500">/ jeep</span></div>
            <div className="text-xs text-stone-500">Up to {JEEP_SEATS} people · free cancellation</div>
          </div>
          <button type="button" onClick={scrollToBooking} className="shrink-0 rounded-xl bg-saffron-600 px-5 py-3 text-base ju-btn text-white shadow-md">Book <em>now</em></button>
        </div>

        <div className="mt-6 prose text-gray-700 leading-relaxed">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">About this experience</h2>
          <p>{safari.description || "No description provided."}</p>
        </div>
      </div>

      {/* RIGHT COLUMN: Booking Widget */}
      <div className="relative">
        <div id="book" className="sticky top-24 scroll-mt-24 rounded-2xl border border-sand-200 bg-white p-5 shadow-lg sm:p-6">
          <div className="mb-5 flex items-end justify-between border-b border-sand-200 pb-4">
             <div>
                <span className="text-sm text-stone-500">Price per jeep · up to {JEEP_SEATS} people</span>
                <Price price={safari.price} discount={discount} />
             </div>
             <div className="rounded bg-green-50 px-2 py-1 text-sm font-medium text-green-700">
                Available
             </div>
          </div>

          <h2 className="mb-4 text-lg font-bold text-stone-900">Book your safari</h2>

          <BookingWidgetSafariSingleDay
            // The key resets the form on login/logout
            key={user ? user.id : "guest-safari"}
            itemId={safari.id}
            itemName={safariName}
            price={finalPrice}
            onBooked={() => navigate("/bookings")}
          />
        </div>
      </div>

      {/* Recent sightings on this kind of safari (morning / evening) */}
      <div className="col-span-1 mt-10 md:col-span-2">
        <LatestSightings
          key={safari.id}
          title={timeOfSafari(safariName) ? `Recently seen on ${timeOfSafari(safariName)} safaris` : "Recently seen in Jawai"}
          timeOfDay={timeOfSafari(safariName)}
          headingId="safari-sightings"
        />
      </div>

      {/* --- REVIEWS SECTION (Full Width at Bottom) --- */}
      <div className="col-span-1 mt-10 empty:hidden md:col-span-2">
        <GuestReviews key={safari.id} type="safari" itemId={safari.id} title={`Reviews of the ${safariName}`} headingId="safari-reviews" limit={4} />
      </div>
      {/* --------------------------------------------- */}

      {/* FAQ Section */}
      <section className="col-span-1 mt-10 md:col-span-2" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="mb-4 text-2xl font-bold text-stone-900">Questions before you book</h2>
        <div className="space-y-2.5">
          {faqList.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-sand-200 bg-white px-4 py-3.5 open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-stone-900 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand-100 text-saffron-700 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 leading-relaxed text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-sm text-stone-600">
          Curious what guests saw lately?{" "}
          <Link to="/sightings" className="font-semibold text-saffron-700 underline underline-offset-4">See recent sightings</Link>
          {" · "}
          <Link to="/jawai-guide/jawai-safari-price-2026-27" className="font-semibold text-saffron-700 underline underline-offset-4">Safari prices 2026–27</Link>
        </p>
      </section>
      
    </div>
  );
}