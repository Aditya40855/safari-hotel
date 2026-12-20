// Layout for answer-first guide pages (and the About page). Built so people,
// Google and AI assistants can all read it easily:
//   - visible breadcrumbs + BreadcrumbList schema
//   - a short direct answer and key facts at the top (what answer boxes and
//     AI tools quote)
//   - question-style h2 sections, an FAQ with FAQPage schema
//   - Article schema tied to the business (author / publisher) with dates
import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { CalendarDays } from "lucide-react";

import "../lib/fonts.js";
const SITE = "https://www.jawaiunfiltered.com";
const BUSINESS = { "@id": `${SITE}/#business` };

export default function GuidePage({
  path,
  title, // <title>, 60 characters or fewer
  description, // meta description, 160 characters or fewer
  h1,
  intro,
  crumbs, // [{ label, to }] after Home; the last one is this page
  answer, // the direct answer, 2-3 sentences
  facts = [], // [[label, value]]
  sections = [], // [{ id, h2, body: JSX }]
  faqs = [], // [{ q, a }] plain text answers
  updated, // "December 2026"
  updatedIso, // "2026-12-11"
  published = updatedIso,
  type = "Article",
  image = `${SITE}/default-share-image.jpg`,
  children, // anything after the FAQ (links, CTA)
}) {
  const url = `${SITE}${path}`;
  const allCrumbs = [{ label: "Home", to: "/" }, ...crumbs];
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": type,
      headline: h1,
      description,
      url,
      mainEntityOfPage: url,
      image,
      inLanguage: "en-IN",
      datePublished: published,
      dateModified: updatedIso,
      author: BUSINESS,
      publisher: BUSINESS,
      about: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: allCrumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.label,
        item: `${SITE}${c.to || path}`,
      })),
    },
  ];
  if (faqs.length) {
    schema.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 leading-relaxed text-stone-800 sm:py-10">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        <meta name="twitter:card" content="summary_large_image" />
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>
        ))}
      </Helmet>

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-stone-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          {allCrumbs.map((c, i) => (
            <li key={c.label} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>›</span>}
              {c.to ? (
                <Link to={c.to} className="hover:text-saffron-700 hover:underline">{c.label}</Link>
              ) : (
                <span aria-current="page" className="text-stone-700">{c.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">{h1}</h1>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-stone-500">
          <CalendarDays size={15} aria-hidden="true" /> Last updated: {updated} · Jawai Unfiltered local team
        </p>
        {intro && <p className="ju-lead mt-4 text-xl text-stone-600">{intro}</p>}
      </header>

      {answer && (
        <section aria-label="Quick answer" className="mb-8 rounded-2xl border-l-4 border-saffron-500 bg-saffron-50/60 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-saffron-700">Quick answer</p>
          <p className="mt-2 text-stone-800">{answer}</p>
        </section>
      )}

      {facts.length > 0 && (
        <section aria-label="Key facts" className="mb-10 rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
          <h2 className="mb-3 text-lg font-semibold text-stone-900">Key facts</h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-bold uppercase tracking-wide text-stone-500">{k}</dt>
                <dd className="text-stone-800">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {sections.length > 2 && (
        <nav aria-label="On this page" className="mb-10 text-sm">
          <p className="mb-2 font-semibold text-stone-900">On this page</p>
          <ol className="list-decimal space-y-1 pl-5 text-saffron-700">
            {sections.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="hover:underline">{s.h2}</a></li>
            ))}
          </ol>
        </nav>
      )}

      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="mb-3 font-display text-2xl font-semibold text-stone-900">{s.h2}</h2>
            <div className="space-y-3 [&_a]:font-medium [&_a]:text-saffron-700 [&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ul]:list-disc [&_ul]:space-y-1">
              {s.body}
            </div>
          </section>
        ))}
      </div>

      {faqs.length > 0 && (
        <section id="faq" className="mt-12 scroll-mt-24">
          <h2 className="mb-4 font-display text-2xl font-semibold text-stone-900">Frequently asked questions</h2>
          <div className="space-y-5">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold text-stone-900">{f.q}</h3>
                <p className="mt-1 text-stone-700">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {children}
    </article>
  );
}

// The four safaris, linked from every new page (money pages get the links).
export function SafariLinks() {
  const items = [
    ["/safaris/morning-leopard-safari", "Morning Leopard Safari", "starts 5:30–6:00 AM, 2–3 hours"],
    ["/safaris/evening-leopard-safari", "Evening Leopard Safari", "starts 3:30–4:00 PM, into sunset, 2–3 hours"],
    ["/safaris/special-private-safari", "Special Private Safari", "your own jeep and pace, about 5 hours"],
    ["/safaris/bird-watching-safari", "Bird Watching Safari", "2–3 hours with a local guide"],
  ];
  return (
    <section className="mt-12 rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
      <h2 className="font-display text-xl font-semibold text-stone-900">Book a Jawai safari</h2>
      <p className="mt-1 text-sm text-stone-600">
        Prices are per jeep (up to 7 people): about ₹3,600–₹5,600 for morning and evening safaris and ₹5,000–₹7,000 for the private safari.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map(([to, name, note]) => (
          <li key={to}>
            <Link to={to} className="block rounded-xl bg-sand-50 px-4 py-3 ring-1 ring-stone-200/60 hover:ring-saffron-400">
              <span className="block font-semibold text-stone-900">{name}</span>
              <span className="text-sm text-stone-600">{note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
