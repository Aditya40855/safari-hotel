// Full-screen viewer for the gallery: photos and videos.
// - Arrows / swipe to move, Esc or the phone's Back button to close.
// - The grid photo shows at once (already downloaded) and a sharp version in
//   the right size for the screen fades in over it; the next photo loads in
//   advance, except for visitors who save data.
// - A video loads only when someone presses play: opening it from the grid (the
//   play button there) starts it, moving to it with the arrows does not. Our MP4
//   plays in the browser's own player, YouTube videos in YouTube's
//   privacy-mode player.
// - `total` can be more than `items`: the page loads the next ones in time.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, CalendarDays, Share2, Check, Play } from "lucide-react";
import { resolveImageSrc } from "./SafeImage";
import GalleryVideo from "./GalleryVideo";
import { niceDate, SITE } from "../lib/sightings";
import { CATEGORY_LABEL, galleryAlt, isVideo, itemPath, posterSrc, shareLink, viewImg, youtubeEmbed } from "../lib/gallery";

export default function GalleryLightbox({ items, index, total = items.length, onIndex, onClose }) {
  const item = items[index];
  const [sharp, setSharp] = useState(false); // large photo finished loading
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);
  const touch = useRef(null);
  const [playId, setPlayId] = useState(item?.id); // the video someone asked to play
  const count = items.length;

  const go = useCallback((step) => {
    const n = index + step;
    if ((n < 0 || n >= count) && total > count) return; // more are on their way: no jump to the other end
    setPlayId(null);
    onIndex((n + count) % count);
  }, [index, count, total, onIndex]);

  // Keyboard, scroll lock and focus.
  useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (before && typeof before.focus === "function") before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && count > 1) go(1);
      else if (e.key === "ArrowLeft" && count > 1) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, count]);

  // Start the next photo downloading now.
  const next = items[index + 1];
  useEffect(() => {
    setSharp(false);
    setCopied(false);
  }, [item?.id]);
  useEffect(() => {
    if (!next || isVideo(next) || navigator.connection?.saveData) return;
    const { src, srcSet, sizes } = viewImg(next);
    const img = new Image();
    img.sizes = sizes;
    if (srcSet) img.srcset = srcSet;
    img.src = src;
  }, [next?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) return null;

  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e) => {
    if (!touch.current || count < 2) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const btn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-[10001] flex flex-col bg-black text-white"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 px-3 py-2 sm:px-5">
        <p className="text-sm tabular-nums text-white/70" aria-live="polite">{index + 1} / {total}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => { if ((await shareLink(`${SITE}${itemPath(item)}`, item.title)) === "copied") setCopied(true); }}
            className={`${btn} w-auto gap-1.5 px-4 text-sm font-semibold`}
          >
            {copied ? <><Check size={17} /> Link copied</> : <><Share2 size={17} /> Share</>}
          </button>
          <button ref={closeRef} type="button" onClick={onClose} className={btn} aria-label="Close">
            <X size={22} />
          </button>
        </div>
      </div>

      {/* media */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {isVideo(item) ? (
          !item.youtube_id ? (
            <GalleryVideo key={item.id} it={item} autoPlay={playId === item.id}
              wrapClassName="pointer-events-none absolute inset-x-2 inset-y-0 flex items-center justify-center sm:inset-x-16 [&>*]:pointer-events-auto"
              className="max-h-full max-w-full rounded-lg bg-black" />
          ) : (
            <div className="relative aspect-video w-full max-w-5xl">
              {playId === item.id ? (
                <iframe
                  key={item.id}
                  src={youtubeEmbed(item.youtube_id)}
                  title={item.title}
                  className="h-full w-full rounded-lg"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <button type="button" onClick={() => setPlayId(item.id)} className="group absolute inset-0" aria-label={`Play video: ${item.title}`}>
                  <img src={posterSrc(item)} alt="" className="h-full w-full rounded-lg object-cover" />
                  <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg transition group-hover:scale-110">
                    <Play size={28} className="ml-1" fill="currentColor" />
                  </span>
                </button>
              )}
            </div>
          )
        ) : (
          <div className="relative flex max-h-full max-w-full items-center justify-center">
            {/* grid photo first (already in the browser), sharp one on top */}
            <img
              key={`t${item.id}`}
              src={resolveImageSrc(item.image)}
              alt=""
              aria-hidden="true"
              width={item.width || undefined}
              height={item.height || undefined}
              className={`max-h-[calc(100dvh-10rem)] max-w-full object-contain transition-opacity ${sharp ? "opacity-0" : "opacity-100 blur-[2px]"}`}
            />
            <img
              key={`l${item.id}`}
              {...viewImg(item)}
              alt={galleryAlt(item)}
              width={item.width || undefined}
              height={item.height || undefined}
              onLoad={() => setSharp(true)}
              className={`absolute inset-0 m-auto max-h-[calc(100dvh-10rem)] max-w-full object-contain transition-opacity duration-300 ${sharp ? "opacity-100" : "opacity-0"}`}
            />
          </div>
        )}

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className={`${btn} absolute left-2 top-1/2 hidden -translate-y-1/2 sm:flex`} aria-label="Previous">
              <ChevronLeft size={26} />
            </button>
            <button type="button" onClick={() => go(1)} className={`${btn} absolute right-2 top-1/2 hidden -translate-y-1/2 sm:flex`} aria-label="Next">
              <ChevronRight size={26} />
            </button>
          </>
        )}
      </div>

      {/* caption */}
      <div className="mx-auto w-full max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <p className="font-semibold leading-snug">{item.title}</p>
        {item.caption && <p className="mt-1 line-clamp-3 text-sm text-white/75">{item.caption}</p>}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/55">
          {CATEGORY_LABEL[item.category] && <span>{CATEGORY_LABEL[item.category]}</span>}
          {item.taken_on && (
            <span className="inline-flex items-center gap-1"><CalendarDays size={12} aria-hidden="true" />{niceDate(item.taken_on)}</span>
          )}
          <span>© Jawai Unfiltered</span>
        </p>
        {count > 1 && (
          <div className="mt-3 flex justify-center gap-3 sm:hidden">
            <button type="button" onClick={() => go(-1)} className={btn} aria-label="Previous"><ChevronLeft size={24} /></button>
            <button type="button" onClick={() => go(1)} className={btn} aria-label="Next"><ChevronRight size={24} /></button>
          </div>
        )}
      </div>
    </div>
  );
}
