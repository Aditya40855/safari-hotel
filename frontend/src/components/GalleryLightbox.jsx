// Full-screen viewer for the gallery: photos and videos.
// - Arrows / swipe to move, Esc or the phone's Back button to close.
// - The grid photo shows at once (already downloaded) and the sharp 1600 px
//   version fades in over it; the next and previous photos load in advance.
// - Videos load only here, when someone opens them: our MP4 plays in the
//   browser's own player, YouTube videos in YouTube's privacy-mode player.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, CalendarDays, Share2, Check } from "lucide-react";
import { resolveImageSrc } from "./SafeImage";
import { niceDate, SITE } from "../lib/sightings";
import { CATEGORY_LABEL, galleryAlt, isVideo, itemPath, shareLink, youtubeEmbed } from "../lib/gallery";

export default function GalleryLightbox({ items, index, onIndex, onClose }) {
  const item = items[index];
  const [sharp, setSharp] = useState(false); // large photo finished loading
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);
  const touch = useRef(null);
  const count = items.length;

  const go = useCallback((step) => onIndex((index + step + count) % count), [index, count, onIndex]);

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

  // Start the next and previous photos downloading now.
  useEffect(() => {
    setSharp(false);
    setCopied(false);
    for (const step of [1, -1]) {
      const n = items[(index + step + count) % count];
      if (n && !isVideo(n) && n.image_large) {
        const img = new Image();
        img.src = resolveImageSrc(n.image_large);
      }
    }
  }, [index, items, count]);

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
        <p className="text-sm tabular-nums text-white/70" aria-live="polite">{index + 1} / {count}</p>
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
          item.youtube_id ? (
            <div className="aspect-video w-full max-w-5xl">
              <iframe
                key={item.id}
                src={youtubeEmbed(item.youtube_id)}
                title={item.title}
                className="h-full w-full rounded-lg"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          ) : (
            <video
              key={item.id}
              src={resolveImageSrc(item.video)}
              poster={resolveImageSrc(item.image_large || item.image)}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="max-h-full max-w-full rounded-lg bg-black"
            >
              <track kind="captions" />
            </video>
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
              src={resolveImageSrc(item.image_large || item.image)}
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
