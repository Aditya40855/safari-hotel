import React, { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, Check, Minus, Plus, Users, Baby, Wallet, Pencil, Send,
  MessageCircle, Phone, RotateCcw, Moon, ShieldCheck, Sparkles, BedDouble, Compass, Gift, ClipboardCheck,
} from "lucide-react";
import "@fontsource-variable/fraunces";
// Fraunces' real italic: the flowing accent words in headings and buttons.
import "@fontsource-variable/fraunces/wght-italic.css";
import JawaiScene from "@/components/home/JawaiScene";
import { calculatePrice, createBookingRequest, HAS_BACKEND, isServerDown } from "@/lib/api";
import { wa, openWhatsApp, PHONE_TEL, PHONE_DISPLAY } from "@/lib/contact";
import { HOME, readPhone } from "@/lib/phone";
import { track } from "@/lib/track";
import PhoneField from "@/components/booking/PhoneField";
import { STAYS, SAFARIS, EXTRAS, BUDGETS, inr } from "./options";
import { AccordionItem } from "@/components/ui";

const STEPS = [
  { key: "stay", label: "Stay", icon: BedDouble, title: "Where would you like to stay?", sub: "Pick a comfort level. You can change it any time." },
  { key: "safari", label: "Safari", icon: Compass, title: "Choose your safari", sub: "Every safari runs in an open jeep with a local tracker." },
  { key: "guests", label: "Guests", icon: Users, title: "Who's coming?", sub: "Tell us your group size and, if you like, a budget." },
  { key: "extras", label: "Add-ons", icon: Gift, title: "Add something special", sub: "All optional. Skip if you're not sure yet." },
  { key: "review", label: "Review", icon: ClipboardCheck, title: "Your Jawai trip", sub: "Check your plan and send it to us. No payment now." },
];

const STARS = [[6, 18], [15, 40], [24, 12], [36, 30], [47, 9], [58, 34], [66, 16], [77, 8], [86, 30], [94, 14]];

/* Smoothly counts a number up/down when it changes. */
function useCountUp(value, ms = 650) {
  const [shown, setShown] = useState(value || 0);
  const from = useRef(value || 0);
  useEffect(() => {
    if (value == null) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const start = from.current;
    if (reduce || start === value) {
      from.current = value;
      setShown(value);
      return undefined;
    }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - p, 3)));
      from.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/* Calls the price API whenever the inputs change (debounced, stale answers ignored). */
function usePrice(input, enabled) {
  const [state, setState] = useState({ data: null, loading: false, error: null });
  const reqId = useRef(0);
  const key = JSON.stringify(input);
  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    const timer = setTimeout(async () => {
      try {
        const data = await calculatePrice(JSON.parse(key));
        if (id === reqId.current) setState({ data, loading: false, error: null });
      } catch (err) {
        if (id === reqId.current) setState({ data: null, loading: false, error: err?.message || "Could not calculate" });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [key, enabled]);
  return state;
}

const guestText = ({ adults, children }) =>
  `${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`;

/* ------------------------------------------------------------------ */

export default function PriceCalculator() {
  const [step, setStep] = useState(0);
  const [stayId, setStayId] = useState(null);
  const [safariId, setSafariId] = useState(null);
  const [guests, setGuests] = useState({ adults: 2, children: 0 });
  const [budget, setBudget] = useState(0);
  const [nights, setNights] = useState(1);
  const [extras, setExtras] = useState([]);
  const [contact, setContact] = useState({ name: "", phone: HOME, email: "" });
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [done, setDone] = useState(false); // true, "whatsapp" (opened there) or "failed" (send it there)
  const topRef = useRef(null);

  const stay = STAYS.find((s) => s.id === stayId);
  const safari = SAFARIS.find((s) => s.id === safariId);
  const ready = Boolean(stayId && safariId);

  // Live price range from the API (budget included, so it also says whether it fits).
  const priced = usePrice({ stayId, safariId, guests, nights, extras, ...(budget > 0 ? { budget } : {}) }, ready);
  const est = priced.data?.estimate ?? null;
  const shownMin = useCountUp(est?.min ?? null);
  const shownMax = useCountUp(est?.max ?? null);
  const range = est ? `${inr(shownMin)} – ${inr(shownMax)}` : null;
  const rangeShort = est ? `${inr(shownMin)}–${Math.round(shownMax).toLocaleString("en-IN")}` : null;

  const applyPlan = (plan) => {
    setStayId(plan.stayId);
    setSafariId(plan.safariId);
    setExtras(plan.extras);
  };

  const go = (i) => {
    setStep(i);
    const top = topRef.current;
    if (top) {
      const y = top.getBoundingClientRect().top + window.scrollY - 76;
      if (window.scrollY > y) window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const canNext = step === 0 ? Boolean(stayId) : step === 1 ? Boolean(safariId) : true;
  const nextLabel = step === 0 && !stayId ? "Pick a stay" : step === 1 && !safariId ? "Pick a safari" : step === 3 && !extras.length ? "Skip & review" : "Continue";

  const phone = readPhone(contact.phone);
  const nameOk = contact.name.trim().length > 1;
  const phoneOk = Boolean(phone.value);

  const summaryLines = useMemo(() => {
    const ex = extras.map((id) => EXTRAS.find((e) => e.id === id)?.name).filter(Boolean);
    return [
      "Hi Jawai Unfiltered! I'd like a quote for this trip:",
      stay && `• Stay: ${stay.name}`,
      safari && `• Safari: ${safari.name}`,
      `• Guests: ${guestText(guests)}`,
      `• Nights: ${nights}`,
      ex.length ? `• Add-ons: ${ex.join(", ")}` : null,
      budget ? `• Budget: up to ${inr(budget)}` : null,
      est ? `• Website estimate: ${inr(est.min)} – ${inr(est.max)}` : null,
      contact.name.trim() ? `\nName: ${contact.name.trim()}` : null,
    ].filter(Boolean).join("\n");
  }, [stay, safari, guests, nights, extras, budget, est, contact.name]);

  // The same plan with the guest's phone and email, for when the form itself goes by WhatsApp.
  const waMessage = [summaryLines, phone.pretty && `Mobile: ${phone.pretty}`, contact.email.trim() && `Email: ${contact.email.trim()}`].filter(Boolean).join("\n");

  const submit = async (e) => {
    e?.preventDefault();
    setTouched(true);
    if (!nameOk || !phoneOk) {
      document.getElementById(nameOk ? "f-mobile-number" : "f-your-name")?.focus();
      return;
    }
    if (!ready) return;
    if (!HAS_BACKEND) {
      openWhatsApp(waMessage);
      setDone("whatsapp");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      await createBookingRequest({
        source: "price_calculator",
        calculator: { stayId, safariId, guests, nights, extras },
        pricing: priced.data || { selected: { budget: budget || null } },
        guest: { name: contact.name.trim(), phone: phone.value, email: contact.email.trim() || null },
      });
      setDone(true);
      track("trip_plan_request", { stay: stay?.name, safari: safari?.name, value: est?.min, currency: "INR" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (isServerDown(err)) {
        setDone("failed");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setSendError("We couldn't send your request. Please try again, or send it on WhatsApp.");
    } finally {
      setSending(false);
    }
  };

  const restart = () => {
    setDone(false);
    setStep(0);
    setStayId(null);
    setSafariId(null);
    setGuests({ adults: 2, children: 0 });
    setBudget(0);
    setNights(1);
    setExtras([]);
    setTouched(false);
  };

  const meta = STEPS[step];
  const maxStep = ready ? 4 : stayId ? 1 : 0;

  return (
    <div className="bg-sand-50 pb-36 lg:pb-16">
      <Helmet>
        <title>Jawai Safari Price Calculator: Plan Your Trip Budget</title>
        <meta
          name="description"
          content="Estimate your Jawai leopard safari cost by stay type, safari, number of guests and add-ons. Free to use, no payment needed."
        />
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
        <link rel="canonical" href="https://www.jawaiunfiltered.com/price-calculator" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Jawai Safari Price Calculator" />
        <meta property="og:description" content="Instantly estimate your Jawai leopard safari cost and send the plan to local experts." />
        <meta property="og:url" content="https://www.jawaiunfiltered.com/price-calculator" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.jawaiunfiltered.com/" },
              { "@type": "ListItem", position: 2, name: "Price Calculator", item: "https://www.jawaiunfiltered.com/price-calculator" },
            ],
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Jawai Safari Price Calculator",
            applicationCategory: "TravelApplication",
            operatingSystem: "Web",
            description: "An interactive tool to estimate Jawai leopard safari prices based on stays, safari type, guests and add-ons.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: CALC_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          })}
        </script>
      </Helmet>

      {/* ---------- Hero ---------- */}
      <section data-ju-dark className="relative isolate overflow-hidden bg-gradient-to-b from-dusk-950 via-dusk-800 to-[#7a3448] text-white">
        <div aria-hidden className="absolute inset-x-0 top-0 h-2/3">
          {STARS.map(([x, y], i) => (
            <span key={i} className="ju-star absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.7}s` }} />
          ))}
        </div>
        <div className="relative z-10 mx-auto max-w-5xl px-5 pt-8 pb-[104px] sm:pb-[150px] md:pt-12 text-center">
          <p className="ju-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400 backdrop-blur">
            <Sparkles size={14} /> Trip price calculator
          </p>
          <h1 className="ju-lift mt-3 font-display text-[2rem] leading-[1.1] sm:text-5xl font-semibold tracking-tight" style={{ animationDelay: "0.1s" }}>
            Plan your Jawai trip <em className="italic font-normal text-saffron-400">in a minute</em>
          </h1>
          <p className="ju-lead ju-rise mx-auto mt-3 max-w-2xl text-base sm:text-xl text-white/80" style={{ animationDelay: "0.2s" }}>
            Pick what you like and watch your price update. No payment, no sign-up.
          </p>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[170px] sm:h-[240px] bg-gradient-to-b from-transparent via-[#c55a45]/50 to-[#f6aa5e]" />
        <JawaiScene viewBox="0 130 1600 340" className="absolute inset-x-0 bottom-0 h-[100px] sm:h-[150px] w-full" />
      </section>

      <div ref={topRef} className="relative z-10 mx-auto -mt-6 max-w-6xl px-3 sm:px-5">
        {done ? (
          <Success name={contact.name.trim()} lines={done === true ? summaryLines : waMessage} via={done} onRestart={restart} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
            <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_-25px_rgba(26,18,38,0.35)] ring-1 ring-stone-200/70">
              <Progress step={step} maxStep={maxStep} onJump={go} />

              <div key={step} className="ju-slide px-4 pb-6 pt-5 sm:px-8 sm:pb-8">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-700">Step {step + 1} of {STEPS.length}</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">{meta.title}</h2>
                <p className="mt-1 text-sm sm:text-base text-stone-500">{meta.sub}</p>

                <div className="mt-5">
                  {step === 0 && (
                    <ChoiceList
                      items={STAYS}
                      value={stayId}
                      onPick={(id) => { setStayId(id); }}
                    />
                  )}
                  {step === 1 && <ChoiceList items={SAFARIS} value={safariId} onPick={setSafariId} safari />}
                  {step === 2 && <GuestsStep guests={guests} setGuests={setGuests} nights={nights} setNights={setNights} budget={budget} setBudget={setBudget} />}
                  {step === 3 && <ExtrasStep extras={extras} setExtras={setExtras} />}
                  {step === 4 && (
                    <Review
                      stay={stay}
                      safari={safari}
                      guests={guests}
                      extras={extras}
                      budget={budget}
                      nights={nights}
                      data={priced.data}
                      range={range}
                      loading={priced.loading}
                      error={priced.error}
                      onApply={applyPlan}
                      onEdit={go}
                      contact={contact}
                      setContact={setContact}
                      touched={touched}
                      nameOk={nameOk}
                      phoneError={phone.error}
                      onSubmit={submit}
                      sending={sending}
                      sendError={sendError}
                      waLink={wa(summaryLines)}
                    />
                  )}
                </div>

                {/* Desktop / tablet navigation */}
                <div className="mt-8 hidden items-center justify-between gap-3 sm:flex">
                  <button
                    type="button"
                    onClick={() => go(step - 1)}
                    disabled={step === 0}
                    className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 ju-btn text-stone-600 ring-1 ring-stone-200 transition hover:bg-stone-50 disabled:invisible"
                  >
                    <ArrowLeft size={18} /> Back
                  </button>
                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={() => go(step + 1)}
                      disabled={!canNext}
                      className="inline-flex items-center gap-2 rounded-2xl bg-dusk-900 px-7 py-3 ju-btn text-white shadow-lg transition hover:bg-dusk-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
                    >
                      {nextLabel} <ArrowRight size={18} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      form="trip-form"
                      disabled={sending}
                      className="inline-flex items-center gap-2 rounded-2xl bg-saffron-500 px-7 py-3 ju-btn text-dusk-950 shadow-lg shadow-saffron-500/30 transition hover:bg-saffron-400 active:scale-[0.98] disabled:opacity-60"
                    >
                      <Send size={18} /> {sending ? "Sending…" : HAS_BACKEND ? <span>Send my <em>plan</em></span> : <span>Send on <em>WhatsApp</em></span>}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Desktop live summary */}
            <aside className="hidden lg:block lg:sticky lg:top-24">
              <TripCard
                stay={stay}
                safari={safari}
                guests={guests}
                extras={extras}
                budget={budget}
                nights={nights}
                range={range}
                loading={priced.loading}
                onEdit={go}
                maxStep={maxStep}
                showPrice={step === 4}
              />
            </aside>
          </div>
        )}
      </div>

      {/* ---------- Phone bottom bar ---------- */}
      {!done && (
        <div className="fixed inset-x-0 bottom-0 z-[9000] border-t border-stone-200 bg-white/95 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgba(26,18,38,0.25)] backdrop-blur sm:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(step - 1)}
              disabled={step === 0}
              aria-label="Back"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-stone-100 text-stone-700 disabled:opacity-30"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="min-w-0 flex-1 px-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">{step === 4 ? "Estimated total" : `Step ${step + 1} of ${STEPS.length}`}</p>
              <p className={`truncate font-display text-xl font-semibold text-stone-900 ${step === 4 && priced.loading ? "opacity-50" : ""}`} aria-live="polite">
                {step === 4 ? (rangeShort ?? "…") : meta.label}
              </p>
            </div>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => go(step + 1)}
                disabled={!canNext}
                className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-dusk-900 px-5 text-sm font-semibold text-white shadow-lg active:scale-[0.97] disabled:bg-stone-300 disabled:shadow-none"
              >
                {nextLabel} <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="submit"
                form="trip-form"
                disabled={sending}
                className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-2xl bg-saffron-500 px-5 text-sm font-bold text-dusk-950 shadow-lg shadow-saffron-500/30 active:scale-[0.97] disabled:opacity-60"
              >
                <Send size={17} /> {sending ? "Sending…" : "Send plan"}
              </button>
            )}
          </div>
        </div>
      )}

      <CalculatorGuide />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Progress({ step, maxStep, onJump }) {
  return (
    <div className="border-b border-stone-100 bg-gradient-to-b from-sand-50 to-white px-3 pt-4 pb-3 sm:px-8">
      <ol className="flex items-center">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const isDone = i < step;
          const active = i === step;
          const reachable = i <= maxStep;
          return (
            <li key={s.key} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
              <button
                type="button"
                onClick={() => reachable && onJump(i)}
                disabled={!reachable}
                aria-current={active ? "step" : undefined}
                className="group flex flex-col items-center gap-1 disabled:cursor-not-allowed"
              >
                <span
                  className={`grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full transition-all duration-300 ${
                    active
                      ? "scale-110 bg-saffron-500 text-dusk-950 shadow-lg shadow-saffron-500/40"
                      : isDone
                      ? "bg-dusk-900 text-white"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {isDone ? <Check size={17} strokeWidth={3} /> : <Icon size={17} />}
                </span>
                <span className={`text-[10px] sm:text-xs font-semibold ${active ? "text-stone-900" : "text-stone-500"}`}>{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <span className="mx-1 mb-4 h-[3px] flex-1 overflow-hidden rounded-full bg-stone-100">
                  <span className={`block h-full rounded-full bg-dusk-900 transition-all duration-500 ${i < step ? "w-full" : "w-0"}`} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ChoiceList({ items, value, onPick, safari = false }) {
  return (
    <div role="radiogroup" className="ju-stagger grid gap-3 md:grid-cols-3">
      {items.map((it) => {
        const Icon = it.icon;
        const active = value === it.id;
        return (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onPick(it.id)}
            className={`relative flex gap-4 rounded-3xl p-4 text-left transition-all duration-300 md:flex-col md:p-5 ${
              active
                ? "bg-gradient-to-br from-saffron-400/15 via-white to-white ring-2 ring-saffron-500 shadow-lg shadow-saffron-500/15"
                : "bg-white ring-1 ring-stone-200 hover:-translate-y-0.5 hover:ring-saffron-400 hover:shadow-md"
            }`}
          >
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors ${
                active ? "bg-saffron-500 text-dusk-950" : "bg-dusk-900 text-saffron-400"
              }`}
            >
              <Icon size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-stone-900">{it.name}</span>
              </span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                {it.tag && <Tag premium={it.tag === "Premium"}>{it.tag}</Tag>}
                {it.jeep && <Tag premium={it.premium}>{it.jeep}</Tag>}
              </span>
              <span className="mt-2 block text-sm leading-snug text-stone-500">{it.text}</span>
              {safari && <span className="mt-1.5 block text-xs text-stone-500">Best for: {it.bestFor}</span>}
              {it.features && (
                <span className="mt-2 hidden flex-wrap gap-1.5 md:flex">
                  {it.features.map((f) => (
                    <span key={f} className="inline-flex items-center gap-1 text-xs text-stone-500">
                      <Check size={12} className="text-saffron-700" /> {f}
                    </span>
                  ))}
                </span>
              )}
              {it.level && (
                <span className="mt-3 flex items-center gap-2" aria-label={`Cost level ${it.level} of 3: ${it.levelLabel}`}>
                  <span className="font-display text-lg font-semibold tracking-wider">
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={n <= it.level ? "text-saffron-700" : "text-stone-200"}>₹</span>
                    ))}
                  </span>
                  <span className="text-xs font-medium text-stone-500">{it.levelLabel}</span>
                </span>
              )}
            </span>
            <span
              aria-hidden
              className={`absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full transition-all duration-300 ${
                active ? "scale-100 bg-saffron-500 text-dusk-950" : "scale-90 ring-2 ring-stone-200"
              }`}
            >
              {active && <Check size={14} strokeWidth={3} className="ju-pop" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Tag({ children, premium }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        premium ? "bg-gradient-to-r from-saffron-400 to-saffron-500 text-dusk-950" : "bg-sand-100 text-stone-600"
      }`}
    >
      {children}
    </span>
  );
}

function Counter({ icon: Icon, label, hint, value, min, max, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-stone-200">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-dusk-900 text-saffron-400">
          <Icon size={20} />
        </span>
        <div>
          <p className="font-semibold text-stone-900">{label}</p>
          <p className="text-xs text-stone-500">{hint}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Fewer ${label.toLowerCase()}`}
          className="grid h-11 w-11 place-items-center rounded-full bg-stone-100 text-stone-700 transition active:scale-90 disabled:opacity-30"
        >
          <Minus size={18} />
        </button>
        <span key={value} className="ju-pop w-9 text-center font-display text-2xl font-semibold text-stone-900" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`More ${label.toLowerCase()}`}
          className="grid h-11 w-11 place-items-center rounded-full bg-saffron-500 text-dusk-950 shadow-md shadow-saffron-500/30 transition active:scale-90 disabled:opacity-30"
        >
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

function GuestsStep({ guests, setGuests, nights, setNights, budget, setBudget }) {
  const [custom, setCustom] = useState(budget > 0 && !BUDGETS.some((b) => b.value === budget));
  return (
    <div className="space-y-6">
      <div className="ju-stagger grid gap-3 md:grid-cols-2">
        <Counter icon={Users} label="Adults" hint="Age 13+" value={guests.adults} min={1} max={10} onChange={(adults) => setGuests((g) => ({ ...g, adults }))} />
        <Counter icon={Baby} label="Children" hint="Age 0–12" value={guests.children} min={0} max={10} onChange={(children) => setGuests((g) => ({ ...g, children }))} />
        <Counter icon={Moon} label="Nights" hint="How long you'll stay" value={nights} min={1} max={7} onChange={setNights} />
      </div>
      <p className="rounded-2xl bg-sand-100 px-4 py-3 text-sm text-stone-600">
        One room for every 2 adults, and children share for free. Each safari jeep seats up to 7 people.
      </p>

      <div>
        <p className="flex items-center gap-2 font-semibold text-stone-900">
          <Wallet size={18} className="text-saffron-700" /> Your budget <span className="text-xs font-normal text-stone-500">(optional)</span>
        </p>
        <p className="mt-1 text-sm text-stone-500">We'll tell you if your plan fits, and how to make it fit if it doesn't.</p>
        <div role="radiogroup" aria-label="Budget" className="mt-3 flex flex-wrap gap-2">
          {BUDGETS.map((b) => {
            const active = !custom && budget === b.value;
            return (
              <button
                key={b.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => { setCustom(false); setBudget(b.value); }}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
                  active ? "bg-dusk-900 text-white shadow-md" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-saffron-400"
                }`}
              >
                {b.label}
              </button>
            );
          })}
          <button
            type="button"
            role="radio"
            aria-checked={custom}
            onClick={() => { setCustom(true); setBudget(0); }}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
              custom ? "bg-dusk-900 text-white shadow-md" : "bg-white text-stone-600 ring-1 ring-dashed ring-stone-300 hover:ring-saffron-400"
            }`}
          >
            Custom budget
          </button>
        </div>
        {custom && (
          <label className="ju-pop mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-stone-600">Your total budget</span>
            <span className="flex items-center rounded-2xl bg-white ring-1 ring-stone-200 focus-within:ring-2 focus-within:ring-saffron-500">
              <span className="pl-4 font-display text-lg font-semibold text-stone-500">₹</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="e.g. 45,000"
                value={budget ? budget.toLocaleString("en-IN") : ""}
                onChange={(e) => setBudget(Math.min(1000000, Number(e.target.value.replace(/\D/g, "")) || 0))}
                className="w-full rounded-2xl bg-transparent px-2 py-3 text-base font-semibold text-stone-900 outline-none placeholder:font-normal placeholder:text-stone-400"
              />
            </span>
          </label>
        )}
      </div>
    </div>
  );
}

function ExtrasStep({ extras, setExtras }) {
  const toggle = (id) => setExtras((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  return (
    <div>
      <div className="ju-stagger grid grid-cols-2 gap-3 md:grid-cols-3">
        {EXTRAS.map((e) => {
          const Icon = e.icon;
          const on = extras.includes(e.id);
          return (
            <button
              key={e.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => toggle(e.id)}
              className={`relative flex flex-col rounded-3xl p-4 text-left transition-all duration-300 ${
                on
                  ? "bg-gradient-to-br from-saffron-400/15 via-white to-white ring-2 ring-saffron-500 shadow-lg shadow-saffron-500/15"
                  : "bg-white ring-1 ring-stone-200 hover:ring-saffron-400"
              }`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-2xl transition-colors ${on ? "bg-saffron-500 text-dusk-950" : "bg-dusk-900 text-saffron-400"}`}>
                <Icon size={20} />
              </span>
              <span className="mt-3 text-sm font-semibold leading-tight text-stone-900">{e.name}</span>
              <span className="mt-1 text-xs leading-snug text-stone-500">{e.text}</span>
              <span className="mt-auto pt-3 text-sm font-semibold text-stone-900">
                {e.price ? `+ ${inr(e.price)}` : <span className="text-xs font-medium text-stone-500">Priced on call</span>}
              </span>
              <span
                aria-hidden
                className={`absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-lg transition-all ${on ? "bg-saffron-500 text-dusk-950" : "ring-2 ring-stone-200"}`}
              >
                {on && <Check size={14} strokeWidth={3} className="ju-pop" />}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-center text-sm text-stone-500">
        {extras.length ? `${extras.length} add-on${extras.length > 1 ? "s" : ""} selected` : "Nothing selected. That's fine, you can add these later."}
      </p>
    </div>
  );
}

function Review({
  stay, safari, guests, nights, extras, budget, data, range, loading, error, onApply,
  onEdit, contact, setContact, touched, nameOk, phoneError, onSubmit, sending, sendError, waLink,
}) {
  const exNames = extras.map((id) => EXTRAS.find((e) => e.id === id)).filter(Boolean);
  const onCall = exNames.filter((e) => !e.price);
  const est = data?.estimate;
  const status = data?.budget?.status;
  const plan = data?.suggestion;
  const cheapest = data?.cheapest;
  const b = est?.breakdown;
  const nightsText = `${nights} night${nights > 1 ? "s" : ""}`;
  const span = (lo, hi) => (lo === hi ? inr(lo) : `${inr(lo)} – ${inr(hi)}`);

  const rows = [
    { label: "Stay", value: stay?.name, detail: est && `${est.rooms} room${est.rooms > 1 ? "s" : ""} · ${nightsText}`, amount: b && span(b.stay.min, b.stay.max), step: 0 },
    { label: "Safari", value: safari?.name, detail: est && `${est.jeeps} jeep${est.jeeps > 1 ? "s" : ""} · up to 7 per jeep`, amount: b && inr(b.safari), step: 1 },
    { label: "Guests", value: `${guestText(guests)} · ${nightsText}`, step: 2 },
    { label: "Add-ons", value: exNames.length ? exNames.map((e) => e.name).join(", ") : "None", amount: b?.extras ? inr(b.extras) : null, step: 3 },
  ];

  const badge = {
    within: { ok: true, text: `Fits your ${inr(budget)} budget` },
    partial: { ok: true, text: `Can fit your ${inr(budget)} budget with the right property` },
    over: { ok: false, text: `Starts above your ${inr(budget)} budget` },
  }[status];

  return (
    <div className="space-y-5">
      {/* Price */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-dusk-950 via-dusk-800 to-[#7a3448] p-5 sm:p-6 text-white">
        <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-saffron-500/25 blur-3xl" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-saffron-400">Estimated total</p>
        {error ? (
          <p className="relative mt-2 text-white/80">We couldn't calculate right now. Send your plan and we'll quote it for you.</p>
        ) : (
          <p className={`relative mt-1 font-display text-[2rem] leading-tight sm:text-5xl font-semibold transition-opacity ${loading && !range ? "opacity-40" : ""}`} aria-live="polite">
            {range ?? "…"}
          </p>
        )}
        <p className="relative mt-2 text-sm text-white/70">
          For {guestText(guests)}, {nightsText}{onCall.length ? `, plus ${onCall.map((e) => e.name.toLowerCase()).join(" & ")} priced on call` : ""}. The exact price depends on the property and your dates.
        </p>
        {badge && (
          <p
            className={`relative mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              badge.ok ? "bg-emerald-400/20 text-emerald-200" : "bg-saffron-400/20 text-saffron-400"
            }`}
          >
            {badge.ok ? <Check size={14} /> : <Wallet size={14} />} {badge.text}
          </p>
        )}
      </div>

      {plan && (
        <div className="ju-pop rounded-3xl bg-emerald-50 p-4 sm:p-5 ring-1 ring-emerald-200">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">A plan for your budget</p>
          <p className="mt-1 font-display text-2xl font-semibold text-emerald-950">{span(plan.min, plan.max)}</p>
          <ul className="mt-2 space-y-0.5 text-sm text-emerald-800">
            {plan.changes.map((c) => (
              <li key={c} className="flex gap-1.5"><Check size={15} className="mt-0.5 shrink-0" /> {c}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onApply(plan)}
            className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-base ju-btn text-white transition hover:bg-emerald-800 active:scale-[0.98]"
          >
            <Check size={16} /> <span>Use this <em>plan</em></span>
          </button>
        </div>
      )}

      {cheapest && (
        <div className="ju-pop rounded-3xl bg-saffron-400/10 p-4 sm:p-5 ring-1 ring-saffron-400/40">
          <p className="font-semibold text-stone-900">Working with a tight budget?</p>
          <p className="mt-1 text-sm text-stone-600">
            For {guestText(guests)} and {nightsText}, trips start at {inr(cheapest.min)}. Share your number below and we'll
            find the best way to do Jawai for you, like fewer nights or a different date.
          </p>
        </div>
      )}

      {/* Breakdown */}
      <ul className="divide-y divide-stone-100 rounded-3xl bg-white ring-1 ring-stone-200">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-stone-500">{r.label}</p>
              <p className="truncate font-medium text-stone-900">{r.value || "Not chosen"}</p>
              {r.detail && <p className="text-xs text-stone-500">{r.detail}</p>}
            </div>
            {r.amount ? <span className="shrink-0 text-right text-sm font-semibold text-stone-700">{r.amount}</span> : null}
            <button
              type="button"
              onClick={() => onEdit(r.step)}
              aria-label={`Change ${r.label.toLowerCase()}`}
              className="grid h-9 w-9 place-items-center rounded-full text-stone-500 transition hover:bg-sand-100 hover:text-saffron-700"
            >
              <Pencil size={15} />
            </button>
          </li>
        ))}
      </ul>

      {/* Contact */}
      <form id="trip-form" onSubmit={onSubmit} noValidate className="rounded-3xl bg-sand-100/70 p-4 sm:p-5">
        <p className="font-semibold text-stone-900">Get your final quote</p>
        <p className="mt-0.5 text-sm text-stone-500">A local expert will call or WhatsApp you to confirm dates and price.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field
            label="Your name"
            value={contact.name}
            onChange={(v) => setContact((c) => ({ ...c, name: v }))}
            autoComplete="name"
            error={touched && !nameOk ? "Please enter your name" : null}
          />
          <div>
            <label htmlFor="f-mobile-number" className="mb-1 block text-xs font-semibold text-stone-600">Mobile number</label>
            <PhoneField
              id="f-mobile-number"
              phone={contact.phone}
              onChange={(phone) => setContact((c) => ({ ...c, phone }))}
              invalid={Boolean(touched && phoneError)}
              describedBy={touched && phoneError ? "f-mobile-number-err" : undefined}
              wrapClass={`overflow-hidden rounded-2xl bg-white ring-1 transition focus-within:ring-2 ${touched && phoneError ? "ring-red-400 focus-within:ring-red-500" : "ring-stone-200 focus-within:ring-saffron-500"}`}
              codeClass="border-r border-stone-200 pl-4 pr-3 text-base text-stone-700 focus-within:bg-saffron-50"
              inputClass="w-full min-w-0 bg-transparent px-3 py-3 text-base text-stone-900 outline-none placeholder:text-stone-400"
            />
            {touched && phoneError && <span id="f-mobile-number-err" className="mt-1 block text-xs font-medium text-red-600">{phoneError}</span>}
          </div>
          <div className="sm:col-span-2">
            <Field
              label="Email (optional)"
              type="email"
              value={contact.email}
              onChange={(v) => setContact((c) => ({ ...c, email: v }))}
              autoComplete="email"
            />
          </div>
        </div>
        {sendError && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{sendError}</p>}
        {/* Without a backend the main "Send" button already goes to WhatsApp */}
        <div className={`mt-4 flex flex-col gap-2 sm:hidden ${HAS_BACKEND ? "" : "!hidden"}`}>
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#15803d] py-3 ju-btn text-white">
            <MessageCircle size={18} /> <span>Or send on <em>WhatsApp</em></span>
          </a>
        </div>
        <div className={`mt-4 hidden items-center gap-3 sm:flex ${HAS_BACKEND ? "" : "!hidden"}`}>
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3 ju-btn text-white transition hover:brightness-105">
            <MessageCircle size={18} /> <span>Send on <em>WhatsApp</em> instead</span>
          </a>
        </div>
      </form>

      <p className="flex items-start gap-2 text-xs text-stone-500">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-saffron-700" />
        This is an estimate, not a booking. No payment is taken here. Final price depends on dates and availability.
      </p>
    </div>
  );
}

function Field({ label, value, onChange, error, type = "text", ...rest }) {
  const id = `f-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-xs font-semibold text-stone-600">{label}</span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`w-full rounded-2xl bg-white px-4 py-3 text-base text-stone-900 outline-none ring-1 transition placeholder:text-stone-400 focus:ring-2 ${
          error ? "ring-red-400 focus:ring-red-500" : "ring-stone-200 focus:ring-saffron-500"
        }`}
        {...rest}
      />
      {error && <span id={`${id}-err`} className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

function TripCard({ stay, safari, guests, nights, extras, budget, range, loading, onEdit, maxStep, showPrice }) {
  const ex = extras.map((id) => EXTRAS.find((e) => e.id === id)?.name).filter(Boolean);
  const items = [
    { icon: BedDouble, label: "Stay", value: stay?.name, step: 0 },
    { icon: Compass, label: "Safari", value: safari?.name, step: 1 },
    { icon: Users, label: "Guests", value: `${guestText(guests)} · ${nights} night${nights > 1 ? "s" : ""}`, step: 2 },
    { icon: Gift, label: "Add-ons", value: ex.length ? ex.join(", ") : "None yet", step: 3 },
    budget ? { icon: Wallet, label: "Budget", value: `Up to ${inr(budget)}`, step: 2 } : null,
  ].filter(Boolean);
  return (
    <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_-25px_rgba(26,18,38,0.35)] ring-1 ring-stone-200/70">
      <div className="relative bg-gradient-to-br from-dusk-950 via-dusk-800 to-[#7a3448] p-6 text-white">
        <div aria-hidden className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-saffron-500/25 blur-3xl" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-saffron-400">Your trip</p>
        <p className={`relative mt-1 font-display text-4xl font-semibold transition-opacity ${loading ? "opacity-60" : ""}`} aria-live="polite">
          {showPrice && range ? <span className="text-[1.7rem] leading-tight">{range}</span> : <span className="text-2xl">{stay ? "Your plan so far" : "Pick a stay"}</span>}
        </p>
        <p className="relative mt-1 text-xs text-white/60">{showPrice ? "Estimate · no payment now" : "Your estimate appears at the last step"}</p>
      </div>
      <ul className="divide-y divide-stone-100 px-5">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <li key={it.label}>
              <button type="button" onClick={() => onEdit(it.step)} disabled={it.step > maxStep} className="group flex w-full items-center gap-3 py-3 text-left disabled:cursor-default">
                <Icon size={17} className="shrink-0 text-saffron-700" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] text-stone-500">{it.label}</span>
                  <span className={`block truncate text-sm ${it.value ? "font-medium text-stone-900" : "text-stone-500"}`}>{it.value || "Not chosen"}</span>
                </span>
                <Pencil size={14} className="text-stone-300 transition group-hover:text-saffron-700" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2 border-t border-stone-100 p-4">
        <a href={PHONE_TEL} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-100 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-200">
          <Phone size={15} /> Call us
        </a>
        <a href={wa("Hi! I'm planning a Jawai trip and have a question.")} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803d] py-2.5 text-base ju-btn text-white">
          <MessageCircle size={15} /> WhatsApp
        </a>
      </div>
    </div>
  );
}

function Success({ name, lines, via, onRestart }) {
  const sent = via === true;
  return (
    <div className="ju-pop mx-auto max-w-xl overflow-hidden rounded-[28px] bg-white p-6 text-center shadow-[0_20px_60px_-25px_rgba(26,18,38,0.35)] ring-1 ring-stone-200/70 sm:p-10">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-saffron-500 text-dusk-950 shadow-lg shadow-saffron-500/40">
        <Check size={32} strokeWidth={3} />
      </span>
      <h2 className="mt-5 font-display text-3xl font-semibold text-stone-900">
        {sent ? `Thank you${name ? `, ${name.split(" ")[0]}` : ""}!` : via === "failed" ? "Please send it on WhatsApp" : "One last step"}
      </h2>
      <p className="mt-2 text-stone-600">
        {sent
          ? "We've got your plan. A local expert will call or WhatsApp you to confirm your dates and final price."
          : via === "failed"
            ? "Our form isn't responding right now, so we haven't received your plan. It is ready in a WhatsApp message: just press send."
            : "Your plan is ready in WhatsApp. Press send there, and a local expert will confirm your dates and final price."}
      </p>
      <p className="mt-1 text-sm text-stone-500">No payment taken · no obligation</p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <a href={wa(lines)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3 ju-btn text-white">
          <MessageCircle size={18} /> {sent ? <span>Chat on <em>WhatsApp</em> now</span> : <span>{via === "failed" ? "Send on" : "Open"} <em>WhatsApp</em></span>}
        </a>
        <a href={PHONE_TEL} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-100 px-5 py-3 font-semibold text-stone-700">
          <Phone size={18} /> {PHONE_DISPLAY}
        </a>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm">
        <button type="button" onClick={onRestart} className="inline-flex items-center gap-1.5 font-semibold text-saffron-700 hover:underline">
          <RotateCcw size={15} /> Plan another trip
        </button>
        <Link to="/safaris" className="font-semibold text-stone-500 hover:text-stone-900">Browse safaris</Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   Below the calculator: how it works, the prices it uses, and an FAQ.
   Room rates match backend/price-calculator/data/stays.json.
------------------------------------------------------------------ */
const CALC_STAYS = [
  ["Eco Heritage Stay", "₹4,500–₹5,500"],
  ["Heritage Stay", "₹7,500–₹9,500"],
  ["Luxury Safari Lodge", "₹10,000–₹14,000"],
];

const CALC_FAQS = [
  {
    q: "How accurate is the Jawai price calculator?",
    a: "It uses the same room, safari and add-on prices our team quotes, so the range it shows is a real estimate. The final price depends on the stay and dates you pick, and we confirm it with you before you pay anything.",
  },
  {
    q: "Is the safari price per person?",
    a: "No, per jeep. One open jeep seats up to 7 people, adults and children alike. The calculator adds a second jeep automatically for groups of 8 or more.",
  },
  {
    q: "How does the calculator count rooms?",
    a: "One room for every two adults. Children are counted as sharing a room with their parents.",
  },
  {
    q: "Do I have to pay when I send my plan?",
    a: "No. Sending your plan is free. We call or WhatsApp you to confirm the details, and you pay a small confirmation amount only once you are happy with it.",
  },
  {
    q: "What does a 2-night Jawai trip cost for a couple?",
    a: "In a heritage stay with one safari, about ₹19,000–₹23,000 in total. Add a second safari for ₹3,600–₹5,600 per jeep. A simpler eco stay brings the total down to about ₹13,000–₹15,000.",
  },
  {
    q: "Can I change my plan after sending it?",
    a: "Yes. Your plan is a request, not a booking. Tell us on call or WhatsApp what you want to change and we will update the quote.",
  },
];

function CalculatorGuide() {
  return (
    <section className="mx-auto mt-16 max-w-3xl px-5 leading-relaxed text-stone-700" aria-labelledby="calc-guide">
      <h2 id="calc-guide" className="font-display text-3xl font-semibold tracking-tight text-stone-900">
        How the Jawai trip price calculator works
      </h2>
      <p className="mt-3">
        The calculator adds up the three parts of a Jawai trip: your stay, your safari and any add-ons. It uses the same
        prices our team quotes for the 2026–27 season, so the range you see is what the trip really costs.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li><strong>Stay:</strong> priced per room per night, with one room for every two adults.</li>
        <li><strong>Safari:</strong> priced per jeep, with up to 7 people in each jeep.</li>
        <li><strong>Add-ons:</strong> a flat price per booking. Some, like the bonfire evening, are quoted by our team.</li>
      </ul>

      <h2 className="mt-10 font-display text-2xl font-semibold text-stone-900">Prices the calculator uses</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
          <h3 className="font-semibold text-stone-900">Stays, per room per night</h3>
          <dl className="mt-2 space-y-1 text-sm">
            {CALC_STAYS.map(([n, p]) => (
              <div key={n} className="flex justify-between gap-3"><dt>{n}</dt><dd className="font-semibold text-stone-900">{p}</dd></div>
            ))}
          </dl>
        </div>
        <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
          <h3 className="font-semibold text-stone-900">Safaris, per jeep</h3>
          <dl className="mt-2 space-y-1 text-sm">
            {SAFARIS.map((x) => (
              <div key={x.id} className="flex justify-between gap-3"><dt>{x.name}</dt><dd className="font-semibold text-stone-900">{inr(x.price)}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-stone-500">Within the 2026–27 ranges of ₹3,600–₹5,600 (shared) and ₹5,000–₹7,000 (private).</p>
        </div>
      </div>
      <p className="mt-4 text-sm">
        Add-ons: {EXTRAS.filter((e) => e.price).map((e) => `${e.name.toLowerCase()} ${inr(e.price)}`).join(", ")}. Others are quoted on request.
      </p>

      <h2 className="mt-10 font-display text-2xl font-semibold text-stone-900">Example: a couple for 2 nights</h2>
      <p className="mt-3">
        Two adults, 2 nights in a heritage stay and one evening safari: the room costs ₹15,000–₹19,000 (one room × 2 nights),
        the safari {inr(SAFARIS[1].price)} for the jeep, so the trip comes to about ₹19,000–₹23,000. Most couples add a morning safari
        too, for a second chance to see a leopard.
      </p>

      <h2 className="mt-10 mb-4 font-display text-2xl font-semibold text-stone-900">Questions about the calculator</h2>
      <div className="space-y-3">
        {CALC_FAQS.map((f, i) => (
          <AccordionItem key={f.q} id={`calc-faq-${i}`} question={f.q}>{f.a}</AccordionItem>
        ))}
      </div>

      <p className="mt-8 text-sm">
        More detail: <Link to="/jawai-guide/jawai-safari-price-2026-27" className="font-semibold text-saffron-700 underline">Jawai safari price 2026–27</Link>
        {" · "}<Link to="/hotels" className="font-semibold text-saffron-700 underline">Hotels in Jawai</Link>
        {" · "}<Link to="/jawai-guide/jawai-safari-price-calculator" className="font-semibold text-saffron-700 underline">How to use the calculator</Link>
      </p>
    </section>
  );
}
