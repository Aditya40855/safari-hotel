// /gallery (photos) and /gallery/videos: our own photos and videos from
// Jawai, added by the team in Admin > Gallery. Both pages are pre-built with
// the newest items baked in (scripts/prerender.mjs), so they show instantly;
// the browser then asks for the latest ones. Google finds the rest through the
// sitemap and each item's own page, which links to its neighbours.
//
// Fast by design, however many items there are: 12 at a time, both from the
// server and on the page; the grid uses small photos, never the large file; and
// nothing from a video loads until someone presses play.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { INSTAGRAM_URL } from "../lib/contact";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Camera, Clapperboard, Play, Star } from "lucide-react";
import { getGalleryPage } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import GalleryLightbox from "../components/GalleryLightbox";
import { SITE } from "../lib/sightings";
import {
  CATEGORY_LABEL, PAGE_SIZE, fmtDuration, galleryAlt, isVideo, itemPath, photoSchema, tileSrcSet, videoSchema,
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
  const label = video ? [`Play video: ${it.title}`, fmtDuration(it.duration)].filter(Boolean).join(", ") : `Open photo: ${it.title}`;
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
          srcSet={wide ? tileSrcSet(it) : undefined}
          sizes={wide ? "(min-width: 1024px) 600px, (min-width: 640px) 66vw, 50vw" : undefined}
          alt={galleryAlt(it)}
          width={it.width || undefined}
          height={it.height || undefined}
          loading={index < (video ? 2 : 4) ? "eager" : "lazy"}
          fetchpriority={index < (video ? 1 : 2) ? "high" : undefined}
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

// "key": going from Photos to Videos starts the page afresh.
export default function Gallery({ kind = "photo" }) {
  return <GalleryPage key={kind} kind={kind} />;
}

function GalleryPage({ kind }) {
  const page = PAGES[kind];
  const pageUrl = `${SITE}${page.path}`;
  const [counts, setCounts] = useState(() => initialData("galleryCounts") || [0, 0]); // [photos, videos]
  const total = counts[kind === "photo" ? 0 : 1];
  // items: what is loaded. next: where the next request starts. total: how many there are in this category.
  const [list, setList] = useState(() => {
    const items = (initialData("gallery") || []).filter((it) => it.kind === kind).slice(0, PAGE_SIZE);
    return { items, next: items.length, total };
  });
  const [cats, setCats] = useState(() => (list.items.length && initialData("galleryCategories")) || []);
  const [category, setCategory] = useState("all");
  const [state, setState] = useState("loading"); // loading | ready | more | failed
  const [openId, setOpenId] = useState(null); // item in the full-screen viewer
  const request = useRef(0); // only the newest answer counts

  const load = useCallback((cat, offset) => {
    const mine = ++request.current;
    setState(offset ? "more" : "loading");
    getGalleryPage({ kind, category: cat === "all" ? "" : cat, limit: PAGE_SIZE, offset })
      .then((got) => {
        if (mine !== request.current) return;
        if (got) {
          setList((l) => {
            const known = new Set(offset ? l.items.map((x) => x.id) : []);
            return {
              items: [...(offset ? l.items : []), ...got.items.filter((x) => !known.has(x.id))],
              next: offset + got.items.length,
              total: got.items.length ? got.total : Math.min(got.total, offset),
            };
          });
          setCounts(got.counts);
          setCats(got.categories);
        }
        setState("ready");
      })
      .catch(() => mine === request.current && setState("failed")); // what is on the page stays
  }, [kind]);

  useEffect(() => {
    load("all", 0);
    return () => { request.current += 1; };
  }, [load]);

  const { items } = list;
  const hasMore = list.next < list.total;
  const open = openId === null ? -1 : items.findIndex((x) => x.id === openId);

  const pickCategory = (c) => {
    setCategory(c);
    // Show what is already here at once; the rest follows.
    setList((l) => {
      const have = c === "all" ? l.items : l.items.filter((x) => x.category === c);
      return { items: have, next: have.length, total: have.length };
    });
    load(c, 0);
  };

  // While the viewer is open the address bar shows that photo's own page
  // (/gallery/photo/12-…), so a copied or shared link opens the photo, and
  // the phone's Back button closes the viewer instead of leaving the gallery.
  const openAt = useCallback((i) => {
    const it = items[i];
    if (!it) return;
    setOpenId(it.id);
    const url = itemPath(it);
    if (window.history.state?.juLightbox) window.history.replaceState({ ...window.history.state, juLightbox: true }, "", url);
    else window.history.pushState({ ...(window.history.state || {}), juLightbox: true }, "", url);
  }, [items]);
  const close = useCallback(() => {
    if (window.history.state?.juLightbox) window.history.back();
    else setOpenId(null);
  }, []);
  useEffect(() => {
    const onPop = () => { if (!window.history.state?.juLightbox) setOpenId(null); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // Near the end of what is loaded, the viewer needs the next ones.
  useEffect(() => {
    if (open >= 0 && open >= items.length - 3 && hasMore && state === "ready") load(category, list.next);
  }, [open, items.length, hasMore, state, category, list.next, load]);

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
      {n > 0 && <span className={`tabular-nums ${kind === k ? "text-white/80" : "text-stone-600"}`}>{n}</span>}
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
          {[{ key: "all", label: "All", count: total }, ...cats.map(([key, count]) => ({ key, count, label: CATEGORY_LABEL[key] || key }))].map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => pickCategory(c.key)}
              aria-pressed={category === c.key}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                category === c.key ? "bg-saffron-600 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {c.label} <span className={category === c.key ? "text-white" : "text-stone-600"}>{c.count}</span>
            </button>
          ))}
        </div>
      )}

      <section className="mt-6" aria-label={kind === "photo" ? "Photos" : "Videos"}>
        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200/70">
            <p className="text-stone-600">
              {state === "loading" ? "Loading…" : state === "failed" ? "The gallery could not be loaded. Please try again in a moment." : kind === "photo" ? "New photos are added here after our safaris. Check back soon." : "New videos are added here after our safaris. Check back soon."}
            </p>
            {state === "ready" && kind === "video" && counts[0] > 0 && (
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
              {items.map((it, i) => (
                <Tile key={it.id} it={it} index={i} onOpen={openAt} wide={kind === "photo" && it.featured && category === "all"} />
              ))}
            </ul>
            {hasMore && state !== "loading" && (
              <div className="mt-8 text-center">
                {state === "failed" && <p className="mb-3 text-sm text-stone-600" role="status">That did not load. Please check your connection and try again.</p>}
                <button
                  type="button"
                  disabled={state === "more"}
                  onClick={() => load(category, list.next)}
                  className="rounded-full bg-white px-6 py-3 ju-btn text-stone-800 ring-1 ring-stone-300 transition hover:bg-stone-100 disabled:opacity-60"
                >
                  {state === "more" ? "Loading…" : `Show more (${list.total - list.next} left)`}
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

      {open >= 0 && (
        <GalleryLightbox items={items} index={open} total={list.total} onIndex={openAt} onClose={close} />
      )}
    </div>
  );
}
