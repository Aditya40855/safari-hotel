// Shown for any address that is not a page, and for a safari or stay that
// does not exist. nginx also answers these with HTTP 404 (not "200 OK"), and
// the noindex tag keeps them out of Google either way.
import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const LINKS = [
  ["/safaris", "Leopard safaris", "Morning, evening and private jeep safaris"],
  ["/hotels", "Stays in Jawai", "Handpicked heritage and safari stays"],
  ["/jawai-guide/jawai-safari-price-2026-27", "Safari prices 2026-27", "Per-jeep prices, stays and sample budgets"],
  ["/jawai-guide", "Jawai travel guide", "Best time, routes, safety and more"],
];

export default function NotFound({ what = "page" }) {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16 text-center sm:py-24">
      <Helmet>
        <title>Page not found | Jawai Unfiltered</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <p className="text-5xl" aria-hidden="true">🐆</p>
      <h1 className="mt-4 font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
        This {what} has slipped back into the rocks
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-stone-600">
        We could not find what you were looking for. It may have moved, or the link may be mistyped.
        Here are the most visited pages:
      </p>
      <ul className="mt-8 grid gap-3 text-left sm:grid-cols-2">
        {LINKS.map(([to, title, sub]) => (
          <li key={to}>
            <Link to={to} className="block rounded-2xl bg-white p-4 ring-1 ring-stone-200 transition hover:ring-saffron-500">
              <span className="block font-semibold text-stone-900">{title}</span>
              <span className="block text-sm text-stone-600">{sub}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-stone-600">
        <Link to="/" className="font-semibold text-saffron-700 underline">Back to the home page</Link>
        {" "}or <Link to="/contact" className="font-semibold text-saffron-700 underline">ask us on WhatsApp</Link>.
      </p>
    </section>
  );
}
