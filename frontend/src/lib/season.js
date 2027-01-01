// Month-aware facts about Jawai, used by the "Jawai this month" block, the
// safari timings guide and month-aware page descriptions.
//
// The month comes from the build: scripts/prerender.mjs sets
// globalThis.__JU_MONTH__ ("2026-12", India time) while rendering and writes
// the same value into every page, so the browser shows exactly what the HTML
// shows. The server rebuilds the site when a new month starts
// (infra/server/scripts/rebuild-site.sh), so every page stays current.

// Our usual safari timings (the team's standard; the exact pickup is confirmed
// the day before and shifts with the season and the hotel's distance).
export const SAFARI_TIMES = {
  morning: "5:30–6:00 AM",
  evening: "3:30–4:00 PM",
  duration: "2–3 hours",
};

// Jawai Bandh, Pali district, Rajasthan (for sunrise / sunset).
const LAT = 25.09;
const LON = 73.15;
const TZ_HOURS = 5.5;

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Typical conditions in Jawai by month. Temperatures are rounded typical
// ranges for the Pali area, not forecasts.
const MONTHS = {
  1: {
    season: "Winter",
    morning: "6–10°C", day: "24–26°C",
    weather: "The coolest month: crisp, clear mornings and warm, sunny afternoons.",
    wear: "A warm jacket, cap and gloves for the open jeep in the morning; layers you can take off by noon.",
    highlights: ["Leopards often rest on sun-warmed rocks on cold mornings", "Migratory birds at Jawai Bandh: flamingos, cranes and geese", "Clear air for landscape photography"],
    tip: "Mornings in an open jeep are cold: the evening safari is the more comfortable choice for children and older guests.",
  },
  2: {
    season: "Late winter",
    morning: "10–14°C", day: "27–30°C",
    weather: "Pleasant days and cool mornings; one of the most comfortable months.",
    wear: "A light jacket or fleece for the morning drive, cotton for the day.",
    highlights: ["Comfortable weather for both safaris", "Migratory birds still at the dam early in the month", "Fewer holiday crowds than December"],
    tip: "A good month to do one morning and one evening safari back to back.",
  },
  3: {
    season: "Spring",
    morning: "15–19°C", day: "32–35°C",
    weather: "Warming up: mild mornings, hot afternoons by the end of the month.",
    wear: "Light cotton, a cap and sunglasses; a thin layer for the early start.",
    highlights: ["Thinner vegetation makes leopards easier to spot on the rocks", "Holi in the villages around Jawai", "Golden evening light on the granite hills"],
    tip: "Book the morning safari for cooler air and active leopards.",
  },
  4: {
    season: "Summer",
    morning: "21–25°C", day: "37–40°C",
    weather: "Hot days; early mornings and late evenings are still pleasant in the jeep.",
    wear: "Breathable cotton, a wide cap, sunglasses and sunscreen. Carry water.",
    highlights: ["Leopards stay close to water and shade, which helps sightings", "Quieter trails and easy availability", "Off-season stay prices at many properties"],
    tip: "Stay indoors at midday and keep the safaris at the edges of the day.",
  },
  5: {
    season: "Peak summer",
    morning: "26–29°C", day: "40–43°C",
    weather: "The hottest month: very hot afternoons, warm early mornings.",
    wear: "Light, loose cotton, a cap, sunglasses and plenty of water.",
    highlights: ["Water sources are few, so animals gather near them", "Very quiet season with easy last-minute bookings"],
    tip: "Choose the morning safari; avoid travelling in the afternoon heat.",
  },
  6: {
    season: "Pre-monsoon",
    morning: "27–30°C", day: "38–41°C",
    weather: "Hot and humid until the first rains, usually late in the month.",
    wear: "Light cotton, a cap and a light rain layer towards the end of the month.",
    highlights: ["First rains turn the hills green", "Dramatic pre-monsoon skies for photography"],
    tip: "Keep a flexible plan: a sudden storm can move a safari to the next slot.",
  },
  7: {
    season: "Monsoon",
    morning: "25–27°C", day: "32–34°C",
    weather: "Monsoon showers; the granite hills turn green.",
    wear: "A rain jacket, quick-dry clothes and shoes with grip.",
    highlights: ["Lush green landscape around Jawai", "Fresh, cool air after the rain", "Very few visitors"],
    tip: "Heavy rain can cancel a drive; we move you to the next dry slot.",
  },
  8: {
    season: "Monsoon",
    morning: "24–26°C", day: "30–32°C",
    weather: "The greenest month, with regular showers and cloudy skies.",
    wear: "A rain jacket, quick-dry clothes and shoes with grip.",
    highlights: ["Green hills, streams and waterfalls around the dam", "Moody, misty light for photography"],
    tip: "Sightings are possible but thicker cover makes them harder: plan two safaris.",
  },
  9: {
    season: "Late monsoon",
    morning: "23–25°C", day: "32–34°C",
    weather: "Rains easing off; Jawai Bandh is usually at its fullest.",
    wear: "Light cotton and a rain layer for the odd shower.",
    highlights: ["Full reservoir and green surroundings", "Pleasant evenings as the rains end"],
    tip: "A quiet, green month before the season starts in October.",
  },
  10: {
    season: "Post-monsoon",
    morning: "18–21°C", day: "32–34°C",
    weather: "The season opens: clear skies, warm days and fresh mornings.",
    wear: "Cotton for the day, a light layer for the morning drive.",
    highlights: ["Start of the main safari season", "Green hills with clear views", "Navratri and Diwali festivities in the villages"],
    tip: "Book early for the Diwali holiday week.",
  },
  11: {
    season: "Early winter",
    morning: "12–16°C", day: "29–31°C",
    weather: "Cool mornings and pleasant sunny days.",
    wear: "A fleece or light jacket for the morning safari.",
    highlights: ["Excellent weather for both safaris", "Migratory birds start arriving at Jawai Bandh", "Clear evening light on the hills"],
    tip: "One of the best months to visit: book jeeps and stays a few weeks ahead.",
  },
  12: {
    season: "Winter",
    morning: "8–12°C", day: "25–27°C",
    weather: "Cool, clear and sunny: peak season, with Christmas and New Year holidays.",
    wear: "A warm jacket, cap and gloves for the morning drive; layers for the day.",
    highlights: ["Leopards bask on the warm rocks in the winter sun", "Migratory birds at Jawai Bandh", "Peak holiday season around Christmas and New Year"],
    tip: "The holiday weeks fill up fast: book your jeep and stay early.",
  },
};

// "2026-12" for today in India, unless the build fixed the month.
export function monthKey() {
  const baked = globalThis.__JU_MONTH__;
  if (typeof baked === "string" && /^\d{4}-\d{2}$/.test(baked)) return baked;
  return new Date(Date.now() + TZ_HOURS * 3600 * 1000).toISOString().slice(0, 7);
}

// Sunrise / sunset in Jawai (NOAA equations), as minutes after midnight, India time.
function sunTimes(year, month, day) {
  const rad = Math.PI / 180;
  const n = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(decl)) - Math.tan(LAT * rad) * Math.tan(decl)) / rad;
  const local = (utcMin) => utcMin + TZ_HOURS * 60;
  return { rise: local(720 - 4 * (LON + ha) - eqTime), set: local(720 - 4 * (LON - ha) - eqTime) };
}

const clock = (mins) => {
  const m = Math.round(mins);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

// "7:19 AM" -> "सुबह 7:19", "5:50 PM" -> "शाम 5:50" (sunrise and sunset on Hindi pages)
export const hindiTime = (t) => `${/AM$/.test(t) ? "सुबह" : "शाम"} ${t.replace(/ [AP]M$/, "")}`;

// Safari season label: October to September. "2026–27" for Oct 2026 – Sep 2027.
export function seasonLabel(key = monthKey()) {
  const [y, m] = key.split("-").map(Number);
  const start = m >= 10 ? y : y - 1;
  return `${start}–${String((start + 1) % 100).padStart(2, "0")}`;
}

// Everything about one month: { key, name, label, season, morning, day, sunrise, sunset, ... }
export function monthInfo(key = monthKey()) {
  const [year, month] = key.split("-").map(Number);
  const sun = sunTimes(year, month, 15);
  return {
    key,
    year,
    month,
    name: MONTH_NAMES[month - 1],
    label: `${MONTH_NAMES[month - 1]} ${year}`,
    ...MONTHS[month],
    sunrise: clock(sun.rise),
    sunset: clock(sun.set),
  };
}

// The whole year from January, for the month-by-month table.
export function yearTable(year = Number(monthKey().slice(0, 4))) {
  return MONTH_NAMES.map((_, i) => monthInfo(`${year}-${String(i + 1).padStart(2, "0")}`));
}
