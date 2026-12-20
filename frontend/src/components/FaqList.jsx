// A visible list of questions and answers. Pages that send FAQ structured data
// to Google must show the same questions on the page; this renders them.
import React from "react";

export default function FaqList({ faqs, title = "Frequently asked questions", id = "faq" }) {
  if (!faqs?.length) return null;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-12 scroll-mt-24">
      <h2 id={`${id}-title`} className="mb-4 font-display text-2xl font-semibold text-stone-900">{title}</h2>
      <div className="divide-y divide-stone-200 rounded-2xl bg-white ring-1 ring-stone-200/70">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-stone-900">
              <span>{f.q}</span>
              <span aria-hidden="true" className="text-xl leading-none text-saffron-700 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-stone-700">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
