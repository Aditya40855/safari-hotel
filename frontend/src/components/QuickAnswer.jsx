import React from "react";
import { QUICK_ANSWERS } from "../data/quickAnswers";

/** The short answer near the top of a guide (same look as in GuidePage). */
export default function QuickAnswer({ path }) {
  const answer = QUICK_ANSWERS[path];
  if (!answer) return null;
  return (
    <section aria-label="Quick answer" className="my-6 rounded-2xl border-l-4 border-saffron-500 bg-saffron-50/60 p-5 text-left">
      <p className="text-xs font-bold uppercase tracking-widest text-saffron-700">Quick answer</p>
      <p className="mt-2 text-base font-normal leading-relaxed text-stone-800">{answer}</p>
    </section>
  );
}
