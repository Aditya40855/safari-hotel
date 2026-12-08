import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  BookOpen, CheckCircle2, MapPin, PawPrint, CarFront, Camera, BedDouble, Leaf, Calculator, CalendarDays, Wallet, Scale,
  ShieldCheck, BadgeCheck, AlertTriangle, Users, Route, Heart, ThumbsUp, ArrowRight, Quote, Mountain, Eye,
} from "lucide-react";
import { PageHero, Chips, AccordionItem, CTABand } from "@/components/ui";
import useReveal from "@/hooks/useReveal";

const GUIDES = [
  { cat: "plan", icon: Calculator, title: "Safari Price Calculator", description: "Instantly estimate your complete Jawai safari budget with transparent pricing.", link: "/jawai-guide/jawai-safari-price-calculator", anchor: "Calculate your Jawai safari costs instantly" },
  { cat: "plan", icon: CalendarDays, title: "Best Time to Visit", description: "Month-wise weather, sightings, and pricing for every type of traveler.", link: "/jawai-guide/best-time-to-visit", anchor: "See the best time to visit Jawai" },
  { cat: "plan", icon: PawPrint, title: "Leopard Safari Guide", description: "Safari formats, vehicle types, booking tips, and ethical travel advice.", link: "/jawai-guide/leopard-safari-guide", anchor: "Explore the full Jawai Leopard Safari guide" },
  { cat: "plan", icon: Scale, title: "Jawai vs Other Safaris", description: "How Jawai compares to Ranthambore, Gir, and other top destinations.", link: "/jawai-guide/jawai-vs-other-safaris", anchor: "Compare Jawai with other Indian safaris" },
  { cat: "plan", icon: Wallet, title: "Safari Cost & Budget", description: "Detailed breakdown of every cost element — from safari to stay to travel.", link: "/jawai-guide/safari-pricing-guide", anchor: "Read the complete Jawai safari cost breakdown" },
  { cat: "plan", icon: Wallet, title: "Jawai Safari Price vs Experience", description: "Understand why Jawai safari prices vary and how cost impacts routes, time, and overall experience.", link: "/jawai-guide/price-vs-experience", anchor: "Learn how price changes your Jawai safari experience" },
  { cat: "plan", icon: Users, title: "Jawai Safari Cost for Couples & Families", description: "Exact cost breakdown for couples, families, kids, room allocation logic, and how safari pricing is calculated.", link: "/jawai-guide/jawai-safari-cost-for-2-4-families", anchor: "See Jawai safari costs for families and couples" },
  { cat: "plan", icon: ThumbsUp, title: "Is Jawai Safari Worth the Price?", description: "An honest breakdown of Jawai safari pricing versus the experience you actually get on the ground.", link: "/jawai-guide/is-jawai-safari-worth-the-price", anchor: "Find out if Jawai safari is worth the price" },
  { cat: "safety", icon: ShieldCheck, title: "Jawai Safari Safety Guide", description: "A detailed safety guide covering leopard behavior, safari vehicles, family safety, and common myths.", link: "/jawai-guide/travel-awareness/jawai-safari-safety", anchor: "Read full Jawai Safari safety guide" },
  { cat: "safety", icon: BadgeCheck, title: "How to Book a Genuine Jawai Safari", description: "Step-by-step guide to booking a genuine Jawai safari, avoiding scams, and ensuring verified confirmations.", link: "/jawai-guide/travel-awareness/book-genuine-jawai-safari", anchor: "See how to book a genuine Jawai safari" },
  { cat: "safety", icon: AlertTriangle, title: "Common Mistakes While Booking Jawai Safari", description: "Learn the most common booking mistakes travelers make in Jawai — from unrealistic pricing to route shortcuts — and how to avoid compromising your safari experience.", link: "/jawai-guide/travel-awareness/common-booking-mistakes", anchor: "Avoid common Jawai safari booking mistakes" },
  { cat: "safety", icon: Users, title: "What About Drivers and Elderly Family Members?", description: "How we support drivers, elderly parents, young children and guests with health concerns during your Jawai trip.", link: "/jawai-guide/travel-awareness/driver-family-facilities", anchor: "See facilities for drivers & elderly family" },
  { cat: "safety", icon: ShieldCheck, title: "Leopard Safari vs Tiger Safari Safety", description: "A factual safety comparison based on animal behavior, safari structure, and on-ground reality.", link: "/jawai-guide/travel-awareness/leopard-vs-tiger-safari-safety", anchor: "See leopard vs tiger safari safety comparison" },
  { cat: "exp", icon: Route, title: "Jawai Safari Routes Explained", description: "Understand Jawai’s open safari routes, hill ranges, dam zones, and how different terrains affect sightings and experience.", link: "/jawai-guide/jawai-safari-routes", anchor: "Explore Jawai safari routes and zones" },
  { cat: "exp", icon: Scale, title: "Jawai vs Ranthambore vs Gir", description: "A clear comparison of crowd levels, animal behavior, safety, photography freedom, and overall safari experience.", link: "/jawai-guide/jawai-vs-ranthambore-vs-gir", anchor: "See Jawai vs Ranthambore vs Gir comparison" },
  { cat: "exp", icon: Heart, title: "Why Jawai Safari Feels More Personal", description: "Explore why Jawai safaris feel slower, quieter, and more personal compared to national parks.", link: "/jawai-guide/why-jawai-safari-feels-personal", anchor: "Learn why Jawai safaris feel more personal" },
  { cat: "exp", icon: ThumbsUp, title: "Is Jawai Safari Worth It?", description: "Who Jawai safari is best for, who should skip it, and how to decide if it matches your travel style.", link: "/jawai-guide/is-jawai-safari-worth-it", anchor: "Find out who should choose Jawai safari" },
  { cat: "exp", icon: Camera, title: "Jawai Photography Guide", description: "Best photo spots, landscapes and light for wildlife and landscape photography in Jawai.", link: "/jawai-guide/jawai-safari-photography-guide", anchor: "Read the Jawai photography guide" },
];

const CATS = [
  { value: "", label: "All guides" },
  { value: "plan", label: "Planning & Costs" },
  { value: "safety", label: "Safety & Awareness" },
  { value: "exp", label: "Experience & Comparisons" },
];

const CAT_TONE = {
  plan: "bg-amber-50 text-amber-700",
  safety: "bg-emerald-50 text-emerald-700",
  exp: "bg-rose-50 text-rose-700",
};

const FAQS = [
  { q: "How much does Jawai safari really cost for couples and families?", a: "Costs vary by season and stay category. Entry-level safaris start around ₹3,500, while luxury experiences can be higher. Use our calculator for accurate estimates." },
  { q: "How many safaris and days are actually enough in Jawai?", a: "A 2–3 night stay with 3–4 safaris is recommended for excellent sighting chances and a relaxed pace." },
  { q: "Is Jawai safari safe compared to tiger safaris?", a: "Yes, it is very safe. Safari vehicles are private, and most luxury camps have strong safety protocols for children." },
  { q: "How reliable are leopard sightings on Jawai safari routes?", a: "No wildlife sighting is 100% guaranteed, but Jawai has one of India’s highest sighting rates due to the granite hill terrain." },
  { q: "Is Jawai safari worth it for first-time wildlife travelers?", a: "Absolutely. Jawai’s safaris are calm, easy to access, and ideal for beginners—no forest bureaucracy or overcrowding." },
  { q: "What’s the best time of year for Jawai safari?", a: "October to April is best for weather and sightings, but summer and monsoon offer unique experiences with fewer visitors." },
  { q: "Can I do a Jawai safari with kids or elderly family?", a: "Yes. Safaris are private and can be tailored for comfort. Many camps offer special arrangements for families and elderly guests." },
  { q: "How do I avoid Jawai safari booking scams?", a: "Book only through verified camps or operators. See our genuine booking guide for step-by-step tips." },
  { q: "What’s the difference between Jawai and Ranthambore?", a: "Jawai offers open landscapes, lower crowds, and more freedom for photography. Ranthambore is a national park with tigers and stricter rules." },
  { q: "Can I self-drive or do a walking safari in Jawai?", a: "No, only guided jeep safaris are allowed for safety and conservation reasons." },
];

const JUMPS = [
  { href: "#why-jawai", label: "Why Jawai" },
  { href: "#planning", label: "Planning" },
  { href: "#guides", label: "All guides" },
  { href: "#pricing", label: "Compare" },
  { href: "#faq", label: "FAQ" },
];

export default function JawaiGuideIndex() {
  const pageRef = useRef(null);
  const [cat, setCat] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  useReveal(pageRef);

  const guides = useMemo(() => GUIDES.filter((g) => !cat || g.cat === cat), [cat]);
  const catOptions = CATS.map((c) => ({ ...c, count: c.value ? GUIDES.filter((g) => g.cat === c.value).length : GUIDES.length }));

  return (
    <>
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.jawaiunfiltered.com/" },
              { "@type": "ListItem", "position": 2, "name": "Jawai Guide", "item": "https://www.jawaiunfiltered.com/jawai-guide" }
            ]
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "Is Jawai safari expensive?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Jawai safari costs vary by season, stay category, and group size. Entry-level safaris start around ₹3,500 per drive, while luxury experiences can be higher. Use our Jawai safari price calculator for accurate estimates."
                }
              },
              {
                "@type": "Question",
                "name": "How many days are enough for Jawai?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "A 2–3 night stay with 3–4 safaris is recommended for good leopard sighting chances and a relaxed pace. This allows you to explore multiple hill ranges and enjoy the landscape."
                }
              },
              {
                "@type": "Question",
                "name": "Is Jawai safe for families?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes, Jawai is considered very safe for families. Safari vehicles are private, crowd levels are low, and most camps have strong safety protocols. Always follow guide instructions and ethical wildlife guidelines."
                }
              },
              {
                "@type": "Question",
                "name": "Do I need permits to visit or do a safari?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "No special permits are needed for Jawai safaris, as the area is not a national park. All safaris are organized through camps or local operators with community permissions."
                }
              },
              {
                "@type": "Question",
                "name": "Are leopard sightings guaranteed?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "While Jawai has one of India’s highest leopard sighting rates, no wildlife sighting can be 100% guaranteed. Your chances improve with multiple safaris and experienced trackers."
                }
              },
              {
                "@type": "Question",
                "name": "What’s the best time to visit Jawai for wildlife?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "October to April offers the most comfortable weather and active leopard movement, but summer and monsoon have their own unique advantages."
                }
              }
            ]
          })}
        </script>
        <html lang="en-IN" />
        <title>
          Jawai Travel Guide 2026 | Leopard Safari, Luxury Stays & Real Insights
        </title>

        <meta
          name="description"
          content="Jawai Travel Guide 2026: Honest safari costs, safety clarity, routes explained, and real on-ground insights. Compare Jawai with other safaris and decide if it’s worth it for you."
        />
        <meta
          name="keywords"
          content="Jawai travel guide, Jawai leopard safari, Jawai luxury stays, Jawai safari cost, Jawai best time to visit, Jawai photography tips, Jawai vs Ranthambore, Jawai vs Gir, Jawai wildlife tourism, Jawai leopard sightings, Jawai safari planning, Jawai travel tips"
        />

        <link
          rel="canonical"
          href="https://www.jawaiunfiltered.com/jawai-guide"
        />

        <meta name="robots" content="index, follow" />

        {/* Open Graph Tags */}
        <meta property="og:title" content="Jawai Travel Guide 2026 | Leopard Safari, Luxury Stays & Real Insights" />
        <meta property="og:description" content="The most detailed Jawai travel guide by Jawai Unfiltered. Explore Jawai leopard safari, best time to visit, safari cost, luxury stays, safety, photography tips, and comparisons with Ranthambore & Gir." />
        <meta property="og:url" content="https://www.jawaiunfiltered.com/jawai-guide" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Jawai Unfiltered" />

        {/* Twitter Card Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Jawai Travel Guide 2026 | Leopard Safari, Luxury Stays & Real Insights" />
        <meta name="twitter:description" content="The most detailed Jawai travel guide by Jawai Unfiltered. Explore Jawai leopard safari, best time to visit, safari cost, luxury stays, safety, photography tips, and comparisons with Ranthambore & Gir." />

        {/* Article Meta */}
        <meta property="article:section" content="Travel Guide" />
        <meta property="article:author" content="Jawai Unfiltered" />

        {/* Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Jawai Travel Guide",
            description:
              "Comprehensive Jawai travel and leopard safari guide covering wildlife, safari planning, seasons, pricing, luxury stays, safety, and photography.",
            url: "https://www.jawaiunfiltered.com/jawai-guide",
            publisher: {
              "@type": "Organization",
              name: "Jawai Unfiltered",
              url: "https://www.jawaiunfiltered.com",
            },
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: "Jawai Travel Guide 2026 | Leopard Safari, Luxury Stays & Real Insights",
            description:
              "Unlock real Jawai safari insights: See if Jawai is right for you, compare costs, safety, and luxury stays. Discover the best time, ethical safaris, and expert tips—all in one trusted guide.",
            author: {
              "@type": "Organization",
              name: "Jawai Unfiltered",
            },
            publisher: {
              "@type": "Organization",
              name: "Jawai Unfiltered",
              logo: {
                "@type": "ImageObject",
                url: "https://www.jawaiunfiltered.com/logo-placeholder.png",
              },
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": "https://www.jawaiunfiltered.com/jawai-guide",
            },
            datePublished: "2024-01-01T00:00:00Z",
            dateModified: "2024-06-18T00:00:00Z",
          })}
        </script>
        {/* Speakable schema for main headline and hub authority */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SpeakableSpecification",
            "xpath": [
              "/html/body//h1",
              "/html/body//section[contains(@class, 'mb-10')]/div/p[1]",
              "/html/body//section[contains(@class, 'mb-10')]/div/p[2]"
            ]
          })}
        </script>
        {/* ItemList schema for Knowledge Hub cards */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/jawai-safari-price-calculator",
                "name": "Safari Price Calculator"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/best-time-to-visit",
                "name": "Best Time to Visit"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/leopard-safari-guide",
                "name": "Leopard Safari Guide"
              },
              {
                "@type": "ListItem",
                "position": 4,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/jawai-vs-other-safaris",
                "name": "Jawai vs Other Safaris"
              },
              {
                "@type": "ListItem",
                "position": 5,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/safari-pricing-guide",
                "name": "Safari Cost & Budget"
              },
              {
                "@type": "ListItem",
                "position": 6,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/price-vs-experience",
                "name": "Jawai Safari Price vs Experience"
              },
              {
                "@type": "ListItem",
                "position": 7,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/jawai-safari-cost-for-2-4-families",
                "name": "Jawai Safari Cost for Couples & Families"
              },
              {
                "@type": "ListItem",
                "position": 8,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/is-jawai-safari-worth-the-price",
                "name": "Is Jawai Safari Worth the Price?"
              },
              {
                "@type": "ListItem",
                "position": 9,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/jawai-safari-safety",
                "name": "Jawai Safari Safety Guide"
              },
              {
                "@type": "ListItem",
                "position": 10,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/book-genuine-jawai-safari",
                "name": "How to Book a Genuine Jawai Safari"
              },
              {
                "@type": "ListItem",
                "position": 11,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/common-booking-mistakes",
                "name": "Common Mistakes While Booking Jawai Safari"
              },
              {
                "@type": "ListItem",
                "position": 12,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/driver-family-facilities",
                "name": "What About Drivers and Elderly Family Members?"
              },
              {
                "@type": "ListItem",
                "position": 13,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/leopard-vs-tiger-safari-safety",
                "name": "Leopard Safari vs Tiger Safari Safety"
              },
              {
                "@type": "ListItem",
                "position": 14,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/jawai-safari-routes",
                "name": "Jawai Safari Routes Explained"
              },
              {
                "@type": "ListItem",
                "position": 15,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/jawai-vs-ranthambore-vs-gir",
                "name": "Jawai vs Ranthambore vs Gir"
              },
              {
                "@type": "ListItem",
                "position": 16,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/why-jawai-safari-feels-personal",
                "name": "Why Jawai Safari Feels More Personal"
              },
              {
                "@type": "ListItem",
                "position": 17,
                "url": "https://www.jawaiunfiltered.com/jawai-guide/is-jawai-safari-worth-it",
                "name": "Is Jawai Safari Worth It?"
              }
            ]
          })}
        </script>
      </Helmet>

      <div ref={pageRef} className="min-h-screen bg-sand-50 pb-20" itemScope itemType="https://schema.org/Article">
        <PageHero
          eyebrow="Jawai Guide"
          eyebrowIcon={BookOpen}
          title="Jawai Travel Guide:"
          accent="Leopard Safari, Luxury Stays & Real Insights"
          sub="Honest costs, safety clarity, routes explained and real on-ground insight — written by people who track leopards here."
          crumbs={[{ label: "Home", to: "/" }, { label: "Jawai Guide" }]}
        >
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-white/75">
            {["Trusted by 1,200+ travelers", "Local experts", "No resellers"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-saffron-400" /> {t}</li>
            ))}
          </ul>
        </PageHero>

        <div className="mx-auto max-w-6xl px-4 md:px-6">
          {/* Highlights */}
          <div className="ju-stagger relative z-10 -mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              [Eye, "Leopard Sightings", "High"],
              [CalendarDays, "Best Season", "Oct – Apr"],
              [Wallet, "Safari Cost", "₹3,500+"],
              [Users, "Crowd Level", "Low"],
            ].map(([Icon, label, value]) => (
              <div key={label} className="rounded-3xl bg-white p-4 md:p-5 shadow-lg ring-1 ring-stone-200/70">
                <Icon size={20} className="text-saffron-600" />
                <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">{label}</p>
                <p className="font-display text-2xl font-semibold text-stone-900">{value}</p>
              </div>
            ))}
          </div>

          {/* Jump links */}
          <nav aria-label="Guide Sections" className="sticky top-16 z-20 -mx-4 mt-6 bg-sand-50/90 px-4 py-3 backdrop-blur-md md:mx-0 md:px-0">
            <ul className="ju-noscroll flex gap-2 overflow-x-auto">
              {JUMPS.map((j) => (
                <li key={j.href} className="shrink-0">
                  <a href={j.href} className="inline-block rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-stone-600 ring-1 ring-stone-200 hover:text-stone-900 hover:ring-saffron-400 transition">
                    {j.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Intro */}
          <section className="ju-reveal mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div itemProp="articleBody" className="rounded-[2rem] bg-white p-6 md:p-10 ring-1 ring-stone-200/70">
              <p className="text-stone-600 leading-relaxed md:text-lg">
                This is the most detailed and experience-backed <strong>Jawai Travel Guide</strong>, curated by <strong>Jawai Unfiltered</strong>. Whether you are planning a leopard safari, a luxury wildlife holiday, or a photography expedition, this guide answers everything — without hype or misinformation.
              </p>
              <p className="mt-4 font-medium text-stone-800">
                This guide reflects how Jawai safaris are actually planned and conducted on the ground — based on real tracking, terrain movement, and local decision-making, not brochure promises.
              </p>
              <p className="mt-4 text-stone-600">
                <strong>This page is the central Jawai Safari knowledge hub</strong>—your starting point for all things Jawai. Here you’ll find authoritative, experience-backed answers and links to in-depth guides on planning, pricing, routes, safety, stays, and more.
              </p>
              <p className="mt-4 text-sm text-stone-500">
                Wondering: <em>“Should I choose Jawai Safari?”</em> or <em>“Is Jawai good for first-time safari travelers?”</em> or even <em>“Who should—or should not—choose Jawai?”</em> You’ll find clear, honest answers below.
              </p>
            </div>
            <div className="grid gap-4 content-start">
              <div className="rounded-[2rem] bg-gradient-to-br from-dusk-900 via-dusk-800 to-[#7a3448] p-6 md:p-8 text-white">
                <Quote className="text-saffron-400" />
                <p className="mt-3 font-display text-xl md:text-2xl leading-snug">
                  Quiet hills. Open routes. No fixed zones. No chase culture. That’s what makes Jawai safari fundamentally different.
                </p>
              </div>
              <div className="rounded-[2rem] bg-white p-6 ring-1 ring-stone-200/70">
                <p className="font-semibold text-stone-900">Who this guide is for:</p>
                <ul className="mt-3 space-y-2 text-sm text-stone-600">
                  {[
                    "First-time safari travelers comparing Jawai with national parks",
                    "Families, couples, photographers, and slow-travel seekers",
                    "Travelers who want honest costs, safety clarity, and realistic expectations",
                  ].map((t) => (
                    <li key={t} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-saffron-600" /> {t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Quick facts */}
          <section className="ju-reveal mt-12" aria-label="Jawai at a Glance Quick Facts">
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight">Jawai at a Glance <span className="text-stone-400">(Quick Facts)</span></h2>
            <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
              {[
                [MapPin, "Location", "Pali District, Rajasthan"],
                [PawPrint, "Famous For", "Free-roaming Leopards"],
                [CarFront, "Safari Type", "Open Jeep (Non-Forest)"],
                [Camera, "Ideal For", "Wildlife Photography"],
                [BedDouble, "Stay Options", "Luxury Camps & Resorts"],
                [Leaf, "Unique", "Human–Leopard Coexistence"],
              ].map(([Icon, k, v]) => (
                <li key={k} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200/70">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sand-100 text-saffron-600"><Icon size={18} /></span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">{k}</span>
                    <span className="block text-sm font-semibold text-stone-800">{v}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Why Jawai */}
          <section id="why-jawai" className="ju-reveal mt-16 scroll-mt-32 grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">Why Jawai</span>
              <h2 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">Why Jawai Is Different from Other Safari Destinations</h2>
              <div className="mt-4 space-y-4 text-stone-600 leading-relaxed md:text-lg">
                <p>
                  Jawai is not a national park — and that is its biggest strength. Leopards here roam freely across granite hills, villages, and open landscapes. There are no forest entry gates, no fixed safari routes, and no overcrowding like Ranthambore or Bandhavgarh.
                </p>
                <p>
                  Because of this unique ecosystem, leopard sightings in Jawai are frequent, natural, and stress-free for both animals and visitors. This makes Jawai one of the most ethical and photographer-friendly leopard safari destinations in India.
                </p>
              </div>
            </div>
            <div className="grid gap-4">
              <blockquote className="rounded-[2rem] bg-emerald-50 p-6 md:p-8 ring-1 ring-emerald-100">
                <Mountain className="text-emerald-600" />
                <p className="mt-3 font-display text-xl italic text-emerald-900">
                  “Jawai safaris are calm, non-chase, and deeply ethical. Here, leopards are observed at their own pace—no crowding, no aggressive pursuit, just quiet respect for wildlife.”
                </p>
              </blockquote>
              <div className="rounded-[2rem] bg-white p-6 ring-1 ring-stone-200/70 text-stone-600">
                <p>Example: During most drives, guides switch off the jeep’s radio and wait in silence, letting the landscape reveal its secrets naturally.</p>
                <p className="mt-2">It’s common to spend 15–20 minutes simply watching a leopard bask on a rock, with no rush or pressure to move on.</p>
              </div>
            </div>
          </section>

          {/* Planning */}
          <section id="planning" className="ju-reveal mt-16 scroll-mt-32">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">Planning</span>
            <h2 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">How to Plan a Jawai Safari the Right Way</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                { title: "Choosing Your Safari Type", text: "Decide between standard leopard safaris, private photo safaris, or exclusive experiences.", linkText: "See our in-depth Jawai Leopard Safari format guide", url: "/jawai-guide/leopard-safari-guide" },
                { title: "Selecting Your Stay Category", text: "Jawai offers everything from boutique camps to luxury lodges. Your choice impacts privacy and comfort.", linkText: "Estimate your costs with the Jawai Safari Price Calculator", url: "/jawai-guide/jawai-safari-price-calculator" },
                { title: "Understanding Seasonal Pricing", text: "Safari prices vary by month. Peak season (October–April) sees higher demand.", linkText: "Check the best time to visit Jawai for your needs", url: "/jawai-guide/best-time-to-visit" },
              ].map((item, idx) => (
                <li key={item.title} className="relative rounded-3xl bg-white p-6 ring-1 ring-stone-200/70">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-dusk-900 font-bold text-white">{idx + 1}</span>
                  <h3 className="mt-4 font-display text-xl font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-stone-600">{item.text}</p>
                  <Link to={item.url} className="mt-3 inline-block text-sm font-bold text-saffron-600 hover:underline underline-offset-4">{item.linkText} →</Link>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-stone-500">
              Example: Your guide may suggest a sunrise drive with a slow climb up the granite hills—no rush, just the sound of peacocks and the hope of a leopard silhouette against the sky.
            </p>
          </section>

          {/* Knowledge hub */}
          <section id="guides" className="ju-reveal mt-16 scroll-mt-32">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">Read next</span>
            <h2 className="mt-2 mb-5 font-display text-3xl md:text-4xl font-semibold tracking-tight">Jawai Travel Knowledge Hub</h2>
            <Chips label="Guide categories" options={catOptions} value={cat} onChange={setCat} />
            <div key={cat} className="ju-stagger mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map(({ cat: c, icon: Icon, title, description, link, anchor }) => (
                <Link
                  key={link}
                  to={link}
                  className="group flex flex-col rounded-3xl bg-white p-6 ring-1 ring-stone-200/70 hover:-translate-y-1 hover:shadow-xl hover:ring-saffron-400/60 transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid h-11 w-11 place-items-center rounded-2xl ${CAT_TONE[c]}`}><Icon size={20} /></span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">{CATS.find((x) => x.value === c)?.label}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-stone-900 group-hover:text-saffron-600 transition-colors">{title}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-stone-500 leading-relaxed">{description}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-saffron-600">
                    {anchor} <ArrowRight size={15} className="shrink-0 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-sm text-stone-600">
              Start with <Link to="/jawai-guide/jawai-safari-price-calculator" className="font-semibold text-saffron-600 underline underline-offset-4">pricing</Link>, then explore <Link to="/jawai-guide/jawai-safari-routes" className="font-semibold text-saffron-600 underline underline-offset-4">routes</Link> and finally compare <Link to="/hotels" className="font-semibold text-saffron-600 underline underline-offset-4">stays</Link> for a complete Jawai safari plan.
            </p>
          </section>

          {/* Comparison */}
          <section id="pricing" className="ju-reveal mt-16 scroll-mt-32">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">Compare</span>
            <h2 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">Jawai vs Other Popular Safari Destinations</h2>
            <p className="mt-2 text-sm text-stone-500 md:hidden">Swipe the table sideways to see all columns.</p>
            <div className="ju-noscroll mt-5 overflow-x-auto rounded-3xl bg-white ring-1 ring-stone-200/70">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-stone-500">
                    <th className="px-5 py-4">Feature</th>
                    <th className="px-5 py-4 bg-saffron-500/10 text-saffron-700">Jawai</th>
                    <th className="px-5 py-4">Ranthambore</th>
                    <th className="px-5 py-4">Gir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {[
                    ["Primary Wildlife", "Leopard", "Tiger", "Asiatic Lion"],
                    ["Crowd Level", "Low", "Very High", "Medium"],
                    ["Photography", "High Freedom", "Restricted", "Moderate"],
                  ].map(([f, j, r, g]) => (
                    <tr key={f}>
                      <td className="px-5 py-4 font-semibold text-stone-900">{f}</td>
                      <td className="px-5 py-4 bg-saffron-500/5 font-bold text-stone-900">{j}</td>
                      <td className="px-5 py-4">{r}</td>
                      <td className="px-5 py-4">{g}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="ju-reveal mt-16 scroll-mt-32">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">FAQ</span>
            <h2 className="mt-2 mb-6 font-display text-3xl md:text-4xl font-semibold tracking-tight">Common Questions About Jawai Travel</h2>
            <div className="grid gap-3">
              {FAQS.map((item, idx) => (
                <AccordionItem key={item.q} id={`guide-faq-${idx}`} question={item.q} open={openFaq === idx} onToggle={() => setOpenFaq(openFaq === idx ? -1 : idx)}>
                  {item.a}
                </AccordionItem>
              ))}
            </div>
            <div className="mt-6 flex justify-center">
              <Link to="/faq" className="inline-flex items-center gap-2 rounded-2xl bg-dusk-900 px-6 py-3.5 font-semibold text-white hover:bg-dusk-800">
                Show more questions <ArrowRight size={16} />
              </Link>
            </div>
          </section>

          {/* Trust */}
          <section className="ju-reveal mt-16 rounded-[2rem] bg-white p-6 md:p-10 ring-1 ring-stone-200/70">
            <h2 className="font-display text-2xl md:text-3xl font-semibold">Why Trust Jawai Unfiltered</h2>
            <p className="mt-3 text-stone-600 md:text-lg">
              Built with on-ground experience and local knowledge. We do not promote unrealistic sightings or misleading luxury claims.
            </p>
            <p className="mt-2 text-stone-600 md:text-lg">Every guide is updated regularly with real data and honest travel advice.</p>
          </section>
        </div>

        <CTABand
          title="Ready to plan your Jawai trip?"
          text="Use the calculator for a quick estimate, or message our local team for a personal plan."
          message="Hello Jawai Unfiltered, I read your Jawai guide and want help planning my trip."
        />
      </div>
    </>
  );
}
