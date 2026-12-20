// Admin > Google Search: how people find the site on Google.
//  1. Connection to Google Search Console (with the setup steps while it is
//     not connected: backend services/searchPerformance.js)
//  2. Clicks, times shown, click rate and position for 7 / 28 / 90 days,
//     against the period before; daily charts; top searches and pages;
//     plain-language suggestions
//  3. Sitemaps as Google sees them
//  4. Index report: is each page in Google? (was Admin > Indexing;
//     backend services/indexStatus.js, checked daily at 8 AM)
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MousePointerClick, Eye, Percent, TrendingUp, ArrowUpRight, ArrowDownRight, RefreshCw, PlugZap, CircleCheck, CircleAlert,
  Smartphone, Monitor, Tablet, Copy, ExternalLink, ChevronDown,
} from "lucide-react";
import {
  adminSearchStatus, adminSearchPerformance, adminSearchSitemaps, adminIndexStatus, adminIndexCheck,
} from "../../lib/api";

// ---------- formatting ----------
const fmt = (n) => (n >= 10000 ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n) : Math.round(n).toLocaleString("en-IN"));
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const path = (u) => String(u || "").replace(/^https?:\/\/[^/]+/, "") || "/";
const inspectLink = (siteUrl, url) =>
  `https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(siteUrl)}&id=${encodeURIComponent(url)}`;
const COUNTRIES = {
  ind: "India", usa: "United States", gbr: "United Kingdom", are: "UAE", deu: "Germany", fra: "France", can: "Canada",
  aus: "Australia", nld: "Netherlands", sgp: "Singapore", che: "Switzerland", ita: "Italy", esp: "Spain", sau: "Saudi Arabia",
  bel: "Belgium", irl: "Ireland", nzl: "New Zealand", jpn: "Japan", npl: "Nepal", bgd: "Bangladesh", lka: "Sri Lanka",
};
const DEVICE = { MOBILE: ["Phone", Smartphone], DESKTOP: ["Computer", Monitor], TABLET: ["Tablet", Tablet] };

const SERIES = "#257de0"; // one series per chart (validated categorical slot 1)
const GOOD = "text-emerald-700";
const BAD = "text-rose-700";

function Card({ title, sub, right, children, id, className = "" }) {
  return (
    <section id={id} className={`scroll-mt-20 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h2 className="text-base font-semibold text-stone-900">{title}</h2>}
            {sub && <p className="mt-0.5 text-sm text-stone-500">{sub}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

// ---------- 1. connection ----------
function CopyValue({ value }) {
  const [done, setDone] = useState(false);
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[13px] text-stone-800">
      <span className="truncate">{value}</span>
      <button
        type="button"
        className="shrink-0 rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
        aria-label={`Copy ${value}`}
        onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      >
        {done ? <CircleCheck size={14} className="text-emerald-600" /> : <Copy size={14} />}
      </button>
    </span>
  );
}

function SetupGuide({ status, onCheck, checking }) {
  const steps = [
    <>
      In <a className="font-semibold text-orange-700 underline" href="https://console.cloud.google.com/apis/library/searchconsole.googleapis.com" target="_blank" rel="noreferrer">Google Cloud</a>, pick or make a project and press <b>Enable</b> on "Google Search Console API".
    </>,
    <>
      Go to <a className="font-semibold text-orange-700 underline" href="https://console.cloud.google.com/iam-admin/serviceaccounts" target="_blank" rel="noreferrer">IAM &amp; Admin › Service accounts</a> › <b>Create service account</b> (name it e.g. <CopyValue value="jawai-search" />, no roles needed). Open it › <b>Keys</b> › <b>Add key</b> › <b>JSON</b>. A small file downloads.
    </>,
    <>
      In <a className="font-semibold text-orange-700 underline" href="https://search.google.com/search-console/users" target="_blank" rel="noreferrer">Search Console › Settings › Users and permissions</a> press <b>Add user</b>, paste the service account's email (it ends in <i>iam.gserviceaccount.com</i>) and choose <b>Restricted</b>. Read-only is all this page needs.
    </>,
    <>
      Put the JSON file on the server as <CopyValue value="/etc/jawai/gsc-service-account.json" /> (only root can read it) and add two lines to <CopyValue value="/etc/jawai/backend.env" />: <br />
      <CopyValue value="GSC_CREDENTIALS_FILE=/etc/jawai/gsc-service-account.json" /> <br />
      <CopyValue value="GSC_SITE_URL=sc-domain:jawaiunfiltered.com" /> <br />
      then restart the backend. Your developer can do this step. The file works like a password: send it privately, never in a group chat.
    </>,
    <>Press <b>Check connection</b> below.</>,
  ];
  return (
    <div>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed text-stone-700">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-100 text-xs font-bold text-orange-800">{i + 1}</span>
            <span className="min-w-0">{s}</span>
          </li>
        ))}
      </ol>
      {status?.error && (
        <p className="mt-4 flex gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden /> <span>{status.error}</span>
        </p>
      )}
      {status?.serviceEmail && !status.connected && (
        <p className="mt-3 text-sm text-stone-600">Key found for <CopyValue value={status.serviceEmail} />: add this email in Search Console (step 3).</p>
      )}
      <button type="button" onClick={onCheck} disabled={checking}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
        <PlugZap size={16} aria-hidden /> {checking ? "Checking…" : "Check connection"}
      </button>
    </div>
  );
}

// ---------- 2. numbers ----------
function change(cur, prev, kind) {
  if (kind === "pct") {
    if (!prev) return cur ? { text: "new", good: true } : null;
    const d = ((cur - prev) / prev) * 100;
    if (Math.abs(d) < 0.5) return { text: "no change", good: null };
    return { text: `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)}%`, good: d > 0, up: d > 0 };
  }
  if (kind === "pts") {
    const d = cur - prev;
    if (Math.abs(d) < 0.05) return { text: "no change", good: null };
    return { text: `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} pts`, good: d > 0, up: d > 0 };
  }
  // position: lower is better
  if (!prev || !cur) return null;
  const d = cur - prev;
  if (Math.abs(d) < 0.05) return { text: "no change", good: null };
  return { text: `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`, good: d < 0, up: d > 0 };
}

function StatTile({ icon: Icon, label, value, delta, help }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <p className="flex items-center gap-1.5 text-sm text-stone-500"><Icon size={15} aria-hidden /> {label}</p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums text-stone-900 sm:text-3xl">{value}</p>
      {delta && (
        <p className={`mt-1 flex items-center gap-1 text-sm font-medium ${delta.good === null ? "text-stone-500" : delta.good ? GOOD : BAD}`}>
          {delta.good !== null && (delta.up ? <ArrowUpRight size={15} aria-hidden /> : <ArrowDownRight size={15} aria-hidden />)}
          {delta.text} <span className="font-normal text-stone-500">vs before</span>
        </p>
      )}
      {help && <p className="mt-1.5 text-xs leading-snug text-stone-500">{help}</p>}
    </div>
  );
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const niceMax = (m) => {
  if (m <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(m));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v >= m) || m;
};

// One measure per chart (never two y-scales); both charts share the hover.
function LineChart({ title, data, field, hover, setHover }) {
  const [ref, width] = useWidth();
  const H = 150;
  const m = { l: 40, r: 10, t: 10, b: 24 };
  const iw = width - m.l - m.r;
  const ih = H - m.t - m.b;
  const max = niceMax(Math.max(...data.map((d) => d[field]), 0));
  const x = (i) => m.l + (data.length < 2 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v) => m.t + ih - (v / max) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[field]).toFixed(1)}`).join("");
  const area = data.length ? `${line}L${x(data.length - 1).toFixed(1)},${m.t + ih}L${x(0).toFixed(1)},${m.t + ih}Z` : "";
  const ticks = [0, max / 2, max];
  const xTicks = data.length > 2 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : data.map((_, i) => i);

  function pick(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - m.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  }
  function key(e) {
    if (e.key === "ArrowRight") { e.preventDefault(); setHover((h) => Math.min(data.length - 1, (h ?? -1) + 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setHover((h) => Math.max(0, (h ?? data.length) - 1)); }
  }
  const h = hover !== null && data[hover] ? hover : null;

  return (
    <div ref={ref} className="relative">
      <p className="mb-1 text-sm font-medium text-stone-700">{title}</p>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label={`${title}, daily. Use the left and right arrow keys to read each day.`}
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setHover(null)}
        onKeyDown={key}
        onBlur={() => setHover(null)}
        className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-lg"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="#e7e5e4" strokeWidth="1" />
            <text x={m.l - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-stone-500 text-[11px] tabular-nums">{fmt(t)}</text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-stone-500 text-[11px]">
            {dayLabel(data[i].date)}
          </text>
        ))}
        <path d={area} fill={SERIES} opacity="0.08" />
        <path d={line} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h !== null && (
          <g pointerEvents="none">
            <line x1={x(h)} x2={x(h)} y1={m.t} y2={m.t + ih} stroke="#a8a29e" strokeWidth="1" />
            <circle cx={x(h)} cy={y(data[h][field])} r="5" fill={SERIES} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}

function DailyCharts({ daily }) {
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const d = hover !== null ? daily[hover] : null;
  if (!daily.length) return <p className="text-sm text-stone-500">No daily numbers for this period yet.</p>;
  return (
    <div>
      <div className="relative">
        <div className="grid gap-4 md:grid-cols-2">
          <LineChart title="Clicks per day" data={daily} field="clicks" hover={hover} setHover={setHover} />
          <LineChart title="Times shown per day" data={daily} field="impressions" hover={hover} setHover={setHover} />
        </div>
        {/* one readout for both measures at the hovered day */}
        <div className="mt-2 min-h-[1.5rem] text-sm text-stone-600" aria-live="polite">
          {d ? (
            <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-stone-100 px-2.5 py-1">
              <b className="text-stone-900">{dayLabel(d.date)}</b>
              <span><b className="tabular-nums text-stone-900">{fmt(d.clicks)}</b> clicks</span>
              <span><b className="tabular-nums text-stone-900">{fmt(d.impressions)}</b> times shown</span>
              <span>click rate <b className="tabular-nums text-stone-900">{d.ctr}%</b></span>
              <span>position <b className="tabular-nums text-stone-900">{d.position}</b></span>
            </span>
          ) : (
            <span className="text-stone-400">Point at a day (or tab to a chart and use the arrow keys) to see its numbers.</span>
          )}
        </div>
      </div>
      <button type="button" onClick={() => setTable((t) => !t)} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-orange-700 hover:underline" aria-expanded={table}>
        <ChevronDown size={15} className={`transition ${table ? "rotate-180" : ""}`} aria-hidden /> {table ? "Hide" : "Show"} the numbers as a table
      </button>
      {table && (
        <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-stone-200">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr><th className="px-3 py-2">Day</th><th className="px-3 py-2 text-right">Clicks</th><th className="px-3 py-2 text-right">Shown</th><th className="px-3 py-2 text-right">Click rate</th><th className="px-3 py-2 text-right">Position</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100 tabular-nums">
              {daily.map((r) => (
                <tr key={r.date}><td className="px-3 py-1.5">{dayLabel(r.date)}</td><td className="px-3 py-1.5 text-right">{fmt(r.clicks)}</td><td className="px-3 py-1.5 text-right">{fmt(r.impressions)}</td><td className="px-3 py-1.5 text-right">{r.ctr}%</td><td className="px-3 py-1.5 text-right">{r.position}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// What to do next, from the numbers (plain language).
function suggestions(p) {
  const out = [];
  const minShown = Math.max(10, Math.round(p.days * 0.7));
  const near = p.queries.filter((q) => q.position > 7.5 && q.position <= 20 && q.impressions >= minShown).sort((a, b) => b.impressions - a.impressions).slice(0, 3);
  near.forEach((q) => out.push(q.position <= 10 ? {
    kind: "near",
    title: `"${q.query}" is low on the first page`,
    text: `Google shows you at about position ${q.position}, near the bottom of page 1. Most clicks go to the top 5: a few more lines about it on the page that ranks, and a link to that page from the home page or a guide, can move it up.`,
  } : {
    kind: "near",
    title: `"${q.query}" is close to the first page`,
    text: `Google shows you at about position ${q.position} (page ${Math.ceil(q.position / 10)}). A few more lines about it on the page that ranks, and a link to that page from the home page or a guide, can lift it onto page 1.`,
  }));
  const unclicked = p.queries.filter((q) => q.position <= 7.5 && q.impressions >= minShown * 2 && q.ctr < 2).sort((a, b) => b.impressions - a.impressions).slice(0, 2);
  unclicked.forEach((q) => out.push({
    kind: "ctr",
    title: `Seen but rarely clicked: "${q.query}"`,
    text: `Shown ${fmt(q.impressions)} times near the top, but only ${q.ctr}% click. Make the title and description of that page answer this search directly (price, timing, what is included).`,
  }));
  const climbing = p.queries.filter((q) => q.prevPosition && q.prevPosition - q.position >= 3 && q.impressions >= 5).sort((a, b) => (b.prevPosition - b.position) - (a.prevPosition - a.position)).slice(0, 2);
  climbing.forEach((q) => out.push({
    kind: "up",
    title: `Climbing: "${q.query}"`,
    text: `Moved from position ${q.prevPosition} to ${q.position}. Whatever changed on that page is working: keep it fresh.`,
  }));
  return out;
}

function Bars({ rows, label }) {
  const total = rows.reduce((s, r) => s + r.clicks, 0) || 1;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const pct = Math.round((r.clicks / total) * 100);
        return (
          <li key={r.key} className="text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-stone-700">{r.icon && <r.icon size={15} aria-hidden className="text-stone-400" />}{r.name}</span>
              <span className="tabular-nums text-stone-900"><b>{fmt(r.clicks)}</b> <span className="text-stone-500">· {pct}%</span></span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-blue-50" title={`${r.name}: ${fmt(r.clicks)} ${label}`}>
              <div className="h-2 rounded-full" style={{ width: `${Math.max(2, pct)}%`, background: SERIES }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Performance({ status }) {
  const [days, setDays] = useState(28);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback((refresh) => {
    setBusy(true);
    setError("");
    adminSearchPerformance(days, refresh).then(setData).catch((e) => setError(e.message || "Could not load the numbers")).finally(() => setBusy(false));
  }, [days]);
  useEffect(() => { load(false); }, [load]);

  const tips = useMemo(() => (data ? suggestions(data) : []), [data]);
  const queries = data ? (showAll ? data.queries : data.queries.slice(0, 10)) : [];

  const picker = (
    <div className="flex items-center gap-2">
      <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5 text-sm" role="group" aria-label="Period">
        {[7, 28, 90].map((d) => (
          <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d}
            className={`rounded-lg px-3 py-1.5 font-medium ${days === d ? "bg-white text-stone-900 shadow-sm ring-1 ring-stone-200" : "text-stone-500 hover:text-stone-800"}`}>
            {d} days
          </button>
        ))}
      </div>
      <button type="button" onClick={() => load(true)} disabled={busy} className="grid h-9 w-9 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-50" aria-label="Get fresh numbers from Google" title="Get fresh numbers from Google">
        <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
      </button>
    </div>
  );

  if (error) return <Card title="Searches and clicks" right={picker}><p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p></Card>;
  if (!data) return <Card title="Searches and clicks" right={picker}><div className="h-48 animate-pulse rounded-xl bg-stone-100" /></Card>;

  const t = data.totals;
  const p = data.previous;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-stone-500">
          {dayLabel(data.range.start)} – {dayLabel(data.range.end)}, compared with {dayLabel(data.previousRange.start)} – {dayLabel(data.previousRange.end)}.
          Google's numbers arrive 2–3 days late.
        </p>
        {picker}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={MousePointerClick} label="Clicks from Google" value={fmt(t.clicks)} delta={change(t.clicks, p.clicks, "pct")} help="Visits that came from a Google search." />
        <StatTile icon={Eye} label="Times shown" value={fmt(t.impressions)} delta={change(t.impressions, p.impressions, "pct")} help="How often the site appeared in results." />
        <StatTile icon={Percent} label="Click rate" value={`${t.ctr}%`} delta={change(t.ctr, p.ctr, "pts")} help="Clicks ÷ times shown." />
        <StatTile icon={TrendingUp} label="Average position" value={t.position || "–"} delta={change(t.position, p.position, "pos")} help="1 is the top. 1–10 is the first page." />
      </div>

      <Card title="Day by day">
        <DailyCharts daily={data.daily} />
      </Card>

      {tips.length > 0 && (
        <Card title="What to do next" sub="Picked from your searches; start at the top.">
          <ul className="space-y-3">
            {tips.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-stone-50 p-3">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${s.kind === "up" ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"}`}>
                  {s.kind === "up" ? <ArrowUpRight size={15} aria-hidden /> : <TrendingUp size={15} aria-hidden />}
                </span>
                <span className="min-w-0 text-sm">
                  <b className="block text-stone-900">{s.title}</b>
                  <span className="text-stone-600">{s.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-5">
        <Card title="Top searches" sub="What people typed before they saw you." className="xl:col-span-3">
          {!data.queries.length ? <p className="text-sm text-stone-500">No searches recorded for this period yet.</p> : (
            <div className="-mx-4 overflow-x-auto sm:mx-0">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr className="border-b border-stone-200"><th className="px-4 py-2 sm:px-2">Search</th><th className="px-2 py-2 text-right">Clicks</th><th className="px-2 py-2 text-right">Shown</th><th className="px-2 py-2 text-right">Rate</th><th className="px-4 py-2 text-right sm:px-2">Position</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100 tabular-nums">
                  {queries.map((q) => {
                    const moved = q.prevPosition ? q.prevPosition - q.position : 0;
                    return (
                      <tr key={q.query}>
                        <td className="max-w-[16rem] truncate px-4 py-2 font-medium text-stone-800 sm:px-2" title={q.query}>{q.query}</td>
                        <td className="px-2 py-2 text-right">{fmt(q.clicks)}</td>
                        <td className="px-2 py-2 text-right text-stone-600">{fmt(q.impressions)}</td>
                        <td className="px-2 py-2 text-right text-stone-600">{q.ctr}%</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right sm:px-2">
                          {q.position}
                          {Math.abs(moved) >= 1 && (
                            <span className={`ml-1 text-xs ${moved > 0 ? GOOD : BAD}`} title={`Was ${q.prevPosition}`}>{moved > 0 ? "▲" : "▼"}{Math.abs(moved).toFixed(0)}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {data.queries.length > 10 && (
            <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-2 text-sm font-medium text-orange-700 hover:underline">
              {showAll ? "Show the top 10" : `Show all ${data.queries.length}`}
            </button>
          )}
        </Card>

        <div className="space-y-4 xl:col-span-2">
          <Card title="Phone or computer">
            {data.devices.length ? (
              <Bars label="clicks" rows={data.devices.map((d) => ({ key: d.device, name: (DEVICE[d.device] || [d.device])[0], icon: (DEVICE[d.device] || [])[1], clicks: d.clicks }))} />
            ) : <p className="text-sm text-stone-500">No clicks yet.</p>}
          </Card>
          <Card title="Countries">
            {data.countries.length ? (
              <Bars label="clicks" rows={data.countries.map((c) => ({ key: c.country, name: COUNTRIES[c.country] || String(c.country).toUpperCase(), clicks: c.clicks }))} />
            ) : <p className="text-sm text-stone-500">No clicks yet.</p>}
          </Card>
        </div>
      </div>

      <Card title="Top pages" sub="Which pages Google sends people to.">
        {!data.pages.length ? <p className="text-sm text-stone-500">No pages recorded for this period yet.</p> : (
          <ul className="divide-y divide-stone-100 text-sm">
            {data.pages.slice(0, 15).map((pg) => (
              <li key={pg.page} className="flex items-center gap-3 py-2">
                <a href={pg.page} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-stone-800 hover:underline" title={pg.page}>{path(pg.page)}</a>
                <span className="shrink-0 tabular-nums text-stone-600"><b className="text-stone-900">{fmt(pg.clicks)}</b> clicks · {fmt(pg.impressions)} shown · pos {pg.position}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

// ---------- 3. sitemaps ----------
function Sitemaps() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { adminSearchSitemaps().then(setData).catch((e) => setError(e.message)); }, []);
  const when = (v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "never");
  return (
    <Card title="Sitemap" sub="The list of pages the site gives Google. It updates by itself when you add or change pages.">
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {!data && !error && <div className="h-10 animate-pulse rounded-lg bg-stone-100" />}
      {data && !data.sitemaps.length && (
        <p className="text-sm text-stone-600">
          No sitemap submitted yet. In Search Console › Sitemaps, add <CopyValue value="https://www.jawaiunfiltered.com/sitemap.xml" />.
        </p>
      )}
      <ul className="space-y-2">
        {data?.sitemaps.map((s) => (
          <li key={s.path} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-stone-50 px-3 py-2 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-stone-800">
              {s.errors ? <CircleAlert size={16} className="text-rose-600" aria-hidden /> : <CircleCheck size={16} className="text-emerald-600" aria-hidden />}
              {path(s.path)}
            </span>
            <span className="text-stone-600">{s.submitted} pages</span>
            <span className="text-stone-600">read by Google {when(s.lastDownloaded)}</span>
            {(s.errors > 0 || s.warnings > 0) && <span className="font-medium text-rose-700">{s.errors} errors, {s.warnings} warnings</span>}
            {s.pending && <span className="text-amber-700">waiting for Google</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ---------- 4. index report ----------
const LABEL = {
  indexed: ["In Google", "bg-emerald-100 text-emerald-800"],
  waiting: ["Not visited yet", "bg-amber-100 text-amber-800"],
  not_indexed: ["Not in Google", "bg-rose-100 text-rose-800"],
  error: ["Check failed", "bg-stone-200 text-stone-700"],
};
const FILTERS = [["todo", "Needs attention"], ["indexed", "In Google"], ["all", "All"]];
const shortDay = (v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "–");

function advice(r) {
  const c = String(r.coverage_state || "");
  if (/crawled.*not indexed/i.test(c)) return "Google saw it but chose not to index it yet. Add more useful content or links to it, then request indexing.";
  if (/discovered.*not indexed/i.test(c)) return "Google knows the page but has not visited it yet. Request indexing to speed it up.";
  if (/unknown to google/i.test(c)) return "Google has not found this page yet. Request indexing, and link to it from another page.";
  if (/duplicate|canonical/i.test(c)) return "Google treats another page as the main version. Check the canonical link.";
  if (/redirect/i.test(c)) return "This address redirects. It should not be in the sitemap.";
  if (/not found|404/i.test(c)) return "Google got a 'not found' error. Check the page opens.";
  if (/noindex/i.test(c)) return "The page tells Google not to index it.";
  return "";
}

function IndexReport() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("todo");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => adminIndexStatus().then(setData).catch((e) => setError(e.message || "Could not load")), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!data?.running) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [data?.running, load]);

  async function checkNow() {
    setError("");
    setNotice("");
    try {
      await adminIndexCheck();
      setNotice("Checking every page with Google. This takes about a minute; the list updates by itself.");
      setData((d) => ({ ...d, running: true }));
    } catch (e) {
      setError(e.message || "Could not start the check");
    }
  }

  const rows = useMemo(() => (data?.rows || []).filter((r) => r.in_sitemap), [data]);
  const count = (s) => rows.filter((r) => r.status === s).length;
  const shown = rows.filter((r) => (filter === "all" ? true : filter === "indexed" ? r.status === "indexed" : r.status !== "indexed"));
  const lastCheck = rows.reduce((mx, r) => (r.checked_at && (!mx || r.checked_at > mx) ? r.checked_at : mx), null);
  const pct = rows.length ? Math.round((count("indexed") / rows.length) * 100) : 0;

  return (
    <Card
      id="indexing"
      title="Pages in Google"
      sub="Every page of the sitemap is checked with Google each morning at 8. Changes also come to the server Telegram bot."
      right={(
        <button type="button" onClick={checkNow} disabled={data?.running}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
          <RefreshCw size={15} className={data?.running ? "animate-spin" : ""} aria-hidden /> {data?.running ? "Checking…" : "Check now"}
        </button>
      )}
    >
      {rows.length > 0 && (
        <>
          <div className="flex items-end justify-between gap-3">
            <p className="text-sm text-stone-600"><b className="text-2xl font-semibold tabular-nums text-stone-900">{count("indexed")}</b> of {rows.length} pages are in Google</p>
            <p className="text-xs text-stone-500">Last checked {lastCheck ? new Date(lastCheck).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "never"}</p>
          </div>
          <div className="mt-2 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-stone-100" role="img" aria-label={`${count("indexed")} in Google, ${count("waiting")} not visited yet, ${count("not_indexed") + count("error")} not in Google`}>
            <div className="bg-emerald-500" style={{ width: `${pct}%` }} />
            <div className="bg-amber-400" style={{ width: `${rows.length ? (count("waiting") / rows.length) * 100 : 0}%` }} />
            <div className="bg-rose-500" style={{ width: `${rows.length ? ((count("not_indexed") + count("error")) / rows.length) * 100 : 0}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> In Google ({count("indexed")})</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Not visited yet ({count("waiting")})</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Not in Google ({count("not_indexed") + count("error")})</span>
          </div>
        </>
      )}
      {notice && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {data?.lastError && !data.running && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">Last check failed: {data.lastError}</p>}
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      <div className="mt-4 flex gap-1 border-b border-stone-200 text-sm font-semibold">
        {FILTERS.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setFilter(k)}
            className={`-mb-px border-b-2 px-3 py-2 ${filter === k ? "border-orange-600 text-stone-900" : "border-transparent text-stone-500"}`}>{l}</button>
        ))}
      </div>
      {data && !rows.length && <p className="mt-4 text-sm text-stone-500">No results yet. Press "Check now".</p>}
      {rows.length > 0 && !shown.length && <p className="mt-4 text-sm text-stone-500">Nothing needs attention.</p>}
      <ul className="mt-3 space-y-2">
        {shown.map((r) => {
          const [label, cls] = LABEL[r.status] || LABEL.error;
          const tip = r.status === "indexed" ? "" : advice(r);
          return (
            <li key={r.url} className="rounded-xl border border-stone-200 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-semibold text-stone-900 hover:underline">{path(r.url)}</a>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {r.error ? `Error: ${r.error}` : r.coverage_state || "–"} · last visit by Google {shortDay(r.last_crawl)}
                {r.indexed_since ? ` · in Google since ${shortDay(r.indexed_since)}` : ""}
              </p>
              {tip && <p className="mt-1 text-xs text-stone-700">{tip}</p>}
              {r.status !== "indexed" && data?.siteUrl && (
                <a href={inspectLink(data.siteUrl, r.url)} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-50">
                  Open in Search Console › Request indexing <ExternalLink size={12} aria-hidden />
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {rows.length > 0 && (
        <p className="mt-4 text-xs text-stone-500">
          Google allows about 10 "Request indexing" clicks a day. Start with the pages closest to a booking: safaris, prices, stays.
          New pages usually get into Google within a few days to two weeks.
        </p>
      )}
    </Card>
  );
}

// ---------- page ----------
export default function AdminSearch() {
  const [status, setStatus] = useState(null);
  const [checking, setChecking] = useState(false);

  const check = useCallback((refresh) => {
    setChecking(true);
    adminSearchStatus(refresh).then(setStatus).catch((e) => setStatus({ connected: false, error: e.message })).finally(() => setChecking(false));
  }, []);
  useEffect(() => { check(false); }, [check]);

  useEffect(() => {
    if (status?.connected && window.location.hash === "#indexing") document.getElementById("indexing")?.scrollIntoView();
  }, [status?.connected]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Google Search</h1>
          <p className="mt-1 text-sm text-stone-600">How people find Jawai Unfiltered on Google: what they search, how often they click, and which pages Google has.</p>
        </div>
        {status && (
          status.connected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
              <CircleCheck size={16} aria-hidden /> Connected · {status.siteUrl}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800 ring-1 ring-amber-200">
              <CircleAlert size={16} aria-hidden /> Not connected yet
            </span>
          )
        )}
      </header>

      {!status && <div className="h-40 animate-pulse rounded-2xl bg-stone-100" />}

      {status && !status.connected && (
        <Card title="Connect Google Search Console" sub="One-time setup, about 10 minutes. After that this page fills in by itself every day.">
          <SetupGuide status={status} onCheck={() => check(true)} checking={checking} />
        </Card>
      )}

      {status?.connected && (
        <>
          <Performance status={status} />
          <Sitemaps />
          <IndexReport />
          <p className="text-xs text-stone-500">
            Read-only access as <span className="font-mono">{status.serviceEmail}</span>
            {status.permission ? ` (${status.permission.replace(/^site/, "").replace(/([A-Z])/g, " $1").trim().toLowerCase()})` : ""}.
            Full reports: <a className="text-orange-700 underline" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Search Console</a>.
          </p>
        </>
      )}
    </div>
  );
}
