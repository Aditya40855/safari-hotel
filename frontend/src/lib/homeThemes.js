// Occasion looks for the home page (Admin > Home theme). The backend stores
// which preset is live and the text (backend/src/siteTheme.js); the colours,
// icon, light effect and starting text of each preset live here.
//
// hero:    background of the home hero (null keeps the normal dusk sky)
// ribbon:  the strip at the top of the home page
// card:    the occasion card under the hero
// effect:  snow | confetti | sparkle | colors | kites | rain | none
// dates:   suggested first / last day for a year (null: pick them, the
//          festival moves every year), weekly: suggested weekday
import { TreePine, PartyPopper, Flame, Palette, Wind, Sunrise, CloudRain, CalendarHeart, Sparkles } from "lucide-react";
import { SAFARI_TIMES } from "./season";

const pad = (n) => String(n).padStart(2, "0");
const day = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

export const PRESETS = {
  christmas: {
    label: "Christmas",
    icon: TreePine,
    effect: "snow",
    hero: "linear-gradient(to bottom, #07140f, #0f2a1d 45%, #5c1a24)",
    ribbon: { bg: "#0f3d26", fg: "#ffffff", accent: "#fecaca" },
    card: { bg: "#f2f8f3", ring: "#cfe6d6", ink: "#0f3d26", accent: "#b91c1c", btn: "#b91c1c", btnInk: "#ffffff" },
    dates: (y) => [day(y, 12, 20), day(y, 12, 26)],
    text: {
      ribbon: "Merry Christmas from Jawai",
      headline: "Christmas in the leopard hills",
      message: "Crisp winter mornings, clear light and leopards on the granite: Christmas week is one of the best times for a Jawai safari. Morning slots fill up first, so send us your dates early.",
      cta_label: "Plan my Christmas safari",
    },
  },
  newyear: {
    label: "New Year",
    icon: PartyPopper,
    effect: "confetti",
    hero: "linear-gradient(to bottom, #05060f, #111a3a 50%, #4a2c5e)",
    ribbon: { bg: "#111a3a", fg: "#ffffff", accent: "#f6c453" },
    card: { bg: "#f6f4ee", ring: "#e4dcc4", ink: "#111a3a", accent: "#a16207", btn: "#111a3a", btnInk: "#f6c453" },
    dates: (y) => [day(y, 12, 27), day(y + 1, 1, 2)],
    text: {
      ribbon: "Happy New Year from Jawai",
      headline: "Start the year with a leopard sunrise",
      message: "Spend New Year in the Aravalli hills: a winter safari at first light and a quiet stay near Jawai Bandh. It is the busiest week of the season, so book your jeep early.",
      cta_label: "Plan my New Year trip",
    },
  },
  diwali: {
    label: "Diwali",
    icon: Flame,
    effect: "sparkle",
    hero: "linear-gradient(to bottom, #12060f, #3a0d24 50%, #8a3a14)",
    ribbon: { bg: "#5a1330", fg: "#ffffff", accent: "#fbbf24" },
    card: { bg: "#fff7e8", ring: "#f5dfb5", ink: "#5a1330", accent: "#b45309", btn: "#9a3412", btnInk: "#ffffff" },
    dates: null,
    text: {
      ribbon: "Happy Diwali from Jawai",
      headline: "Diwali holidays in Jawai",
      message: "Celebrate the festival of lights in rural Rajasthan: lamps in the villages around the dam, festive sweets and the first cool safari mornings of the season.",
      cta_label: "Plan my Diwali trip",
    },
  },
  holi: {
    label: "Holi",
    icon: Palette,
    effect: "colors",
    hero: "linear-gradient(to bottom, #1a0b2e, #5b1a6b 45%, #c2416a)",
    ribbon: { bg: "#6d1b7b", fg: "#ffffff", accent: "#fde047" },
    card: { bg: "#fdf2f8", ring: "#f5cfe2", ink: "#6d1b7b", accent: "#be185d", btn: "#be185d", btnInk: "#ffffff" },
    dates: null,
    text: {
      ribbon: "Happy Holi from Jawai",
      headline: "Holi in the land of leopards",
      message: "Play Holi in a Rajasthani village and spend the cool spring mornings on safari. March is still pleasant in Jawai, and the trails are quieter than in winter.",
      cta_label: "Plan my Holi trip",
    },
  },
  sankranti: {
    label: "Makar Sankranti",
    icon: Wind,
    effect: "kites",
    hero: "linear-gradient(to bottom, #0b1e3a, #1d4e89 55%, #e08a1e)",
    ribbon: { bg: "#1d4e89", fg: "#ffffff", accent: "#fcd34d" },
    card: { bg: "#eff6ff", ring: "#cfe0f7", ink: "#1e3a8a", accent: "#b45309", btn: "#1d4ed8", btnInk: "#ffffff" },
    dates: (y) => [day(y, 1, 13), day(y, 1, 15)],
    text: {
      ribbon: "Happy Makar Sankranti",
      headline: "Kites over the granite hills",
      message: "Mid-January in Jawai: kites on the rooftops, sesame sweets and cold, clear mornings, right in the peak season for leopard sightings.",
      cta_label: "Plan my January safari",
    },
  },
  weekend: {
    label: "Sunday / weekend",
    icon: Sunrise,
    effect: "none",
    hero: null,
    ribbon: { bg: "#ef8f35", fg: "#0f0a17", accent: "#0f0a17" },
    card: { bg: "#fff5ea", ring: "#f5dcc0", ink: "#2a1a33", accent: "#a84f15", btn: "#ef8f35", btnInk: "#0f0a17" },
    weekly: 0,
    text: {
      ribbon: "Sunday safaris are running",
      headline: "Make this Sunday a sunrise safari",
      message: `Morning safaris leave at ${SAFARI_TIMES.morning} and evening drives at ${SAFARI_TIMES.evening}, about ${SAFARI_TIMES.duration} each. Message us and we will check a jeep for you.`,
      cta_label: "See safaris",
      cta_url: "/safaris",
    },
  },
  monsoon: {
    label: "Monsoon",
    icon: CloudRain,
    effect: "rain",
    hero: "linear-gradient(to bottom, #0b1a1f, #1f3b3a 50%, #4d6b4a)",
    ribbon: { bg: "#1f4d45", fg: "#ffffff", accent: "#a7f3d0" },
    card: { bg: "#effaf6", ring: "#c9eadf", ink: "#134e4a", accent: "#0f766e", btn: "#0f766e", btnInk: "#ffffff" },
    dates: (y) => [day(y, 7, 1), day(y, 9, 15)],
    text: {
      ribbon: "Monsoon in Jawai",
      headline: "Green hills, a full dam and fewer crowds",
      message: "From July to September the hills turn green and Jawai Bandh fills up. Safaris run when the weather allows, with fewer jeeps on the trails.",
      cta_label: "Plan a monsoon trip",
    },
  },
  holiday: {
    label: "Long weekend",
    icon: CalendarHeart,
    effect: "none",
    hero: null,
    ribbon: { bg: "#2a1a33", fg: "#ffffff", accent: "#f6b25e" },
    card: { bg: "#fbf7f1", ring: "#e9dcc8", ink: "#2a1a33", accent: "#a84f15", btn: "#2a1a33", btnInk: "#ffffff" },
    dates: null,
    text: {
      ribbon: "Long weekend? Escape to Jawai",
      headline: "A long-weekend escape to leopard country",
      message: "Jawai is about 3 hours by road from Udaipur and Jodhpur. Two safaris and a night in the hills fit easily into a long weekend.",
      cta_label: "Plan my weekend",
    },
  },
  custom: {
    label: "Custom",
    icon: Sparkles,
    effect: "sparkle",
    hero: null,
    ribbon: { bg: "#2a1a33", fg: "#ffffff", accent: "#f6b25e" },
    card: { bg: "#fbf7f1", ring: "#e9dcc8", ink: "#2a1a33", accent: "#a84f15", btn: "#ef8f35", btnInk: "#0f0a17" },
    dates: null,
    text: { ribbon: "", headline: "", message: "", cta_label: "" },
  },
};

export const PRESET_KEYS = Object.keys(PRESETS);
export const presetOf = (key) => PRESETS[key] || PRESETS.custom;

// A new theme filled in from a preset, with the next suggested dates.
export function themeFromPreset(key, today = new Date()) {
  const p = presetOf(key);
  const y = today.getFullYear();
  const todayIso = today.toISOString().slice(0, 10);
  let starts_on = "";
  let ends_on = "";
  if (p.dates) {
    [starts_on, ends_on] = p.dates(y);
    if (ends_on < todayIso) [starts_on, ends_on] = p.dates(y + 1); // this year's has passed
  }
  return {
    preset: key,
    name: p.dates ? `${p.label} ${starts_on.slice(0, 4)}` : p.label,
    ribbon: p.text.ribbon,
    headline: p.text.headline,
    message: p.text.message,
    cta_label: p.text.cta_label,
    cta_url: p.text.cta_url || (p.text.cta_label ? "/price-calculator" : ""),
    schedule: p.weekly !== undefined ? "weekly" : "dates",
    starts_on,
    ends_on,
    weekday: p.weekly !== undefined ? p.weekly : 0,
    effects: p.effect !== "none",
  };
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Pages the button can open (the admin can also type any /path or https link).
export const LINK_CHOICES = [
  ["/price-calculator", "Plan my safari (price calculator)"],
  ["/safaris", "Safaris"],
  ["/hotels", "Stays"],
  ["/jawai-guide/jawai-safari-timings", "Safari timings guide"],
  ["/jawai-guide/best-time-to-visit", "Best time to visit"],
  ["/celebrate", "Celebrations"],
  ["/sightings", "Recent sightings"],
];
