// Admin > Site themes: decorate the website for a festival, a season or just
// for fun. 46 looks: 17 occasions (Christmas, Diwali, Holi, weekends, ...)
// and 29 styles for any day (Sketchbook, Manga action, Kids' crayon, Safari
// trail, Leopard spots, Rajasthani block print, Neon nights, ...). Each theme
// says which pages it decorates and when it shows; several can run at once
// on different pages. The website shows a change within about 5 minutes
// (the pre-built pages are rebuilt).
// Backend: backend/src/siteTheme.js. Looks: src/themes/ (core.js colours,
// catalog.js decoration, Decor.jsx drawing). Public pieces:
// components/theme/SiteTheme.jsx and components/home/HomeTheme.jsx.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Pencil, Trash2, Pin, PinOff, ExternalLink, Plus, Check, CircleCheck, CalendarDays, Repeat, Infinity as Always, ArrowLeft, Info,
  Copy, Laptop, Smartphone, House, FileText, Palette,
} from "lucide-react";
import { adminListThemes, adminSaveTheme, adminPinTheme, adminDeleteTheme, adminSetThemeActive } from "../../lib/api";
import { PAGE_GROUPS, coreOf, themeVars, GLYPH_OF } from "../../themes/core";
import { CATALOG, CATEGORIES, FX_LABELS, THEME_KEYS, catalogOf, themeFromPreset, WEEKDAYS, LINK_CHOICES } from "../../themes/catalog";
import { PARTS, Mounted } from "../../themes/Decor";
import { ThemeStrip, FooterScene, DecorPart, Glyph } from "../../components/theme/SiteTheme";
import { ThemeFeature } from "../../components/home/HomeTheme";

const GROUP_NAME = Object.fromEntries(PAGE_GROUPS);
const ALL_GROUPS = PAGE_GROUPS.map(([g]) => g);
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const short = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

function whenText(t) {
  if (t.schedule === "dates") return t.starts_on && t.ends_on ? `${short(t.starts_on)} – ${short(t.ends_on)}` : "Dates not set";
  if (t.schedule === "weekly") {
    const d = [...(t.weekdays || [])].sort();
    if (d.length === 7) return "Every day";
    if (d.join() === "0,6") return "Every weekend";
    return `Every ${d.map((i) => DAY_SHORT[i]).join(", ")}`;
  }
  return "Every day";
}
function pagesText(pages) {
  if (!pages?.length) return "No pages";
  if (pages.includes("*") || pages.length === ALL_GROUPS.length) return "All pages";
  return pages.map((g) => GROUP_NAME[g] || g).join(", ");
}

function Swatch({ preset, size = 40, className = "" }) {
  const core = coreOf(preset);
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ring-1 ring-black/5 ${className}`} style={{ width: size, height: size, background: core.stripBg, color: core.stripAccent }}>
      <Glyph name={GLYPH_OF[preset]} size={Math.round(size * 0.46)} />
    </span>
  );
}

function useInView(margin = "300px") {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// ------------------------------------------------------------- the gallery

// A look in miniature: its strip and garland, two sketches and the landscape.
function LookArt({ k }) {
  const c = CATALOG[k];
  const core = coreOf(k);
  const theme = useMemo(() => ({ preset: k, decor: "full", effects: false }), [k]);
  return (
    <div>
      <div className="relative z-10 flex h-7 items-center gap-1.5 px-2.5 text-[11px] font-semibold" style={{ background: core.stripBg, color: core.stripFg }}>
        <Glyph name={GLYPH_OF[k]} size={12} style={{ color: core.stripAccent }} />
        <span className="truncate">{c.label}</span>
        <PARTS.garland theme={theme} />
      </div>
      <div className="relative h-28 overflow-hidden bg-sand-50">
        <div className="absolute left-2.5 top-8 -rotate-6"><Mounted name={c.side[0]} c={c} size={44} draw={false} /></div>
        <div className="absolute right-3 top-6 rotate-6"><Mounted name={c.side[1] || c.sky[0]} c={c} size={38} draw={false} /></div>
        <div className="absolute inset-x-0 bottom-0 h-11"><PARTS.scene theme={theme} height={44} /></div>
      </div>
    </div>
  );
}

function LookTile({ k, selected, onPick }) {
  const [ref, seen] = useInView();
  const c = CATALOG[k];
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onPick(k)}
      aria-pressed={selected}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${selected ? "border-orange-500 ring-2 ring-orange-200" : "border-stone-200 hover:border-orange-300"}`}
    >
      <div aria-hidden className="pointer-events-none">{seen ? <LookArt k={k} /> : <div className="h-[140px] bg-stone-100" />}</div>
      <div className="p-3">
        <span className="flex items-center justify-between gap-2 text-sm font-semibold text-stone-900">
          {c.label}
          {selected ? <Check size={16} className="shrink-0 text-orange-600" aria-hidden /> : <Plus size={15} className="shrink-0 text-stone-400 group-hover:text-orange-600" aria-hidden />}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-stone-500">{c.blurb}</span>
        {c.fx && <span className="mt-2 inline-block rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">{FX_LABELS[c.fx]}</span>}
      </div>
    </button>
  );
}

function Gallery({ selected, onPick, compact = false }) {
  const [cat, setCat] = useState(() => (selected ? catalogOf(selected).cat : "all"));
  const keys = THEME_KEYS.filter((k) => cat === "all" || CATALOG[k].cat === cat);
  const count = (k) => (k === "all" ? THEME_KEYS.length : THEME_KEYS.filter((x) => CATALOG[x].cat === k).length);
  return (
    <div>
      <div className="ju-noscroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Kinds of looks">
        {[["all", "All looks"], ...CATEGORIES].map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={cat === k}
            onClick={() => setCat(k)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${cat === k ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"}`}
          >
            {l} <span className="tabular-nums opacity-60">{count(k)}</span>
          </button>
        ))}
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-3 ${compact ? "sm:grid-cols-3" : "sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}`}>
        {keys.map((k) => <LookTile key={k} k={k} selected={selected === k} onPick={onPick} />)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- the preview

const NAV = ["Safaris", "Stays", "Jawai guide", "Gallery", "Sightings", "Contact"];
const Bar = ({ w, className = "bg-stone-200" }) => <span className={`block h-2.5 rounded-full ${className}`} style={{ width: w }} />;

function MockHome({ theme, phone }) {
  const sky = coreOf(theme.preset).sky;
  return (
    <>
      <section data-ju-dark className={`relative isolate overflow-hidden bg-gradient-to-b from-dusk-950 via-dusk-800 to-[#7a3448] ${phone ? "pt-12" : "pt-16"}`} style={sky ? { backgroundImage: sky } : undefined}>
        <div className={`relative z-10 mx-auto max-w-5xl px-5 text-center ${phone ? "pb-[230px]" : "pb-[300px]"}`}>
          <p className="inline-flex rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-saffron-400">Jawai · Rajasthan</p>
          <p className={`mt-5 font-display font-semibold leading-[1.05] tracking-tight text-white ${phone ? "text-[2.6rem]" : "text-7xl"}`}>
            Where leopards rule {phone ? "" : <br />}the <em className="font-normal italic text-saffron-400">granite hills</em>
          </p>
          <p className={`mx-auto mt-5 max-w-2xl text-white/80 ${phone ? "text-lg" : "text-xl"}`}>Private jeep safaris with local trackers and handpicked stays around Jawai Bandh.</p>
          <div className={`mt-8 flex justify-center gap-3 ${phone ? "flex-col" : ""}`}>
            <span className="rounded-2xl bg-saffron-500 px-7 py-4 text-lg font-semibold text-dusk-950">Plan my safari</span>
            <span className="rounded-2xl border border-white/25 bg-white/10 px-7 py-4 text-lg text-white">Talk to a local expert</span>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-b from-transparent via-[#c55a45]/50 to-[#f6aa5e]" />
        <svg viewBox="0 0 1440 300" preserveAspectRatio="none" className={`absolute inset-x-0 bottom-0 w-full ${phone ? "h-[200px]" : "h-[300px]"}`} aria-hidden>
          <path d="M0,300 L0,170 C140,120 260,130 380,160 C520,90 640,70 760,120 C880,150 980,100 1100,110 C1240,120 1340,150 1440,140 L1440,300 Z" fill="#3a1f2c" />
          <path d="M0,300 L0,220 C200,190 340,200 520,230 C700,250 860,200 1040,215 C1220,230 1340,245 1440,240 L1440,300 Z" fill="#150b12" />
        </svg>
        <DecorPart part="hero" theme={theme} eager />
      </section>
      {theme.show_card && theme.headline ? (
        <ThemeFeature theme={theme} preview className={`mx-auto max-w-5xl ${phone ? "mt-10 px-4" : "mt-14 px-6"}`} />
      ) : null}
      <div className={`mx-auto max-w-7xl ${phone ? "mt-12 px-4" : "mt-16 px-6"}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-700">Into the wild</p>
        <p className="mt-1 font-display text-3xl font-semibold text-stone-900">Trending safaris</p>
        <div className={`mt-5 grid gap-4 ${phone ? "grid-cols-1" : "grid-cols-4"}`}>
          {[0, 1, 2, 3].slice(0, phone ? 1 : 4).map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
              <div className="h-36 bg-gradient-to-br from-stone-300 to-stone-200" />
              <div className="space-y-2 p-4"><Bar w="70%" className="bg-stone-300" /><Bar w="45%" /><span className="mt-3 inline-block rounded-xl bg-saffron-600 px-4 py-2 text-xs font-semibold text-white">Book now</span></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function MockInner({ phone }) {
  return (
    <div className={phone ? "px-5 pb-6 pt-2" : "mx-auto max-w-5xl px-6 pb-10 pt-6"}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-700">Jawai guide</p>
      <p className={`mt-2 font-display font-semibold tracking-tight text-stone-900 ${phone ? "text-3xl" : "text-5xl"}`}>Best time to visit Jawai</p>
      <p className="mt-3 max-w-2xl text-stone-600">Leopards are seen all year. Winter mornings are cool and clear, and the evening light turns the granite gold.</p>
      <div className={`mt-5 flex gap-3 ${phone ? "flex-col" : ""}`}>
        <span className="rounded-2xl bg-saffron-600 px-5 py-3 text-center text-sm font-semibold text-white">Plan my safari</span>
        <span className="rounded-2xl border border-stone-300 bg-white px-5 py-3 text-center text-sm font-semibold text-stone-700">Ask on WhatsApp</span>
      </div>
      <div className="mt-8 space-y-2.5">{["96%", "88%", "92%", "60%"].map((w, i) => <Bar key={i} w={w} />)}</div>
      <div className={`mt-8 grid gap-4 ${phone ? "grid-cols-1" : "grid-cols-3"}`}>
        {[0, 1, 2].slice(0, phone ? 2 : 3).map((i) => (
          <div key={i} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
            <span className="block h-9 w-9 rounded-xl bg-saffron-50 ring-1 ring-saffron-400/40" />
            <div className="mt-3 space-y-2"><Bar w="65%" className="bg-stone-300" /><Bar w="90%" /><Bar w="75%" /></div>
          </div>
        ))}
      </div>
      <div className="mt-8 space-y-2.5">{["94%", "85%", "70%"].map((w, i) => <Bar key={i} w={w} />)}</div>
    </div>
  );
}

function MockPage({ theme, phone, page }) {
  return (
    <div className="relative bg-sand-50 font-sans text-stone-900" style={themeVars(theme)}>
      <div className="relative z-50 flex h-16 items-center justify-between border-b border-stone-200/70 bg-white px-5">
        <span className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="h-9 w-9 rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600" /> Jawai <span className="text-saffron-700">Unfiltered</span>
        </span>
        {phone ? (
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-stone-100"><span className="block h-0.5 w-5 bg-stone-500 shadow-[0_6px_0_#78716c,0_-6px_0_#78716c]" /></span>
        ) : (
          <span className="flex items-center gap-1">
            {NAV.map((n) => <span key={n} className="rounded-full px-3 py-2 text-sm font-medium text-stone-600">{n}</span>)}
            <span className="ml-2 rounded-xl bg-saffron-500 px-4 py-2 text-sm font-semibold text-dusk-950">Plan my safari</span>
          </span>
        )}
      </div>
      <div className="relative pb-10">
        <ThemeStrip theme={theme} preview />
        <div className="h-4" />
        {page === "inner" && <DecorPart part="fx" theme={theme} eager height={phone ? 520 : 640} />}
        {page === "home" ? <MockHome theme={theme} phone={phone} /> : <MockInner phone={phone} />}
        {theme.decor === "full" && <DecorPart part="gutters" theme={theme} eager start={150} step={420} end={300} />}
      </div>
      <FooterScene theme={theme} preview height={phone ? 88 : 150} />
      <div className="bg-dusk-950 px-6 pb-10 pt-8">
        <div className={`grid gap-6 ${phone ? "grid-cols-1" : "grid-cols-4"}`}>
          {[0, 1, 2, 3].slice(0, phone ? 2 : 4).map((i) => (
            <div key={i} className="space-y-2.5"><Bar w="40%" className="bg-white/30" /><Bar w="75%" className="bg-white/10" /><Bar w="60%" className="bg-white/10" /></div>
          ))}
        </div>
      </div>
    </div>
  );
}

// The website as a visitor would see it, scaled to fit.
function SitePreview({ theme, device, page }) {
  const phone = device === "phone";
  const W = phone ? 390 : 1440;
  const [outer, box] = useWidth();
  const inner = useRef(null);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return undefined;
    const read = () => setH(el.offsetHeight);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = box ? Math.min(1, box / W) : 0;
  return (
    <div ref={outer} className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 shadow-sm">
      <div className="max-h-[72vh] overflow-y-auto overflow-x-hidden">
        <div className="relative mx-auto" style={{ height: h * scale, width: W * scale }}>
          <div ref={inner} inert="" aria-hidden className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ width: W, transform: `scale(${scale})` }}>
            <MockPage theme={theme} phone={phone} page={page} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-stone-100 p-1">
      {options.map(([v, l, Icon]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${value === v ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"}`}
        >
          {Icon && <Icon size={15} aria-hidden />} {l}
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------- the editor

const inputCls = "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-[15px] text-stone-900 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200";

function Field({ label, hint, count, max, children }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-stone-800">
        {label}
        {max ? <span className={`text-xs tabular-nums ${count > max * 0.9 ? "text-amber-700" : "text-stone-400"}`}>{count}/{max}</span> : null}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

function Card({ title, sub, children }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h3 className="text-base font-semibold text-stone-900">{title}</h3>
      {sub && <p className="mt-0.5 text-sm text-stone-500">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Toggle({ checked, onChange, disabled, title, text }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-3 ${disabled ? "cursor-not-allowed opacity-50" : "hover:bg-stone-50"}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className={`mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300 ${checked ? "bg-orange-600" : "bg-stone-300"}`}>
        <span className={`h-4 w-4 rounded-full bg-white shadow transition ${checked ? "translate-x-4" : ""}`} />
      </span>
      <span className="text-sm">
        <b className="font-medium text-stone-800">{title}</b>
        {text && <span className="block text-xs text-stone-500">{text}</span>}
      </span>
    </label>
  );
}

const DECOR_CHOICES = [
  ["full", "Full", "Strip, garland, light effect, sketches in the margins and a landscape over the footer."],
  ["light", "Light", "Strip, garland and the light effect. No sketches."],
  ["strip", "Strip only", "Just the strip and colours. Nothing else is loaded."],
];

function Editor({ initial, onCancel, onSaved }) {
  const [t, setT] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(!initial.preset);
  const [device, setDevice] = useState("laptop");
  const allPages = (t.pages || []).includes("*");
  const onHome = allPages || (t.pages || []).includes("home");
  const [page, setPage] = useState(onHome ? "home" : "inner");
  const knownLink = LINK_CHOICES.some(([v]) => v === t.cta_url);
  const [otherLink, setOtherLink] = useState(Boolean(t.cta_url) && !knownLink);

  function pickLook(key) {
    setPicking(false);
    setT((x) => {
      if (x.id) return { ...x, preset: key, effects: Boolean(catalogOf(key).fx) && x.effects !== false };
      // a new theme takes the look's text and schedule, but keeps the pages and decoration chosen
      const fresh = themeFromPreset(key);
      return { ...fresh, pages: x.pages?.length ? x.pages : fresh.pages, decor: x.decor || fresh.decor };
    });
    setOtherLink(false);
  }

  const preview = useMemo(
    () => t.preset && ({
      id: "preview", preset: t.preset, ribbon: t.ribbon, headline: t.headline, message: t.message, cta_label: t.cta_label,
      cta_url: t.cta_url || "/price-calculator", effects: t.effects, decor: t.decor, recolor: t.recolor, show_card: t.show_card && onHome,
    }),
    [t, onHome],
  );

  if (picking || !t.preset) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={t.preset ? () => setPicking(false) : onCancel} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900">
          <ArrowLeft size={16} aria-hidden /> Back
        </button>
        <div>
          <h2 className="text-xl font-bold text-stone-900">Pick a look</h2>
          <p className="text-sm text-stone-500">Every look has its own colours, garland, sketches and light effect. You can change the text, pages and days next.</p>
        </div>
        <Gallery selected={t.preset} onPick={pickLook} />
      </div>
    );
  }

  const c = catalogOf(t.preset);
  const core = coreOf(t.preset);
  const set = (k, v) => setT((x) => ({ ...x, [k]: v }));
  const setFrom = (k) => (e) => set(k, e.target.value);

  function togglePage(g) {
    setT((x) => {
      const now = x.pages.includes("*") ? [...ALL_GROUPS] : [...x.pages];
      const next = now.includes(g) ? now.filter((p) => p !== g) : [...now, g];
      return { ...x, pages: next.length === ALL_GROUPS.length ? ["*"] : ALL_GROUPS.filter((p) => next.includes(p)) };
    });
  }
  function toggleDay(d) {
    setT((x) => {
      const has = x.weekdays.includes(d);
      return { ...x, weekdays: has ? x.weekdays.filter((v) => v !== d) : [...x.weekdays, d].sort() };
    });
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    if (!t.pages.length) return setError("Pick at least one page to decorate.");
    if (t.show_card && onHome && !t.headline.trim()) return setError("Write a headline for the home page card, or switch the card off.");
    if (t.schedule === "weekly" && !t.weekdays.length) return setError("Pick at least one day of the week.");
    setSaving(true);
    try {
      await adminSaveTheme({ ...t, show_card: t.show_card && onHome });
      onSaved(t.id ? "Theme saved." : "Theme added.");
    } catch (err) {
      setError(err.message || "Could not save");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
      <div className="space-y-4">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900">
          <ArrowLeft size={16} aria-hidden /> Back to themes
        </button>
        <h2 className="text-xl font-bold text-stone-900">{t.id ? "Edit theme" : "New theme"}</h2>

        <Card title="Look">
          <div className="flex flex-wrap items-center gap-3">
            <Swatch preset={t.preset} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-stone-900">{c.label}</p>
              <p className="text-sm text-stone-500">{c.blurb}{c.fx ? ` · ${FX_LABELS[c.fx]}` : ""}</p>
            </div>
            <button type="button" onClick={() => setPicking(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
              <Palette size={15} aria-hidden /> Change look
            </button>
          </div>
          {t.id && (
            <button
              type="button"
              onClick={() => setT((x) => ({ ...x, ...Object.fromEntries(Object.entries(themeFromPreset(x.preset)).filter(([k]) => ["ribbon", "headline", "message", "cta_label", "cta_url"].includes(k))) }))}
              className="mt-3 text-xs font-medium text-orange-700 hover:underline"
            >
              Use the suggested text for {c.label}
            </button>
          )}
        </Card>

        <Card title="Pages" sub="Which pages wear this theme. Admin, login and account pages never do.">
          <Toggle checked={allPages} onChange={(on) => set("pages", on ? ["*"] : [...ALL_GROUPS])} title="All pages" text="Every page of the website, including new ones." />
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PAGE_GROUPS.map(([g, label]) => {
              const on = allPages || t.pages.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePage(g)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${on ? "border-orange-400 bg-orange-50 text-stone-900" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"}`}
                >
                  <span className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${on ? "border-orange-600 bg-orange-600 text-white" : "border-stone-300 bg-white"}`}>
                    {on && <Check size={12} strokeWidth={3} aria-hidden />}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </Card>

        <Card title="When" sub="The days it shows (India time). It also needs to be switched on.">
          <Segmented
            label="When it shows"
            value={t.schedule}
            onChange={(v) => setT((x) => ({ ...x, schedule: v, weekdays: v === "weekly" && !x.weekdays.length ? [0, 6] : x.weekdays }))}
            options={[["always", "Every day", Always], ["dates", "Between dates", CalendarDays], ["weekly", "Days of the week", Repeat]]}
          />
          {t.schedule === "dates" && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Field label="First day"><input type="date" className={inputCls} value={t.starts_on || ""} onChange={setFrom("starts_on")} required /></Field>
              <Field label="Last day"><input type="date" className={inputCls} value={t.ends_on || ""} min={t.starts_on || undefined} onChange={setFrom("ends_on")} required /></Field>
              {c.cat === "occasion" && !c.dates && t.preset !== "custom" && (
                <p className="col-span-2 text-xs text-amber-700">{c.label} falls on a different date every year: check this year&rsquo;s date.</p>
              )}
            </div>
          )}
          {t.schedule === "weekly" && (
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Days of the week">
              {WEEKDAYS.map((d, i) => {
                const on = t.weekdays.includes(i);
                return (
                  <button key={d} type="button" aria-pressed={on} onClick={() => toggleDay(i)} title={d}
                    className={`h-10 min-w-[3.25rem] rounded-xl border px-3 text-sm font-semibold transition ${on ? "border-orange-500 bg-orange-600 text-white" : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"}`}>
                    {DAY_SHORT[i]}
                  </button>
                );
              })}
            </div>
          )}
          {t.schedule === "always" && <p className="mt-3 text-sm text-stone-600">Shows every day while it is switched on. Good for a style you want to keep for a week or two.</p>}
          <div className="mt-4">
            <Toggle checked={t.active} onChange={(v) => set("active", v)} title="Switched on" text="Off keeps the theme and its settings without showing it." />
          </div>
          <p className="mt-3 flex gap-1.5 text-xs text-stone-500">
            <Info size={14} className="mt-px shrink-0" aria-hidden />
            Two themes on the same page? &ldquo;Show now&rdquo; wins, then dated themes, then days of the week, then every day. A theme that names the page beats one on all pages.
          </p>
        </Card>

        <Card title="Text" sub="The strip across the top of each decorated page, and its button.">
          <div className="space-y-4">
            <Field label="Top strip" hint="One short line. Leave it empty for decoration only." count={t.ribbon.length} max={90}>
              <input className={inputCls} value={t.ribbon} onChange={setFrom("ribbon")} maxLength={90} placeholder={c.text.ribbon || "e.g. Leopard season is on in Jawai"} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Button text" count={t.cta_label.length} max={40}>
                <input className={inputCls} value={t.cta_label} onChange={setFrom("cta_label")} maxLength={40} placeholder="e.g. Plan my safari" />
              </Field>
              <Field label="Button opens" hint={otherLink ? "A page of this site (starts with /) or a full https:// link." : ""}>
                <select
                  className={inputCls}
                  value={otherLink ? "other" : t.cta_url || "/price-calculator"}
                  onChange={(e) => {
                    if (e.target.value === "other") { setOtherLink(true); return; }
                    setOtherLink(false);
                    set("cta_url", e.target.value);
                  }}
                >
                  {LINK_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  <option value="other">Another link…</option>
                </select>
                {otherLink && <input className={inputCls} value={t.cta_url} onChange={setFrom("cta_url")} placeholder="/jawai-guide or https://…" />}
              </Field>
            </div>
            <Toggle
              checked={t.show_card && onHome}
              disabled={!onHome}
              onChange={(v) => set("show_card", v)}
              title="Home page card"
              text={onHome ? "A card under the home page hero with a headline and message. Google reads it." : "Add the home page to the pages to use the card."}
            />
            {t.show_card && onHome && (
              <>
                <Field label="Headline" hint="The card's title, like a seasonal heading." count={t.headline.length} max={90}>
                  <input className={inputCls} value={t.headline} onChange={setFrom("headline")} maxLength={90} required placeholder={c.text.headline || "e.g. Christmas in the leopard hills"} />
                </Field>
                <Field label="Message" hint="Two or three sentences: what is special about Jawai now, and what guests should do." count={t.message.length} max={400}>
                  <textarea className={`${inputCls} min-h-[110px]`} value={t.message} onChange={setFrom("message")} maxLength={400} />
                </Field>
              </>
            )}
          </div>
        </Card>

        <Card title="Decoration" sub="How much to add. It loads after the page, so the page itself stays fast; visitors who turn off animations see it standing still.">
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Amount of decoration">
            {DECOR_CHOICES.map(([v, l, text]) => (
              <button key={v} type="button" role="radio" aria-checked={t.decor === v} onClick={() => set("decor", v)}
                className={`rounded-xl border p-3 text-left transition ${t.decor === v ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200" : "border-stone-200 bg-white hover:border-stone-300"}`}>
                <span className="block text-sm font-semibold text-stone-900">{l}</span>
                <span className="mt-0.5 block text-xs leading-snug text-stone-500">{text}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Toggle
              checked={Boolean(c.fx) && t.effects && t.decor !== "strip"}
              disabled={!c.fx || t.decor === "strip"}
              onChange={(v) => set("effects", v)}
              title="Light effect"
              text={c.fx ? `${FX_LABELS[c.fx]} at the top of the page.` : "This look has no light effect."}
            />
            <Toggle
              checked={Boolean(core.ramp) && t.recolor}
              disabled={!core.ramp}
              onChange={(v) => set("recolor", v)}
              title="Theme colours on buttons and links"
              text={core.ramp ? "Swaps the orange brand colour for the theme's." : "This look keeps the brand orange."}
            />
          </div>
        </Card>

        <Card title="Name" sub="Only you see this.">
          <input className={inputCls} value={t.name} onChange={setFrom("name")} maxLength={80} placeholder={`e.g. ${c.label} ${new Date().getFullYear()}`} aria-label="Name" />
        </Card>

        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60">
            {saving ? "Saving…" : t.id ? "Save changes" : "Add theme"}
          </button>
          <button type="button" onClick={onCancel} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Cancel</button>
        </div>
      </div>

      <aside className="xl:sticky xl:top-6 xl:self-start">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-stone-800">Preview</p>
          <div className="flex flex-wrap gap-2">
            <Segmented label="Screen" value={device} onChange={setDevice} options={[["laptop", "Laptop", Laptop], ["phone", "Phone", Smartphone]]} />
            <Segmented label="Page" value={page} onChange={setPage} options={[["home", "Home", House], ["inner", "Inner page", FileText]]} />
          </div>
        </div>
        <SitePreview key={`${device}-${page}-${t.preset}-${t.decor}-${t.effects}`} theme={preview} device={device} page={page} />
        {page === "home" && !onHome && <p className="mt-2 text-xs text-amber-700">This theme is not on the home page, so the real home page keeps its normal look.</p>}
        {page === "inner" && !allPages && t.pages.length === 1 && t.pages[0] === "home" && <p className="mt-2 text-xs text-amber-700">This theme is only on the home page.</p>}
      </aside>
    </form>
  );
}

// ------------------------------------------------------------ the overview

function statusOf(t, data) {
  const livePages = ALL_GROUPS.filter((g) => data.live[g] === t.id);
  if (livePages.length) return { text: t.pinned ? "Showing now" : "Live today", tone: "live" };
  if (t.pinned) return { text: "Shown now, but a newer one wins", tone: "warn" };
  if (!t.active) return { text: "Switched off", tone: "off" };
  if (t.schedule === "dates") {
    if (t.starts_on > data.today) return { text: `Starts ${short(t.starts_on)}`, tone: "soon" };
    if (t.ends_on < data.today) return { text: "Ended", tone: "off" };
  }
  const next = data.plan.find((d) => Object.values(d.pages).includes(t.id));
  if (next) return { text: `Next: ${DAY_SHORT[next.weekday]} ${short(next.date)}`, tone: "soon" };
  return { text: "Hidden: another theme wins on its pages", tone: "warn" };
}
const TONE = {
  live: "bg-emerald-100 text-emerald-800",
  soon: "bg-blue-100 text-blue-800",
  warn: "bg-amber-100 text-amber-800",
  off: "bg-stone-100 text-stone-600",
};

function Today({ data, byId }) {
  const groups = new Map();
  for (const g of ALL_GROUPS) {
    const id = data.live[g];
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(g);
  }
  const plain = ALL_GROUPS.filter((g) => !data.live[g]);
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-400">On the website today</p>
      {groups.size === 0 ? (
        <p className="mt-2 text-sm text-stone-600">Every page has its normal look. Pick a look below to decorate the website.</p>
      ) : (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {[...groups.entries()].map(([id, pages]) => {
            const t = byId[id];
            if (!t) return null;
            return (
              <li key={id} className="flex items-center gap-3 rounded-xl bg-stone-50 p-3">
                <Swatch preset={t.preset} size={44} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-stone-900">{t.name}</span>
                  <span className="block text-xs text-stone-500">{pagesText(pages.length === ALL_GROUPS.length ? ["*"] : pages)}{t.pinned ? " · shown now" : ""}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {groups.size > 0 && plain.length > 0 && <p className="mt-3 text-xs text-stone-500">Normal look: {plain.map((g) => GROUP_NAME[g]).join(", ")}</p>}
    </section>
  );
}

function WeekPlan({ data, byId }) {
  const used = [...new Set(data.plan.flatMap((d) => Object.values(d.pages)))].map((id) => byId[id]).filter(Boolean);
  return (
    <section>
      <h2 className="text-base font-semibold text-stone-900">Next 7 days</h2>
      <p className="text-sm text-stone-500">Which theme each page wears, day by day.</p>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-xs sm:min-w-[640px] sm:text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-white p-2 text-left text-xs font-semibold text-stone-500 sm:p-2.5">Page</th>
              {data.plan.map((d, i) => (
                <th key={d.date} scope="col" className={`px-0.5 py-2 text-center text-xs font-semibold sm:p-2 ${i === 0 ? "text-orange-700" : "text-stone-500"}`}>
                  {/* a phone shows Sun / 20, a laptop Today / 20 Dec */}
                  <span className="sm:hidden">{DAY_SHORT[d.weekday]}</span>
                  <span className="hidden sm:inline">{i === 0 ? "Today" : DAY_SHORT[d.weekday]}</span>
                  <span className="block text-[11px] font-normal">
                    <span className="sm:hidden">{Number(d.date.slice(8))}</span>
                    <span className="hidden sm:inline">{short(d.date)}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PAGE_GROUPS.map(([g, label]) => (
              <tr key={g} className="border-t border-stone-100">
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-white p-2 text-left font-medium text-stone-700 sm:p-2.5">{label}</th>
                {data.plan.map((d) => {
                  const t = byId[d.pages[g]];
                  const core = t && coreOf(t.preset);
                  return (
                    <td key={d.date} className="p-0.5 text-center sm:p-1.5">
                      {t ? (
                        <span title={t.name} className="mx-auto grid h-7 w-full max-w-[3.5rem] place-items-center sm:h-8 rounded-lg ring-1 ring-black/5" style={{ background: core.stripBg, color: core.stripAccent }}>
                          <Glyph name={GLYPH_OF[t.preset]} size={14} />
                          <span className="sr-only">{t.name}</span>
                        </span>
                      ) : (
                        <span className="text-stone-300" aria-label="Normal look">·</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {used.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-stone-600">
          {used.map((t) => (
            <li key={t.id} className="inline-flex items-center gap-1.5"><Swatch preset={t.preset} size={18} className="rounded-md" /> {t.name}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ThemeRow({ t, data, onEdit, onDuplicate, act }) {
  const st = statusOf(t, data);
  const c = catalogOf(t.preset);
  return (
    <li className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Swatch preset={t.preset} size={44} />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-stone-900">{t.name}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
            <span className={`rounded-full px-2 py-0.5 font-semibold ${TONE[st.tone]}`}>{st.text}</span>
            <span>{c.label}</span>
            <span aria-hidden>·</span>
            <span>{whenText(t)}</span>
            <span aria-hidden>·</span>
            <span className="truncate">{pagesText(t.pages)}</span>
          </span>
        </span>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50" title={t.active ? "Switch off" : "Switch on"}>
          <input type="checkbox" className="peer sr-only" checked={t.active} onChange={(e) => act(() => adminSetThemeActive(t.id, e.target.checked), e.target.checked ? `"${t.name}" is switched on.` : `"${t.name}" is switched off.`)} />
          <span aria-hidden className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300 ${t.active ? "bg-emerald-600" : "bg-stone-300"}`}>
            <span className={`h-4 w-4 rounded-full bg-white shadow transition ${t.active ? "translate-x-4" : ""}`} />
          </span>
          {t.active ? "On" : "Off"}
        </label>
        {t.pinned ? (
          <button type="button" onClick={() => act(() => adminPinTheme(t.id, false), "It follows its schedule again.")} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
            <PinOff size={14} aria-hidden /> Stop showing<span className="hidden sm:inline">&nbsp;now</span>
          </button>
        ) : (
          <button type="button" onClick={() => act(() => adminPinTheme(t.id, true), `"${t.name}" is showing now on its pages. The website updates within about 5 minutes.`)} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50" title="Show this theme now on its pages, whatever its days">
            <Pin size={14} aria-hidden /> Show now
          </button>
        )}
        <span className="ml-auto flex items-center gap-0.5 sm:ml-0">
        <button type="button" onClick={onEdit} className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label={`Edit ${t.name}`} title="Edit">
          <Pencil size={15} />
        </button>
        <button type="button" onClick={onDuplicate} className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label={`Duplicate ${t.name}`} title="Duplicate">
          <Copy size={15} />
        </button>
        <button
          type="button"
          onClick={() => window.confirm(`Delete "${t.name}"?`) && act(() => adminDeleteTheme(t.id), "Theme deleted.")}
          className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
          aria-label={`Delete ${t.name}`}
          title="Delete"
        >
          <Trash2 size={15} />
        </button>
        </span>
      </div>
    </li>
  );
}

// What the editor needs from a saved theme.
const editable = (t) => ({
  ...t,
  starts_on: t.starts_on || "",
  ends_on: t.ends_on || "",
  weekdays: t.weekdays || [],
  pages: t.pages?.length ? t.pages : ["home"],
  ribbon: t.ribbon || "",
  headline: t.headline || "",
  message: t.message || "",
  cta_label: t.cta_label || "",
  cta_url: t.cta_url || "",
});

export default function AdminTheme() {
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => adminListThemes().then(setData).catch((e) => setError(e.message || "Could not load")), []);
  useEffect(() => { load(); }, [load]);
  const byId = useMemo(() => Object.fromEntries((data?.themes || []).map((t) => [t.id, t])), [data]);

  async function act(fn, msg) {
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(msg);
      load();
    } catch (e) {
      setError(e.message || "Something went wrong");
    }
  }

  useEffect(() => { window.scrollTo({ top: 0 }); }, [editing]);

  if (editing) {
    return (
      <div className="mx-auto max-w-[96rem] px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
        <Editor
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setNotice(`${msg} The website shows changes within about 5 minutes.`); load(); }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Site themes</h1>
          <p className="mt-1 max-w-3xl text-sm text-stone-600">
            Decorate the website for a festival, a season or just for fun: a strip at the top, a garland, sketches, a light effect and the theme&rsquo;s colours.
            Choose the pages and the days for each theme; several can run at once on different pages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
            Open website <ExternalLink size={14} aria-hidden />
          </a>
          <button type="button" onClick={() => setEditing({ pages: ["*"], decor: "full" })} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700">
            <Plus size={15} aria-hidden /> New theme
          </button>
        </div>
      </header>

      {notice && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CircleCheck size={17} aria-hidden /> {notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {!data && !error && <div className="h-48 animate-pulse rounded-2xl bg-stone-100" />}

      {data && (
        <>
          <Today data={data} byId={byId} />

          <section>
            <h2 className="text-base font-semibold text-stone-900">Your themes</h2>
            {!data.themes.length ? (
              <p className="mt-2 rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">No themes yet. Pick a look below to make the first one.</p>
            ) : (
              <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {data.themes.map((t) => (
                  <ThemeRow
                    key={t.id}
                    t={t}
                    data={data}
                    act={act}
                    onEdit={() => setEditing(editable(t))}
                    onDuplicate={() => setEditing({ ...editable(t), id: undefined, pinned: false, name: `${t.name} (copy)`.slice(0, 80) })}
                  />
                ))}
              </ul>
            )}
          </section>

          <WeekPlan data={data} byId={byId} />

          <section>
            <h2 className="text-base font-semibold text-stone-900">Looks</h2>
            <p className="text-sm text-stone-500">Festivals for their days, and styles for any day of the year. Pick one to start a theme: everything is filled in and you can change it.</p>
            <div className="mt-3">
              <Gallery onPick={(k) => setEditing({ ...themeFromPreset(k) })} />
            </div>
          </section>

          <div className="flex gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
            <Info size={17} className="mt-0.5 shrink-0" aria-hidden />
            <p>
              <b>Search engines:</b> the decoration is drawn for people and hidden from Google; page titles and addresses never change, so rankings stay safe.
              The strip and the home page card are real text, so a seasonal line like &ldquo;Christmas in Jawai&rdquo; can help with holiday searches, and pages that change get visited by Google more often.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
