// Shared helpers for the photo & video gallery (/gallery, /gallery/videos,
// Admin > Gallery). Nothing here reads the clock or the browser, so the
// pre-rendered HTML and the browser's first render always match.
import { niceDate, absUrl, SITE } from "./sightings";

// Order = order of the filter buttons. Keep in step with backend/src/gallery.js.
export const CATEGORIES = [
  ["leopards", "Leopards"],
  ["wildlife", "Wildlife"],
  ["birds", "Birds"],
  ["landscape", "Landscapes"],
  ["safari", "On safari"],
  ["stays", "Stays"],
  ["guests", "Our guests"],
];
export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES);

export const PAGE_SIZE = 24; // items shown before "Show more"

// 75 -> "1:15"
export const fmtDuration = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : "";
};
// 75 -> "PT1M15S" (schema.org duration)
export const isoDuration = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return n ? `PT${Math.floor(n / 60)}M${n % 60}S` : undefined;
};

export const isVideo = (it) => it?.kind === "video";
export const itemDate = (it) => it?.taken_on || it?.created || "";

// Alt text for Google Images and screen readers.
export const galleryAlt = (it) =>
  [it.title, it.caption && it.caption.length < 90 ? it.caption : "", "Jawai, Rajasthan", it.taken_on ? niceDate(it.taken_on) : ""]
    .filter(Boolean).join(", ");

// Categories that actually have items, in button order, with counts.
export function categoryCounts(items) {
  const counts = new Map();
  for (const it of items || []) counts.set(it.category, (counts.get(it.category) || 0) + 1);
  return CATEGORIES.filter(([k]) => counts.has(k)).map(([k, label]) => ({ key: k, label, count: counts.get(k) }));
}

export const youtubeEmbed = (id) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;

// schema.org data so Google can show the photos / videos in search.
export const photoSchema = (it, pageUrl) => ({
  "@type": "ImageObject",
  contentUrl: absUrl(it.image_large || it.image),
  thumbnailUrl: absUrl(it.image),
  url: `${pageUrl}#g-${it.id}`,
  name: it.title,
  caption: galleryAlt(it),
  ...(it.taken_on ? { dateCreated: it.taken_on } : {}),
  ...(it.width && it.height ? { width: it.width, height: it.height } : {}),
  contentLocation: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
  creator: { "@type": "Organization", name: "Jawai Unfiltered", url: SITE },
  creditText: "Jawai Unfiltered",
  copyrightNotice: "© Jawai Unfiltered",
});

export const videoSchema = (it, pageUrl) => ({
  "@type": "VideoObject",
  name: it.title,
  description: it.caption || `${it.title}, filmed on safari in Jawai, Rajasthan.`,
  thumbnailUrl: [absUrl(it.image_large || it.image)],
  uploadDate: `${it.created || it.taken_on}T09:00:00+05:30`,
  ...(it.duration ? { duration: isoDuration(it.duration) } : {}),
  ...(it.youtube_id
    ? { embedUrl: `https://www.youtube.com/embed/${it.youtube_id}`, url: `https://www.youtube.com/watch?v=${it.youtube_id}` }
    : { contentUrl: absUrl(it.video), url: `${pageUrl}#g-${it.id}` }),
  contentLocation: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
  creator: { "@type": "Organization", name: "Jawai Unfiltered", url: SITE },
});
