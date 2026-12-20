// The home page's occasion look (Christmas, New Year, Diwali, every
// Sunday, ...), chosen in Admin > Home theme. Used by the home page and by
// the admin preview:
//   useHomeTheme()  the live theme: baked into the pre-rendered home page,
//                   then refreshed from /api/site/theme
//   ThemeRibbon     strip at the top of the page
//   ThemeEffect     light snow / confetti / sparkles / ... over the hero
//                   (skipped when the visitor prefers reduced motion)
//   ThemeFeature    the occasion card under the hero: crawlable seasonal text
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, ArrowRight } from "lucide-react";
import { getSiteTheme } from "../../lib/api";
import { presetOf } from "../../lib/homeThemes";
import { wa } from "../../lib/contact";

let fetched; // undefined until /api/site/theme answered once in this visit

function baked() {
  const data = globalThis.__JU_DATA__;
  return data && Object.prototype.hasOwnProperty.call(data, "theme") ? data.theme || null : undefined;
}

export function useHomeTheme() {
  const [theme, setTheme] = useState(() => (fetched !== undefined ? fetched : baked() ?? null));
  useEffect(() => {
    let off = false;
    getSiteTheme()
      .then((r) => {
        fetched = r?.theme || null;
        if (!off) setTheme(fetched);
      })
      .catch(() => {});
    return () => { off = true; };
  }, []);
  return theme;
}

// The theme's button: a page of this site, or an outside https link.
function ThemeLink({ href, className, style, children }) {
  if (/^https:\/\//i.test(href)) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>{children}</a>;
  }
  return <Link to={href} className={className} style={style}>{children}</Link>;
}

export function ThemeRibbon({ theme, preview = false }) {
  const p = presetOf(theme.preset);
  const Icon = p.icon;
  const text = theme.ribbon || theme.headline;
  return (
    <div className="relative z-20" style={{ background: p.ribbon.bg, color: p.ribbon.fg }}>
      <div className={`mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-center ${preview ? "py-2 text-xs" : "py-2.5 text-sm"}`}>
        <span className="inline-flex items-center gap-2 font-semibold">
          <Icon size={preview ? 14 : 16} aria-hidden style={{ color: p.ribbon.accent }} className="shrink-0" />
          {text}
        </span>
        {theme.cta_label && theme.cta_url && (
          <ThemeLink href={theme.cta_url} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4" style={{ color: p.ribbon.accent }}>
            {theme.cta_label} <ArrowRight size={14} aria-hidden />
          </ThemeLink>
        )}
      </div>
    </div>
  );
}

// Same numbers on every render (no Math.random), so nothing jumps.
const rnd = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const CONFETTI = ["#f6c453", "#f472b6", "#60a5fa", "#34d399", "#fb923c", "#ffffff"];
const HOLI = ["#f472b6", "#facc15", "#22d3ee", "#a78bfa", "#fb7185", "#4ade80"];
const KITES = [["#ef4444", "#facc15"], ["#22c55e", "#3b82f6"], ["#f97316", "#ec4899"], ["#a855f7", "#facc15"], ["#06b6d4", "#f43f5e"]];

function particles(effect, dense) {
  const n = (k) => Math.round(k * (dense ? 1 : 0.6));
  switch (effect) {
    case "snow":
      return Array.from({ length: n(40) }, (_, i) => {
        const size = 2 + rnd(i, 2) * 4;
        return (
          <span key={i} className="ju-fx-col" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${9 + rnd(i, 3) * 8}s`, animationDelay: `${-rnd(i, 4) * 16}s` }}>
            <span className="ju-fx-sway block rounded-full bg-white" style={{ width: size, height: size, opacity: 0.45 + rnd(i, 5) * 0.5, animationDuration: `${3 + rnd(i, 6) * 3}s` }} />
          </span>
        );
      });
    case "confetti":
      return Array.from({ length: n(36) }, (_, i) => (
        <span key={i} className="ju-fx-col" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${7 + rnd(i, 3) * 6}s`, animationDelay: `${-rnd(i, 4) * 13}s` }}>
          <span className="ju-fx-spin block rounded-[1px]" style={{ width: 5, height: 9, background: CONFETTI[i % CONFETTI.length], opacity: 0.85, animationDuration: `${1.5 + rnd(i, 6) * 2}s` }} />
        </span>
      ));
    case "rain":
      return Array.from({ length: n(60) }, (_, i) => (
        <span key={i} className="ju-fx-col" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${0.9 + rnd(i, 3) * 0.8}s`, animationDelay: `${-rnd(i, 4) * 2}s` }}>
          <span className="block w-px bg-white/40" style={{ height: 12 + rnd(i, 2) * 14 }} />
        </span>
      ));
    case "sparkle":
      return Array.from({ length: n(40) }, (_, i) => {
        const size = 2 + rnd(i, 2) * 3;
        return (
          <span
            key={i}
            className="ju-fx-twinkle absolute rounded-full"
            style={{
              left: `${rnd(i, 1) * 100}%`, top: `${rnd(i, 3) * 70}%`, width: size, height: size, background: "#fcd34d",
              boxShadow: "0 0 8px 2px rgba(252,211,77,0.55)", animationDuration: `${2.5 + rnd(i, 5) * 3}s`, animationDelay: `${-rnd(i, 4) * 5}s`,
            }}
          />
        );
      });
    case "colors":
      return Array.from({ length: n(14) }, (_, i) => {
        const size = 70 + rnd(i, 2) * 110;
        return (
          <span
            key={i}
            className="ju-fx-bloom absolute rounded-full"
            style={{
              left: `${rnd(i, 1) * 95}%`, top: `${rnd(i, 3) * 75}%`, width: size, height: size, background: HOLI[i % HOLI.length],
              filter: "blur(22px)", animationDuration: `${6 + rnd(i, 5) * 5}s`, animationDelay: `${-rnd(i, 4) * 10}s`,
            }}
          />
        );
      });
    case "kites":
      return Array.from({ length: n(8) }, (_, i) => {
        const size = 16 + rnd(i, 2) * 14;
        const [a, b] = KITES[i % KITES.length];
        return (
          <span
            key={i}
            className="ju-fx-kite absolute"
            style={{ left: `${6 + rnd(i, 1) * 88}%`, top: `${5 + rnd(i, 3) * 40}%`, animationDuration: `${4 + rnd(i, 5) * 4}s`, animationDelay: `${-rnd(i, 4) * 6}s` }}
          >
            <span className="block rotate-45" style={{ width: size, height: size, background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} />
            <span className="mx-auto block w-px bg-white/50" style={{ height: size * 1.6 }} />
          </span>
        );
      });
    default:
      return null;
  }
}

// Drawn only in the browser after the page is up, so it never delays the
// first paint; hidden with prefers-reduced-motion (index.css).
export function ThemeEffect({ theme, dense = true, className = "" }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || !theme?.effects) return null;
  const effect = presetOf(theme.preset).effect;
  if (effect === "none") return null;
  return (
    <div aria-hidden className={`ju-fx pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {particles(effect, dense)}
    </div>
  );
}

export function ThemeFeature({ theme, className = "" }) {
  const p = presetOf(theme.preset);
  const c = p.card;
  const Icon = p.icon;
  const eyebrow = { weekend: "This weekend in Jawai", custom: "Now in Jawai" }[theme.preset] || `${p.label} in Jawai`;
  const occasion = { weekend: "a weekend safari", custom: "a trip" }[theme.preset] || `a ${p.label} trip`;
  return (
    <section aria-labelledby="occasion-heading" className={`@container ${className}`}>
      <div className="relative overflow-hidden rounded-[2rem] p-6 shadow-sm ring-1 @lg:p-9" style={{ background: c.bg, "--tw-ring-color": c.ring }}>
        <div className="flex flex-col gap-5 @lg:flex-row @lg:items-start">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: c.btn, color: c.btnInk }}>
            <Icon size={26} aria-hidden />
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
