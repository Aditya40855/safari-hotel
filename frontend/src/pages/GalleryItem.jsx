// One photo or video on its own page: /gallery/photo/12-leopard-on-perwa-rocks,
// /gallery/video/15-cubs-playing. These are the pages Google Images and video
// search link to, and what a shared link opens. Pre-built for every item
// (scripts/prerender.mjs) with the item and a few related ones baked in.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { CalendarDays, ChevronLeft, ChevronRight, Play, Share2, Check, Images } from "lucide-react";
import { getGallery } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "../components/SafeImage";
import { SITE, niceDate } from "../lib/sightings";
import {
  CATEGORY_LABEL, fmtDuration, galleryAlt, idFromSlug, isVideo, itemPath, photoSchema, relatedItems,
  shareLink, videoSchema, youtubeEmbed,
} from "../lib/gallery";

import "../lib/fonts.js";
function Player({ it }) {
  const [playing, setPlaying] = useState(false);
  const poster = resolveImageSrc(it.image_large || it.image);
  if (!it.youtube_id) {
    return (
      <video
        src={resolveImageSrc(it.video)}
        poster={poster}
        controls
        playsInline
        preload="metadata"
        width={it.width || undefined}
        height={it.height || undefined}
        className="mx-auto max-h-[75vh] w-auto max-w-full rounded-2xl bg-black"
      >
        <track kind="captions" />
      </video>
    );
  }
  // YouTube: show our own poster until play is pressed (loads nothing from YouTube before that).
  return (
    <div className="relative mx-auto aspect-video w-full max-w-5xl overflow-hidden rounded-2xl bg-black">
      {playing ? (
        <iframe
          src={youtubeEmbed(it.youtube_id)}
          title={it.title}
          className="h-full w-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0" aria-label={`Play video: ${it.title}`}>
          <img src={poster} alt={galleryAlt(it)} className="h-full w-full object-cover" fetchpriority="high" />
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg transition group-hover:scale-110">
            <Play size={28} className="ml-1" fill="currentColor" />
          </span>
        </button>
      )}
    </div>
  );
}

export default function GalleryItem({ kind = "photo" }) {
  const { slug } = useParams();
  const id = idFromSlug(slug);
  const [prebuilt] = useState(() => initialData("gallery"));
  const [all, setAll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    getGallery()
      .then((rows) => Array.isArray(rows) && setAll(rows))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const list = all || prebuilt || [];
  const it = list.find((x) => x.id === id && (x.kind || "photo") === kind);
  const sameKind = useMemo(() => list.filter((x) => (x.kind || "photo") === kind), [list, kind]);
  const pos = it ? sameKind.findIndex((x) => x.id === it.id) : -1;
  const prev = all && pos > 0 ? sameKind[pos - 1] : null;
  const next = all && pos >= 0 && pos < sameKind.length - 1 ? sameKind[pos + 1] : null;
  const related = it ? relatedItems(list, it, 6) : [];
  const listPath = kind === "video" ? "/gallery/videos" : "/gallery";
  const listName = kind === "video" ? "Videos" : "Photos";

  if (!it) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Helmet>
          <title>{loading ? "Gallery | Jawai Unfiltered" : "Not found | Jawai Unfiltered"}</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <p className="text-stone-600">{loading ? "Loading…" : "This photo or video is no longer in our gallery."}</p>
        {!loading && <Link to={listPath} className="mt-4 inline-block font-semibold text-saffron-700 underline">See the gallery</Link>}
      </div>
    );
  }

  const url = `${SITE}${itemPath(it)}`;
  const video = isVideo(it);
  // Google shows about 60 characters of a title: long captions are cut at a word.
  const suffix = ` | Jawai ${video ? "Safari Video" : "Photo Gallery"}`;
  const room = 62 - suffix.length;
  const shortTitle = it.title.length <= room ? it.title : `${it.title.slice(0, room - 1).replace(/\s+\S*$/, "")}…`;
  const title = `${shortTitle}${suffix}`;
  const description = (it.caption || `${it.title}: ${video ? "a video" : "a photo"} from our safaris in Jawai, Rajasthan, by the Jawai Unfiltered team.`).slice(0, 160);
  const schema = [
    { "@context": "https://schema.org", ...(video ? videoSchema(it) : photoSchema(it)) },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Gallery", item: `${SITE}/gallery` },
        ...(video ? [{ "@type": "ListItem", position: 3, name: "Videos", item: `${SITE}/gallery/videos` }] : []),
        { "@type": "ListItem", position: video ? 4 : 3, name: it.title, item: url },
      ],
    },
  ];
  const navBtn = "inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 transition hover:bg-stone-100";

  return (
    <article className="mx-auto max-w-6xl px-4 py-6 sm:py-10 md:px-6">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content={video ? "video.other" : "article"} />
        <meta property="og:title" content={it.title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={resolveImageSrc(it.image_large || it.image)} />
        {it.width && it.height && <meta property="og:image:width" content={String(it.width)} />}
        {it.width && it.height && <meta property="og:image:height" content={String(it.height)} />}
        <meta property="og:image:alt" content={galleryAlt(it)} />
        <meta name="twitter:card" content="summary_large_image" />
        {schema.map((s, i) => <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>)}
      </Helmet>

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-stone-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-saffron-700 hover:underline">Home</Link></li>
          <li aria-hidden>›</li>
          <li><Link to="/gallery" className="hover:text-saffron-700 hover:underline">Gallery</Link></li>
          {video && (
            <>
              <li aria-hidden>›</li>
              <li><Link to="/gallery/videos" className="hover:text-saffron-700 hover:underline">Videos</Link></li>
            </>
          )}
        </ol>
      </nav>

      <figure>
        {video ? (
          <Player key={it.id} it={it} />
        ) : (
          <img
            src={resolveImageSrc(it.image_large || it.image)}
            srcSet={it.image_large ? `${resolveImageSrc(it.image)} 640w, ${resolveImageSrc(it.image_large)} 1600w` : undefined}
            sizes="(min-width: 1152px) 1100px, 100vw"
            alt={galleryAlt(it)}
            width={it.width || undefined}
            height={it.height || undefined}
            fetchpriority="high"
            className="mx-auto max-h-[78vh] w-auto max-w-full rounded-2xl bg-stone-200 object-contain"
          />
        )}
        <figcaption className="mx-auto mt-5 max-w-3xl">
          <h1 className="font-display text-2xl font-semibold leading-tight text-stone-900 sm:text-3xl">{it.title}</h1>
          {it.caption && <p className="ju-lead mt-2 text-xl text-stone-600">{it.caption}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
            {CATEGORY_LABEL[it.category] && <span>{CATEGORY_LABEL[it.category]}</span>}
            {it.taken_on && <span className="inline-flex items-center gap-1"><CalendarDays size={14} aria-hidden="true" /> {niceDate(it.taken_on)}</span>}
            {video && fmtDuration(it.duration) && <span>{fmtDuration(it.duration)}</span>}
            <span>Jawai, Rajasthan · © Jawai Unfiltered</span>
          </p>
        </figcaption>
      </figure>

      <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center gap-2">
        <button type="button" className={navBtn}
          onClick={async () => { if ((await shareLink(url, it.title)) === "copied") setCopied(true); }}>
          {copied ? <><Check size={16} /> Link copied</> : <><Share2 size={16} /> Share</>}
        </button>
        <Link to={listPath} className={navBtn}><Images size={16} /> All {listName.toLowerCase()}</Link>
        <span className="hidden flex-1 sm:block" />
        {prev && <Link to={itemPath(prev)} className={navBtn} aria-label={`Previous: ${prev.title}`}><ChevronLeft size={16} /> Previous</Link>}
        {next && <Link to={itemPath(next)} className={navBtn} aria-label={`Next: ${next.title}`}>Next <ChevronRight size={16} /></Link>}
      </div>

      {related.length > 0 && (
        <section className="mt-12" aria-labelledby="more-heading">
          <h2 id="more-heading" className="font-display text-xl font-semibold text-stone-900 sm:text-2xl">More from Jawai</h2>
          <ul className={`mt-4 grid gap-2 sm:gap-3 ${video ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3"}`}>
            {related.map((r) => (
              <li key={r.id}>
                <Link to={itemPath(r)} className="group relative block overflow-hidden rounded-xl bg-stone-200">
                  <img
                    src={resolveImageSrc(r.image)}
                    alt={galleryAlt(r)}
                    width={r.width || undefined}
                    height={r.height || undefined}
                    loading="lazy"
                    decoding="async"
                    className={`w-full object-cover transition duration-500 group-hover:scale-[1.03] ${isVideo(r) ? "aspect-video" : "aspect-[4/3]"}`}
                  />
                  {isVideo(r) && (
                    <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900" aria-hidden="true">
                      <Play size={18} className="ml-0.5" fill="currentColor" />
                    </span>
                  )}
                </Link>
                <p className="mt-1.5 line-clamp-1 text-sm text-stone-700">{r.title}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12 rounded-3xl bg-stone-900 px-6 py-8 text-center text-white sm:px-10">
        <h2 className="font-display text-xl font-semibold sm:text-2xl">Want to see this in person?</h2>
        <p className="mx-auto mt-2 max-w-xl text-white/75">Taken on our own safaris in Jawai. Our trackers know where the leopards rest.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/safaris" className="rounded-full bg-saffron-600 px-6 py-3 ju-btn text-white transition hover:bg-saffron-700">View <em>safaris</em></Link>
          <Link to="/sightings" className="rounded-full bg-white/10 px-6 py-3 ju-btn text-white ring-1 ring-white/30 transition hover:bg-white/20">Recent <em>sightings</em></Link>
        </div>
      </section>
    </article>
  );
}
