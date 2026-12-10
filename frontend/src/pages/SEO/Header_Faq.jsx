import React, { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { Search, HelpCircle, ShieldCheck, Wallet, Users, X } from "lucide-react";
import { PageHero, Chips, AccordionItem, CTABand, EmptyState } from "@/components/ui";

const SITE = "https://www.jawaiunfiltered.com";

// Utility to get current month and year for "Last updated"
// A fixed date: change it when the answers are reviewed. (It used to show the
// current month, which Google treats as fake freshness.)
const getLastUpdatedString = () => "October 2026";

const faqData = [
  // --- LEOPARD SAFARI QUESTIONS ---
  {
    question: "What is the best time for a Leopard Safari in Jawai?",
    answer: "September to May is ideal for leopard safaris. <a href=\"/jawai-guide/best-time-to-visit\">See the full best time guide &rarr;</a>",
    isExpandedByDefault: true
  },
  {
    question: "What are the chances of spotting a leopard in Jawai?",
    answer: "Chances are very high due to dense leopard population.",
    isExpandedByDefault: true
  },
  {
    question: "Are there morning and evening safaris?",
    answer: "Yes, both morning and evening safaris are available.",
    isExpandedByDefault: false
  },
  {
    question: "How long does a typical safari last?",
    answer: "Most safaris last about 3–4 hours.",
    isExpandedByDefault: false
  },
  {
    question: "Is it safe to go on an open-top 4x4 safari?",
    answer: "Open-top safaris are safe with trained guides. <a href=\"/jawai-guide/travel-safety\">Read the full safety guide &rarr;</a>",
    isExpandedByDefault: true
  },
  // --- BOOKING & LOGISTICS ---
  {
    question: "How do I reach Jawai?",
    answer: "You can reach Jawai by train or road from Udaipur or Jodhpur.",
    isExpandedByDefault: false
  },
  {
    question: "Do you offer pickup and drop services?",
    answer: "Yes, pickup and drop services are available on request.",
    isExpandedByDefault: false
  },
  {
    question: "What should I wear on a safari?",
    answer: "Wear neutral colors and a jacket for morning safaris.",
    isExpandedByDefault: false
  },
  {
    question: "Can I book a private safari vehicle?",
    answer: "Yes, private vehicles can be arranged for your group.",
    isExpandedByDefault: false
  },
  {
    question: "Is a safari suitable for elderly people?",
    answer: "Safaris can be tailored for seniors. <a href=\"/jawai-guide/jawai-safari-cost-for-2-4-families\">See tips for families &rarr;</a>",
    isExpandedByDefault: false
  },
  // --- ACCOMMODATION & AMENITIES ---
  {
    question: "Are meals included in the hotel packages?",
    answer: "Most hotel packages include all meals.",
    isExpandedByDefault: false
  },
  {
    question: "Is there Wi-Fi available at the resort?",
    answer: "Yes, Wi-Fi is provided but may be slow in remote areas.",
    isExpandedByDefault: false
  },
  {
    question: "Do the rooms have air conditioning?",
    answer: "All rooms and tents have air conditioning.",
    isExpandedByDefault: false
  },
  {
    question: "Is there a swimming pool?",
    answer: "Yes, the resort features a swimming pool.",
    isExpandedByDefault: false
  },
  {
    question: "Can you accommodate dietary restrictions?",
    answer: "Yes, let us know your dietary needs at booking.",
    isExpandedByDefault: false
  },
  // --- WILDLIFE & NATURE ---
  {
    question: "What animals can I see besides leopards?",
    answer: "You may see crocodiles, hyenas, sloth bears, and many birds.",
    isExpandedByDefault: false
  },
  {
    question: "Is Jawai a National Park?",
    answer: "No, it's a community reserve where wildlife and people coexist.",
    isExpandedByDefault: false
  },
  {
    question: "Is photography allowed during the safari?",
    answer: "Photography is allowed and encouraged. <a href=\"/jawai-guide/jawai-safari-photography-guide\">See our Photography Guide &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "What is the 'Jawai Dam' famous for?",
    answer: "Jawai Dam is famous for crocodiles and migratory birds.",
    isExpandedByDefault: false
  },
  {
    question: "Do you offer walking tours?",
    answer: "Yes, guided nature walks are available.",
    isExpandedByDefault: false
  },
  // --- NEW FAQ ITEMS ---
  {
    question: "What is the Jawai Safari Price Calculator?",
    answer: "It helps estimate your safari and stay costs. <a href=\"/jawai-guide/safari-pricing-guide\">See the pricing guide &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Is the Jawai budget calculator free to use?",
    answer: "Yes, the calculator is free to use.",
    isExpandedByDefault: false
  },
  {
    question: "Can I calculate Jawai safari costs for families and groups?",
    answer: "Yes, the calculator adjusts for families and groups.",
    isExpandedByDefault: false
  },
  {
    question: "Are children charged for Jawai safaris?",
    answer: "Children may get discounts; check the calculator for details.",
    isExpandedByDefault: false
  },
  {
    question: "Does the calculator include hotel stay prices?",
    answer: "Yes, hotel prices are included in estimates.",
    isExpandedByDefault: false
  },
  {
    question: "Can I compare different Jawai safari packages using the calculator?",
    answer: "Yes, you can compare various packages easily.",
    isExpandedByDefault: false
  },
  {
    question: "Are the prices shown in the calculator final?",
    answer: "Prices are estimates and may change. <a href=\"/jawai-guide/safari-pricing-guide\">See details &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Does the Jawai calculator show budget-friendly options?",
    answer: "Yes, you can find affordable options using the tool.",
    isExpandedByDefault: false
  },
  {
    question: "Can I request a custom Jawai safari plan after using the calculator?",
    answer: "Yes, you can request a personalized plan.",
    isExpandedByDefault: false
  },
  {
    question: "Why should I trust the Jawai Safari Price Calculator?",
    answer: "It uses local expertise for accurate pricing.",
    isExpandedByDefault: false
  },
  {
    question: "What is included in the pricing of a safari?",
    answer: "Pricing covers vehicle, guide, permits, and meals. <a href=\"/jawai-guide/safari-pricing-guide\">See what's included &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Are there any discounts or seasonal offers available?",
    answer: "Discounts may be offered for groups or off-peak dates. <a href=\"/jawai-guide/safari-pricing-guide\">See current offers &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "What is the cancellation and refund policy?",
    answer: "Full refund if you cancel at least 24 hours before a weekday safari, or 2 days before a Saturday or Sunday safari. The refund reaches your account within 48 hours, or you can move the amount to your next safari.",
    isExpandedByDefault: false
  },
  // --- ADDITIONAL ADVANCED SEO FAQS ---
  {
    question: "Is leopard safari safe for families with children?",
    answer: "Leopard safaris in Jawai are generally safe when guided by trained locals. <a href=\"/jawai-guide/travel-safety\">Read the full safety guide &rarr;</a>",
    isExpandedByDefault: true
  },
  {
    question: "How do leopards in Jawai behave differently from tigers in other reserves?",
    answer: "Leopards here are used to humans, unlike tigers elsewhere. <a href=\"/jawai-guide/leopard-safari-guide\">Leopard behavior explained &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "What factors influence the Jawai safari pricing?",
    answer: "Pricing depends on vehicle type, exclusivity, and season. <a href=\"/jawai-guide/safari-pricing-guide\">See pricing breakdown &rarr;</a>",
    isExpandedByDefault: true
  },
  {
    question: "Should I choose a budget or luxury safari experience in Jawai?",
    answer: "Budget covers basics; luxury adds comfort. <a href=\"/jawai-guide/safari-pricing-guide\">See comparison &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Are Jawai safaris suitable for elderly travelers?",
    answer: "Yes, safaris can be adjusted for seniors.",
    isExpandedByDefault: false
  },
  {
    question: "What are the main safari routes in Jawai?",
    answer: "Routes change based on leopard movement. <a href=\"/jawai-guide/jawai-safari-routes\">See route guide &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "How do trackers locate leopards during a safari?",
    answer: "Trackers use signs and local knowledge to find leopards.",
    isExpandedByDefault: false
  },
  {
    question: "What kind of terrain should I expect on a Jawai safari?",
    answer: "Expect rocky hills and dry riverbeds.",
    isExpandedByDefault: false
  },
  {
    question: "Is a photography permit required for Jawai safaris?",
    answer: "No permit is needed for personal photography.",
    isExpandedByDefault: false
  },
  {
    question: "What are the ethical guidelines for wildlife photography in Jawai?",
    answer: "Keep distance and avoid disturbing animals.",
    isExpandedByDefault: false
  },
  {
    question: "When is the best season to visit Jawai for fewer crowds?",
    answer: "Visit in September–October or March–April for fewer tourists.",
    isExpandedByDefault: false
  },
  {
    question: "How does Jawai compare to other leopard safari destinations in India?",
    answer: "Jawai is special for its high leopard density and local coexistence. <a href=\"/jawai-guide/jawai-vs-other-safaris\">Compare destinations &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Can I combine a Jawai safari with other attractions nearby?",
    answer: "Yes, you can also visit nearby attractions.",
    isExpandedByDefault: false
  },
  {
    question: "Are private vehicles allowed inside the Jawai safari area?",
    answer: "Only authorized safari vehicles are allowed.",
    isExpandedByDefault: false
  },
  {
    question: "Is Jawai a good destination for solo travelers?",
    answer: "Yes, solo travelers can join group safaris.",
    isExpandedByDefault: false
  },
  {
    question: "What are the typical group sizes on a shared safari?",
    answer: "Shared safaris usually have 4–6 guests.",
    isExpandedByDefault: false
  },
  {
    question: "How much walking is involved during a Jawai safari?",
    answer: "Most time is spent in the vehicle; short walks are optional.",
    isExpandedByDefault: false
  },
  {
    question: "Can I book last-minute safaris in Jawai?",
    answer: "Last-minute bookings are possible if slots are available.",
    isExpandedByDefault: false
  },
  {
    question: "Do I need to tip my safari guide and driver?",
    answer: "Tipping is appreciated but not required.",
    isExpandedByDefault: false
  },
  {
    question: "Are safaris operational during the monsoon season?",
    answer: "Safaris may pause during heavy rains. <a href=\"/jawai-guide/best-time-to-visit\">See monsoon details &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "How early should I arrive before my safari slot?",
    answer: "Arrive 15–20 minutes before your safari.",
    isExpandedByDefault: false
  },
  {
    question: "Can I bring snacks or drinks on the safari?",
    answer: "Light snacks are provided; you may bring your own.",
    isExpandedByDefault: false
  },
  {
    question: "Is there mobile network coverage in Jawai?",
    answer: "Network is patchy; most resorts offer Wi-Fi.",
    isExpandedByDefault: false
  },
  {
    question: "What should I pack for a winter safari in Jawai?",
    answer: "Bring warm clothes, gloves, and a hat.",
    isExpandedByDefault: false
  },
  {
    question: "How can I verify the credibility of Jawai Unfiltered?",
    answer: "Our team consists of experienced local experts. <a href=\"/jawai-guide/why-jawai-safari-feels-personal\">See why locals trust us &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Does Jawai Unfiltered use local guides?",
    answer: "Yes, all safaris are led by local trackers.",
    isExpandedByDefault: false
  },
  {
    question: "What is the process for booking a safari through Jawai Unfiltered?",
    answer: "Choose your dates and we confirm your booking.",
    isExpandedByDefault: false
  },
  {
    question: "Can I request a specific guide or tracker for my safari?",
    answer: "Yes, you may request a guide when booking.",
    isExpandedByDefault: false
  },
  {
    question: "Are there any age restrictions for participating in a safari?",
    answer: "There is no strict age limit, but rides may be bumpy.",
    isExpandedByDefault: false
  },
  {
    question: "Is it possible to see leopards during every safari?",
    answer: "Sightings are likely but never guaranteed.",
    isExpandedByDefault: false
  },
  {
    question: "How can I maximize my chances of seeing leopards?",
    answer: "Book multiple safaris and follow your guide's advice.",
    isExpandedByDefault: false
  },
  {
    question: "What are the rules regarding noise and behavior during a safari?",
    answer: "Stay quiet and follow your guide's instructions.",
    isExpandedByDefault: false
  },
  {
    question: "Are night safaris available in Jawai?",
    answer: "Night safaris are not permitted in core areas.",
    isExpandedByDefault: false
  },
  {
    question: "Which Jawai lodges are best for wildlife photographers?",
    answer: "Some lodges offer special facilities for photographers. <a href=\"/jawai-guide/jawai-safari-photography-guide\">See Photography Lodge Guide &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "How does the leopard population in Jawai stay stable?",
    answer: "Community support and low disturbance help maintain numbers.",
    isExpandedByDefault: false
  },
  {
    question: "Are there opportunities for birdwatching in Jawai?",
    answer: "Yes, especially in winter at the dam.",
    isExpandedByDefault: false
  },
  {
    question: "Can I do a self-drive safari in Jawai?",
    answer: "Self-drive safaris are not allowed for safety.",
    isExpandedByDefault: false
  },
  {
    question: "What steps are taken for guest safety during a safari?",
    answer: "Guides carry first-aid and communication devices. <a href=\"/jawai-guide/travel-safety\">See safety details &rarr;</a>",
    isExpandedByDefault: true
  },
  {
    question: "Is Jawai a good place for a multi-generational family trip?",
    answer: "Yes, activities suit all ages.",
    isExpandedByDefault: false
  },
  {
    question: "How do I know if a safari in Jawai is worth it?",
    answer: "Jawai offers a unique wildlife and cultural experience. <a href=\"/jawai-guide/is-jawai-safari-worth-it\">Read our worth-it guide &rarr;</a>",
    isExpandedByDefault: false
  },
  {
    question: "Are there any medical facilities nearby in case of emergencies?",
    answer: "Basic aid is available; hospital is 30 minutes away.",
    isExpandedByDefault: false
  },
  {
    question: "What wildlife can I see apart from leopards and crocodiles?",
    answer: "You may also spot hyenas, jungle cats, and birds.",
    isExpandedByDefault: false
  },
  {
    question: "How does Jawai Unfiltered ensure ethical tourism?",
    answer: "We partner with locals and follow wildlife guidelines.",
    isExpandedByDefault: false
  },
  {
    question: "Do Jawai safaris run during local festivals or holidays?",
    answer: "Safaris run year-round but book early during festivals.",
    isExpandedByDefault: false
  },
  {
    question: "Can I extend my stay or add more safaris after arrival?",
    answer: "Yes, you can extend or add safaris if available.",
    isExpandedByDefault: false
  },
  {
    question: "What happens if a safari is cancelled due to weather?",
    answer: "You can reschedule or get a refund for that safari.",
    isExpandedByDefault: false
  },
  {
    question: "Are there eco-friendly safari options in Jawai?",
    answer: "Some lodges use eco-friendly practices.",
    isExpandedByDefault: false
  },
  {
    question: "Are safaris safe and do they require permits?",
    answer: "Safaris are safe and permits are arranged for you.",
    isExpandedByDefault: false
  },
  {
    question: "Is the safari suitable for children and families?",
    answer: "Yes, families are welcome. <a href=\"/jawai-guide/jawai-safari-cost-for-2-4-families\">See family tips &rarr;</a>",
    isExpandedByDefault: true
  },
  {
    question: "Which months are best for photography during the safari?",
    answer: "October to March offers the best light and sightings.",
    isExpandedByDefault: false
  },
  {
    question: "How does Jawai safari differ from Ranthambore?",
    answer: "Jawai is known for leopards and open hills; Ranthambore for tigers.",
    isExpandedByDefault: false
  },
  {
    question: "What makes Jawai Unfiltered different?",
    answer: "We offer ethical tourism with local guides.",
    isExpandedByDefault: false
  }
];

// Group questions into topics (data order + keywords for the later items)
function topicOf(item, i) {
  if (i < 5) return "safari";
  if (i < 10) return "booking";
  if (i < 15) return "stays";
  if (i < 20) return "wildlife";
  if (i < 33) return "pricing";
  const q = item.question.toLowerCase();
  if (/safe|famil|child|elderly|senior|medical|age /.test(q)) return "safety";
  if (/price|pricing|budget|cost|luxury/.test(q)) return "pricing";
  if (/leopard|wildlife|bird|photograph|animal|route|tracker|terrain|population/.test(q)) return "wildlife";
  return "booking";
}

const TOPICS = [
  { value: "", label: "All" },
  { value: "safari", label: "Leopard safaris" },
  { value: "booking", label: "Booking & travel" },
  { value: "pricing", label: "Prices" },
  { value: "safety", label: "Safety & families" },
  { value: "wildlife", label: "Wildlife & photos" },
  { value: "stays", label: "Stays" },
];

const featuredAnswers = [
  {
    icon: ShieldCheck,
    q: "Is Jawai leopard safari safe?",
    a: "Yes. Safaris are run by trained local guides in safari vehicles, and safety comes first.",
    link: "/jawai-guide/travel-awareness/jawai-safari-safety",
    linkText: "Safety guide",
  },
  {
    icon: Wallet,
    q: "What does a Jawai safari typically cost?",
    a: "Prices are per jeep, not per person: about ₹3,600–₹5,600 for a morning or evening leopard safari and ₹5,000–₹7,000 for a longer private safari. One jeep seats up to 7 people.",
    link: "/jawai-guide/safari-pricing-guide",
    linkText: "Full pricing details",
  },
  {
    icon: Users,
    q: "Is Jawai suitable for families?",
    a: "Absolutely. Jawai offers family-friendly safaris and comfortable stays.",
    link: "/jawai-guide/jawai-safari-cost-for-2-4-families",
    linkText: "Family travel tips",
  },
];

const strip = (html) => html.replace(/<[^>]+>/g, "").replace(/&rarr;/g, "→");

const FAQPage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [open, setOpen] = useState(() => new Set(faqData.map((f, i) => (f.isExpandedByDefault ? i : null)).filter((i) => i !== null).slice(0, 2)));

  const items = useMemo(() => faqData.map((f, i) => ({ ...f, i, topic: topicOf(f, i) })), []);

  const counts = useMemo(() => items.reduce((m, x) => ((m[x.topic] = (m[x.topic] || 0) + 1), m), {}), [items]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (x) => (!topic || x.topic === topic) && (!q || x.question.toLowerCase().includes(q) || strip(x.answer).toLowerCase().includes(q))
    );
  }, [items, topic, query]);

  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  // Keep in-app links inside answers as client-side navigation
  const onAnswerClick = (e) => {
    const a = e.target.closest("a");
    if (a && a.getAttribute("href")?.startsWith("/")) {
      e.preventDefault();
      navigate(a.getAttribute("href"));
    }
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqData.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  const speakableJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: [0, 1, 4, 5, 20, 30, 32, 60, 73, 31].map((n) => `#faq-question-${n}-q`),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Jawai Guide", item: `${SITE}/jawai-guide` },
      { "@type": "ListItem", position: 3, name: "FAQs", item: `${SITE}/faq` },
    ],
  };

  const topicOptions = TOPICS.map((t) => ({ ...t, count: t.value ? counts[t.value] || 0 : items.length }));

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>Frequently Asked Questions | Jawai Leopard Safari & Stays</title>
        <meta name="description" content="Real answers from local Jawai safari experts: leopard safari prices, best time to visit, safety, booking, hotels, travel and wildlife sightings." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={`${SITE}/faq`} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Jawai Leopard Safari FAQs | Jawai Unfiltered" />
        <meta property="og:description" content="Real answers from local Jawai safari experts: leopard safari prices, best time to visit, safety, booking, hotels, travel and wildlife sightings." />
        <meta property="og:url" content={`${SITE}/faq`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Jawai Leopard Safari FAQs | Jawai Unfiltered" />
        <meta name="twitter:description" content="Real answers from local Jawai safari experts: leopard safari prices, best time to visit, safety, booking, hotels, travel and wildlife sightings." />
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(speakableJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
      </Helmet>

      <PageHero
        eyebrow="Help centre"
        eyebrowIcon={HelpCircle}
        title="Planning your"
        accent="Jawai adventure?"
        sub="Everything you need to know about safaris, stays and the wild leopards of Rajasthan."
        crumbs={[{ label: "Home", to: "/" }, { label: "Jawai Guide", to: "/jawai-guide" }, { label: "FAQ" }]}
        scene={false}
      >
        <h2 className="sr-only">Jawai Leopard Safari Frequently Asked Questions</h2>
        <label className="relative mx-auto block max-w-xl">
          <span className="sr-only">Search questions</span>
          <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g. kids, price, best time…"
            className="h-14 w-full rounded-2xl bg-white pl-12 pr-12 text-base text-stone-900 shadow-xl outline-none focus:ring-4 focus:ring-saffron-400/40"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-stone-600">
              <X size={16} />
            </button>
          )}
        </label>
      </PageHero>

      <div className="mx-auto max-w-4xl px-4 md:px-6">
        {/* Quick answers */}
        <div className="ju-stagger ju-noscroll -mx-4 -mt-8 relative z-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {featuredAnswers.map(({ icon: Icon, q, a, link, linkText }) => (
            <div key={q} className="w-[80%] shrink-0 snap-start rounded-3xl bg-white p-5 shadow-lg ring-1 ring-stone-200/70 md:w-auto">
              <Icon className="text-saffron-700" size={22} />
              <h3 className="mt-3 font-semibold text-stone-900">{q}</h3>
              <p className="mt-1 text-sm text-stone-500">{a}</p>
              <button onClick={() => navigate(link)} className="mt-3 text-sm font-bold text-saffron-700 hover:underline">
                {linkText} →
              </button>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-stone-600">
          Reviewed by Jawai Unfiltered local safari experts · Last updated {getLastUpdatedString()}
        </p>

        {/* Topics */}
        <div className="sticky top-16 z-20 -mx-4 mt-6 bg-sand-50/90 px-4 py-3 backdrop-blur-md md:mx-0 md:px-0">
          <Chips label="Topics" options={topicOptions} value={topic} onChange={setTopic} />
        </div>

        <p className="mt-2 mb-4 text-sm text-stone-600" aria-live="polite">
          {results.length} question{results.length === 1 ? "" : "s"}
          {query && <> for “{query}”</>}
        </p>

        {results.length === 0 ? (
          <EmptyState icon={Search} title="No matching questions" text="Try a different word — or just ask us on WhatsApp.">
            <button onClick={() => { setQuery(""); setTopic(""); }} className="rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">
              Show all questions
            </button>
          </EmptyState>
        ) : (
          <div className="grid gap-3" onClick={onAnswerClick}>
            {results.map((item) => (
              <AccordionItem key={item.i} id={`faq-question-${item.i}`} question={item.question} open={open.has(item.i)} onToggle={() => toggle(item.i)}>
                <span className="[&_a]:font-semibold [&_a]:text-saffron-700 [&_a]:underline-offset-4 hover:[&_a]:underline" dangerouslySetInnerHTML={{ __html: item.answer }} />
              </AccordionItem>
            ))}
          </div>
        )}
      </div>

      <CTABand
        title="Still have questions?"
        text="Our local team is happy to help you plan — message us any time."
        message="Hello Jawai Unfiltered, I have a question about my Jawai trip."
      />
    </div>
  );
};

export default FAQPage;
