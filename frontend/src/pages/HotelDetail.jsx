import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getHotelById } from "../lib/api";
import { wa } from "../lib/contact";
import NotFound from "./NotFound";
import { initialItem } from "../lib/initialData";
import BookingWidget from "../components/BookingWidget";
import Modal from "../components/Modal";
import { StickyBookBar, rupees } from "../components/booking/BookingBits";
import GuestReviews from "../components/GuestReviews";
import SEO from "../components/SEO"; 
import SafeImage from "@/components/SafeImage";
import Price from "../components/Price";


import "../lib/fonts.js";
export default function HotelDetail() {
  const { id } = useParams();
  // Pre-built pages carry this stay in the HTML (see scripts/prerender.mjs).
  const [hotel, setHotel] = useState(() => initialItem("hotel", id));
  const [loading, setLoading] = useState(() => !initialItem("hotel", id));
  const [bookOpen, setBookOpen] = useState(false);
  const [error, setError] = useState("");


  

  useEffect(() => {
    let mounted = true;
    if (!initialItem("hotel", id)) setLoading(true);
    getHotelById(id)
      .then((h) => { if (mounted) setHotel(h); })
      .catch((err) => {
        console.error("hotel load error", err);
        // keep the pre-built copy if a refresh fails
        if (mounted && !initialItem("hotel", id) && err?.status !== 404) setError("Could not load hotel");
      })
      .finally(() => { if (mounted) setLoading(false); });

    return () => (mounted = false);
  }, [id]);

  if (loading) return <div className="p-6">Loading…</div>;
  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-stone-900">We couldn't load this stay</h1>
        <p className="mt-2 text-stone-600">Please try again in a minute, or <a href={wa()} target="_blank" rel="noreferrer" className="font-semibold text-saffron-700 underline">ask us on WhatsApp</a>.</p>
      </div>
    );
  }
  if (!hotel) return <NotFound title="We couldn't find that stay" />;

  // --- SMART IMAGE URL FIX ---
  let mainImg = hotel.images && hotel.images[0];
  // ---------------------------

  // --- 2. SEO SCHEMA (Google Rich Snippets) ---
  const hotelSchema = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "name": hotel.name,
    "description": hotel.description,
    "image": [mainImg],
    "priceRange": `₹${hotel.price}`,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Jawai",
      "addressRegion": "Rajasthan",
      "addressCountry": "IN"
    },
    "url": `https://www.jawaiunfiltered.com/hotels/${hotel.slug}`,
    "amenityFeature": [
      {
        "@type": "LocationFeatureSpecification",
        "name": "Free Parking",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification",
        "name": "Breakfast Included",
        "value": true
      },
      {
        "@type": "LocationFeatureSpecification",
        "name": "Free WiFi",
        "value": true
      }
    ],
    // No aggregateRating: Google needs a real review count, and we don't collect one yet.
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-28 pt-6 sm:px-6 md:grid-cols-2 md:pb-10">
      
      {/* 3. Inject SEO Tags */}
      {/* DELETE the two separate SEO components and replace with this ONE */}
<SEO 
  title={`${hotel.name} - Leopard Safari Stay & Luxury Heritage Hotel in Jawai Bandh, Rajasthan`}
  description={`Book your stay at ${hotel.name}, a luxury hotel and heritage stay in Jawai Bandh, Rajasthan. Experience the best leopard safari stay with comfort and elegance.`}
  url={`https://www.jawaiunfiltered.com/hotels/${hotel.slug}`} // Use the dynamic hotel slug
  image={mainImg}
  schema={hotelSchema}
/>

      <div>
        <div className="w-full h-80 bg-gray-100 rounded overflow-hidden mb-4 border relative">
          <SafeImage 
            src={mainImg}
            alt={`${hotel.name} luxury hotel in Jawai Rajasthan`}
            className="object-cover w-full h-full"
            // SEO: Eager load main image for LCP score
            loading="eager"
            fetchPriority="high"
            fallback="/images/hotel-placeholder.jpg"
            itemProp="image"
          />
        </div>

        <section itemScope itemType="https://schema.org/Hotel">
          <h1 className="text-2xl font-bold" itemProp="name">{hotel.name}</h1>
          <div className="mt-2 text-gray-600">Jawai, Rajasthan</div>
          <div className="mt-4 text-gray-800 leading-relaxed" itemProp="description">{hotel.description}</div>
          <p className="mt-4 text-sm text-gray-700">
            Explore nearby <Link to="/safaris" className="underline text-blue-600 hover:text-blue-800">Jawai Leopard Safari</Link> or browse other <Link to="/hotels" className="underline text-blue-600 hover:text-blue-800">Luxury Hotels in Jawai</Link>.
          </p>
        </section>
      </div>

      <div>
        <div id="book" className="sticky top-24 scroll-mt-24 rounded-2xl border border-sand-200 bg-white p-4 shadow">
          <div className="flex items-center justify-between">
            <div>
              <Price
                price={Number(hotel.price)}
                discount={hotel.discount_percent || 0}
              />
              <div className="text-sm text-gray-600">
                 Rating: <span className="font-bold text-saffron-700">{hotel.rating || "New"}</span>
              </div>
            </div>

            <button onClick={() => setBookOpen(true)}
                    className="bg-saffron-600 text-white px-6 py-2 rounded hover:bg-saffron-700 transition ju-btn shadow-md">
              Book <em>now</em>
            </button>
          </div>

          <div className="mt-6 border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
               🔒 Secure Booking
            </h3>
            {/* Inline Widget */}
            <BookingWidget itemId={hotel.id} itemName={hotel.name} type="hotel" pricePerNight={
              hotel.discount_percent
                ? Math.round(hotel.price - (hotel.price * hotel.discount_percent) / 100)
                : hotel.price
            } />
          </div>
        </div>
      </div>

      {/* Modal for Mobile/Popup Booking */}
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book ${hotel.name}`}>
        <BookingWidget
          itemId={hotel.id}
          itemName={hotel.name}
          type="hotel"
          pricePerNight={
            hotel.discount_percent
              ? Math.round(hotel.price - (hotel.price * hotel.discount_percent) / 100)
              : hotel.price
          }
          onBooked={() => setBookOpen(false)}
        />
      </Modal>

      {/* Guest reviews of this stay */}
      <div className="mt-10 empty:hidden md:col-span-2">
        <GuestReviews key={hotel.id} type="hotel" itemId={hotel.id} title="Guest reviews" headingId="stay-reviews" limit={4} />
      </div>

      <StickyBookBar
        price={`${rupees(hotel.discount_percent ? Math.round(hotel.price - (hotel.price * hotel.discount_percent) / 100) : hotel.price)} / night`}
        note="No payment now · we confirm on WhatsApp"
        onBook={() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        targetId="book"
        waText={`Hi Jawai Unfiltered, I'd like to book ${hotel.name}.`}
      />
      
    </div>
  );
}