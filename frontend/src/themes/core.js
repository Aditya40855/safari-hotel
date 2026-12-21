// Site themes: the small part every page needs (in the main bundle).
// Which page group a URL belongs to, and each theme's colours: the top
// strip, the brand accent colours it swaps in, and the home hero sky.
// Everything else (sketches, garlands, effects, the admin gallery) is in
// themes/catalog.js and themes/Decor.jsx, loaded only when a theme is on.
//
// core: [strip background (any CSS background), strip text, strip accent,
//        accent 400, 500, 600, 700 (or "" to keep the brand saffron),
//        home hero sky (CSS gradient, or "" for the normal dusk sky)]
// Accent rules (checked by scripts/check-theme-contrast.mjs): 400 is read on
// the dark hero, 500 carries dark text, 600 and 700 carry white text and 700
// is read on the sand page background.

// Keep in step with backend/src/siteTheme.js GROUPS.
export const PAGE_GROUPS = [
  ["home", "Home"],
  ["safaris", "Safaris"],
  ["stays", "Stays"],
  ["guide", "Jawai guide"],
  ["gallery", "Gallery"],
  ["sightings", "Sightings"],
  ["celebrate", "Celebrations"],
  ["planner", "Price calculator"],
  ["faq", "FAQ"],
  ["about", "About"],
  ["contact", "Contact"],
  ["other", "Other pages"],
];

// URL -> page group, or null for pages that are never decorated.
export function pageGroupOf(pathname = "/") {
  // Hindi pages (/hi/...) belong to the same group as their English page
  const p = String(pathname).replace(/\/+$/, "").replace(/^\/hi(?=\/|$)/, "") || "/";
  if (p === "/") return "home";
  if (/^\/(admin|login|signup|bookings|reset|verify)(\/|$)/.test(p)) return null;
  const first = p.split("/")[1];
  return {
    safaris: "safaris", hotels: "stays", "jawai-guide": "guide", gallery: "gallery", sightings: "sightings",
    celebrate: "celebrate", "price-calculator": "planner", faq: "faq", about: "about", contact: "contact",
  }[first] || "other";
}

const DOTS = (c, s = 10) => `radial-gradient(${c} 1.2px, transparent 1.6px) 0 0/${s}px ${s}px`;
const GRID = (c, s = 12) => `linear-gradient(${c} 1px, transparent 1px) 0 0/${s}px ${s}px, linear-gradient(90deg, ${c} 1px, transparent 1px) 0 0/${s}px ${s}px`;

export const THEME_CORE = {
  // ---- occasions ----
  christmas: ["#0f3d26", "#ffffff", "#fecaca", "#fca5a5", "#f87171", "#b91c1c", "#991b1b", "#07140f, #0f2a1d 45%, #5c1a24"],
  newyear: ["#111a3a", "#ffffff", "#f6c453", "#fcd34d", "#f6c453", "#8a5a00", "#7c4a03", "#05060f, #111a3a 50%, #4a2c5e"],
  sankranti: ["#1d4e89", "#ffffff", "#fcd34d", "#93c5fd", "#60a5fa", "#1d4ed8", "#1e40af", "#0b1e3a, #1d4e89 55%, #e08a1e"],
  tricolour: ["#0b3d91", "#ffffff", "#ffb366", "#fdba74", "#fb923c", "#c2410c", "#9a3412", "#0b1e3a, #1e3a8a 50%, #e8913a"],
  valentine: ["#9f1239", "#ffffff", "#fecdd3", "#fda4af", "#fb7185", "#be123c", "#9f1239", "#1a0710, #4c0519 50%, #be185d"],
  holi: ["#6d1b7b", "#ffffff", "#fde047", "#f0abfc", "#e879f9", "#a21caf", "#86198f", "#1a0b2e, #5b1a6b 45%, #c2416a"],
  summer: ["#0c5d73", "#ffffff", "#fde68a", "#67e8f9", "#22d3ee", "#0e7490", "#155e75", "#0c4a6e, #0284c7 50%, #fbbf24"],
  monsoon: ["#1f4d45", "#ffffff", "#a7f3d0", "#6ee7b7", "#34d399", "#047857", "#065f46", "#0b1a1f, #1f3b3a 50%, #4d6b4a"],
  rakhi: ["#9a3412", "#ffffff", "#fde68a", "#fcd34d", "#fbbf24", "#b45309", "#92400e", "#1c0f05, #7c2d12 50%, #f59e0b"],
  wildlifeweek: ["#365314", "#ffffff", "#d9f99d", "#bef264", "#a3e635", "#4d7c0f", "#3f6212", "#0f1a0a, #365314 50%, #ca8a04"],
  navratri: ["#9d174d", "#ffffff", "#fcd34d", "#f9a8d4", "#f472b6", "#be185d", "#9d174d", "#1f0614, #6b0f3a 50%, #ea580c"],
  diwali: ["#5a1330", "#ffffff", "#fbbf24", "#fcd34d", "#fbbf24", "#b45309", "#92400e", "#12060f, #3a0d24 50%, #8a3a14"],
  eid: ["#065f46", "#ffffff", "#fde68a", "#6ee7b7", "#34d399", "#047857", "#065f46", "#03140f, #064e3b 50%, #1e3a8a"],
  childrensday: ["#6d28d9", "#ffffff", "#fde047", "#c4b5fd", "#a78bfa", "#6d28d9", "#5b21b6", "#1e1b4b, #4c1d95 50%, #f472b6"],
  weekend: ["#ef8f35", "#0f0a17", "#0f0a17", "", "", "", "", ""],
  holiday: ["#2a1a33", "#ffffff", "#f6b25e", "", "", "", "", ""],
  custom: ["#2a1a33", "#ffffff", "#f6b25e", "", "", "", "", ""],
  // ---- art & sketch ----
  sketchbook: ["repeating-linear-gradient(0deg, #fffdf8 0 9px, #e7e0d4 9px 10px)", "#292524", "#8a3d0f", "", "", "", "", ""],
  inkwash: ["#1c1917", "#fafaf9", "#fca5a5", "#fca5a5", "#f87171", "#b91c1c", "#991b1b", "#0c0a09, #292524 55%, #78716c"],
  manga: [`${DOTS("#0000002e", 7)}, #fde047`, "#0a0a0a", "#b91c1c", "#fde047", "#facc15", "#b91c1c", "#991b1b", "#0a0a0a, #262626 50%, #b91c1c"],
  watercolor: ["linear-gradient(90deg, #fde2e4, #e2ece9 35%, #dfe7fd 70%, #fff1e6)", "#334155", "#be185d", "", "", "", "", "#1e293b, #6d5d8c 50%, #f4a6a6"],
  blueprint: [`${GRID("#ffffff1f")}, #1e3a8a`, "#ffffff", "#bae6fd", "#93c5fd", "#60a5fa", "#1d4ed8", "#1e40af", "#0b1736, #1e3a8a 55%, #3b82f6"],
  vintage: ["#f1e4cf", "#4a3426", "#9a3412", "#e7c9a9", "#d6a77a", "#8b4513", "#7c3f12", "#2b1d14, #5c4033 50%, #c8a27a"],
  minimal: ["#ffffff", "#1c1917", "#a84f15", "", "", "", "", ""],
  papercut: ["#ffedd5", "#7c2d12", "#c2410c", "", "", "", "", "#431407, #9a3412 50%, #fdba74"],
  // ---- fun & kids ----
  cartoon: ["#facc15", "#1c1917", "#1c1917", "", "", "", "", "#0c4a6e, #0ea5e9 55%, #fde68a"],
  crayon: ["#fef9c3", "#1e3a8a", "#b91c1c", "", "", "", "", "#1e3a8a, #3b82f6 55%, #fde047"],
  chalkboard: ["#1f2f2a", "#f5f5f4", "#fde68a", "#fde68a", "#fcd34d", "#a16207", "#854d0e", "#14211c, #1f2f2a 60%, #2f4a40"],
  pixel: ["#111827", "#a3e635", "#f472b6", "#bef264", "#a3e635", "#4d7c0f", "#3f6212", "#0b1020, #1e1b4b 55%, #7c3aed"],
  popart: [`${DOTS("#ffffff40", 8)}, #b91c1c`, "#ffffff", "#fde047", "#fde047", "#facc15", "#dc2626", "#b91c1c", "#1e3a8a, #3b82f6 50%, #ef4444"],
  // ---- wild & safari ----
  safari: ["#3f3a24", "#fef3c7", "#facc15", "", "", "", "", ""],
  leopard: ["#1c1917", "#fde68a", "#f59e0b", "", "", "", "", ""],
  explorer: ["#ecdcb0", "#3f3a24", "#b91c1c", "", "", "", "", ""],
  birdwatch: ["#115e59", "#ffffff", "#fde68a", "#5eead4", "#2dd4bf", "#0f766e", "#115e59", "#042f2e, #0f766e 55%, #fdba74"],
  jungle: ["#14532d", "#ffffff", "#bbf7d0", "#86efac", "#4ade80", "#15803d", "#166534", "#052e16, #14532d 55%, #a3e635"],
  // ---- sky & nature ----
  night: ["#0b1026", "#e0e7ff", "#fde68a", "#a5b4fc", "#818cf8", "#4338ca", "#3730a3", "#02030a, #0b1026 55%, #1e1b4b"],
  golden: ["#9a3412", "#fff7ed", "#fde68a", "", "", "", "", "#1c0a05, #7c2d12 45%, #fbbf24"],
  starry: ["#0f172a", "#e2e8f0", "#fbbf24", "#cbd5e1", "#94a3b8", "#475569", "#334155", "#000000, #0f172a 60%, #1e293b"],
  granite: ["#57534e", "#fafaf9", "#fdba74", "", "", "", "", ""],
  // ---- Rajasthan ----
  rajasthani: [`${DOTS("#ffffff33", 9)}, #1e3a8a`, "#ffffff", "#fca5a5", "#fca5a5", "#f87171", "#b91c1c", "#991b1b", "#0b1736, #1e3a8a 55%, #b45309"],
  bandhani: [`${DOTS("#fde68a99", 8)}, #b91c1c`, "#ffffff", "#fde68a", "#fde68a", "#facc15", "#b91c1c", "#991b1b", "#2a0606, #7f1d1d 50%, #eab308"],
  mehndi: ["#7c2d12", "#fff7ed", "#fdba74", "#fdba74", "#fb923c", "#9a3412", "#7c2d12", "#1c0a05, #7c2d12 50%, #d97706"],
  phad: ["#b91c1c", "#fef9c3", "#fde68a", "#fde68a", "#facc15", "#b91c1c", "#991b1b", "#3f0d0d, #991b1b 50%, #f59e0b"],
  village: ["#92400e", "#fffbeb", "#fde68a", "", "", "", "", ""],
  // ---- neon & retro ----
  neon: ["#09090b", "#f0abfc", "#22d3ee", "#67e8f9", "#22d3ee", "#0e7490", "#155e75", "#020205, #1e1b4b 55%, #701a75"],
  retro: ["#f97316", "#1c1917", "#1c1917", "", "", "", "", "#7c2d12, #ea580c 45%, #fde68a"],
};

// Small filled icons (24 x 24) for the strip and the home page card. They are
// in the page HTML from the start, so nothing pops in.
export const GLYPHS = {
  star: "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z",
  sparkle: "M12 1c.8 6 3.2 9.2 10 11-6.8 1.8-9.2 5-10 11-.8-6-3.2-9.2-10-11 6.8-1.8 9.2-5 10-11z",
  heart: "M12 21s-8.5-5.2-8.5-11.2C3.5 6.6 5.8 4.5 8.4 4.5c1.6 0 2.9.8 3.6 2 .7-1.2 2-2 3.6-2 2.6 0 4.9 2.1 4.9 5.3C20.5 15.8 12 21 12 21z",
  pine: "M12 2l4.5 6h-2.2l4.2 5.5h-2.4L21 19h-8v3h-2v-3H3l4.9-5.5H5.5L9.7 8H7.5z",
  kite: "M12 1.5l7 8.5-7 9.5-7-9.5zM11.3 19.5h1.4l-.2 3h-1z",
  flag: "M5 2h1.8v20H5zM7.5 3h12l-3 4.5 3 4.5h-12z",
  drop: "M12 2.5s7 7.6 7 12.2a7 7 0 01-14 0C5 10.1 12 2.5 12 2.5z",
  sun: "M12 7a5 5 0 110 10 5 5 0 010-10zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3.5 5l1.4-1.4 2.8 2.8-1.4 1.4zM16.3 17.7l1.4-1.4 2.8 2.8-1.4 1.4zM3.5 19l2.8-2.8 1.4 1.4-2.8 2.8zM16.3 6.3l2.8-2.8 1.4 1.4-2.8 2.8z",
  flower: "M12 2a3.2 3.2 0 013.2 3.6A3.2 3.2 0 0119.6 9a3.2 3.2 0 01-1.3 4.9 3.2 3.2 0 01-1.8 5A3.2 3.2 0 0112 21a3.2 3.2 0 01-4.5-2.1 3.2 3.2 0 01-1.8-5A3.2 3.2 0 014.4 9a3.2 3.2 0 014.4-3.4A3.2 3.2 0 0112 2zm0 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z",
  paw: "M12 11c3 0 5.5 2.6 5.5 5.3 0 2.4-2 3.4-3.6 2.8-1-.4-1.3-.5-1.9-.5s-.9.1-1.9.5c-1.6.6-3.6-.4-3.6-2.8C6.5 13.6 9 11 12 11zM5 7.4a2 2.6 0 110 5.2 2 2.6 0 010-5.2zM9.3 3.4a2 2.6 0 110 5.2 2 2.6 0 010-5.2zM14.7 3.4a2 2.6 0 110 5.2 2 2.6 0 010-5.2zM19 7.4a2 2.6 0 110 5.2 2 2.6 0 010-5.2z",
  moon: "M15.5 2.5A9.5 9.5 0 1021 17a7.5 7.5 0 01-5.5-14.5z",
  diya: "M12 2.5c1.6 2 2.2 3.6 1.6 5-.4.9-1.2 1.4-1.6 1.4s-1.2-.5-1.6-1.4c-.6-1.4 0-3 1.6-5zM2 12.5c3 .8 6.3 1.2 10 1.2s7-.4 10-1.2c-.8 4.6-4.9 7.5-10 7.5S2.8 17.1 2 12.5z",
  balloon: "M12 2a6.5 7.5 0 016.5 7.5c0 4.4-3.7 7.8-6.5 7.8S5.5 13.9 5.5 9.5A6.5 7.5 0 0112 2zM11 17.5h2l-.4 1.2h-1.2zM11.6 18.7h.8c.3 1.5-.8 2.3-.3 3.8h-.8c-.5-1.5.6-2.3.3-3.8z",
  pin: "M12 1.5a7 7 0 017 7c0 5.2-7 14-7 14s-7-8.8-7-14a7 7 0 017-7zm0 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z",
  pencil: "M15.6 3.9l4.5 4.5-1.3 1.3-4.5-4.5zM13.4 6.1l4.5 4.5L8.5 20H4v-4.5z",
  bolt: "M13.5 1L4 13.5h6.5L9 23l10-13h-6.6z",
  leaf: "M20.5 3.5C11 3.5 4 8.5 4 16c0 1.2.2 2.4.5 3.5L3 21l1 1 1.6-1.5c1 .3 2.2.5 3.4.5 7.5 0 11.5-7 11.5-17.5z",
  compass: "M12 1.5a10.5 10.5 0 110 21 10.5 10.5 0 010-21zm0 2.5a8 8 0 100 16 8 8 0 000-16zm3.5 4.5l-2 5.2-5 1.8 2-5.2z",
  bird: "M2 9c3-1.5 6-.5 8 2 1-2.5 3.5-4.5 7-4.5l1.5-1.5 1 2L22 8l-2.5.5c-.5 5-4.5 9-10 9-2 0-4-.5-5.5-1.5 2 0 3.5-.5 4.5-1.5C6 14 3.5 12 2 9z",
  mountain: "M1 20l7.5-12 4 6 3-4.5L23 20z",
  house: "M12 2.5l10 8.5h-3v10h-5v-6h-4v6H5V11H2z",
};

// Which icon each theme uses.
export const GLYPH_OF = {
  christmas: "pine", newyear: "sparkle", sankranti: "kite", tricolour: "flag", valentine: "heart", holi: "drop", summer: "sun",
  monsoon: "drop", rakhi: "flower", wildlifeweek: "paw", navratri: "flower", diwali: "diya", eid: "moon", childrensday: "balloon",
  weekend: "sun", holiday: "pin", custom: "sparkle",
  sketchbook: "pencil", inkwash: "leaf", manga: "bolt", watercolor: "drop", blueprint: "compass", vintage: "pin", minimal: "sparkle",
  papercut: "leaf", cartoon: "star", crayon: "star", chalkboard: "star", pixel: "star", popart: "bolt",
  safari: "paw", leopard: "paw", explorer: "compass", birdwatch: "bird", jungle: "leaf",
  night: "moon", golden: "sun", starry: "star", granite: "mountain",
  rajasthani: "flower", bandhani: "flower", mehndi: "flower", phad: "sun", village: "house",
  neon: "bolt", retro: "sun",
};

// Home page card: the line above the headline, and the trip named in the
// WhatsApp message. Other themes: "Now in Jawai", "a trip".
export const OCCASION = {
  christmas: ["Christmas in Jawai", "a Christmas trip"],
  newyear: ["New Year in Jawai", "a New Year trip"],
  sankranti: ["Makar Sankranti in Jawai", "a Sankranti trip"],
  tricolour: ["Holiday weekend in Jawai", "a holiday weekend trip"],
  valentine: ["Valentine's week in Jawai", "a trip for two"],
  holi: ["Holi in Jawai", "a Holi trip"],
  summer: ["Summer holidays in Jawai", "a summer trip"],
  monsoon: ["Monsoon in Jawai", "a monsoon trip"],
  rakhi: ["Raksha Bandhan in Jawai", "a family trip"],
  wildlifeweek: ["Wildlife Week in Jawai", "a wildlife safari"],
  navratri: ["Navratri in Jawai", "a Navratri trip"],
  diwali: ["Diwali in Jawai", "a Diwali trip"],
  eid: ["Eid in Jawai", "an Eid holiday trip"],
  childrensday: ["Children's Day in Jawai", "a family safari"],
  weekend: ["This weekend in Jawai", "a weekend safari"],
  holiday: ["This long weekend", "a long-weekend trip"],
};

export function coreOf(key) {
  const c = THEME_CORE[key] || THEME_CORE.custom;
  return { stripBg: c[0], stripFg: c[1], stripAccent: c[2], ramp: c[3] ? [c[3], c[4], c[5], c[6]] : null, sky: c[7] ? `linear-gradient(to bottom, ${c[7]})` : null };
}

// Brand accent colours swapped for the theme's (Tailwind v4 reads them
// from these variables, so every saffron button and link follows).
export function themeVars(theme) {
  if (!theme || !theme.recolor) return undefined;
  const { ramp } = coreOf(theme.preset);
  if (!ramp) return undefined;
  const [c400, c500, c600, c700] = ramp;
  return {
    "--color-saffron-50": `color-mix(in oklab, ${c500} 10%, white)`,
    "--color-saffron-400": c400,
    "--color-saffron-500": c500,
    "--color-saffron-600": c600,
    "--color-saffron-700": c700,
  };
}

// Relative luminance of a #rrggbb colour (WCAG), 1 for anything else.
export function luminance(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 1;
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// Card and button colours for the home page card, from the theme's accent.
export function cardColours(theme) {
  const { ramp, stripBg, stripFg, stripAccent } = coreOf(theme.preset);
  const ink = luminance(stripBg) < luminance(stripFg) ? stripBg : stripFg; // the darker strip colour
  return {
    bg: `color-mix(in oklab, ${ramp ? ramp[1] : stripAccent} 9%, #fffdf9)`,
    ring: `color-mix(in oklab, ${ramp ? ramp[1] : stripAccent} 32%, white)`,
    ink: luminance(ink) < 0.12 ? ink : "#1c1917",
    accent: ramp ? ramp[3] : "#a84f15",
    btn: ramp ? ramp[2] : "#b85614",
    btnInk: "#ffffff",
  };
}
