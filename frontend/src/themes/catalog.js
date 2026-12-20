// Every site theme's decoration (loaded only when a theme is on, and in
// Admin > Site themes). Colours of the strip and the accent swap are in
// themes/core.js; this file says how each theme decorates a page:
//
// look, ink, fills   how its sketches are drawn on the light page (Motif.jsx
//                    LOOKS) and their three colours; dark: the same on a dark
//                    background (home page sky), ink must be light there
// garland            what hangs under the top strip, and its colours
// fx                 the light effect (snow, confetti, petals, ...) or ""
// side               sketches in the page margins (wide screens)
// frame              how those are mounted: none, sticker, card (on panel),
//                    polaroid, manga (a comic panel)
// sky                sketches in the home page sky and the footer scene sky
// scene              the strip of landscape over the footer: ground shape
//                    and what stands on it (drawn as dark silhouettes)
// mascot             the little animal resting on the strip (laptops)
// text               starting text in the editor; dates / weekly: suggested
//                    schedule for occasions
import { SAFARI_TIMES } from "../lib/season";

const pad = (n) => String(n).padStart(2, "0");
const day = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const T = SAFARI_TIMES;

export const CATEGORIES = [
  ["occasion", "Festivals & occasions"],
  ["art", "Art & sketch"],
  ["kids", "Fun & kids"],
  ["wild", "Wild & safari"],
  ["sky", "Sky & nature"],
  ["raj", "Rajasthan"],
  ["retro", "Neon & retro"],
];

export const FX_LABELS = {
  snow: "Falling snow", confetti: "Confetti", rain: "Rain", sparkle: "Sparkles", colors: "Holi colours", kites: "Flying kites",
  petals: "Falling petals", leaves: "Falling leaves", hearts: "Floating hearts", stars: "Twinkling stars", fireflies: "Fireflies",
  bubbles: "Bubbles", dust: "Golden dust", lanterns: "Sky lanterns", balloons: "Balloons", pixels: "Pixel rain", speed: "Speed lines",
  birds: "Flying birds", eyes: "Eyes in the dark",
};

const LINE_DARK = { look: "line", ink: "#fff7ed" };

export const CATALOG = {
  // ------------------------------------------------------------ occasions
  christmas: {
    label: "Christmas", cat: "occasion", blurb: "Fairy lights, snow and pine trees",
    look: "flat", ink: "#14532d", fills: ["#16a34a", "#fef2f2", "#dc2626"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["bulbs", ["#ef4444", "#facc15", "#22c55e", "#60a5fa"]], fx: "snow",
    side: ["pine", "gift", "star", "snowflake"], frame: "none", sky: ["star", "snowflake", "moon"],
    scene: { ground: "hills", items: ["pine", "hut", "pine", "leopard-sit"] },
    dates: (y) => [day(y, 12, 20), day(y, 12, 26)],
    text: {
      ribbon: "Merry Christmas from Jawai",
      headline: "Christmas in the leopard hills",
      message: "Crisp winter mornings, clear light and leopards on the granite: Christmas week is one of the best times for a Jawai safari. Morning slots fill up first, so send us your dates early.",
      cta_label: "Plan my Christmas safari",
    },
  },
  newyear: {
    label: "New Year", cat: "occasion", blurb: "Gold stars, balloons and confetti",
    look: "flat", ink: "#111a3a", fills: ["#f6c453", "#fff7ed", "#a78bfa"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["stars", ["#f6c453", "#c4b5fd", "#ffffff"]], fx: "confetti",
    side: ["balloon", "star", "sparkle", "gift"], frame: "none", sky: ["sparkle", "star", "balloon"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "tent", "acacia"] },
    dates: (y) => [day(y, 12, 27), day(y + 1, 1, 2)],
    text: {
      ribbon: "Happy New Year from Jawai",
      headline: "Start the year with a leopard sunrise",
      message: "Spend New Year in the Aravalli hills: a winter safari at first light and a quiet stay near Jawai Bandh. It is the busiest week of the season, so book your jeep early.",
      cta_label: "Plan my New Year trip",
    },
  },
  sankranti: {
    label: "Makar Sankranti", cat: "occasion", blurb: "Kites over the granite hills",
    look: "flat", ink: "#1e3a8a", fills: ["#f97316", "#fde68a", "#2563eb"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["kites", ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#ec4899"]], fx: "kites",
    side: ["kite", "sun", "kite", "bird"], frame: "none", sky: ["kite", "sun", "kite"],
    scene: { ground: "hills", items: ["hut", "acacia", "temple", "acacia"] },
    dates: (y) => [day(y, 1, 13), day(y, 1, 15)],
    text: {
      ribbon: "Happy Makar Sankranti",
      headline: "Kites over the granite hills",
      message: "Mid-January in Jawai: kites on the rooftops, sesame sweets and cold, clear mornings, right in the peak season for leopard sightings.",
      cta_label: "Plan my January safari",
    },
  },
  tricolour: {
    label: "Republic & Independence Day", cat: "occasion", blurb: "Tricolour flags for the national holidays",
    look: "flat", ink: "#0b3d91", fills: ["#ff9933", "#ffffff", "#138808"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["flags", ["#ff9933", "#ffffff", "#138808"]], fx: "confetti",
    side: ["kite", "balloon", "star", "kite"], frame: "none", sky: ["kite", "balloon", "kite"],
    scene: { ground: "hills", items: ["temple", "acacia", "hut", "acacia"] },
    dates: (y) => {
      const now = new Date().toISOString().slice(0, 10);
      if (now <= day(y, 1, 26)) return [day(y, 1, 24), day(y, 1, 26)];
      if (now <= day(y, 8, 15)) return [day(y, 8, 13), day(y, 8, 15)];
      return [day(y + 1, 1, 24), day(y + 1, 1, 26)];
    },
    text: {
      ribbon: "Celebrate the long weekend in leopard country",
      headline: "A tricolour long weekend in Jawai",
      message: "Republic Day and Independence Day weekends are made for a short escape: two safaris in the granite hills, a night near Jawai Bandh and village life all around. Jeeps go quickly on holiday weekends, so book early.",
      cta_label: "Plan my holiday weekend",
    },
  },
  valentine: {
    label: "Valentine's week", cat: "occasion", blurb: "Hearts and a sunset for two",
    look: "flat", ink: "#881337", fills: ["#fb7185", "#fff1f2", "#be123c"], dark: { look: "flat", ink: "#fff1f2" },
    garland: ["hearts", ["#fb7185", "#f43f5e", "#fda4af"]], fx: "hearts",
    side: ["heart", "balloon", "butterfly", "heart"], frame: "none", sky: ["heart", "moon", "star"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "tent", "acacia"] },
    dates: (y) => [day(y, 2, 10), day(y, 2, 14)],
    text: {
      ribbon: "Valentine's week: a sunset safari for two",
      headline: "Romance in the granite hills",
      message: "Watch the sun go down over Jawai Bandh from an open jeep, then stay somewhere quiet under a sky full of stars. Ask us about private safaris and stays for couples.",
      cta_label: "Plan a trip for two",
    },
  },
  holi: {
    label: "Holi", cat: "occasion", blurb: "Clouds of colour and bright splashes",
    look: "flat", ink: "#6d1b7b", fills: ["#f472b6", "#fde047", "#22d3ee"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["flags", ["#f472b6", "#facc15", "#22d3ee", "#a78bfa", "#4ade80"]], fx: "colors",
    side: ["splat", "peacock", "splat", "balloon"], frame: "none", sky: ["splat", "balloon", "splat"],
    scene: { ground: "hills", items: ["hut", "acacia", "temple", "hut"] },
    dates: null,
    text: {
      ribbon: "Happy Holi from Jawai",
      headline: "Holi in the land of leopards",
      message: "Play Holi in a Rajasthani village and spend the cool spring mornings on safari. March is still pleasant in Jawai, and the trails are quieter than in winter.",
      cta_label: "Plan my Holi trip",
    },
  },
  summer: {
    label: "Summer holidays", cat: "occasion", blurb: "Sunshine, ice cream and early starts",
    look: "flat", ink: "#0c4a6e", fills: ["#fbbf24", "#ecfeff", "#0ea5e9"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["flags", ["#f97316", "#0ea5e9", "#facc15", "#ec4899"]], fx: "dust",
    side: ["sun", "icecream", "camel", "sun"], frame: "sticker", sky: ["sun", "bird", "cloud"],
    scene: { ground: "dunes", items: ["camel", "acacia", "hut", "acacia"] },
    dates: (y) => [day(y, 5, 1), day(y, 6, 30)],
    text: {
      ribbon: "Summer holidays: early-morning safaris in Jawai",
      headline: "Summer safaris, sunrise starts",
      message: `In summer we head out at first light, when it is cool and leopards are most active. Morning safaris start around ${T.morning}; the hot afternoons are for resting at your stay.`,
      cta_label: "See safaris",
      cta_url: "/safaris",
    },
  },
  monsoon: {
    label: "Monsoon", cat: "occasion", blurb: "Rain, clouds and green hills",
    look: "watercolor", ink: "#134e4a", fills: ["#34d399", "#e0f2fe", "#0ea5e9"],
    garland: ["drops", ["#7dd3fc", "#38bdf8", "#bae6fd"]], fx: "rain",
    side: ["cloud", "leaf", "peacock", "lotus"], frame: "none", sky: ["cloud", "bird", "cloud"],
    scene: { ground: "water", items: ["heron", "acacia", "croc", "acacia"] },
    dates: (y) => [day(y, 7, 1), day(y, 9, 15)],
    text: {
      ribbon: "Monsoon in Jawai",
      headline: "Green hills, a full dam and fewer crowds",
      message: "From July to September the hills turn green and Jawai Bandh fills up. Safaris run when the weather allows, with fewer jeeps on the trails.",
      cta_label: "Plan a monsoon trip",
    },
  },
  rakhi: {
    label: "Raksha Bandhan", cat: "occasion", blurb: "Rakhi tassels and marigolds",
    look: "flat", ink: "#7c2d12", fills: ["#f59e0b", "#fff7ed", "#dc2626"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["tassels", ["#dc2626", "#f59e0b", "#facc15"]], fx: "petals",
    side: ["mandala", "lotus", "gift", "mandala"], frame: "none", sky: ["lantern", "star", "lantern"],
    scene: { ground: "hills", items: ["temple", "hut", "acacia", "hut"] },
    dates: null,
    text: {
      ribbon: "Happy Raksha Bandhan from Jawai",
      headline: "A Rakhi trip with your brothers and sisters",
      message: "Make Raksha Bandhan a family trip: a private jeep for everyone, a leopard safari in the hills and a stay with room for the whole family.",
      cta_label: "Plan a family safari",
    },
  },
  wildlifeweek: {
    label: "Wildlife Week", cat: "occasion", blurb: "Paw prints, binoculars and field notes",
    look: "pencil", ink: "#365314", fills: ["#a3e635", "#fefce8", "#ca8a04"],
    garland: ["paws", ["#365314"]], fx: "leaves",
    side: ["leopard-face", "binoculars", "owl", "paw"], frame: "none", sky: ["bird", "sun", "butterfly"],
    scene: { ground: "rocks", items: ["leopard-sit", "acacia", "croc", "acacia"] },
    dates: (y) => [day(y, 10, 2), day(y, 10, 8)],
    text: {
      ribbon: "Wildlife Week: leopards, crocodiles and birds of Jawai",
      headline: "Wildlife Week in Jawai",
      message: "Jawai is home to leopards living alongside villagers, mugger crocodiles in the dam and flocks of migratory birds. Join a safari with a local tracker and see it for yourself.",
      cta_label: "See safaris",
      cta_url: "/safaris",
    },
  },
  navratri: {
    label: "Navratri", cat: "occasion", blurb: "Mirror work, dandiya and garba colours",
    look: "flat", ink: "#6b0f3a", fills: ["#f472b6", "#fde68a", "#ea580c"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["mirrors", ["#ea580c", "#db2777", "#facc15"]], fx: "petals",
    side: ["dandiya", "mandala", "peacock", "lantern"], frame: "none", sky: ["mandala", "star", "lantern"],
    scene: { ground: "hills", items: ["temple", "hut", "acacia", "hut"] },
    dates: null,
    text: {
      ribbon: "Happy Navratri from Jawai",
      headline: "Garba nights and leopard mornings",
      message: "Navratri in Rajasthan means music, colour and nine nights of celebration. Pair it with cool autumn safaris at sunrise, just as the new season begins.",
      cta_label: "Plan my Navratri trip",
    },
  },
  diwali: {
    label: "Diwali", cat: "occasion", blurb: "Diyas, lanterns and a marigold toran",
    look: "flat", ink: "#5a1330", fills: ["#fbbf24", "#fff7ed", "#ea580c"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["toran", ["#16a34a", "#f59e0b", "#ea580c"]], fx: "lanterns",
    side: ["diya", "lantern", "mandala", "diya"], frame: "none", sky: ["lantern", "star", "lantern"],
    scene: { ground: "hills", items: ["temple", "hut", "acacia", "hut"] },
    dates: null,
    text: {
      ribbon: "Happy Diwali from Jawai",
      headline: "Diwali holidays in Jawai",
      message: "Celebrate the festival of lights in rural Rajasthan: lamps in the villages around the dam, festive sweets and the first cool safari mornings of the season.",
      cta_label: "Plan my Diwali trip",
    },
  },
  eid: {
    label: "Eid", cat: "occasion", blurb: "Crescent moon, stars and lanterns",
    look: "flat", ink: "#064e3b", fills: ["#fbbf24", "#ecfdf5", "#10b981"], dark: { look: "gold", ink: "#fde68a" },
    garland: ["lanterns", ["#fbbf24", "#34d399", "#fde68a"]], fx: "stars",
    side: ["lantern", "moon", "star", "lantern"], frame: "none", sky: ["moon", "star", "lantern"],
    scene: { ground: "dunes", items: ["camel", "acacia", "temple", "acacia"] },
    dates: null,
    text: {
      ribbon: "Eid Mubarak from Jawai",
      headline: "Eid holidays in leopard country",
      message: "Spend the Eid holidays in the Aravalli hills: private jeep safaris, quiet stays near Jawai Bandh and wide open skies.",
      cta_label: "Plan my holiday",
    },
  },
  childrensday: {
    label: "Children's Day", cat: "occasion", blurb: "Balloons, rockets and crayon colours",
    look: "crayon", ink: "#4c1d95", fills: ["#f472b6", "#fde047", "#38bdf8"], dark: { look: "crayon", ink: "#fff7ed" },
    garland: ["flags", ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"]], fx: "balloons",
    side: ["balloon", "rocket", "icecream", "kite"], frame: "sticker", sky: ["balloon", "rocket", "star"],
    scene: { ground: "hills", items: ["tent", "acacia", "leopard-sit", "acacia"] },
    dates: (y) => [day(y, 11, 12), day(y, 11, 14)],
    text: {
      ribbon: "Children's Day: safaris made for young explorers",
      headline: "Little explorers, big cats",
      message: "Kids love spotting leopards on the rocks, crocodiles in the dam and peacocks on the trails. Our family safaris have comfortable timings and patient guides.",
      cta_label: "Plan a family safari",
    },
  },
  weekend: {
    label: "Sunday / weekend", cat: "occasion", blurb: "Sunrise jeeps every weekend",
    look: "flat", ink: "#2a1a33", fills: ["#ef8f35", "#fff5ea", "#a84f15"],
    garland: ["pennants", ["#ef8f35", "#2a1a33", "#f6b25e"]], fx: "",
    side: ["sun", "jeep", "binoculars", "bird"], frame: "none", sky: ["sun", "bird", "cloud"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "acacia", "hut"] },
    weekly: [0, 6],
    text: {
      ribbon: "Weekend safaris are running",
      headline: "Make this weekend a sunrise safari",
      message: `Morning safaris leave at ${T.morning} and evening drives at ${T.evening}, about ${T.duration} each. Message us and we will check a jeep for you.`,
      cta_label: "See safaris",
      cta_url: "/safaris",
    },
  },
  holiday: {
    label: "Long weekend", cat: "occasion", blurb: "Road-trip pennants and a tent",
    look: "flat", ink: "#2a1a33", fills: ["#f6b25e", "#fbf7f1", "#a84f15"],
    garland: ["pennants", ["#2a1a33", "#ef8f35", "#fbf7f1"]], fx: "",
    side: ["tent", "compass", "camera", "pin"], frame: "none", sky: ["bird", "cloud", "sun"],
    scene: { ground: "hills", items: ["tent", "acacia", "leopard-sit", "acacia"] },
    dates: null,
    text: {
      ribbon: "Long weekend? Escape to Jawai",
      headline: "A long-weekend escape to leopard country",
      message: "Jawai is about 3 hours by road from Udaipur and Jodhpur. Two safaris and a night in the hills fit easily into a long weekend.",
      cta_label: "Plan my weekend",
    },
  },
  custom: {
    label: "Custom", cat: "occasion", blurb: "Your own text in the brand colours",
    look: "flat", ink: "#2a1a33", fills: ["#ef8f35", "#fff5ea", "#a84f15"],
    garland: ["flags", ["#ef8f35", "#f6b25e", "#2a1a33"]], fx: "sparkle",
    side: ["sparkle", "leopard-sit", "star", "acacia"], frame: "none", sky: ["star", "sparkle", "moon"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "acacia", "hut"] },
    dates: null,
    text: { ribbon: "", headline: "", message: "", cta_label: "" },
  },

  // --------------------------------------------------------- art & sketch
  sketchbook: {
    label: "Sketchbook", cat: "art", blurb: "Pencil sketches and washi tape on lined paper",
    look: "pencil", ink: "#3f3a36", fills: ["#f6b25e", "#ffffff", "#a8a29e"],
    garland: ["tape", ["#fde68a", "#bfdbfe", "#fbcfe8", "#bbf7d0"]], fx: "",
    side: ["leopard-sit", "binoculars", "acacia", "camera"], frame: "none", sky: ["bird", "cloud", "sun"],
    scene: { ground: "rocks", items: ["acacia", "leopard-sit", "hut", "acacia"] },
    text: {
      ribbon: "From our field sketchbook: leopard season is on in Jawai",
      headline: "Sketches from leopard country",
      message: `Granite hills, open jeeps and a leopard resting on a warm rock: Jawai looks like a page from a field sketchbook. Morning safaris start around ${T.morning}, evening drives around ${T.evening}.`,
      cta_label: "Plan my safari",
    },
  },
  inkwash: {
    label: "Ink & brush", cat: "art", blurb: "Calm brush strokes, a red seal and falling blossom",
    look: "brush", ink: "#1c1917", fills: ["#78716c", "#fafaf9", "#b91c1c"],
    garland: ["brush", ["#1c1917", "#b91c1c"]], fx: "petals",
    side: ["acacia", "bird", "moon", "leopard-sit"], frame: "none", sky: ["moon", "bird", "cloud"],
    scene: { ground: "rocks", items: ["acacia", "leopard-sit", "heron", "acacia"] },
    text: {
      ribbon: "Quiet mornings, granite hills and leopards",
      headline: "The calm side of the wild",
      message: "Jawai is not about crowds of jeeps. It is a few quiet hours in the hills with a local tracker, waiting for a leopard to appear on the rocks.",
      cta_label: "Plan my safari",
    },
  },
  manga: {
    label: "Manga action", cat: "art", blurb: "Comic panels, halftone dots and speed lines",
    look: "ink", ink: "#0a0a0a", fills: ["#facc15", "#ffffff", "#dc2626"], dark: { look: "line", ink: "#fde047" },
    garland: ["halftone", ["#0a0a0a", "#dc2626"]], fx: "speed",
    side: ["leopard-face", "burst", "eyes", "jeep"], frame: "manga", sky: ["burst", "sparkle", "burst"],
    scene: { ground: "rocks", items: ["leopard-sit", "acacia", "jeep", "acacia"] },
    text: {
      ribbon: "Leopard spotted! Book your jeep before the next episode",
      headline: "Every safari is a new episode",
      message: "A leopard on the ridge, a crocodile in the dam, a peacock taking off: Jawai safaris are full of action. Your own jeep, your own driver and a tracker who knows the hills.",
      cta_label: "Start my adventure",
    },
  },
  watercolor: {
    label: "Watercolour", cat: "art", blurb: "Soft washes in pink and blue",
    look: "watercolor", ink: "#475569", fills: ["#f9a8d4", "#bfdbfe", "#fdba74"],
    garland: ["blots", ["#f9a8d4", "#93c5fd", "#fdba74", "#c4b5fd"]], fx: "petals",
    side: ["butterfly", "lotus", "bird", "leaf"], frame: "none", sky: ["cloud", "bird", "sun"],
    scene: { ground: "water", items: ["acacia", "heron", "hut", "acacia"] },
    text: {
      ribbon: "Soft light, pink hills: golden hours in Jawai",
      headline: "Painted skies over Jawai Bandh",
      message: "Sunrise and sunset paint the granite hills pink and gold. Our safaris run in exactly that light, the best time to see and photograph leopards.",
      cta_label: "Plan my safari",
    },
  },
  blueprint: {
    label: "Blueprint", cat: "art", blurb: "Planner's grid, rulers and white line drawings",
    look: "blueprint", ink: "#e0f2fe", fills: ["#93c5fd", "#1e3a8a", "#e0f2fe"], light: { look: "line", ink: "#1e3a8a" },
    garland: ["ruler", ["#1e3a8a"]], fx: "",
    side: ["jeep", "compass", "binoculars", "leopard-sit"], frame: "card", panel: "#1e3a8a", sky: ["compass", "constellation", "telescope"],
    scene: { ground: "hills", items: ["acacia", "tent", "acacia", "leopard-sit"] },
    text: {
      ribbon: "Plan it right: timings, prices and routes for Jawai safaris",
      headline: "Your Jawai trip, planned to the minute",
      message: `Morning safaris start around ${T.morning} and evening drives around ${T.evening}, about ${T.duration} each. Work out your price in a minute with our calculator.`,
      cta_label: "Open the price calculator",
    },
  },
  vintage: {
    label: "Vintage postcard", cat: "art", blurb: "Stamps, sepia and old postcards",
    look: "stitch", ink: "#4a3426", fills: ["#d6a77a", "#f1e4cf", "#9a3412"],
    garland: ["scallop", ["#d6a77a", "#9a3412"]], fx: "dust",
    side: ["stamp", "camel", "polaroid", "compass"], frame: "polaroid", sky: ["bird", "sun", "cloud"],
    scene: { ground: "dunes", items: ["camel", "temple", "acacia", "hut"] },
    text: {
      ribbon: "Greetings from Jawai, Rajasthan",
      headline: "A postcard from leopard country",
      message: "Old temples, shepherds with their flocks, a dam full of crocodiles and leopards on the granite: Jawai feels like a postcard from another time.",
      cta_label: "Plan my trip",
    },
  },
  minimal: {
    label: "Clean minimal", cat: "art", blurb: "Fine lines and lots of white space",
    look: "line", ink: "#1c1917", fills: ["#e7e5e4", "#ffffff", "#a84f15"],
    garland: ["dots", ["#1c1917", "#a84f15"]], fx: "",
    side: ["leopard-lying", "acacia"], frame: "none", sky: ["moon", "bird"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit"] },
    text: {
      ribbon: "Private leopard safaris in Jawai. Simple to plan.",
      headline: "Simply Jawai",
      message: "One jeep, one driver, one tracker and the granite hills. Tell us your dates and we will take care of the rest.",
      cta_label: "Plan my safari",
    },
  },
  papercut: {
    label: "Paper cut", cat: "art", blurb: "Layered paper hills with soft shadows",
    look: "paper", ink: "#7c2d12", fills: ["#fdba74", "#fff7ed", "#c2410c"],
    garland: ["scallop", ["#fdba74", "#c2410c"]], fx: "leaves",
    side: ["acacia", "sun", "bird", "leopard-sit"], frame: "none", sky: ["cloud", "sun", "bird"],
    scene: { ground: "hills", items: ["acacia", "hut", "leopard-sit", "acacia"] },
    text: {
      ribbon: "Layer upon layer of granite hills",
      headline: "Hills, layers and leopards",
      message: "Ridge after ridge of granite rolls away from Jawai Bandh, and every one of them can hide a leopard. Explore them with a local team.",
      cta_label: "Plan my safari",
    },
  },

  // ----------------------------------------------------------- fun & kids
  cartoon: {
    label: "Cartoon jungle", cat: "kids", blurb: "Bold outlines, stickers and bubbles",
    look: "flat", ink: "#1c1917", fills: ["#facc15", "#ffffff", "#22c55e"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["flags", ["#facc15", "#22c55e", "#3b82f6", "#ef4444"]], fx: "bubbles",
    side: ["leopard-face", "butterfly", "sun", "owl"], frame: "sticker", sky: ["cloud", "sun", "bird"],
    scene: { ground: "grass", items: ["acacia", "leopard-sit", "jeep", "acacia"] },
    text: {
      ribbon: "Spot the leopard! Family safaris are on in Jawai",
      headline: "Big cats, big smiles",
      message: "A jeep ride through the hills, a leopard on the rocks and a crocodile in the water: Jawai is an adventure kids talk about for years.",
      cta_label: "Plan a family safari",
    },
  },
  crayon: {
    label: "Kids' crayon", cat: "kids", blurb: "Wobbly crayon drawings in bright colours",
    look: "crayon", ink: "#1e3a8a", fills: ["#f97316", "#fde047", "#3b82f6"], dark: { look: "crayon", ink: "#fff7ed" },
    garland: ["flags", ["#f97316", "#facc15", "#3b82f6", "#22c55e"]], fx: "stars",
    side: ["sun", "leopard-face", "rocket", "butterfly"], frame: "none", sky: ["sun", "cloud", "star"],
    scene: { ground: "grass", items: ["hut", "acacia", "leopard-sit", "acacia"] },
    text: {
      ribbon: "Little explorers welcome: family safaris in Jawai",
      headline: "Draw your own leopard adventure",
      message: "Kids love Jawai: open jeeps, leopards on the rocks, peacocks and camels on the road. We plan easy timings for families.",
      cta_label: "Plan a family safari",
    },
  },
  chalkboard: {
    label: "Chalkboard", cat: "kids", blurb: "Chalk doodles on a green board",
    look: "chalk", ink: "#f5f5f4", fills: ["#fde68a", "#f5f5f4", "#93c5fd"], light: { look: "line", ink: "#1f2f2a" },
    garland: ["chalk", ["#1f2f2a"]], fx: "dust",
    side: ["leopard-sit", "compass", "owl", "star"], frame: "card", panel: "#1f2f2a", sky: ["star", "moon", "constellation"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "hut", "acacia"] },
    text: {
      ribbon: "Safari school: get to know the leopards of Jawai",
      headline: "Today's lesson: leopards",
      message: "In Jawai, leopards live alongside Rabari shepherds and their flocks. Read our guides before you come, then see it all from an open jeep.",
      cta_label: "Read the Jawai guide",
      cta_url: "/jawai-guide",
    },
  },
  pixel: {
    label: "8-bit pixel", cat: "kids", blurb: "Retro game sprites and pixel rain",
    look: "flat", ink: "#111827", fills: ["#a3e635", "#f472b6", "#facc15"],
    garland: ["pixels", ["#a3e635", "#f472b6", "#facc15", "#22d3ee"]], fx: "pixels",
    side: ["px-leopard", "px-star", "px-heart", "px-cloud"], frame: "none", sky: ["px-star", "px-cloud", "px-sun"],
    scene: { ground: "hills", items: ["px-leopard", "px-cloud"] }, mascot: "px-leopard",
    text: {
      ribbon: "Level up: leopard safari unlocked in Jawai",
      headline: "Player one: leopard spotter",
      message: "Your mission: find the leopard on the granite. Power-ups: an open jeep, a local tracker and the golden hour. Lives: unlimited sunrises.",
      cta_label: "Plan my safari",
    },
  },
  popart: {
    label: "Pop art", cat: "kids", blurb: "Comic dots, bursts and bright red",
    look: "flat", ink: "#111827", fills: ["#fde047", "#ffffff", "#ef4444"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["halftone", ["#b91c1c", "#facc15"]], fx: "confetti",
    side: ["burst", "leopard-face", "splat", "heart"], frame: "sticker", sky: ["burst", "star", "burst"],
    scene: { ground: "rocks", items: ["leopard-sit", "acacia", "burst", "acacia"] },
    text: {
      ribbon: "WOW! Leopards on the rocks in Jawai",
      headline: "Pow! A leopard on the ridge",
      message: "Bold hills, bright skies and big cats: a Jawai safari is anything but ordinary. Book your private jeep today.",
      cta_label: "Plan my safari",
    },
  },

  // -------------------------------------------------------- wild & safari
  safari: {
    label: "Safari trail", cat: "wild", blurb: "Khaki pennants, jeeps and binoculars",
    look: "flat", ink: "#3f3a24", fills: ["#d6a35c", "#fef3c7", "#65a30d"],
    garland: ["pennants", ["#a16207", "#65a30d", "#fef3c7"]], fx: "dust",
    side: ["jeep", "binoculars", "acacia", "camera"], frame: "none", sky: ["bird", "sun", "bird"],
    scene: { ground: "rocks", items: ["acacia", "leopard-sit", "acacia", "hut"] },
    text: {
      ribbon: "Leopard season is on: book your safari in Jawai",
      headline: "On the leopard trail",
      message: `Private open jeeps, local trackers and the granite hills at first light. Morning safaris start around ${T.morning}, evening drives around ${T.evening}.`,
      cta_label: "See safaris",
      cta_url: "/safaris",
    },
  },
  leopard: {
    label: "Leopard spots", cat: "wild", blurb: "Rosettes, paw prints and eyes in the dark",
    look: "flat", ink: "#1c1917", fills: ["#f59e0b", "#fef3c7", "#1c1917"], dark: { look: "flat", ink: "#1c1917" },
    garland: ["rosettes", ["#f59e0b", "#1c1917"]], fx: "eyes",
    side: ["leopard-face", "rosette", "paw", "leopard-sit"], frame: "none", sky: ["moon", "eyes"],
    scene: { ground: "rocks", items: ["leopard-sit", "acacia", "leopard-lying", "acacia"] },
    text: {
      ribbon: "Leopards are active in the hills this week",
      headline: "Spot the rosettes",
      message: "Jawai's leopards rest on the granite and come out in the soft light of morning and evening. A local tracker knows where to look.",
      cta_label: "See recent sightings",
      cta_url: "/sightings",
    },
  },
  explorer: {
    label: "Explorer's journal", cat: "wild", blurb: "Maps, compass and polaroids",
    look: "pencil", ink: "#4a3426", fills: ["#d6a77a", "#fef3c7", "#b91c1c"],
    garland: ["rope", ["#8b5a2b", "#b91c1c", "#fef3c7"]], fx: "",
    side: ["compass", "trail", "telescope", "tent"], frame: "polaroid", sky: ["bird", "compass", "cloud"],
    scene: { ground: "dunes", items: ["tent", "acacia", "camel", "acacia"] },
    text: {
      ribbon: "Explore Jawai with people who live here",
      headline: "An explorer's guide to Jawai",
      message: "Ancient caves, a dam full of crocodiles, Rabari shepherds and leopards on the rocks. Plan your route with our local team.",
      cta_label: "Read the Jawai guide",
      cta_url: "/jawai-guide",
    },
  },
  birdwatch: {
    label: "Birdwatching", cat: "wild", blurb: "Birds on the wire and wings over the dam",
    look: "watercolor", ink: "#134e4a", fills: ["#2dd4bf", "#fef3c7", "#f97316"],
    garland: ["birds", ["#134e4a"]], fx: "birds",
    side: ["heron", "owl", "peacock", "binoculars"], frame: "none", sky: ["bird", "cloud", "bird"],
    scene: { ground: "water", items: ["heron", "acacia", "croc", "heron"] },
    text: {
      ribbon: "Birding season at Jawai Bandh",
      headline: "Winter birds at Jawai Bandh",
      message: "In winter, Jawai Bandh fills with migratory birds. Add a birding drive by the water to your leopard safari.",
      cta_label: "Plan my safari",
    },
  },
  jungle: {
    label: "Jungle green", cat: "wild", blurb: "Hanging vines, leaves and butterflies",
    look: "flat", ink: "#14532d", fills: ["#4ade80", "#f0fdf4", "#15803d"], dark: { look: "flat", ink: "#f0fdf4" },
    garland: ["vines", ["#15803d", "#4ade80", "#86efac"]], fx: "leaves",
    side: ["leaf", "butterfly", "owl", "leaf"], frame: "none", sky: ["butterfly", "bird", "leaf"],
    scene: { ground: "grass", items: ["acacia", "leopard-sit", "croc", "acacia"] },
    text: {
      ribbon: "Into the wild: leopard safaris in Jawai",
      headline: "Wild, green and full of life",
      message: "After the rains the hills turn green and the wildlife is everywhere. Explore with a local tracker in your own open jeep.",
      cta_label: "Plan my safari",
    },
  },

  // -------------------------------------------------------- sky & nature
  night: {
    label: "Night safari", cat: "sky", blurb: "Moonlight, owls and fireflies",
    look: "flat", ink: "#1e1b4b", fills: ["#818cf8", "#e0e7ff", "#fde68a"], dark: { look: "line", ink: "#e0e7ff" },
    garland: ["constellation", ["#4338ca", "#f59e0b"]], fx: "fireflies",
    side: ["owl", "moon", "eyes", "star"], frame: "card", panel: "#0b1026", sky: ["moon", "constellation", "star"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "acacia", "hut"] },
    text: {
      ribbon: "Evening safaris: leopards come out as the light fades",
      headline: "When the hills go quiet",
      message: `Evening drives start around ${T.evening} and run into the blue hour, when leopards get active and the stars come out over Jawai.`,
      cta_label: "See safari timings",
      cta_url: "/jawai-guide/jawai-safari-timings",
    },
  },
  golden: {
    label: "Golden hour", cat: "sky", blurb: "Warm sun, long shadows and glowing dust",
    look: "watercolor", ink: "#7c2d12", fills: ["#fbbf24", "#fff7ed", "#ea580c"], dark: { look: "flat", ink: "#fff7ed" },
    garland: ["beads", ["#f59e0b", "#ea580c", "#fde68a"]], fx: "dust",
    side: ["sun", "bird", "acacia", "camel"], frame: "none", sky: ["sun", "bird", "cloud"],
    scene: { ground: "dunes", items: ["acacia", "camel", "leopard-sit", "acacia"] },
    text: {
      ribbon: "Golden hour safaris: the best light for leopards",
      headline: "Chasing the golden hour",
      message: "The first and last hours of the day turn Jawai's granite gold, and that is when leopards are most active. Every safari is timed for that light.",
      cta_label: "Plan my safari",
    },
  },
  starry: {
    label: "Starry sky", cat: "sky", blurb: "Constellations, telescopes and shooting stars",
    look: "line", ink: "#0f172a", fills: ["#cbd5e1", "#f8fafc", "#fbbf24"], dark: { look: "line", ink: "#e2e8f0" },
    garland: ["stars", ["#fbbf24", "#94a3b8", "#fde68a"]], fx: "stars",
    side: ["telescope", "constellation", "moon", "star"], frame: "card", panel: "#0f172a", sky: ["constellation", "moon", "star"],
    scene: { ground: "hills", items: ["tent", "acacia", "leopard-sit", "acacia"] },
    text: {
      ribbon: "Stay under the stars in Jawai",
      headline: "A sky full of stars",
      message: "Far from city lights, Jawai's night sky is something to see. Stay in the hills, take an evening safari and look up.",
      cta_label: "See stays",
      cta_url: "/hotels",
    },
  },
  granite: {
    label: "Granite hills", cat: "sky", blurb: "Contour lines and Jawai's ancient rocks",
    look: "line", ink: "#44403c", fills: ["#d6d3d1", "#fafaf9", "#f97316"],
    garland: ["contour", ["#78716c", "#f97316"]], fx: "",
    side: ["contour", "leopard-sit", "hills", "trail"], frame: "none", sky: ["bird", "sun", "cloud"],
    scene: { ground: "rocks", items: ["leopard-sit", "acacia", "temple", "acacia"] },
    text: {
      ribbon: "Granite hills, ancient caves and leopards",
      headline: "Built on granite",
      message: "Jawai's granite hills are millions of years old. Their caves and ledges are home to the leopards you come to see.",
      cta_label: "Plan my safari",
    },
  },

  // ------------------------------------------------------------ Rajasthan
  rajasthani: {
    label: "Rajasthani block print", cat: "raj", blurb: "Indigo, tassels and folk motifs",
    look: "flat", ink: "#1e3a8a", fills: ["#3b82f6", "#fef3c7", "#dc2626"], dark: { look: "flat", ink: "#fef3c7" },
    garland: ["tassels", ["#1e3a8a", "#dc2626", "#f59e0b"]], fx: "petals",
    side: ["mandala", "camel", "paisley", "peacock"], frame: "none", sky: ["kite", "mandala", "kite"],
    scene: { ground: "dunes", items: ["camel", "temple", "hut", "acacia"] },
    text: {
      ribbon: "Padharo mhare des: welcome to Jawai, Rajasthan",
      headline: "Rajasthan's leopard country",
      message: "Blue skies, bright turbans, village temples and leopards on the hills: Jawai is rural Rajasthan at its most colourful.",
      cta_label: "Plan my trip",
    },
  },
  bandhani: {
    label: "Bandhani", cat: "raj", blurb: "Tie-dye dots and mirror work",
    look: "flat", ink: "#7f1d1d", fills: ["#ef4444", "#fef3c7", "#facc15"], dark: { look: "flat", ink: "#fef3c7" },
    garland: ["mirrors", ["#b91c1c", "#facc15", "#16a34a"]], fx: "petals",
    side: ["mandala", "paisley", "peacock", "mandala"], frame: "none", sky: ["mandala", "star", "kite"],
    scene: { ground: "dunes", items: ["temple", "camel", "hut", "acacia"] },
    text: {
      ribbon: "Colours of Rajasthan, leopards of Jawai",
      headline: "Bright as bandhani",
      message: "Red, yellow and saffron in every village, and the gold of the granite at sunrise. Come for the leopards, stay for the colours.",
      cta_label: "Plan my trip",
    },
  },
  mehndi: {
    label: "Mehndi", cat: "raj", blurb: "Henna lace, paisleys and mandalas",
    look: "line", ink: "#7c2d12", fills: ["#fdba74", "#fff7ed", "#9a3412"], dark: { look: "line", ink: "#fdba74" },
    garland: ["henna", ["#7c2d12"]], fx: "petals",
    side: ["paisley", "mandala", "lotus", "peacock"], frame: "none", sky: ["mandala", "paisley", "star"],
    scene: { ground: "hills", items: ["temple", "hut", "acacia", "hut"] },
    text: {
      ribbon: "Celebrate in Jawai: weddings, birthdays and family trips",
      headline: "Celebrations in the hills",
      message: "Planning a celebration? Make it a trip to remember with safaris, stays and a little help from our local team.",
      cta_label: "See celebrations",
      cta_url: "/celebrate",
    },
  },
  phad: {
    label: "Phad folk art", cat: "raj", blurb: "Bold folk-scroll colours and outlines",
    look: "flat", ink: "#3f0d0d", fills: ["#facc15", "#fef9c3", "#dc2626"], dark: { look: "flat", ink: "#fef9c3" },
    garland: ["beads", ["#dc2626", "#facc15", "#15803d"]], fx: "",
    side: ["camel", "peacock", "sun", "elephant"], frame: "none", sky: ["sun", "bird", "peacock"],
    scene: { ground: "dunes", items: ["camel", "hut", "temple", "acacia"] },
    text: {
      ribbon: "Stories of the hills: shepherds, temples and leopards",
      headline: "A land of stories",
      message: "Leopards, temples and the Rabari shepherds who share the hills with them have lived side by side here for generations. Hear their stories on a safari with a local guide.",
      cta_label: "Plan my safari",
    },
  },
  village: {
    label: "Village life", cat: "raj", blurb: "Huts, sheep and a mango-leaf toran",
    look: "crayon", ink: "#78350f", fills: ["#d97706", "#fffbeb", "#65a30d"], dark: { look: "flat", ink: "#fffbeb" },
    garland: ["toran", ["#15803d", "#f59e0b", "#ea580c"]], fx: "dust",
    side: ["sheep", "hut", "camel", "sun"], frame: "none", sky: ["bird", "sun", "kite"],
    scene: { ground: "dunes", items: ["hut", "sheep", "acacia", "hut"] },
    text: {
      ribbon: "Village life and leopards: the real Jawai",
      headline: "Where leopards and villagers share the hills",
      message: "In Jawai, Rabari shepherds and leopards share the same hills. Visit the villages, meet the people and see how they live side by side.",
      cta_label: "Plan my trip",
    },
  },

  // --------------------------------------------------------- neon & retro
  neon: {
    label: "Neon nights", cat: "retro", blurb: "Glowing signs on a night-black panel",
    look: "neon", ink: "#09090b", fills: ["#22d3ee", "#f0abfc", "#a3e635"], dark: { look: "neon", ink: "#09090b" },
    garland: ["neon", ["#22d3ee", "#f0abfc"]], fx: "sparkle",
    side: ["leopard-face", "star", "heart", "burst"], frame: "card", panel: "#09090b", sky: ["star", "moon", "sparkle"],
    scene: { ground: "hills", items: ["acacia", "leopard-sit", "acacia", "tent"] },
    text: {
      ribbon: "Night owls welcome: evening safaris in Jawai",
      headline: "After dark in Jawai",
      message: "Leopards love the twilight. Our evening safaris head out in the late afternoon and come back under the first stars.",
      cta_label: "See safari timings",
      cta_url: "/jawai-guide/jawai-safari-timings",
    },
  },
  retro: {
    label: "Retro sunset", cat: "retro", blurb: "70s stripes, a big sun and road-trip vibes",
    look: "poster", ink: "#1c1917", fills: ["#f97316", "#fde68a", "#be185d"], dark: { look: "poster", ink: "#fff7ed" },
    garland: ["stripes", ["#be185d", "#f97316", "#fbbf24"]], fx: "",
    side: ["sun", "cloud", "camel", "acacia"], frame: "none", sky: ["sun", "bird", "cloud"],
    scene: { ground: "dunes", items: ["acacia", "camel", "leopard-sit", "acacia"] },
    text: {
      ribbon: "Good vibes, golden hills: Jawai road trip season",
      headline: "The road trip to Jawai",
      message: "Jawai is about 3 hours by road from Udaipur and Jodhpur. Roll down the windows and make it a road trip to leopard country.",
      cta_label: "How to reach Jawai",
      cta_url: "/jawai-guide/how-to-reach-jawai",
    },
  },
};

export const THEME_KEYS = Object.keys(CATALOG);
export const catalogOf = (key) => CATALOG[key] || CATALOG.custom;

// Drawing specs for the light page and for a dark background.
export function lightSpec(c) {
  return { look: c.light?.look || c.look, ink: c.light?.ink || c.ink, fills: c.fills };
}
export function darkSpec(c) {
  return { look: c.dark?.look || LINE_DARK.look, ink: c.dark?.ink || LINE_DARK.ink, fills: c.fills };
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Pages the button can open (the admin can also type any /path or https link).
export const LINK_CHOICES = [
  ["/price-calculator", "Plan my safari (price calculator)"],
  ["/safaris", "Safaris"],
  ["/hotels", "Stays"],
  ["/jawai-guide/jawai-safari-timings", "Safari timings guide"],
  ["/jawai-guide/best-time-to-visit", "Best time to visit"],
  ["/jawai-guide", "Jawai guide"],
  ["/jawai-guide/how-to-reach-jawai", "How to reach Jawai"],
  ["/celebrate", "Celebrations"],
  ["/sightings", "Recent sightings"],
  ["/gallery", "Gallery"],
];

// A new theme filled in from a look, with its suggested schedule.
export function themeFromPreset(key, today = new Date()) {
  const c = catalogOf(key);
  const y = today.getFullYear();
  const todayIso = today.toISOString().slice(0, 10);
  let schedule = "always";
  let starts_on = "";
  let ends_on = "";
  let weekdays = [];
  if (c.dates) {
    schedule = "dates";
    [starts_on, ends_on] = c.dates(y);
    if (ends_on < todayIso) [starts_on, ends_on] = c.dates(y + 1); // this year's has passed
  } else if (c.weekly) {
    schedule = "weekly";
    weekdays = c.weekly;
  } else if (c.cat === "occasion") {
    schedule = "dates"; // the festival moves every year: pick the days
  }
  const occasion = c.cat === "occasion";
  return {
    preset: key,
    name: c.dates ? `${c.label} ${starts_on.slice(0, 4)}` : c.label,
    ribbon: c.text.ribbon,
    headline: c.text.headline,
    message: c.text.message,
    cta_label: c.text.cta_label,
    cta_url: c.text.cta_url || (c.text.cta_label ? "/price-calculator" : ""),
    schedule,
    starts_on,
    ends_on,
    weekdays,
    pages: ["*"],
    effects: Boolean(c.fx),
    decor: "full",
    recolor: true,
    show_card: occasion && key !== "custom",
    active: true,
  };
}
