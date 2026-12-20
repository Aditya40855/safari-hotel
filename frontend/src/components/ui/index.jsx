import React, { useState } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/fraunces";
// Fraunces' real italic: the flowing accent words in headings and buttons.
import "@fontsource-variable/fraunces/wght-italic.css";
import { ArrowUpRight, ChevronDown, Clock, MapPin, MessageCircle, Phone, Calculator, BedDouble } from "lucide-react";
import SafeImage from "@/components/SafeImage";
import Price from "@/components/Price";
import JawaiScene from "@/components/home/JawaiScene";
import { wa, PHONE_TEL } from "@/lib/contact";

export const PLACEHOLDER = "/images/jawai-placeholder.svg";

const STARS = [
  [6, 14], [15, 32], [24, 9], [33, 24], [45, 7], [54, 28], [63, 15], [72, 6], [80, 26], [88, 12], [95, 30], [40, 40], [68, 38],
];

/* ---------------------------------------------------------------
   PageHero — dusk header used at the top of every main page
---------------------------------------------------------------- */
export function PageHero({ eyebrow, eyebrowIcon: EyebrowIcon, title, accent, sub, children, scene = true, festive = false, crumbs }) {
  return (
    <section data-ju-dark className="relative isolate overflow-hidden bg-gradient-to-b from-dusk-950 via-dusk-800 to-[#7a3448] text-white">
      <div aria-hidden className="absolute inset-x-0 top-0 h-2/3">
        {STARS.map(([x, y], i) => (
          <span
            key={i}
            className="ju-star absolute h-[2px] w-[2px] rounded-full bg-white"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.7}s` }}
          />
        ))}
      </div>

      <div className={`relative z-10 mx-auto max-w-5xl px-5 pt-7 sm:pt-10 md:pt-14 text-center ${scene ? "pb-[118px] sm:pb-[17%]" : "pb-10 sm:pb-14 md:pb-20"}`}>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="ju-rise mb-4 sm:mb-5 flex justify-center text-xs text-white/60">
            <ol className="flex flex-wrap items-center gap-1.5">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden>/</span>}
                  {c.to ? (
                    <Link to={c.to} className="hover:text-white">{c.label}</Link>
                  ) : (
                    <span className="text-white/90" aria-current="page">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && (
          <p className="ju-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.25em] text-saffron-400 backdrop-blur">
            {EyebrowIcon && <EyebrowIcon size={14} />} {eyebrow}
          </p>
        )}
        <h1 className="ju-lift mt-3 sm:mt-4 font-display text-[2.05rem] leading-[1.08] sm:text-5xl lg:text-6xl font-semibold tracking-tight" style={{ animationDelay: "0.1s" }}>
          {title} {accent && <em className="italic font-normal text-saffron-400">{accent}</em>}
        </h1>
        {sub && (
          <p className="ju-lead ju-rise mx-auto mt-3 sm:mt-4 max-w-2xl text-[17px] leading-relaxed sm:text-xl text-white/80" style={{ animationDelay: "0.2s" }}>
            {sub}
          </p>
        )}
        {children && (
          <div className="ju-rise mt-5 sm:mt-7" style={{ animationDelay: "0.3s" }}>
            {children}
          </div>
        )}
      </div>

      {scene && (
        <>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[210px] sm:h-[320px] lg:h-[380px] bg-gradient-to-b from-transparent via-[#c55a45]/50 to-[#f6aa5e]" />
          <JawaiScene
            festive={festive}
            viewBox="0 130 1600 340"
            className="absolute inset-x-0 bottom-0 h-[120px] sm:h-auto sm:aspect-[1600/340] w-full"
          />
        </>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------
   Section heading
---------------------------------------------------------------- */
export function SectionHeading({ eyebrow, title, sub, action, center = false }) {
  return (
    <div className={`mb-7 md:mb-9 flex flex-col gap-4 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div className="max-w-2xl">
        {eyebrow && <span className="text-xs font-bold uppercase tracking-[0.2em] text-saffron-700">{eyebrow}</span>}
        <h2 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">{title}</h2>
        {sub && <p className="ju-sub mt-2 text-lg text-stone-600 md:text-xl">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------
   Chips — horizontally scrollable on phones
---------------------------------------------------------------- */
export function Chips({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="ju-noscroll -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
              active
                ? "bg-dusk-900 text-white shadow-md"
                : "bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-saffron-400 hover:text-stone-900"
            }`}
          >
            {Icon && <Icon size={15} />} {o.label}
            {o.count != null && (
              <span className={`ml-0.5 rounded-full px-1.5 text-[11px] ${active ? "bg-white/20" : "bg-stone-100 text-stone-600"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------
   Listing card (safari / hotel)
---------------------------------------------------------------- */
export function parseImages(images) {
  if (Array.isArray(images)) return images;
  if (typeof images === "string") {
    try {
      const v = JSON.parse(images || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function ListingCard({ item, type, layout = "rail", priority = false, eager = priority }) {
  const images = parseImages(item.images);
  const meta =
    type === "safari"
      ? item.duration
        ? `${item.duration}${/^\d+$/.test(String(item.duration)) ? " hrs" : ""}`
        : "Jeep safari"
      : "Jawai, Rajasthan";
  const sizing = layout === "rail" ? "snap-start shrink-0 w-[74%] max-w-[300px] sm:w-[46%] sm:max-w-none md:w-auto" : "w-full";

  return (
    <Link
      to={`/${type}s/${item.slug || item.id}`}
      className={`group ${sizing} flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500`}
    >
      <div className="relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden bg-dusk-800">
        <SafeImage
          src={images[0]}
          alt={`${item.name || item.title} — ${type === "safari" ? "safari" : "stay"} in Jawai, Rajasthan`}
          fallback={PLACEHOLDER}
          className="h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-110"
          priority={priority}
          eager={eager}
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
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-lg sm:text-xl font-semibold leading-snug text-stone-900 line-clamp-2 group-hover:text-saffron-700 transition-colors">
          {item.name || item.title}
        </h3>
        <p className="mt-1 text-sm text-stone-500 line-clamp-2 flex-1">{item.description || "Tap to see details, photos and availability."}</p>
        <div className="mt-3 flex items-end justify-between border-t border-stone-100 pt-3 sm:mt-4 sm:pt-4">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-stone-500">
              From{type === "hotel" ? " / night" : ""}
            </span>
            <Price price={Number(item.price)} discount={item.discount_percent || 0} />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3.5 py-2 sm:px-4 sm:py-2.5 text-sm font-bold text-stone-800 group-hover:bg-saffron-600 group-hover:text-white transition-colors">
            {type === "safari" ? "Book" : "View"} <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function CardSkeleton({ layout = "rail" }) {
  const sizing = layout === "rail" ? "snap-start shrink-0 w-[74%] max-w-[300px] sm:w-[46%] sm:max-w-none md:w-auto" : "w-full";
  return <div className={`${sizing} h-[300px] sm:h-[380px] rounded-3xl bg-stone-200/70 animate-pulse`} />;
}

/* ---------------------------------------------------------------
   Stays: none listed on the site yet, but we still book them
---------------------------------------------------------------- */
export function StaysComingSoon({ className = "", headingLevel = "h3" }) {
  const Heading = headingLevel;
  return (
    <div className={`w-full rounded-3xl bg-white p-6 text-center ring-1 ring-stone-200/70 sm:p-10 ${className}`}>
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sand-100 text-saffron-700">
        <BedDouble size={26} aria-hidden="true" />
      </span>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-saffron-700">Coming soon</p>
      <Heading className="mt-1 font-display text-2xl font-semibold text-stone-900">Stays are coming soon — you can book now</Heading>
      <p className="mx-auto mt-2 max-w-md text-stone-600">
        We're adding Jawai's camps, heritage havelis and homestays here. Until then, tell us your dates and budget
        and we'll book the right stay for you.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <a
          href={wa("Hello Jawai Unfiltered, I want to book a stay in Jawai.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#15803d] px-6 py-3 ju-btn text-white"
        >
          <MessageCircle size={18} aria-hidden="true" /> <span>Book a stay on <em>WhatsApp</em></span>
        </a>
        <a href={PHONE_TEL} className="inline-flex items-center justify-center gap-2 rounded-full bg-sand-100 px-6 py-3 ju-btn text-stone-800">
          <Phone size={18} aria-hidden="true" /> Call us
        </a>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   Empty state
---------------------------------------------------------------- */
export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="ju-pop rounded-3xl border border-dashed border-sand-200 bg-white px-6 py-14 text-center">
      {Icon && (
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sand-100 text-saffron-700">
          <Icon size={28} />
        </span>
      )}
      <h2 className="mt-5 font-display text-2xl font-semibold text-stone-900">{title}</h2>
      {text && <p className="mx-auto mt-2 max-w-md text-stone-500">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------
   Accordion item (FAQ)
---------------------------------------------------------------- */
export function AccordionItem({ id, question, children, defaultOpen = false, open: controlled, onToggle }) {
  const [inner, setInner] = useState(defaultOpen);
  const open = controlled ?? inner;
  const toggle = onToggle ?? (() => setInner((v) => !v));
  return (
    <div className={`rounded-2xl bg-white ring-1 transition-all ${open ? "ring-saffron-400/60 shadow-lg" : "ring-stone-200/70 hover:ring-stone-300"}`}>
      <h3>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={toggle}
          className="flex w-full items-start justify-between gap-4 px-5 py-4 md:py-5 text-left"
        >
          <span className="font-semibold text-stone-900 md:text-lg">{question}</span>
          <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all ${open ? "rotate-180 bg-saffron-600 text-white" : "bg-sand-100 text-stone-600"}`}>
            <ChevronDown size={16} />
          </span>
        </button>
      </h3>
      <div
        id={`${id}-a`}
        role="region"
        aria-labelledby={`${id}-q`}
        className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 text-stone-600 leading-relaxed">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   Closing call-to-action band
---------------------------------------------------------------- */
export function CTABand({ title = "Ready for the hills?", text = "Tell us your dates and we'll suggest the right safari slots and stays for your group.", message }) {
  return (
    <section className="ju-reveal mx-auto mt-16 md:mt-24 max-w-7xl px-4 md:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-dusk-900 via-dusk-800 to-[#7a3448] px-6 py-12 md:px-14 md:py-14 text-white">
        <div aria-hidden className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-saffron-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight">{title}</h2>
            <p className="mt-3 text-white/70">{text}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={wa(message)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-6 py-4 ju-btn text-white hover:brightness-105 active:scale-[0.98] transition"
            >
              <MessageCircle size={18} /> <span><em>WhatsApp</em> us</span>
            </a>
            <Link
              to="/price-calculator"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-saffron-500 px-6 py-4 ju-btn text-dusk-950 hover:bg-saffron-400 active:scale-[0.98] transition"
            >
              <Calculator size={18} /> <span>Plan my <em>trip</em></span>
            </Link>
            <a
              href={PHONE_TEL}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-4 ju-btn hover:bg-white/20 transition"
            >
              <Phone size={18} /> Call
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
