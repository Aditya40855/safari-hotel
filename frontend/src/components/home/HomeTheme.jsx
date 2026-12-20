// The occasion card under the home page hero (Admin > Site themes, "Home
// page card"): crawlable seasonal text in the theme's colours. Used by the
// home page and by the admin preview. The strip, colours and decoration
// come from components/theme/SiteTheme.jsx.
import React from "react";
import { MessageCircle, ArrowRight } from "lucide-react";
import { cardColours, GLYPH_OF, OCCASION } from "../../themes/core";
import { Glyph, ThemeLink, DecorPart } from "../theme/SiteTheme";
import { wa } from "../../lib/contact";

export function ThemeFeature({ theme, className = "", preview = false }) {
  const c = cardColours(theme);
  const art = theme.decor === "full";
  const [eyebrow, occasion] = OCCASION[theme.preset] || ["Now in Jawai", "a trip"];
  return (
    <section aria-labelledby="occasion-heading" className={`@container ${className}`}>
      <div className="relative overflow-hidden rounded-[2rem] p-6 shadow-sm ring-1 @lg:p-9" style={{ background: c.bg, "--tw-ring-color": c.ring }}>
        <DecorPart part="card" theme={theme} eager={preview} />
        <div className={`relative flex flex-col gap-5 @lg:flex-row @lg:items-start ${art ? "@lg:pr-36" : ""}`}>
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: c.btn, color: c.btnInk }}>
            <Glyph name={GLYPH_OF[theme.preset]} size={26} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: c.accent }}>{eyebrow}</p>
            <h2 id="occasion-heading" className="mt-1.5 font-display text-2xl font-semibold tracking-tight @lg:text-3xl" style={{ color: c.ink }}>
              {theme.headline}
            </h2>
            {theme.message && <p className="mt-2.5 max-w-2xl leading-relaxed text-stone-700">{theme.message}</p>}
            <div className="mt-5 flex flex-col gap-3 @lg:flex-row @lg:items-center">
              {theme.cta_label && theme.cta_url && (
                <ThemeLink
                  href={theme.cta_url}
                  className="ju-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-semibold transition hover:brightness-110 active:scale-[0.98]"
                  style={{ background: c.btn, color: c.btnInk }}
                >
                  {theme.cta_label} <ArrowRight size={17} aria-hidden />
                </ThemeLink>
              )}
              <a
                href={wa(`Hello Jawai Unfiltered, I'm planning ${occasion} in Jawai. Please share safari availability.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-6 py-3.5 font-semibold text-stone-800 transition hover:bg-stone-50"
              >
                <MessageCircle size={17} aria-hidden /> Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
