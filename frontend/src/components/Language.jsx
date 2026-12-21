// Language links for pages that exist in English and Hindi (lib/languages.js).
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Languages, ArrowRight } from "lucide-react";
import { HINDI_GUIDES, isHindiPath, languagePair } from "../lib/languages";

const SITE = "https://www.jawaiunfiltered.com";

// In App, once: <html lang> and the hreflang links that tell Google which
// page to show English and Hindi searchers.
export function LanguageAlternates() {
  const { pathname } = useLocation();
  const pair = languagePair(pathname);
  const links = pair
    ? [
        <link key="en" rel="alternate" hrefLang="en" href={`${SITE}${pair.en}`} />,
        <link key="hi" rel="alternate" hrefLang="hi" href={`${SITE}${pair.hi}`} />,
        <link key="x" rel="alternate" hrefLang="x-default" href={`${SITE}${pair.en}`} />,
      ]
    : [];
  return <Helmet htmlAttributes={{ lang: isHindiPath(pathname) ? "hi" : "en" }}>{links}</Helmet>;
}

// "हिंदी में पढ़ें" on the English page, "Read in English" on the Hindi one.
export function LangSwitch({ className = "" }) {
  const { pathname } = useLocation();
  const pair = languagePair(pathname);
  if (!pair) return null;
  const toHindi = pair.current === "en";
  return (
    <Link
      to={toHindi ? pair.hi : pair.en}
      hrefLang={toHindi ? "hi" : "en"}
      lang={toHindi ? "hi" : "en"}
      className={`inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-semibold text-saffron-700 no-underline ring-1 ring-saffron-400/50 transition hover:bg-saffron-50 ${className}`}
    >
      <Languages size={14} aria-hidden="true" />
      {toHindi ? "हिंदी में पढ़ें" : "Read in English"}
    </Link>
  );
}

// The Hindi guides, for the end of each Hindi page and the guide hub.
export function HindiGuideLinks({ exclude, heading = "हिंदी में और गाइड", id }) {
  const items = HINDI_GUIDES.filter((g) => g.hi !== exclude);
  return (
    <section id={id} lang="hi" className="mt-12 scroll-mt-24 rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
      <h2 className="font-display text-xl font-semibold text-stone-900">{heading}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((g) => (
          <li key={g.hi}>
            <Link to={g.hi} className="group flex h-full items-start gap-2 rounded-xl bg-sand-50 px-4 py-3 ring-1 ring-stone-200/60 hover:ring-saffron-400">
              <span className="flex-1">
                <span className="block font-semibold text-stone-900">{g.title}</span>
                <span className="text-sm text-stone-600">{g.blurb}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="mt-1 text-stone-300 group-hover:text-saffron-700" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
