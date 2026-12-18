import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowRight, BookOpen, Calculator } from "lucide-react";
import { GUIDES, CATS } from "@/data/guides";

/* The guides after `index` in the list, wrapping round to the start. Each
   page starts from its own position, so every guide gets linked from several
   others instead of everyone linking to the same first few. */
function after(list, index, count) {
  const out = [];
  for (let i = 1; i <= list.length && out.length < count; i++) out.push(list[(index + i) % list.length]);
  return out;
}

export function RelatedGuides({ path }) {
  const current = GUIDES.find((g) => g.link === path);
  const sameTopic = current ? GUIDES.filter((g) => g.cat === current.cat) : [];
  const otherTopics = current ? GUIDES.filter((g) => g.cat !== current.cat) : GUIDES;
  const picks = [
    ...(current ? after(sameTopic, sameTopic.indexOf(current), 4) : []),
    ...after(otherTopics, current ? GUIDES.indexOf(current) % otherTopics.length : 0, current ? 2 : 6),
  ];
  const topic = current && CATS.find((c) => c.value === current.cat)?.label;

  return (
    <aside aria-labelledby="keep-reading" className="mx-auto max-w-5xl px-4 pb-14 pt-4">
      <div className="rounded-3xl bg-white p-5 ring-1 ring-stone-200/70 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-saffron-700">
          {topic ? `More on ${topic.toLowerCase()}` : "Jawai Guide"}
        </p>
        <h2 id="keep-reading" className="mt-1 font-display text-2xl font-semibold text-stone-900">
          Keep reading
        </h2>
        <ul className="mt-4 grid gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-3">
          {picks.map((g) => (
            <li key={g.link}>
              <Link
                to={g.link}
                className="group flex h-full items-start gap-3 rounded-2xl bg-sand-50 px-4 py-3 sm:p-4 ring-1 ring-stone-200/60 transition hover:ring-saffron-400"
              >
                <g.icon size={18} className="mt-0.5 shrink-0 text-saffron-700" aria-hidden="true" />
                <span>
                  <span className="block font-semibold leading-snug text-stone-900 group-hover:text-saffron-700">{g.title}</span>
                  <span className="mt-1 hidden text-sm leading-snug text-stone-600 sm:block"><span className="line-clamp-2">{g.description}</span></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/jawai-guide"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sand-100 px-5 py-3 text-base ju-btn text-stone-800 hover:bg-sand-200"
          >
            <BookOpen size={16} aria-hidden="true" /> <span>All {GUIDES.length} <em>Jawai guides</em></span>
          </Link>
          <Link
            to="/price-calculator"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-saffron-600 px-5 py-3 text-base ju-btn text-white hover:bg-saffron-700"
          >
            <Calculator size={16} aria-hidden="true" /> <span>Estimate your <em>trip cost</em></span> <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </aside>
  );
}

/* Wraps every guide article route: the article, then the related links. */
export default function GuideLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <Outlet />
      <RelatedGuides path={pathname.replace(/\/$/, "")} />
    </>
  );
}
