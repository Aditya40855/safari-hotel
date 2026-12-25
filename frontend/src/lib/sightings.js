// Shared helpers for sightings (posted in Admin > Sightings).
// No Intl / Date.now() in anything shown on a page: the build server and the
// visitor's browser must render the same text.
import { Sunrise, Sunset, Binoculars } from "lucide-react";
import { ASSET_BASE } from "./api";

export const SITE = "https://www.jawaiunfiltered.com";
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-12-10" -> "10 December 2026"
export const niceDate = (ymd) => {
  const [y, m, d] = String(ymd || "").split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : "";
};
// "2026-12-10" -> "10 Dec"
export const shortDate = (ymd) => {
  const [, m, d] = String(ymd || "").split("-").map(Number);
  return m && d ? `${d} ${MONTHS[m - 1].slice(0, 3)}` : "";
};
// "2026-12-10" -> "2026-12"; "2026-12" -> "December 2026"
export const monthKey = (ymd) => String(ymd || "").slice(0, 7);
export const monthLabel = (key) => {
  const [y, m] = String(key || "").split("-").map(Number);
  return y && m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${y}` : "";
};
export const monthUrl = (key) => `/sightings/${key}`;
export const sightingAnchor = (s) => `s-${s.id}`;

export const TIME = {
  morning: { label: "Morning safari", Icon: Sunrise },
  evening: { label: "Evening safari", Icon: Sunset },
  other: { label: "Sighting", Icon: Binoculars },
};

// Alt text that tells Google Images (and screen readers) what the photo shows.
export const photoAlt = (s) =>
  [s.title, s.area ? `near ${s.area}` : "", `Jawai, Rajasthan, ${niceDate(s.seen_on)}`].filter(Boolean).join(", ");

// Full address of an image: uploaded photos live on the backend, the rest on this site.
export const absUrl = (src) => (!src ? "" : /^https?:/.test(src) ? src : `${src.startsWith("/uploads") ? ASSET_BASE || SITE : SITE}${src.startsWith("/") ? "" : "/"}${src}`);

// Photo details for Google (who took it, where, when).
export const imageSchema = (s, pageUrl) => ({
  "@type": "ImageObject",
  contentUrl: absUrl(s.image),
  url: `${pageUrl}#${sightingAnchor(s)}`,
  name: s.title,
  caption: photoAlt(s),
  dateCreated: s.seen_on,
  contentLocation: { "@type": "Place", name: s.area ? `${s.area}, Jawai, Rajasthan, India` : "Jawai, Pali district, Rajasthan, India" },
  creator: { "@type": "Organization", name: "Jawai Unfiltered", url: SITE },
  creditText: "Jawai Unfiltered",
  copyrightNotice: "© Jawai Unfiltered",
});

// Sighting rate over our last N safari days (days with at least one post),
// newest first. Counted over posted days, not calendar days, so it does not
// change by itself as days pass. Null until there are 5 days to count.
export function sightingRate(items, lastDays = 30) {
  const days = new Map(); // date -> leopard seen that day?
  for (const s of items || []) {
    if (!s?.seen_on) continue;
    days.set(s.seen_on, Boolean(days.get(s.seen_on)) || s.leopard !== false);
  }
  const recent = [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, lastDays);
  if (recent.length < 5) return null;
  const seen = recent.filter(([, l]) => l).length;
  return { seen, days: recent.length, from: recent[recent.length - 1][0], to: recent[0][0] };
}

export const rateSentence = (r) =>
  r ? `Leopards were seen on ${r.seen} of our last ${r.days} safari days (${shortDate(r.from)} – ${shortDate(r.to)}).` : "";

// Sightings grouped by month, newest first: [["2026-12", [...]], ...]
export function byMonth(items) {
  const map = new Map();
  for (const s of items || []) {
    const k = monthKey(s.seen_on);
    if (!/^\d{4}-\d{2}$/.test(k)) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(s);
  }
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

// Short summary of a month: "Leopards seen on 19 of 24 safari days, most
// often near Perwa and Kothar."
export function monthSummary(items) {
  const days = new Map();
  const areas = new Map();
  for (const s of items) {
    days.set(s.seen_on, Boolean(days.get(s.seen_on)) || s.leopard !== false);
    if (s.area && s.leopard !== false) areas.set(s.area, (areas.get(s.area) || 0) + 1);
  }
  const seen = [...days.values()].filter(Boolean).length;
  const top = [...areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([a]) => a);
  const where = top.length ? `, most often near ${top.join(" and ")}` : "";
  return `Leopards seen on ${seen} of the ${days.size} safari day${days.size === 1 ? "" : "s"} we logged${where}.`;
}

// Which safari a sighting belongs to, from the safari's name.
export const timeOfSafari = (name) => (/morning/i.test(name || "") ? "morning" : /evening/i.test(name || "") ? "evening" : null);
