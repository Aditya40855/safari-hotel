import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "@fontsource-variable/fraunces";
import { getSafaris, getHotels, getCities } from "../lib/api";
import SEO from "../components/SEO";
import SafeImage from "@/components/SafeImage";
import Price from "@/components/Price";
import JawaiScene from "@/components/home/JawaiScene";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Calculator,
  Camera,
  CarFront,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Mountain,
  Phone,
  Search,
  ShieldCheck,
  Sunrise,
  Tent,
  Users,
  Bird,
  Droplets,
} from "lucide-react";

const WA_NUMBER = "919351411559";
const wa = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
const PLACEHOLDER = "/images/jawai-placeholder.svg";

/* ---------------------------------------------------------------
   Reveal sections as they scroll into view
---------------------------------------------------------------- */
function useReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = root.querySelectorAll(".ju-reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rootRef]);
}

/* ---------------------------------------------------------------
   Search card (safari / stay + destination)
---------------------------------------------------------------- */
function BookingCard({ cities }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("safari");
  const [city, setCity] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const route = tab === "safari" ? "/safaris" : "/hotels";
    navigate(city ? `${route}?city=${city}` : route);
  };

  const tabs = [
    { id: "safari", label: "Jeep safari", icon: CarFront },
    { id: "hotel", label: "Stays", icon: BedDouble },
  ];

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl bg-white/95 backdrop-blur-xl p-3 sm:p-4 shadow-[0_30px_80px_-20px_rgba(30,12,24,0.45)] ring-1 ring-black/5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div role="tablist" aria-label="What are you looking for" className="grid grid-cols-2 gap-1 rounded-2xl bg-sand-100 p-1 lg:w-[300px] shrink-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all ${
                tab === id ? "bg-dusk-900 text-white shadow-md" : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        <label className="relative flex-1 block">
          <span className="sr-only">Destination</span>
          <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-saffron-600 pointer-events-none" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full h-14 appearance-none rounded-2xl border border-sand-200 bg-white pl-11 pr-10 text-base font-semibold text-stone-900 outline-none focus:border-saffron-500 focus:ring-4 focus:ring-saffron-400/25 cursor-pointer"
          >
            <option value="">All destinations</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 text-xs">▼</span>
        </label>

        <button
          type="submit"
          className="h-14 inline-flex items-center justify-center gap-2 rounded-2xl bg-saffron-600 px-8 text-base font-bold text-white shadow-lg shadow-saffron-600/30 hover:bg-saffron-500 active:scale-[0.98] transition"
        >
          <Search size={18} /> Search
        </button>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------
   Listing card (safari / hotel)
---------------------------------------------------------------- */
function ListingCard({ item, type }) {
  let images = [];
  try {
    images = typeof item.images === "string" ? JSON.parse(item.images || "[]") : item.images || [];
  } catch {
    images = [];
  }
  const meta =
    type === "safari"
      ? item.duration
        ? `${item.duration}${/^\d+$/.test(String(item.duration)) ? " hrs" : ""}`
        : "Jeep safari"
      : item.city_slug;

  return (
    <Link
      to={`/${type}s/${item.slug || item.id}`}
      className="group snap-start shrink-0 w-[78%] sm:w-[46%] md:w-auto flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-dusk-800">
        <SafeImage
          src={images[0]}
          alt={`${item.name || item.title} — ${type === "safari" ? "safari" : "stay"} in ${item.city_slug || "Jawai"}, Rajasthan`}
          fallback={PLACEHOLDER}
          className="h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-110"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 backdrop-blur px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-800">
          {type === "safari" ? "Safari" : "Stay"}
        </span>
        {Number(item.discount_percent) > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-saffron-600 px-3 py-1 text-[11px] font-bold text-white">
            {item.discount_percent}% off
          </span>
        )}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 capitalize">
          {type === "safari" ? <Clock size={13} /> : <MapPin size={13} />} {meta}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-semibold leading-snug text-stone-900 line-clamp-2 group-hover:text-saffron-600 transition-colors">
          {item.name || item.title}
        </h3>
        <p className="mt-1.5 text-sm text-stone-500 line-clamp-2 flex-1">{item.description || "Tap to see details, photos and availability."}</p>
        <div className="mt-4 flex items-end justify-between border-t border-stone-100 pt-4">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-stone-400">From</span>
            <Price price={Number(item.price)} discount={item.discount_percent || 0} />
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-sand-100 text-stone-800 group-hover:bg-saffron-600 group-hover:text-white transition-colors">
            <ArrowUpRight size={18} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function CardSkeleton() {
  return <div className="snap-start shrink-0 w-[78%] sm:w-[46%] md:w-auto h-[360px] rounded-3xl bg-stone-200/70 animate-pulse" />;
}

function SectionHeading({ eyebrow, title, sub, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">{eyebrow}</span>
        <h2 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">{title}</h2>
        {sub && <p className="mt-2 text-stone-500 md:text-lg">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function ListingRow({ loading, items, type, emptyText }) {
  return (
    <div className="ju-noscroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-4">
      {loading ? (
        [1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)
      ) : items.length ? (
        items.map((it) => <ListingCard key={it.id} item={it} type={type} />)
      ) : (
        <p className="text-stone-500">{emptyText}</p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   Mobile booking bar (sits left of the global ContactHub button)
---------------------------------------------------------------- */
function MobileBookingBar() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`md:hidden fixed left-3 right-[108px] bottom-8 z-[9000] transition-all duration-500 ${
        show ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex h-14 items-stretch gap-1.5 rounded-2xl bg-dusk-900/95 p-1.5 shadow-2xl backdrop-blur ring-1 ring-white/10">
        <Link
          to="/price-calculator"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-saffron-600 text-sm font-bold text-white active:scale-[0.98]"
        >
          <Calculator size={16} /> Plan safari
        </Link>
        <a
          href={wa("Hello Jawai Unfiltered, I want to plan a Jawai leopard safari.")}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex w-12 items-center justify-center rounded-xl bg-[#25D366] text-white"
        >
          <MessageCircle size={20} />
        </a>
      </div>
    </div>
  );
}

const STARS = [
  [6, 12], [14, 30], [22, 8], [31, 22], [44, 6], [52, 26], [61, 14], [70, 4], [78, 24], [86, 10], [93, 28], [38, 36], [66, 34], [9, 44], [89, 40],
];

/* ---------------------------------------------------------------
   Page
---------------------------------------------------------------- */
export default function Home() {
  const pageRef = useRef(null);
  const [cities, setCities] = useState([]);
  const [safaris, setSafaris] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  useReveal(pageRef);

  const homeSchema = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "name": "Safari & Hotels Jawai",
    "description": "Premium leopard safaris and luxury hotel bookings in Jawai, Rajasthan.",
    "url": "https://safariandhotels.com",
    "telephone": "+919876543210",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Jawai",
      "addressRegion": "Rajasthan",
      "addressCountry": "IN"
    }
  };

  // --- SEO: BreadcrumbList Schema ---
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://safariandhotels.com/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Safaris",
        "item": "https://safariandhotels.com/safaris"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Hotels",
        "item": "https://safariandhotels.com/hotels"
      }
    ]
  };

  // --- SEO: Organization Schema ---
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Jawai Unfiltered Safaris",
    "url": "https://safariandhotels.com",
    "logo": "https://safariandhotels.com/logo.png",
    "sameAs": [
      "https://facebook.com/jawaiunfiltered",
      "https://instagram.com/jawaiunfiltered",
      "https://twitter.com/jawaiunfiltered"
    ],
    "contactPoint": [
      {
        "@type": "ContactPoint",
        "telephone": "+919351411559",
        "contactType": "customer support",
        "areaServed": "IN",
        "availableLanguage": ["English", "Hindi"]
      }
    ]
  };

  // --- SEO: FAQPage Schema ---
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How do I book a Jawai leopard safari?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Jawai leopard safari booking is easy through our online platform. Simply select your preferred dates, choose your safari type, and secure your spot instantly. Our team will confirm your booking and provide all necessary details for your adventure."
        }
      },
      {
        "@type": "Question",
        "name": "What is the best time to visit Jawai for leopard sightings?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "The best time to visit Jawai is between October and April, when the weather is pleasant and leopards are frequently spotted during safari drives. Early morning and late afternoon safaris offer the highest chances for wildlife sightings."
        }
      },
      {
        "@type": "Question",
        "name": "Are there luxury stays near Jawai Bandh?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, there are several luxury stays near Jawai Bandh, including heritage resorts and premium tented camps. Our curated selection features only the finest accommodations to ensure a memorable and comfortable wildlife experience."
        }
      }
    ]
  };

  // --- SEO: ItemList Schema for Safaris and Hotels ---
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Jawai Safaris and Luxury Hotels",
    "itemListElement": [
      {
        "@type": "TouristAttraction",
        "name": "Leopard Safari in Jawai",
        "url": "https://safariandhotels.com/safaris",
        "description": "Best leopard safari in Jawai Rajasthan with expert guides and private jeep options."
      },
      {
        "@type": "LodgingBusiness",
        "name": "Luxury Hotels near Jawai Bandh",
        "url": "https://safariandhotels.com/hotels",
        "description": "Luxury wildlife resorts and heritage stays near Jawai Bandh for a premium experience."
      },
      {
        "@type": "TouristAttraction",
        "name": "Private Jeep Safari Jawai",
        "url": "https://safariandhotels.com/safaris/private-jeep",
        "description": "Book a private jeep safari in Jawai for exclusive wildlife and leopard sightings."
      }
    ]
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [c, s, h] = await Promise.all([getCities(), getSafaris(), getHotels()]);
        setCities(c || []);
        setSafaris((s || []).slice(0, 4));
        setHotels((h || []).slice(0, 4));
      } catch (err) {
        console.error("Home Data Error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const experiences = [
    { icon: CarFront, title: "Private leopard safari", text: "Your own jeep, driver and local tracker on the granite trails.", msg: "Interested in a Private Leopard Safari" },
    { icon: Camera, title: "Photography safari", text: "Golden-hour routes and patient waits for the perfect frame.", msg: "Interested in a Photography Safari" },
    { icon: Tent, title: "Luxury safari stay", text: "Camps and heritage stays with safaris arranged for you.", msg: "Interested in a Luxury Safari Stay" },
    { icon: Users, title: "Family safari", text: "Comfortable timings and gentle pacing for kids and elders.", msg: "Interested in a Family Safari" },
  ];

  return (
    <main ref={pageRef} className="relative bg-sand-50 font-sans text-stone-900 pb-24">
      <SEO
        title="Book Leopard Safaris & Luxury Stays in Jawai"
        description="The #1 platform for Jawai Leopard Safaris. Book expert guides and heritage resorts instantly. Verified listings and secure payment."
        schema={homeSchema}
        extraSchema={[homeSchema, breadcrumbSchema, organizationSchema, faqSchema, itemListSchema]}
        canonical="https://www.jawaiunfiltered.com/"
      />

      {/* ============================ HERO ============================ */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-dusk-950 via-dusk-800 to-[#7a3448] pt-12 md:pt-16">
        {/* stars */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-1/2">
          {STARS.map(([x, y], i) => (
            <span
              key={i}
              className="ju-star absolute h-[2px] w-[2px] rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.7}s` }}
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-5 text-center pb-[230px] sm:pb-[270px] lg:pb-[320px]">
          <p className="ju-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400 backdrop-blur">
            <Mountain size={14} /> Jawai · Rajasthan
          </p>
          <h1
            className="ju-rise mt-5 font-display text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl font-semibold tracking-tight text-white"
            style={{ animationDelay: "0.12s" }}
          >
            Where leopards rule
            <br className="hidden sm:block" /> the <em className="italic font-normal text-saffron-400">granite hills</em>
          </h1>
          <p
            className="ju-rise mx-auto mt-5 max-w-2xl text-base sm:text-lg text-white/75"
            style={{ animationDelay: "0.24s" }}
          >
            Private jeep safaris with local trackers and handpicked stays around Jawai Bandh — planned with people who live here.
          </p>
          <div className="ju-rise mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3" style={{ animationDelay: "0.36s" }}>
            <Link
              to="/price-calculator"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-saffron-500 px-7 py-4 text-base font-bold text-dusk-950 shadow-[0_15px_40px_-10px_rgba(239,143,53,0.8)] hover:bg-saffron-400 active:scale-[0.98] transition"
            >
              <Calculator size={18} /> Plan my safari
            </Link>
            <a
              href={wa("Hello Jawai Unfiltered, I want to plan a Jawai Leopard Safari. Please guide me.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-7 py-4 text-base font-semibold text-white backdrop-blur hover:bg-white/20 transition"
            >
              <MessageCircle size={18} /> Talk to a local expert
            </a>
          </div>
          <ul className="ju-rise mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-white/70" style={{ animationDelay: "0.48s" }}>
            <li className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-saffron-400" /> 1,200+ travellers hosted</li>
            <li className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-saffron-400" /> Private jeeps</li>
            <li className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-saffron-400" /> Jawai-based team</li>
          </ul>
        </div>

        {/* warm horizon glow behind the hills */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[360px] sm:h-[480px] lg:h-[620px] bg-gradient-to-b from-transparent via-[#c55a45]/50 to-[#f6aa5e]" />
        <JawaiScene className="absolute inset-x-0 bottom-0 h-[250px] sm:h-[380px] lg:h-[460px] w-full" />
        {/* fade into page */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-[#150b12]" />
      </section>

      {/* booking card overlapping the hero */}
      <div className="relative z-20 mx-auto -mt-10 sm:-mt-12 max-w-5xl px-4">
        <BookingCard cities={cities} />
      </div>

      {/* ======================= TRENDING SAFARIS ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Into the wild"
          title="Trending safaris"
          sub="Morning and evening drives through leopard country."
          action={
            <Link to="/safaris" className="inline-flex items-center gap-1.5 text-sm font-bold text-saffron-600 hover:gap-2.5 transition-all">
              View all safaris <ArrowRight size={16} />
            </Link>
          }
        />
        <ListingRow loading={loading} items={safaris} type="safari" emptyText="Safaris will appear here soon." />
      </section>

      {/* ======================= PLANNER BAND ======================= */}
      <section
        className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6"
        aria-labelledby="jawai-safari-calculator-heading"
        itemScope
        itemType="https://schema.org/Service"
      >
        <meta itemProp="serviceType" content="Jawai Safari Cost Calculator" />
        <meta itemProp="areaServed" content="Jawai, Rajasthan, India" />
        <div className="relative overflow-hidden rounded-[2rem] bg-dusk-900 px-6 py-10 md:px-14 md:py-14 text-white">
          <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-saffron-500/25 blur-3xl" />
          <div aria-hidden className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-[#7a3448]/50 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-400">Safari planner</span>
              <h2 id="jawai-safari-calculator-heading" className="mt-3 font-display text-3xl md:text-5xl font-semibold leading-tight">
                Your Jawai trip, <em className="italic font-normal text-saffron-400">priced in a minute</em>
              </h2>
              <p className="mt-4 max-w-lg text-white/70">
                Pick a stay, a safari and your group. See an estimate straight away — then our team confirms dates and slots with you.
              </p>
              <Link
                to="/price-calculator"
                aria-label="Calculate Jawai Safari Price"
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-saffron-500 px-7 py-4 font-bold text-dusk-950 hover:bg-saffron-400 active:scale-[0.98] transition"
              >
                <Calculator size={18} /> Calculate my trip <ArrowRight size={18} />
              </Link>
            </div>
            <ol className="grid gap-3">
              {[
                { icon: BedDouble, t: "Choose your stay", d: "Camps, heritage havelis and resorts near the dam." },
                { icon: CarFront, t: "Add a safari", d: "Private jeep, morning or evening slot." },
                { icon: Users, t: "Tell us who's coming", d: "Adults, kids and any extras you'd like." },
              ].map(({ icon: Icon, t, d }, i) => (
                <li key={t} className="flex items-start gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-saffron-500/15 text-saffron-400">
                    <Icon size={20} />
                  </span>
                  <div>
                    <p className="font-semibold">
                      <span className="mr-2 text-saffron-400/80">0{i + 1}</span>
                      {t}
                    </p>
                    <p className="text-sm text-white/60">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ======================= PREMIUM STAYS ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Rest well"
          title="Premium stays"
          sub="Handpicked camps and heritage stays close to the safari trails."
          action={
            <Link to="/hotels" className="inline-flex items-center gap-1.5 text-sm font-bold text-saffron-600 hover:gap-2.5 transition-all">
              View all stays <ArrowRight size={16} />
            </Link>
          }
        />
        <ListingRow loading={loading} items={hotels} type="hotel" emptyText="Stays will appear here soon." />
      </section>

      {/* ======================= EXPERIENCES ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Safari experiences"
          title="Choose how you explore Jawai"
          sub="Every traveller is different. Tell us yours and we'll shape the trip around it."
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {experiences.map(({ icon: Icon, title, text, msg }) => (
            <a
              key={title}
              href={wa(msg)}
              target="_blank"
              rel="noreferrer"
              className="group relative flex flex-col overflow-hidden rounded-3xl bg-white p-4 sm:p-6 ring-1 ring-stone-200/70 hover:ring-saffron-400/60 hover:shadow-xl transition-all duration-500"
            >
              <span className="grid h-11 w-11 sm:h-12 sm:w-12 place-items-center rounded-2xl bg-sand-100 text-saffron-600 group-hover:bg-saffron-600 group-hover:text-white transition-colors">
                <Icon size={22} />
              </span>
              <h3 className="mt-4 sm:mt-5 font-display text-lg sm:text-xl font-semibold leading-snug">{title}</h3>
              <p className="mt-1.5 flex-1 text-[13px] sm:text-sm text-stone-500">{text}</p>
              <span className="mt-4 sm:mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-saffron-600">
                Ask us <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* ======================= WHY JAWAI ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">Why Jawai</span>
            <h2 className="mt-2 font-display text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
              Leopards, shepherds and <em className="italic font-normal text-saffron-600">ancient granite</em>
            </h2>
            <p className="mt-4 text-stone-600 md:text-lg">
              Jawai is not a fenced park. Leopards live in the caves of granite hills that rise out of farmland, alongside the Rabari herders who have shared this land with them for generations.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[
              { icon: Mountain, t: "Granite hill country", d: "Leopards rest on the rocks at dawn and dusk — often in plain view." },
              { icon: Droplets, t: "Jawai Bandh", d: "A vast reservoir home to mugger crocodiles and beautiful sunsets." },
              { icon: Bird, t: "Winter birdlife", d: "Flamingos, cranes and other migrants visit in the cooler months." },
              { icon: Sunrise, t: "Best: Oct – Apr", d: "Pleasant weather. Early mornings and late evenings are ideal." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-3xl bg-sand-100/70 p-4 sm:p-5 ring-1 ring-sand-200">
                <Icon size={22} className="text-saffron-600" />
                <h3 className="mt-3 font-semibold text-stone-900">{t}</h3>
                <p className="mt-1 text-[13px] sm:text-sm text-stone-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================= TRUST ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <div className="rounded-[2rem] bg-white p-6 md:p-12 ring-1 ring-stone-200/70">
          <h2 className="text-center font-display text-2xl md:text-4xl font-semibold tracking-tight">
            Why travellers trust <span className="text-saffron-600">Jawai Unfiltered</span>
          </h2>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {[
              { icon: ShieldCheck, t: "Verified listings", d: "Every safari and stay is personally checked by our local team." },
              { icon: MapPin, t: "Local support", d: "We're based in Rajasthan — real people, real help." },
              { icon: MessageCircle, t: "Quick confirmation", d: "Send a request and we confirm on WhatsApp — no long calls." },
              { icon: Camera, t: "Great sighting odds", d: "Jawai is known for frequent leopard sightings with experienced trackers." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sand-100 text-saffron-600">
                  <Icon size={24} />
                </span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-1 text-[13px] sm:text-sm text-stone-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================= FINAL CTA ======================= */}
      <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-dusk-900 via-dusk-800 to-[#7a3448] text-center text-white">
          <div className="relative z-10 px-6 pt-14 pb-[210px] md:pb-[390px]">
            <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight">Ready for the hills?</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/70">Tell us your dates and we'll suggest the right safari slots and stays for your group.</p>
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <a
                href={wa("Hello Jawai Unfiltered, I want to check safari availability for Jawai.")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-7 py-4 font-bold text-white hover:brightness-105 active:scale-[0.98] transition"
              >
                <MessageCircle size={18} /> Check availability
              </a>
              <a
                href={`tel:+${WA_NUMBER}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-7 py-4 font-semibold text-white hover:bg-white/20 transition"
              >
                <Phone size={18} /> Call +91 93514 11559
              </a>
            </div>
          </div>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[260px] md:h-[480px] bg-gradient-to-b from-transparent via-[#c55a45]/50 to-[#f6aa5e]" />
          <JawaiScene className="pointer-events-none absolute inset-x-0 bottom-0 h-[210px] md:h-[380px] w-full" />
        </div>
      </section>

      <MobileBookingBar />

      {/* SEO: Hidden semantic section for search engines */}
      <section className="sr-only" aria-hidden="true">
        <h2>Jawai Leopard Safaris, Luxury Stays & Rajasthan Wildlife Tourism</h2>
        <p>
          Experience the thrill of authentic Jawai leopard safaris guided by local experts, and unwind in handpicked luxury resorts nestled in the heart of Rajasthan. Discover the unique biodiversity and mesmerizing landscapes of Jawai, where wildlife roams freely and every safari promises an unforgettable adventure. Our platform connects you with verified hotels and heritage stays, ensuring both comfort and safety. Trust Jawai Unfiltered for secure bookings, expert travel advice, and a seamless journey into Rajasthan’s wild beauty. Book your next wildlife escape with confidence and explore the best of Jawai’s safaris and luxury hospitality.
        </p>
        <p>
          Looking for the best leopard safari in Jawai? We offer easy Jawai Bandh safari booking, transparent Jawai safari price per person, and exclusive access to luxury wildlife resorts in Rajasthan. Choose from private jeep safari Jawai experiences or stay at the finest luxury hotels near Jawai Bandh for an unforgettable adventure in the heart of Rajasthan’s wilderness.
        </p>
      </section>
    </main>
  );
}
