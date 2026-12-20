// Site themes on the public pages (Admin > Site themes). The small part
// that is in every page; the decoration itself loads later (themes/Decor.jsx).
//
//   useSiteThemes()   which theme each page group has today: baked into the
//                     pre-rendered page (window.__JU_THEMES__), refreshed
//                     from /api/site/themes when the browser is idle
//   themeFor(map, g)  the theme of one page group (or null)
//   PageThemeContext  the current page's theme, for the home page
//   ThemeStrip        the strip under the header (text in the page HTML)
//   FooterScene       keeps the room for the landscape over the footer
//   DecorPart         one part of the decoration, loaded when idle
import React, { createContext, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { coreOf, GLYPHS, GLYPH_OF } from "../../themes/core";
import { getSiteThemes } from "../../lib/api";

let fetched; // the /api/site/themes answer, once loaded in this visit

function baked() {
  const b = globalThis.__JU_THEMES__;
  return b && typeof b === "object" && b.pages ? b : undefined;
}
const same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);

const idle = (fn) => (typeof window !== "undefined" && window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1200));

export function useSiteThemes() {
  const [map, setMap] = useState(() => fetched || baked() || null);
  useEffect(() => {
    if (fetched) {
      setMap((m) => (same(m, fetched) ? m : fetched));
      return undefined;
    }
    let off = false;
    const load = () =>
      getSiteThemes()
        .then((r) => {
          if (!r || typeof r !== "object" || !r.pages) return;
          fetched = { pages: r.pages, themes: r.themes || {} };
          if (!off) setMap((m) => (same(m, fetched) ? m : fetched));
        })
        .catch(() => {});
    // Baked into the page: only a refresh, so it waits for a quiet moment.
    if (baked()) idle(load);
    else load();
    return () => { off = true; };
  }, []);
  return map;
}

export function themeFor(map, group) {
  const id = group && map?.pages?.[group];
  return (id && map.themes?.[id]) || null;
}

export const PageThemeContext = createContext(null);
export const usePageTheme = () => useContext(PageThemeContext);

export function Glyph({ name, size = 16, className = "", style }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" fillRule="evenodd" aria-hidden focusable="false" className={className} style={style}>
      <path d={GLYPHS[name] || GLYPHS.sparkle} />
    </svg>
  );
}

// The theme's button: a page of this site, or an outside https link.
export function ThemeLink({ href, className, style, children }) {
  if (/^https:\/\//i.test(href)) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>{children}</a>;
  }
  return <Link to={href} className={className} style={style}>{children}</Link>;
}

// ------------------------------------------------- decoration, when idle

let decorMod = null;
let decorLoad = null;
const loadDecor = () => (decorLoad ||= import("../../themes/Decor").then((m) => (decorMod = m)));

function decorAllowed() {
  const c = typeof navigator !== "undefined" ? navigator.connection : null;
  return !(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")));
}

// The decoration code, once the page has loaded and the browser is idle
// (eager: at once, for the admin preview). Always null on the first render, even
// when the code is already here: a lazy page that hydrates after the decoration
// loaded must still match its prerendered HTML, which has none.
function useDecor(on, eager) {
  const [mod, setMod] = useState(null);
  useEffect(() => {
    if (!on || mod) return undefined;
    if (decorMod) {
      setMod(decorMod);
      return undefined;
    }
    if (!eager && !decorAllowed()) return undefined;
    let off = false;
    const go = () => loadDecor().then((m) => { if (!off) setMod(m); }).catch(() => {});
    if (eager) go();
    else if (document.readyState === "complete") idle(go);
    else window.addEventListener("load", () => idle(go), { once: true });
    return () => { off = true; };
  }, [on, mod, eager]);
  return mod;
}

export function DecorPart({ part, theme, eager = false, ...rest }) {
  const on = Boolean(theme) && theme.decor !== "strip";
  const mod = useDecor(on, eager);
  if (!on || !mod) return null;
  const Part = mod.PARTS[part];
  return Part ? <Part theme={theme} {...rest} /> : null;
}

// ------------------------------------------------------------- the strip

export function ThemeStrip({ theme, preview = false }) {
  if (!theme) return null;
  const core = coreOf(theme.preset);
  const text = theme.ribbon || theme.headline;
  const cta = theme.cta_label && theme.cta_url;
  // No text: no bar, but the garland still hangs from under the header.
  if (!text && !cta) {
    return (
      <div className={`relative z-40 h-0 ${preview ? "" : "-mt-4 mb-4"}`}>
        <DecorPart part="garland" theme={theme} eager={preview} />
      </div>
    );
  }
  return (
    <div className={`relative z-40 ${preview ? "" : "-mt-4 mb-4"}`} style={{ background: core.stripBg, color: core.stripFg }}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-4 py-2 text-center text-[13px] leading-snug sm:py-2.5 sm:text-sm">
        {text && (
          <span className="inline-flex items-center gap-2 font-semibold">
            <Glyph name={GLYPH_OF[theme.preset]} size={15} className="shrink-0" style={{ color: core.stripAccent }} />
            {text}
          </span>
        )}
        {cta && (
          <ThemeLink href={theme.cta_url} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4" style={{ color: core.stripAccent }}>
            {theme.cta_label} <ArrowRight size={14} aria-hidden />
          </ThemeLink>
        )}
      </div>
      <DecorPart part="garland" theme={theme} eager={preview} />
    </div>
  );
}

// Room for the landscape over the footer, in the page HTML so nothing
// moves when it is drawn.
export function FooterScene({ theme, preview = false, height }) {
  if (!theme || theme.decor !== "full") return null;
  return (
    <div aria-hidden className={`relative -mb-px ${height ? "" : "h-[88px] sm:h-[120px] lg:h-[150px]"}`} style={height ? { height } : undefined}>
      <DecorPart part="scene" theme={theme} eager={preview} height={height} />
    </div>
  );
}
