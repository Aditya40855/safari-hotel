// English guide pages that also have a Hindi version, and the way back.
// Drives the hreflang links (components/Language.jsx, in App), the
// "हिंदी में पढ़ें / Read in English" switch and the Hindi guide lists.
// Hindi pages live at /hi + the English path.
import { seasonLabel } from "./season";
import { SEASON_STORIES } from "../data/seasonStories";

export const HINDI_GUIDES = [
  {
    en: "/jawai-guide/safari-pricing-guide",
    hi: "/hi/jawai-guide/safari-pricing-guide",
    title: `जवाई सफारी का खर्च ${seasonLabel()}`,
    blurb: "जीप सफारी की कीमत, होटल और पूरे ट्रिप का बजट",
  },
  {
    en: "/jawai-guide/best-time-to-visit",
    hi: "/hi/jawai-guide/best-time-to-visit",
    title: "जवाई घूमने का सबसे अच्छा समय",
    blurb: "महीने के हिसाब से मौसम और तेंदुआ दिखने की संभावना",
  },
  {
    en: "/jawai-guide/how-to-reach-jawai",
    hi: "/hi/jawai-guide/how-to-reach-jawai",
    title: "जवाई कैसे पहुंचें",
    blurb: "नज़दीकी स्टेशन, एयरपोर्ट और सड़क से दूरी",
  },
  {
    en: "/jawai-guide/jawai-vs-ranthambore-vs-gir",
    hi: "/hi/jawai-guide/jawai-vs-ranthambore-vs-gir",
    title: "जवाई, रणथंभौर या गिर?",
    blurb: "तेंदुआ, बाघ या शेर: कौन-सी सफारी आपके लिए सही है",
  },
  {
    en: "/jawai-guide/jawai-vs-other-safaris",
    hi: "/hi/jawai-guide/jawai-vs-other-safaris",
    title: "जवाई बनाम भारत की दूसरी सफारी",
    blurb: "रणथंभौर, गिर, जैसलमेर और रणकपुर से तुलना",
  },
  ...SEASON_STORIES.map((s) => ({ en: s.en, hi: s.hi, title: s.titleHi, blurb: s.blurbHi })),
];

const EN_TO_HI = Object.fromEntries(HINDI_GUIDES.map((g) => [g.en, g.hi]));
const HI_TO_EN = Object.fromEntries(HINDI_GUIDES.map((g) => [g.hi, g.en]));

export const isHindiPath = (pathname = "") => pathname === "/hi" || pathname.startsWith("/hi/");

// { en, hi, current: "en" | "hi" } for a page with both versions, else null
export function languagePair(pathname = "/") {
  const p = String(pathname).replace(/\/+$/, "") || "/";
  if (EN_TO_HI[p]) return { en: p, hi: EN_TO_HI[p], current: "en" };
  if (HI_TO_EN[p]) return { en: HI_TO_EN[p], hi: p, current: "hi" };
  return null;
}
