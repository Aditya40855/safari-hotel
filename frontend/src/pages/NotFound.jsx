import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";

export default function NotFound({ title = "We couldn't find that page", text = "The link may be old or mistyped. These pages may help:" }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <Helmet>
        <title>Page not found | Jawai Unfiltered</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <h1 className="font-display text-3xl font-semibold text-stone-900">{title}</h1>
      <p className="mt-3 text-stone-600">{text}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-3">
        {[["/", "Home"], ["/safaris", "Safaris"], ["/jawai-guide", "Jawai guide"], ["/contact", "Contact us"]].map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="inline-flex rounded-full bg-sand-100 px-5 py-2.5 font-semibold text-stone-800 hover:bg-saffron-600 hover:text-white">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
