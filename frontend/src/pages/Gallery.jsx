// /gallery (photos) and /gallery/videos: our own photos and videos from
// Jawai, added by the team in Admin > Gallery. Both pages are pre-built with
// the list baked in (scripts/prerender.mjs), so they show instantly and
// Google sees every photo; the browser then fetches the latest list.
//
// Fast by design: the grid uses small 640 px photos (larger ones only on big
// screens), only the first screen loads straight away, 24 items at a time,
// and nothing from a video loads until someone presses play.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { INSTAGRAM_URL } from "../lib/contact";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Camera, Clapperboard, Play, Star } from "lucide-react";
import { getGallery } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import GalleryLightbox from "../components/GalleryLightbox";
import { SITE } from "../lib/sightings";
import {
  PAGE_SIZE, categoryCounts, fmtDuration, galleryAlt, isVideo, itemPath, photoSchema, videoSchema,
} from "../lib/gallery";

import "../lib/fonts.js";
const PAGES = {
  photo: {
    path: "/gallery",
    title: "Jawai Leopard & Safari Photo Gallery | Jawai Unfiltered",
    description: "Our own photos from Jawai, Rajasthan: leopards on the granite hills, wildlife, birds, landscapes, our safari jeeps and stays. Taken by the Jawai Unfiltered team.",
    h1: "Jawai photo gallery",
    intro: "Leopards on the granite hills, the birds of Jawai Dam, our jeeps and our stays: every photo here was taken by our team or our guests on our safaris.",
    crumb: "Photos",
  },
  video: {
    path: "/gallery/videos",
    title: "Jawai Leopard Safari Videos | Jawai Unfiltered",
    description: "Watch real videos from our Jawai leopard safaris in Rajasthan: leopards, wildlife and drives through the granite hills, filmed by the Jawai Unfiltered team.",
    h1: "Jawai safari videos",
    intro: "Short clips from our drives: leopards on the rocks, wildlife at the dam and what a safari in Jawai really feels like.",
    crumb: "Videos",
  },
};

function Tile({ it, index, onOpen, wide }) {
  const video = isVideo(it);
  const label = video ? `Play video: ${it.title}` : `Open photo: ${it.title}`;
  return (
    <li id={`g-${it.id}`} className={`group relative scroll-mt-24 ${wide ? "sm:col-span-2 sm:row-span-2" : ""}`}>
      <a
        href={itemPath(it)}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab: open its page
          e.preventDefault();
          onOpen(index);
        }}
        aria-label={label}
        className={`relative block overflow-hidden rounded-xl bg-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600 ${video ? "aspect-video" : wide ? "aspect-[4/3] sm:h-full sm:aspect-auto" : "aspect-[4/3]"}`}
      >
        <img
          src={resolveImageSrc(it.image)}
          srcSet={it.image_large ? `${resolveImageSrc(it.image)} 640w, ${resolveImageSrc(it.image_large)} 1600w` : undefined}
          sizes={wide ? "(min-width: 1024px) 50vw, (min-width: 640px) 66vw, 100vw" : video ? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"}
          alt={galleryAlt(it)}
          width={it.width || undefined}
          height={it.height || undefined}
          loading={index < 4 ? "eager" : "lazy"}
          fetchpriority={index < 2 ? "high" : undefined}
          decoding="async"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        {video && (
          <>
            <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" aria-hidden="true" />
            <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg transition group-hover:scale-110" aria-hidden="true">
              <Play size={24} className="ml-1" fill="currentColor" />
            </span>
            {fmtDuration(it.duration) && (
              <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white">{fmtDuration(it.duration)}</span>
            )}
          </>
        )}
        {it.featured && !video && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur" >
            <Star size={11} fill="currentColor" aria-hidden="true" /> Favourite
          </span>
        )}
      </a>
      {video ? (
        <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-stone-800">{it.title}</p>
      ) : null}
    </li>
  );
}

export default function Gallery({ kind = "photo" }) {
  const page = PAGES[kind];
  const pageUrl = `${SITE}${page.path}`;
  const [prebuilt] = useState(() => initialData("gallery"));
  const [prebuiltCounts] = useState(() => initialData("galleryCounts"));
  const [all, setAll] = useState(null); // every item, once fetched
  const [loading, setLoading] = useState(true); // until the fresh list arrives
  const [category, setCategory] = useState("all");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [open, setOpen] = useState(-1); // lightbox index

  useEffect(() => {
    getGallery()
      .then((rows) => Array.isArray(rows) && setAll(rows))
      .catch(() => {}) // keep the pre-built list
      .finally(() => setLoading(false));
  }, []);

  const items = useMemo(
    () => (all ? all.filter((it) => (it.kind || "photo") === kind) : (prebuilt || []).filter((it) => (it.kind || "photo") === kind)),
    [all, prebuilt, kind]
  );
  const counts = all
    ? [all.filter((x) => x.kind === "photo").length, all.filter((x) => x.kind === "video").length]
    : prebuiltCounts || [kind === "photo" ? items.length : 0, kind === "video" ? items.length : 0];
  const cats = useMemo(() => categoryCounts(items), [items]);
  const filtered = useMemo(() => (category === "all" ? items : items.filter((it) => it.category === category)), [items, category]);
  const visible = filtered.slice(0, shown);

  // While the viewer is open the address bar shows that photo's own page
  // (/gallery/photo/12-…), so a copied or shared link opens the photo, and
  // the phone's Back button closes the viewer instead of leaving the gallery.
  const openAt = useCallback((i) => {
    const it = filtered[i];
    if (!it) return;
    setOpen(i);
    const url = itemPath(it);
    if (window.history.state?.juLightbox) window.history.replaceState({ ...window.history.state, juLightbox: true }, "", url);
    else window.history.pushState({ ...(window.history.state || {}), juLightbox: true }, "", url);
  }, [filtered]);
  const close = useCallback(() => {
    if (window.history.state?.juLightbox) window.history.back();
    else setOpen(-1);
  }, []);
  useEffect(() => {
    const onPop = () => { if (!window.history.state?.juLightbox) setOpen(-1); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const pickCategory = (c) => { setCategory(c); setShown(PAGE_SIZE); };

  const first = items[0];
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": kind === "photo" ? "ImageGallery" : "CollectionPage",
      name: page.h1,
      description: page.description,
      url: pageUrl,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE}/#business` },
      about: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
      ...(items.length
        ? kind === "photo"
          ? { image: items.slice(0, 30).map((it) => photoSchema(it)) }
          : { hasPart: items.slice(0, 30).map((it) => videoSchema(it)) }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Gallery", item: `${SITE}/gallery` },
        ...(kind === "video" ? [{ "@type": "ListItem", position: 3, name: "Videos", item: pageUrl }] : []),
      ],
    },
  ];

  const tab = (k, Icon, label, n, to) => (
    <Link
      to={to}
      aria-current={kind === k ? "page" : undefined}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
        kind === k ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
      }`}
    >
      <Icon size={16} aria-hidden="true" /> {label}
      {n > 0 && <span className={`tabular-nums ${kind === k ? "text-white/70" : "text-stone-400"}`}>{n}</span>}
    </Link>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10 md:px-6">
      <Helmet>
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:url" content={pageUrl} />
        {first && <meta property="og:image" content={resolveImageSrc(first.image_large || first.image)} />}
        {schema.map((s, i) => <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>)}
      </Helmet>

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-stone-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-saffron-700 hover:underline">Home</Link></li>
          <li aria-hidden>›</li>
          {kind === "video" ? (
            <>
              <li><Link to="/gallery" className="hover:text-saffron-700 hover:underline">Gallery</Link></li>
              <li aria-hidden>›</li>
              <li aria-current="page" className="text-stone-700">Videos</li>
            </>
          ) : (
            <li aria-current="page" className="text-stone-700">Gallery</li>
          )}
        </ol>
      </nav>

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">{page.h1}</h1>
        <p className="ju-lead mt-3 text-xl text-stone-600">{page.intro}</p>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="navigation" aria-label="Photos or videos">
        {tab("photo", Camera, "Photos", counts[0], "/gallery")}
        {tab("video", Clapperboard, "Videos", counts[1], "/gallery/videos")}
      </div>

      {cats.length > 1 && (
        <div className="ju-noscroll -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filter by subject">
          {[{ key: "all", label: "All", count: items.length }, ...cats].map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => pickCategory(c.key)}
              aria-pressed={category === c.key}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                category === c.key ? "bg-saffron-600 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {c.label} <span className={category === c.key ? "text-white/75" : "text-stone-400"}>{c.count}</span>
            </button>
          ))}
        </div>
      )}

      <section className="mt-6" aria-label={kind === "photo" ? "Photos" : "Videos"}>
        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200/70">
            <p className="text-stone-600">
              {loading ? "Loading…" : kind === "photo" ? "New photos are added here after our safaris. Check back soon." : "New videos are added here after our safaris. Check back soon."}
            </p>
            {!loading && kind === "video" && counts[0] > 0 && (
              <Link to="/gallery" className="mt-3 inline-block font-semibold text-saffron-700 underline">See our photos instead</Link>
            )}
          </div>
        ) : (
          <>
            <ul
              className={
                kind === "photo"
                  ? "grid grid-flow-dense grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
                  : "grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3"
              }
            >
              {visible.map((it, i) => (
                <Tile key={it.id} it={it} index={i} onOpen={openAt} wide={kind === "photo" && it.featured && category === "all"} />
              ))}
            </ul>
            {filtered.length > shown && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setShown((n) => n + PAGE_SIZE)}
                  className="rounded-full bg-white px-6 py-3 ju-btn text-stone-800 ring-1 ring-stone-300 transition hover:bg-stone-100"
                >
                  Show more ({filtered.length - shown} left)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="mt-14 rounded-3xl bg-stone-900 px-6 py-10 text-center text-white sm:px-10">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">See it for yourself</h2>
        <p className="mx-auto mt-2 max-w-xl text-white/75">
          Every photo and video here was taken on our own safaris in Jawai. Wild animals are never guaranteed, but our
          trackers know these hills.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/safaris" className="rounded-full bg-saffron-600 px-6 py-3 ju-btn text-white transition hover:bg-saffron-700">
            View <em>safaris</em>
          </Link>
          <Link to="/sightings" className="rounded-full bg-white/10 px-6 py-3 ju-btn text-white ring-1 ring-white/30 transition hover:bg-white/20">
            Recent <em>sightings</em>
          </Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-6 py-3 ju-btn text-white ring-1 ring-white/30 transition hover:bg-white/20">
            More on <em>Instagram</em>
          </a>
        </div>
      </section>

      {open >= 0 && filtered[open] && (
        <GalleryLightbox items={filtered} index={open} onIndex={openAt} onClose={close} />
      )}
    </div>
  );
}
