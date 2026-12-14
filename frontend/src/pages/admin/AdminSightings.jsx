// Admin: post what guests saw on safari. Entries show on /sightings, newest
// first. The public page is rebuilt automatically within a few minutes.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminNav from "./AdminNav";
import ImageUploader from "../../components/ImageUploader";
import { resolveImageSrc } from "../../components/SafeImage";
import { getSightings, adminCreateSighting, adminDeleteSighting } from "../../lib/api";

const inputCls = "mt-1 block w-full rounded border px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500";
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
const EMPTY = { title: "", seen_on: "", time_of_day: "morning", area: "", note: "", image: "", leopard: true };
const TIMES = { morning: "Morning safari", evening: "Evening safari", other: "Other" };

export default function AdminSightings() {
  const [form, setForm] = useState(() => ({ ...EMPTY, seen_on: today() }));
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    getSightings()
      .then((rows) => setList(Array.isArray(rows) ? rows : []))
      .catch(() => setError("Could not load sightings"))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (form.title.trim().length < 3) return setError("Please write what was seen.");
    setSaving(true);
    try {
      await adminCreateSighting(form);
      setForm({ ...EMPTY, seen_on: today() });
      setNotice("Saved. It will appear on the public Sightings page within about 5 minutes.");
      load();
    } catch (err) {
      setError(err?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await adminDeleteSighting(item.id);
      setList((l) => l.filter((x) => x.id !== item.id));
    } catch (err) {
      setError(err?.message || "Could not delete");
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6">
      <AdminNav />
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Recent sightings</h1>
        <Link to="/sightings" className="text-sm font-semibold text-orange-700 underline">View public page</Link>
      </div>

      <details className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <summary className="cursor-pointer font-semibold">Tips: posts that Google and guests love</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Post after every safari day, including days with no leopard ("No leopard today, two hyenas near the dam"). Honest misses make the sighting rate believable.</li>
          <li>Write 2–3 real sentences: who was seen, where, for how long, what it did. Use different words each day.</li>
          <li>Add your own photo (a phone photo is fine). Never use photos from the internet.</li>
          <li>Fill in the area (e.g. Perwa, Kothar, near Jawai Dam): month pages show where leopards were seen most.</li>
        </ul>
        <p className="mt-2">Each post appears on the home page, the safari pages, /sightings and that month's page within about 5 minutes.</p>
      </details>

      <form onSubmit={submit} className="space-y-4 rounded-lg border bg-white p-4 shadow-sm">
        <label className="block text-sm font-medium">
          What was seen *
          <input className={inputCls} value={form.title} onChange={set("title")} maxLength={120}
            placeholder="e.g. Leopard mother with two cubs" required />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium">
            Date *
            <input type="date" className={inputCls} value={form.seen_on} max={today()} onChange={set("seen_on")} required />
          </label>
          <label className="block text-sm font-medium">
            Safari
            <select className={inputCls} value={form.time_of_day} onChange={set("time_of_day")}>
              {Object.entries(TIMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Area (optional)
            <input className={inputCls} value={form.area} onChange={set("area")} maxLength={80} placeholder="e.g. near Jawai Dam" />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 accent-orange-600" checked={form.leopard} onChange={set("leopard")} />
          A leopard was seen on this safari
          <span className="font-normal text-gray-500">(untick for "no leopard today" posts; used for the sighting rate)</span>
        </label>
        <label className="block text-sm font-medium">
          Short note (2–3 sentences recommended)
          <textarea className={inputCls} rows={3} value={form.note} onChange={set("note")} maxLength={1000}
            placeholder="What happened, how long it stayed, light, behaviour…" />
        </label>
        <div>
          <p className="text-sm font-medium">Photo (optional)</p>
          {form.image ? (
            <div className="mt-2 flex items-center gap-3">
              <img src={resolveImageSrc(form.image)} alt="" className="h-20 w-28 rounded object-cover" />
              <button type="button" onClick={() => setForm((f) => ({ ...f, image: "" }))}
                className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600">Remove photo</button>
            </div>
          ) : (
            <div className="mt-2"><ImageUploader onUploadSuccess={(url) => setForm((f) => ({ ...f, image: url }))} /></div>
          )}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && <p className="text-sm text-green-700">{notice}</p>}
        <button type="submit" disabled={saving}
          className="rounded bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
          {saving ? "Saving…" : "Add sighting"}
        </button>
      </form>

      <h2 className="mb-2 mt-8 text-lg font-semibold">Posted ({list.length})</h2>
      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded border border-dashed p-4 text-center text-sm text-gray-500">No sightings yet.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded border bg-white p-2">
              {s.image && <img src={resolveImageSrc(s.image)} alt="" className="h-14 w-20 shrink-0 rounded object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{s.title}</p>
                <p className="text-xs text-gray-500">{s.seen_on} · {TIMES[s.time_of_day] || s.time_of_day}{s.area ? ` · ${s.area}` : ""}{s.leopard === false ? " · no leopard" : " · 🐆"}</p>
              </div>
              <button type="button" onClick={() => remove(s)}
                className="shrink-0 rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
