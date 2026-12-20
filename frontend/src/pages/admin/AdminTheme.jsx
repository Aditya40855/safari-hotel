// Admin > Home theme: give the home page a festival or occasion look
// (Christmas, New Year, Diwali, Holi, every Sunday, ...). Pick an occasion,
// adjust the text, choose when it shows, and it appears on the home page:
// at once for visitors' browsers and in the pre-built page (what Google
// reads) within about 5 minutes. Backend: backend/src/siteTheme.js; looks:
// lib/homeThemes.js; home page pieces: components/home/HomeTheme.jsx.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Trash2, Pin, PinOff, ExternalLink, Plus, CircleCheck, CalendarDays, Repeat, Hand, ArrowLeft, Info } from "lucide-react";
import { adminListThemes, adminSaveTheme, adminPinTheme, adminDeleteTheme } from "../../lib/api";
import { PRESETS, PRESET_KEYS, presetOf, themeFromPreset, WEEKDAYS, LINK_CHOICES } from "../../lib/homeThemes";
import { ThemeRibbon, ThemeEffect, ThemeFeature } from "../../components/home/HomeTheme";

const short = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");
const EFFECT_NAME = { snow: "falling snow", confetti: "confetti", sparkle: "golden sparkles", colors: "Holi colours", kites: "flying kites", rain: "light rain" };

// Home page in miniature: strip, hero sky with the effect, occasion card.
function ThemePreview({ theme }) {
  const p = presetOf(theme.preset);
  const ready = theme.headline?.trim();
  return (
    <div inert="" aria-hidden className="pointer-events-none select-none overflow-hidden rounded-2xl border border-stone-200 bg-sand-50 shadow-sm">
      {ready ? <ThemeRibbon theme={theme} preview /> : <div className="h-8 bg-stone-200" />}
      <div
        className="relative isolate h-44 overflow-hidden bg-gradient-to-b from-dusk-950 via-dusk-800 to-[#7a3448]"
        style={p.hero ? { backgroundImage: p.hero } : undefined}
      >
        <div className="relative z-10 px-4 pt-8 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-saffron-400">Jawai · Rajasthan</p>
          <p className="mt-2 font-display text-2xl font-semibold leading-tight text-white">Where leopards rule the <em className="font-normal text-saffron-400">granite hills</em></p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#f6aa5e]/70" />
        <ThemeEffect key={`${theme.preset}-${theme.effects}`} theme={theme} dense={false} className="z-[5]" />
      </div>
      <div className="p-3">
        {ready ? <ThemeFeature theme={theme} /> : <p className="rounded-xl bg-white p-6 text-center text-sm text-stone-500">Write a headline to see the card.</p>}
      </div>
    </div>
  );
}

function statusOf(t, data) {
  if (t.pinned) return { text: "Showing now (switched on by you)", tone: "live" };
  if (t.id === data.liveId) return { text: t.schedule === "weekly" ? `Live today (every ${WEEKDAYS[t.weekday]})` : "Live now", tone: "live" };
  if (t.schedule === "weekly") return { text: `Every ${WEEKDAYS[t.weekday]}`, tone: "soon" };
  if (t.schedule === "manual") return { text: "Off until you switch it on", tone: "off" };
  if (t.starts_on > data.today) return { text: `Starts ${short(t.starts_on)}`, tone: "soon" };
  if (t.ends_on < data.today) return { text: "Ended", tone: "off" };
  return { text: "Hidden: another theme is showing", tone: "off" };
}
const TONE = {
  live: "bg-emerald-100 text-emerald-800",
  soon: "bg-blue-100 text-blue-800",
  off: "bg-stone-100 text-stone-600",
};
const when = (t) =>
  t.schedule === "dates" ? `${short(t.starts_on)} – ${short(t.ends_on)}` : t.schedule === "weekly" ? `Every ${WEEKDAYS[t.weekday]}` : "Only when switched on";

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

function Editor({ initial, onCancel, onSaved }) {
  const [t, setT] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setT((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const p = presetOf(t.preset);
  const knownLink = LINK_CHOICES.some(([v]) => v === t.cta_url);
  const [otherLink, setOtherLink] = useState(Boolean(t.cta_url) && !knownLink);

  function changePreset(key) {
    // a new theme takes the occasion's text too; an existing one keeps its own
    setT((x) => (x.id ? { ...x, preset: key, effects: presetOf(key).effect !== "none" && x.effects } : { ...themeFromPreset(key) }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await adminSaveTheme({ ...t, weekday: Number(t.weekday) });
      onSaved(t.id ? "Theme saved." : "Theme added.");
    } catch (err) {
      setError(err.message || "Could not save");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="space-y-5">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900">
          <ArrowLeft size={16} aria-hidden /> Back to themes
        </button>
        <h2 className="text-xl font-bold text-stone-900">{t.id ? "Edit theme" : "New theme"}</h2>

        <fieldset>
          <legend className="text-sm font-medium text-stone-800">Occasion</legend>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {PRESET_KEYS.map((k) => {
              const pr = PRESETS[k];
              const on = t.preset === k;
              return (
                <button key={k} type="button" onClick={() => changePreset(k)} aria-pressed={on}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-medium transition ${on ? "border-orange-500 bg-orange-50 text-stone-900 ring-2 ring-orange-200" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"}`}>
                  <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: pr.card.btn, color: pr.card.btnInk }}><pr.icon size={16} aria-hidden /></span>
                  <span className="text-center leading-tight">{pr.label}</span>
                </button>
              );
            })}
          </div>
          {t.id && (
            <button type="button" onClick={() => setT((x) => ({ ...x, ...Object.fromEntries(Object.entries(themeFromPreset(x.preset)).filter(([k]) => ["ribbon", "headline", "message", "cta_label", "cta_url"].includes(k))) }))}
              className="mt-2 text-xs font-medium text-orange-700 hover:underline">
              Use the suggested text for {p.label}
            </button>
          )}
        </fieldset>

        <Field label="Top strip" hint="One short line across the top of the home page." count={t.ribbon.length} max={90}>
          <input className={inputCls} value={t.ribbon} onChange={set("ribbon")} maxLength={90} placeholder="e.g. Merry Christmas from Jawai" />
        </Field>
        <Field label="Headline" hint="The title of the occasion card under the hero. Google reads this." count={t.headline.length} max={90}>
          <input className={inputCls} value={t.headline} onChange={set("headline")} maxLength={90} required placeholder="e.g. Christmas in the leopard hills" />
        </Field>
        <Field label="Message" hint="Two or three sentences: what is special about Jawai at this time, and what guests should do (book early, best slots…)." count={t.message.length} max={400}>
          <textarea className={`${inputCls} min-h-[110px]`} value={t.message} onChange={set("message")} maxLength={400} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Button text" count={t.cta_label.length} max={40}>
            <input className={inputCls} value={t.cta_label} onChange={set("cta_label")} maxLength={40} placeholder="e.g. Plan my Christmas safari" />
          </Field>
          <Field label="Button opens" hint={otherLink ? "A page of this site (starts with /) or a full https:// link." : ""}>
            <select
              className={inputCls}
              value={otherLink ? "other" : t.cta_url || "/price-calculator"}
              onChange={(e) => {
                if (e.target.value === "other") { setOtherLink(true); return; }
                setOtherLink(false);
                setT((x) => ({ ...x, cta_url: e.target.value }));
              }}
            >
              {LINK_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              <option value="other">Another link…</option>
            </select>
            {otherLink && <input className={inputCls} value={t.cta_url} onChange={set("cta_url")} placeholder="/jawai-guide or https://…" />}
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-stone-800">When does it show?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {[["dates", "Between two dates", CalendarDays], ["weekly", "Every week", Repeat], ["manual", "Only when I switch it on", Hand]].map(([k, l, Icon]) => (
              <label key={k} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-medium ${t.schedule === k ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200" : "border-stone-200 bg-white"}`}>
                <input type="radio" name="schedule" value={k} checked={t.schedule === k} onChange={set("schedule")} className="sr-only" />
                <Icon size={16} aria-hidden className="text-stone-500" /> {l}
              </label>
            ))}
          </div>
          {t.schedule === "dates" && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="First day"><input type="date" className={inputCls} value={t.starts_on || ""} onChange={set("starts_on")} required /></Field>
              <Field label="Last day"><input type="date" className={inputCls} value={t.ends_on || ""} min={t.starts_on || undefined} onChange={set("ends_on")} required /></Field>
              {!p.dates && t.preset !== "custom" && <p className="col-span-2 text-xs text-amber-700">{p.label} falls on a different date every year: check this year's date.</p>}
            </div>
          )}
          {t.schedule === "weekly" && (
            <div className="mt-3 max-w-xs">
              <Field label="Day of the week" hint="Shows all day (India time), every week.">
                <select className={inputCls} value={t.weekday} onChange={set("weekday")}>
                  {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </Field>
            </div>
          )}
          {t.schedule === "manual" && <p className="mt-2 text-xs text-stone-500">Save it, then press "Show now" in the list when you want it.</p>}
          <p className="mt-2 text-xs text-stone-500">A dated theme wins over a weekly one. "Show now" wins over both.</p>
        </fieldset>

        <label className={`flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm ${p.effect === "none" ? "opacity-50" : ""}`}>
          <input type="checkbox" checked={p.effect !== "none" && t.effects} onChange={set("effects")} disabled={p.effect === "none"} className="h-4 w-4 accent-orange-600" />
          <span>
            <b className="font-medium text-stone-800">Light effect over the hero</b>
            <span className="block text-xs text-stone-500">{p.effect === "none" ? "This occasion has no effect." : `${EFFECT_NAME[p.effect]}. Light and fast; hidden for visitors who turn off animations.`}</span>
          </span>
        </label>

        <Field label="Name (only you see this)">
          <input className={inputCls} value={t.name} onChange={set("name")} maxLength={80} placeholder="e.g. Christmas 2026" />
        </Field>

        {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60">
            {saving ? "Saving…" : t.id ? "Save changes" : "Add theme"}
          </button>
          <button type="button" onClick={onCancel} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Cancel</button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 text-sm font-medium text-stone-800">Preview</p>
        <ThemePreview theme={t} />
      </aside>
    </form>
  );
}

export default function AdminTheme() {
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => adminListThemes().then(setData).catch((e) => setError(e.message || "Could not load")), []);
  useEffect(() => { load(); }, [load]);

  const live = useMemo(() => data?.themes.find((t) => t.id === data.liveId) || null, [data]);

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

  if (editing) {
    return (
      <div className="mx-auto max-w-6xl px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
        <Editor
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setNotice(`${msg} The website shows changes within about 5 minutes.`); load(); }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Home page theme</h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-600">
            Dress the home page for Christmas, New Year, Diwali, Holi, Sundays or any occasion. Only the home page changes: a strip at the top,
            the hero colours with a light effect, and an occasion card with your text.
          </p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
          Open home page <ExternalLink size={14} aria-hidden />
        </a>
      </header>

      {notice && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CircleCheck size={17} aria-hidden /> {notice}</p>}
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {!data && !error && <div className="h-48 animate-pulse rounded-2xl bg-stone-100" />}

      {data && (
        <>
          <section className="grid gap-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-400">Live on the home page now</p>
              {live ? (
                <>
                  <h2 className="mt-1 text-xl font-bold text-stone-900">{live.name}</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    {presetOf(live.preset).label} · {live.pinned ? "switched on by you" : when(live)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setEditing({ ...live })} className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                      <Pencil size={15} aria-hidden /> Edit
                    </button>
                    {live.pinned && (
                      <button type="button" onClick={() => act(() => adminPinTheme(live.id, false), "Switched off. The home page follows the schedule again.")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                        <PinOff size={15} aria-hidden /> Stop showing now
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h2 className="mt-1 text-xl font-bold text-stone-900">Normal home page</h2>
                  <p className="mt-1 text-sm text-stone-600">No theme is showing today. Start one from an occasion below.</p>
                </>
              )}
              <div className="mt-5 flex gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
                <Info size={17} className="mt-0.5 shrink-0" aria-hidden />
                <p>
                  <b>How this helps on Google:</b> the occasion card adds fresh, seasonal text (like "Christmas in Jawai") that Google reads and can match to
                  holiday searches, and a page that changes with the season gets visited by Google more often. The page title and address never change,
                  so rankings stay safe.
                </p>
              </div>
            </div>
            {live ? <ThemePreview theme={live} /> : (
              <div className="grid place-items-center rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">The preview of the live theme shows here.</div>
            )}
          </section>

          <section>
            <h2 className="text-base font-semibold text-stone-900">Start a new theme</h2>
            <p className="text-sm text-stone-500">Pick an occasion: colours, effect, text and dates are filled in for you, and you can change everything.</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {PRESET_KEYS.map((k) => {
                const pr = PRESETS[k];
                const sample = themeFromPreset(k);
                return (
                  <button key={k} type="button" onClick={() => setEditing(sample)}
                    className="group overflow-hidden rounded-2xl border border-stone-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow">
                    <span className="flex h-14 items-center gap-2 px-3" style={{ background: pr.hero || "linear-gradient(to bottom, #0f0a17, #2a1a33 60%, #7a3448)" }}>
                      <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: pr.card.btn, color: pr.card.btnInk }}><pr.icon size={16} aria-hidden /></span>
                    </span>
                    <span className="block p-3">
                      <span className="flex items-center justify-between font-semibold text-stone-900">{pr.label} <Plus size={15} className="text-stone-400 group-hover:text-orange-600" aria-hidden /></span>
                      <span className="mt-0.5 block text-xs text-stone-500">
                        {sample.schedule === "weekly" ? `Every ${WEEKDAYS[sample.weekday]}` : sample.starts_on ? `${short(sample.starts_on)} – ${short(sample.ends_on)}` : "You pick the dates"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-stone-900">Your themes</h2>
            {!data.themes.length ? (
              <p className="mt-2 rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">No themes yet. Pick an occasion above to make the first one.</p>
            ) : (
              <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {data.themes.map((t) => {
                  const pr = presetOf(t.preset);
                  const st = statusOf(t, data);
                  return (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: pr.card.btn, color: pr.card.btnInk }}><pr.icon size={18} aria-hidden /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-stone-900">{t.name}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                          <span className={`rounded-full px-2 py-0.5 font-semibold ${TONE[st.tone]}`}>{st.text}</span>
                          {when(t)}
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        {t.pinned ? (
                          <button type="button" onClick={() => act(() => adminPinTheme(t.id, false), "Switched off.")} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                            <PinOff size={14} aria-hidden /> Stop
                          </button>
                        ) : (
                          <button type="button" onClick={() => act(() => adminPinTheme(t.id, true), `"${t.name}" is showing now. The website updates within about 5 minutes.`)} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50" title="Show this theme now, whatever its dates">
                            <Pin size={14} aria-hidden /> Show now
                          </button>
                        )}
                        <button type="button" onClick={() => setEditing({ ...t, starts_on: t.starts_on || "", ends_on: t.ends_on || "", weekday: t.weekday ?? 0 })} className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label={`Edit ${t.name}`}>
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => window.confirm(`Delete "${t.name}"?`) && act(() => adminDeleteTheme(t.id), "Theme deleted.")}
                          className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                          aria-label={`Delete ${t.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
