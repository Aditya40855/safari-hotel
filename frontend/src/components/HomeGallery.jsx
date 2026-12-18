// Home page: "From our gallery". The newest / favourite photos and videos,
// with buttons to the full Photos and Videos pages. Swipeable row on phones,
// grid on larger screens. Hidden until the gallery has something in it.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Clapperboard, Play, ArrowRight } from "lucide-react";
import { getGallery } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "./SafeImage";
import { galleryAlt, isVideo, itemPath } from "../lib/gallery";

const SHOW = 8;

export default function HomeGallery({ className = "" }) {
  const [items, setItems] = useState(() => initialData("gallery") || []);
  const [counts, setCounts] = useState(() => initialData("galleryCounts") || [0, 0]);

  useEffect(() => {
    getGallery()
      .then((rows) => {
        if (!Array.isArray(rows)) return;
        setItems(rows.slice(0, SHOW));
        setCounts([rows.filter((x) => x.kind === "photo").length, rows.filter((x) => x.kind === "video").length]);
      })
      .catch(() => {});
  }, []);

  if (!items.length) return null;
  const shown = items.slice(0, SHOW);

  return (
    <section aria-labelledby="home-gallery" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="home-gallery" className="font-display text-3xl font-semibold text-stone-900 md:text-4xl">From our gallery</h2>
          <p className="ju-sub mt-2 max-w-2xl text-lg text-stone-600 md:text-xl">Real photos and videos from our safaris in Jawai: no stock pictures.</p>
        </div>
        <Link to="/gallery" className="ju-btn hidden items-center gap-1.5 text-base text-saffron-700 hover:underline sm:inline-flex">
          Open the gallery <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <ul className="ju-noscroll -mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0">
        {shown.map((it, i) => (
          <li key={it.id} className={`w-[72%] shrink-0 snap-start sm:w-auto ${i >= 4 ? "sm:hidden lg:block" : ""}`}>
            <Link to={itemPath(it)} className="group relative block overflow-hidden rounded-2xl bg-stone-200">
              <img
                src={resolveImageSrc(it.image)}
                alt={galleryAlt(it)}
                width={it.width || undefined}
                height={it.height || undefined}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.04]"
              />
              {isVideo(it) && (
                <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow" aria-hidden="true">
                  <Play size={20} className="ml-0.5" fill="currentColor" />
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-8 text-sm font-semibold text-white">
                <span className="line-clamp-1">{it.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <Link to="/gallery" className="ju-btn inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-lg text-white transition hover:bg-stone-700">
          <Camera size={18} aria-hidden="true" /> Photos{counts[0] ? ` (${counts[0]})` : ""}
        </Link>
        <Link to="/gallery/videos" className="ju-btn inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-lg text-stone-800 ring-1 ring-stone-300 transition hover:bg-stone-100">
          <Clapperboard size={18} aria-hidden="true" /> Videos{counts[1] ? ` (${counts[1]})` : ""}
        </Link>
      </div>
    </section>
  );
}
