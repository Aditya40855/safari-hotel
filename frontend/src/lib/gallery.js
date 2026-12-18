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

// Every photo / video has its own page (what Google Images and video search
// link to): /gallery/photo/12-leopard-on-perwa-rocks, /gallery/video/15-cubs-playing
const urlSlug = (v) => String(v || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "")
  .replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
export const itemPath = (it) => `/gallery/${isVideo(it) ? "video" : "photo"}/${it.id}${urlSlug(it.title) ? `-${urlSlug(it.title)}` : ""}`;
export const idFromSlug = (slug) => {
  const m = /^(\d+)/.exec(String(slug || ""));
  return m ? Number(m[1]) : null;
};

// Same subject first, then the rest; never the item itself.
export function relatedItems(list, it, n = 6) {
  const others = (list || []).filter((x) => x.id !== it.id && x.kind === it.kind);
  return [...others.filter((x) => x.category === it.category), ...others.filter((x) => x.category !== it.category)].slice(0, n);
}

// Share a page link: the phone's share sheet (WhatsApp, Instagram…) or,
// on a computer, copy the link. Returns "shared" | "copied" | "".
export async function shareLink(url, title) {
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return "shared";
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "";
  }
}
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
export const photoSchema = (it) => ({
  "@type": "ImageObject",
  contentUrl: absUrl(it.image_large || it.image),
  thumbnailUrl: absUrl(it.image),
  url: `${SITE}${itemPath(it)}`,
  name: it.title,
  caption: galleryAlt(it),
  ...(it.taken_on ? { dateCreated: it.taken_on } : {}),
  ...(it.width && it.height ? { width: it.width, height: it.height } : {}),
  contentLocation: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
  creator: { "@type": "Organization", name: "Jawai Unfiltered", url: SITE },
  creditText: "Jawai Unfiltered",
  copyrightNotice: "© Jawai Unfiltered",
});

export const videoSchema = (it) => ({
  "@type": "VideoObject",
  name: it.title,
  description: it.caption || `${it.title}, filmed on safari in Jawai, Rajasthan.`,
  thumbnailUrl: [absUrl(it.image_large || it.image)],
  uploadDate: `${it.created || it.taken_on}T09:00:00+05:30`,
  ...(it.duration ? { duration: isoDuration(it.duration) } : {}),
  ...(it.youtube_id
    ? { embedUrl: `https://www.youtube.com/embed/${it.youtube_id}` }
    : { contentUrl: absUrl(it.video) }),
  url: `${SITE}${itemPath(it)}`,
  contentLocation: { "@type": "Place", name: "Jawai, Pali district, Rajasthan, India" },
  creator: { "@type": "Organization", name: "Jawai Unfiltered", url: SITE },
});
