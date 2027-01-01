// Links to the season pages (data/seasonStories.js).
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SEASON_STORIES } from "../data/seasonStories";
import { isHindiPath } from "../lib/languages";

// Box of cards for the end of a page; leaves out the page it is on.
export default function SeasonStories({ lang = "en", className = "mt-12" }) {
  const { pathname } = useLocation();
  const here = pathname.replace(/\/+$/, "");
  const hi = lang === "hi";
  return (
    <section lang={hi ? "hi" : undefined} className={`${className} rounded-2xl bg-white p-5 ring-1 ring-stone-200/70`}>
      <h2 className="font-display text-xl font-semibold text-stone-900">{hi ? "इस सीज़न की और बातें" : "More from this season"}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {SEASON_STORIES.filter((s) => s[lang] !== here).map((s) => (
          <li key={s.en}>
            <Link to={s[lang]} className="group flex h-full items-start gap-2 rounded-xl bg-sand-50 px-4 py-3 ring-1 ring-stone-200/60 hover:ring-saffron-400">
              <span className="flex-1">
                <span className="block font-semibold text-stone-900">{hi ? s.titleHi : s.label}</span>
                <span className="text-sm text-stone-600">{hi ? s.blurbHi : s.blurb}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="mt-1 text-stone-300 group-hover:text-saffron-700" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// One line in the footer of every page (Hindi pages link to the Hindi versions).
export function SeasonFooterLinks() {
  const { pathname } = useLocation();
  const hi = isHindiPath(pathname);
  return (
    <nav
      lang={hi ? "hi" : undefined}
      aria-label={hi ? "इस सीज़न" : "This season in Jawai"}
      className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-gray-800 px-6 pt-4 text-sm"
    >
      <span className="font-semibold text-white">{hi ? "इस सीज़न:" : "This season:"}</span>
      {SEASON_STORIES.map((s) => (
        <Link key={s.en} to={hi ? s.hi : s.en} className="py-1 text-gray-300 transition-colors hover:text-saffron-400">{hi ? s.labelHi : s.label}</Link>
      ))}
    </nav>
  );
}
