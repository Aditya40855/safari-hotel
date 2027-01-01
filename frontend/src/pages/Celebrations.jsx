import React, { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  PartyPopper, Sparkles, Camera, Music, Utensils, MapPin, Users, CalendarDays, MessageCircle,
  ChevronRight, ChevronLeft, Wine, Gift, Flame, Heart, Briefcase, Check, CarFront,
} from "lucide-react";
import { PageHero } from "@/components/ui";
import { wa } from "@/lib/contact";
import { track } from "@/lib/track";
import SeasonStories from "@/components/SeasonStories";

const SITE = "https://www.jawaiunfiltered.com";

const OCCASIONS = [
  { name: "Birthday", icon: PartyPopper },
  { name: "Anniversary", icon: Sparkles },
  { name: "Proposal", icon: Heart },
  { name: "Family Reunion", icon: Users },
  { name: "Pre-Wedding", icon: Camera },
  { name: "Corporate", icon: Briefcase },
];

const SERVICES = [
  { label: "Private Hilltop Bush Dinner", icon: Flame },
  { label: "Live Rajasthani Folk Musicians", icon: Music },
  { label: "Professional Wildlife Photographer", icon: Camera },
  { label: "Custom Luxury Floral & Decor", icon: Gift },
  { label: "Bespoke Curated Menu", icon: Utensils },
  { label: "Sunset Leopard Safari", icon: CarFront },
  { label: "Champagne / Mocktail Toast", icon: Wine },
];

const STEPS = ["Occasion", "Add-ons", "Details"];

export default function CelebrationConcierge() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ occasions: [], services: [], guestCount: "", date: "", name: "", requirements: "" });

  const toggle = (key, item) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(item) ? f[key].filter((i) => i !== item) : [...f[key], item] }));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const canNext = step === 0 ? form.occasions.length > 0 : true;

  const summary = useMemo(() => {
    const occ = form.occasions.length ? form.occasions.join(" + ") : "Your celebration";
    const when = form.date
      ? new Date(form.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
      : null;
    return { occ, when };
  }, [form.occasions, form.date]);

  const message = [
    "*New Celebration Inquiry - Jawai Unfiltered*",
    "",
    form.name ? `*Name:* ${form.name}` : null,
    `*Occasions:* ${form.occasions.join(", ") || "N/A"}`,
    `*Services:* ${form.services.join(", ") || "N/A"}`,
    `*Guests:* ${form.guestCount || "N/A"}`,
    `*Date:* ${form.date || "Flexible"}`,
    `*Our Vision:* ${form.requirements || "-"}`,
    "",
    "_Let's plan this together!_",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const startWhatsApp = () => {
    track("celebration_request");
    window.open(wa(message), "_blank", "noopener");
  };

  const next = () => (step < 2 ? setStep(step + 1) : startWhatsApp());

  return (
    <div className="min-h-screen bg-sand-50 pb-32 md:pb-20">
      <Helmet>
        <title>Celebrations in Jawai: Birthdays, Proposals & Events</title>
        <meta name="description" content="Plan your perfect celebration in Jawai with our expert concierge services. From birthdays to corporate events, we tailor every detail to your vision." />
        <meta name="keywords" content="Jawai celebrations, birthday party Jawai, anniversary events Jawai, corporate events Jawai, proposal planning Jawai, celebration concierge Rajasthan" />
        <link rel="canonical" href={`${SITE}/celebrate`} />
        <meta property="og:title" content="Celebrations in Jawai: Birthdays, Proposals & Events" />
        <meta property="og:description" content="Plan your perfect celebration in Jawai with our expert concierge services. From birthdays to corporate events, we tailor every detail to your vision." />
        <meta property="og:url" content={`${SITE}/celebrate`} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            serviceType: "Celebration Concierge",
            provider: {
              "@type": "Organization",
              name: "Jawai Unfiltered",
              url: SITE,
              sameAs: ["https://www.facebook.com/jawaiunfiltered", "https://www.instagram.com/jawaiunfiltered"],
            },
            areaServed: { "@type": "Place", name: "Jawai, Rajasthan" },
            description: "Expert celebration concierge services for birthdays, anniversaries, corporate events, and proposals in Jawai, Rajasthan.",
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Jawai Unfiltered",
            url: SITE,
            sameAs: ["https://www.facebook.com/jawaiunfiltered", "https://www.instagram.com/jawaiunfiltered"],
            contactPoint: { "@type": "ContactPoint", telephone: "+917742540855", contactType: "customer service", areaServed: "IN" },
          })}
        </script>
      </Helmet>

      <PageHero
        festive
        eyebrow="Celebrations"
        eyebrowIcon={PartyPopper}
        title="Celebrate under the"
        accent="Jawai sky"
        sub="Birthdays on a granite hilltop, proposals at sunset, family reunions by the dam — tell us your idea and we'll make it happen."
        crumbs={[{ label: "Home", to: "/" }, { label: "Celebrate" }]}
      />
      <h2 className="sr-only">Celebrate your special occasions in Jawai with expert concierge services for birthdays, anniversaries, corporate events, and proposals</h2>

      <div className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 md:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          {/* PLANNER */}
          <div className="rounded-[2rem] bg-white p-5 sm:p-8 md:p-10 shadow-xl ring-1 ring-stone-200/70">
            {/* stepper */}
            <ol className="mb-8 flex items-center gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-1 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (i <= step || canNext) && setStep(i)}
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-all ${
                      i < step ? "bg-saffron-600 text-white" : i === step ? "bg-dusk-900 text-white ring-4 ring-saffron-400/30" : "bg-sand-100 text-stone-500"
                    }`}
                    aria-current={i === step ? "step" : undefined}
                    aria-label={`Step ${i + 1}: ${s}`}
                  >
                    {i < step ? <Check size={16} /> : i + 1}
                  </button>
                  <span className={`hidden sm:block text-sm font-semibold ${i === step ? "text-stone-900" : "text-stone-500"}`}>{s}</span>
                  {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded ${i < step ? "bg-saffron-500" : "bg-sand-200"}`} />}
                </li>
              ))}
            </ol>

            {step === 0 && (
              <div key="s0" className="ju-slide">
                <h3 className="font-display text-3xl md:text-4xl font-semibold">What are we <em className="italic font-normal text-saffron-700">celebrating?</em></h3>
                <p className="mt-2 text-stone-500">Pick one or more.</p>
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {OCCASIONS.map(({ name, icon: Icon }) => {
                    const on = form.occasions.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle("occasions", name)}
                        className={`relative flex flex-col items-center gap-3 rounded-3xl p-5 text-center transition-all active:scale-[0.97] ${
                          on ? "bg-dusk-900 text-white shadow-lg ring-2 ring-saffron-400" : "bg-sand-50 text-stone-700 ring-1 ring-sand-200 hover:ring-saffron-400"
                        }`}
                      >
                        {on && <Check size={16} className="absolute right-3 top-3 text-saffron-400" />}
                        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${on ? "bg-saffron-500 text-dusk-950" : "bg-white text-saffron-700"}`}>
                          <Icon size={22} />
                        </span>
                        <span className="text-sm font-bold">{name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 1 && (
              <div key="s1" className="ju-slide">
                <h3 className="font-display text-3xl md:text-4xl font-semibold">Make it <em className="italic font-normal text-saffron-700">unforgettable</em></h3>
                <p className="mt-2 text-stone-500">Optional — add anything you'd love. We'll price it for you.</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {SERVICES.map(({ label, icon: Icon }) => {
                    const on = form.services.includes(label);
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle("services", label)}
                        className={`flex items-center gap-4 rounded-2xl p-4 text-left transition-all active:scale-[0.98] ${
                          on ? "bg-saffron-500/10 ring-2 ring-saffron-500 text-stone-900" : "bg-sand-50 ring-1 ring-sand-200 text-stone-700 hover:ring-saffron-400"
                        }`}
                      >
                        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${on ? "bg-saffron-600 text-white" : "bg-white text-saffron-700"}`}>
                          <Icon size={20} />
                        </span>
                        <span className="flex-1 font-semibold">{label}</span>
                        <span className={`grid h-6 w-6 place-items-center rounded-full ${on ? "bg-saffron-600 text-white" : "ring-1 ring-stone-300"}`}>
                          {on && <Check size={14} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div key="s2" className="ju-slide">
                <h3 className="font-display text-3xl md:text-4xl font-semibold">Tell us your <em className="italic font-normal text-saffron-700">vision</em></h3>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">Your name</span>
                    <input value={form.name} onChange={set("name")} placeholder="e.g. Priya" className="w-full rounded-2xl bg-sand-50 px-4 py-3.5 ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-saffron-500" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">Date</span>
                    <input type="date" value={form.date} onChange={set("date")} className="w-full rounded-2xl bg-sand-50 px-4 py-3.5 ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-saffron-500" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">Number of guests</span>
                    <div className="flex flex-wrap gap-2">
                      {["2", "3–6", "7–15", "16–30", "30+"].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, guestCount: g }))}
                          aria-pressed={form.guestCount === g}
                          className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                            form.guestCount === g ? "bg-dusk-900 text-white" : "bg-sand-50 ring-1 ring-sand-200 text-stone-700"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">Describe your dream celebration</span>
                    <textarea
                      rows={4}
                      value={form.requirements}
                      onChange={set("requirements")}
                      placeholder="E.g. A private hilltop dinner for my wife's 30th birthday with live music and a sunrise leopard safari…"
                      className="w-full resize-none rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-saffron-500"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* desktop nav */}
            <div className="mt-8 hidden md:flex gap-3">
              {step > 0 && (
                <button onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 rounded-2xl bg-sand-100 px-5 py-4 ju-btn text-stone-700">
                  <ChevronLeft size={18} /> Back
                </button>
              )}
              <button
                onClick={next}
                disabled={!canNext}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 ju-btn transition disabled:opacity-40 ${
                  step === 2 ? "bg-[#15803d] text-white" : "bg-dusk-900 text-white hover:bg-dusk-800"
                }`}
              >
                {step === 2 ? <><MessageCircle size={19} /> <span>Plan it with us on <em>WhatsApp</em></span></> : <>Continue <ChevronRight size={18} /></>}
              </button>
            </div>
          </div>

          {/* LIVE SUMMARY */}
          <aside className="lg:sticky lg:top-24 h-fit">
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-dusk-900 via-dusk-800 to-[#7a3448] p-6 text-white shadow-xl">
              <div aria-hidden className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-saffron-500/30 blur-3xl" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-400">Your celebration</p>
              <h3 className="mt-2 font-display text-2xl font-semibold leading-snug">
                {form.name ? `${form.name}'s ` : ""}
                {summary.occ}
              </h3>
              <ul className="mt-5 space-y-3 text-sm">
                <li className="flex items-center gap-3"><MapPin size={16} className="text-saffron-400" /> Jawai, Rajasthan</li>
                <li className="flex items-center gap-3"><CalendarDays size={16} className="text-saffron-400" /> {summary.when || "Date flexible"}</li>
                <li className="flex items-center gap-3"><Users size={16} className="text-saffron-400" /> {form.guestCount ? `${form.guestCount} guests` : "Guests — tell us"}</li>
              </ul>
              {form.services.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {form.services.map((s) => (
                    <span key={s} className="ju-pop rounded-full bg-white/10 px-3 py-1 text-xs ring-1 ring-white/15">{s}</span>
                  ))}
                </div>
              )}
              <p className="mt-6 border-t border-white/10 pt-4 text-xs text-white/60">
                No payment now. We reply on WhatsApp with ideas and a quote.
              </p>
            </div>
            <p className="mt-4 text-center text-[11px] uppercase tracking-widest text-stone-600">
              Government Registered Travel Enterprise · UDYAM-RJ-22-0193418
            </p>
          </aside>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <SeasonStories />
      </div>

      {/* mobile sticky nav (sits left of the support button) */}
      <div className="md:hidden fixed left-3 right-[108px] bottom-8 z-[9000]">
        <div className="flex h-14 gap-1.5 rounded-2xl bg-dusk-900/95 p-1.5 shadow-2xl backdrop-blur ring-1 ring-white/10">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} aria-label="Back" className="grid w-12 place-items-center rounded-xl bg-white/10 text-white">
              <ChevronLeft size={20} />
            </button>
          )}
          <button
            onClick={next}
            disabled={!canNext}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold disabled:bg-white/10 disabled:text-white/60 ${
              step === 2 ? "bg-[#15803d] text-white" : "bg-saffron-500 text-dusk-950"
            }`}
          >
            {step === 2 ? <><MessageCircle size={17} /> Send on WhatsApp</> : !canNext ? "Pick an occasion" : <>Continue <ChevronRight size={17} /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
