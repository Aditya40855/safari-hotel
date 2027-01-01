// Shared helpers for the photo & video gallery (/gallery, /gallery/videos,
// Admin > Gallery). Nothing here reads the clock or the browser, so the
// pre-rendered HTML and the browser's first render always match.
import { niceDate, absUrl, SITE } from "./sightings";
import { resolveImageSrc } from "../components/SafeImage";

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

export const PAGE_SIZE = 12; // items loaded at a time ("Show more" loads the next ones)

// ---- Which file to load ------------------------------------------------------
// Every photo has a small (640 px), medium (900 px) and large (1600 px) file;
// older or small photos may have no medium one.
const largeWidth = (it) => it.image_width || it.width || 1600;
// Grid tiles: never the large file.
export const tileSrcSet = (it) =>
  it.image_medium ? `${resolveImageSrc(it.image)} 640w, ${resolveImageSrc(it.image_medium)} 900w` : undefined;
// One photo filling the screen. Spread onto an <img>. Phones get the medium
// file: 72vw instead of 100vw, because the last bit of sharpness on a 3x screen
// would cost twice the download.
export function viewImg(it) {
  const files = [[it.image, 640], [it.image_medium, 900], [it.image_large, largeWidth(it)]].filter(([src]) => src);
  return {
    src: resolveImageSrc(it.image_medium || it.image_large || it.image),
    srcSet: it.image_large ? files.map(([src, w]) => `${resolveImageSrc(src)} ${w}w`).join(", ") : undefined,
    sizes: "(max-width: 767px) 72vw, 1100px",
  };
}
// Size of one photo or video on the page, known before its file arrives, so
// nothing below it jumps. As wide as fits, never above maxHeight, never blown up
// past its real size. (Without it, `sizes` above would decide the width.)
export const fitBox = (it, maxHeight) =>
  it.width && it.height
    ? {
        aspectRatio: `${it.width} / ${it.height}`,
        width: `min(100%, ${it.width}px, calc(${maxHeight} * ${(it.width / it.height).toFixed(4)}))`,
      }
    : { width: "100%", maxHeight: `calc(${maxHeight})` };
// Cover picture of a video. A large file under 1080 px is hardly sharper than the
// small one, which the gallery grid has already loaded.
export const posterSrc = (it) =>
  resolveImageSrc(it.image_medium || (largeWidth(it) >= 1080 && it.image_large) || it.image);
// Video files, phone version first. Spread into <source> elements.
export const videoSources = (it) => [
  ...(it.video_small ? [{ src: resolveImageSrc(it.video_small), media: "(max-width: 767px)", type: "video/mp4" }] : []),
  { src: resolveImageSrc(it.video), type: "video/mp4" },
];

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

// What an item's own page shows besides itself: the previous and the next item,
// and up to six more, same subject first. They are taken from the items after it
// in the list, so a new upload changes few other pages.
// Keep in step with nearItems in backend/src/gallery.js.
export function nearItems(list, it, n = 6) {
  const same = (list || []).filter((x) => x.kind === it.kind);
  const pos = same.findIndex((x) => x.id === it.id);
  const after = [...same.slice(pos + 1), ...same.slice(0, pos)];
  return {
    prev: same[pos - 1] || null,
    next: same[pos + 1] || null,
    related: [...after.filter((x) => x.category === it.category), ...after.filter((x) => x.category !== it.category)].slice(0, n),
  };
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
  [it.title, it.caption && it.caption.length < 90 ? it.caption.replace(/\.$/, "") : "", "Jawai, Rajasthan", it.taken_on ? niceDate(it.taken_on) : ""]
    .filter(Boolean).join(", ");

// Categories that actually have items, in button order: [["leopards", 12], …]
export const categoryCounts = (items) =>
  CATEGORIES.map(([k]) => [k, (items || []).filter((it) => it.category === k).length]).filter(([, n]) => n);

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
