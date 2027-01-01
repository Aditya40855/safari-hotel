// Admin > Gallery: add photos (many at once), video files or YouTube links,
// edit titles, mark favourites, delete. Everything appears on /gallery and
// /gallery/videos straight away for visitors, and in the pre-built pages
// (what Google reads) within about 5 minutes.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Clapperboard, Youtube, Star, Trash2, Pencil, Loader2, AlertTriangle, Check, X, Upload } from "lucide-react";
import { resolveImageSrc } from "../../components/SafeImage";
import {
  adminGetGallery, adminUploadGallery, adminAddGalleryYoutube, adminUpdateGallery, adminDeleteGallery,
} from "../../lib/api";
import { CATEGORIES, CATEGORY_LABEL, fmtDuration } from "../../lib/gallery";

const inputCls = "mt-1 block w-full rounded border px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500";
const today = () => new Date().toLocaleDateString("en-CA");
const VIDEO_MAX_MB = 95;
const PHOTO_MAX_MB = 25;
const VIDEO_MAX_SECONDS = 60; // keep in step with backend/src/gallery.js
const LIST_STEP = 30; // items shown at a time in the list below
// Length of a video file in seconds, or 0 when this browser cannot tell.
const videoSeconds = (file) => new Promise((resolve) => {
  const v = document.createElement("video");
  const url = URL.createObjectURL(file);
  const done = (n) => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(Number.isFinite(n) ? n : 0); };
  const timer = setTimeout(() => done(0), 5000);
  v.preload = "metadata";
  v.onloadedmetadata = () => done(v.duration);
  v.onerror = () => done(0);
  v.src = url;
});
// "IMG_2034 leopard-rock.jpg" -> "leopard rock" (only as a starting point)
const titleFromFile = (name) => name.replace(/\.[^.]+$/, "").replace(/\b(img|dsc|pxl|vid|wa)[_-]?\d+\b/gi, "")
  .replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

function CategorySelect({ value, onChange }) {
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

function Bar({ value }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded bg-gray-200" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-orange-600 transition-[width]" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

// ---- Add photos (many at once) ---------------------------------------------
function AddPhotos({ onDone }) {
  const [category, setCategory] = useState("leopards");
  const [takenOn, setTakenOn] = useState("");
  const [queue, setQueue] = useState([]); // { key, file, preview, title, caption, state, progress, error }
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => () => queue.forEach((q) => URL.revokeObjectURL(q.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  function addFiles(files) {
    const next = [...files].filter((f) => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)).map((file) => ({
      key: `${file.name}-${file.size}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
      title: titleFromFile(file.name),
      caption: "",
      state: file.size > PHOTO_MAX_MB * 1024 * 1024 ? "error" : "waiting",
      error: file.size > PHOTO_MAX_MB * 1024 * 1024 ? `Larger than ${PHOTO_MAX_MB} MB` : "",
      progress: 0,
    }));
    setQueue((q) => [...q, ...next]);
  }
  const patch = (key, p) => setQueue((q) => q.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const removeItem = (key) => setQueue((q) => {
    const it = q.find((x) => x.key === key);
    if (it) URL.revokeObjectURL(it.preview);
    return q.filter((x) => x.key !== key);
  });

  async function uploadAll() {
    setBusy(true);
    for (const it of queue) {
      if (it.state !== "waiting") continue;
      patch(it.key, { state: "uploading", progress: 0 });
      try {
        await adminUploadGallery("photo", it.file, {
          title: it.title.trim(), caption: it.caption.trim(), category, taken_on: takenOn,
        }, (p) => patch(it.key, { progress: p })).promise;
        patch(it.key, { state: "done", progress: 1 });
      } catch (err) {
        patch(it.key, { state: "error", error: err.message });
      }
    }
    setBusy(false);
    onDone();
  }

  const waiting = queue.filter((q) => q.state === "waiting").length;
  const done = queue.filter((q) => q.state === "done").length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Subject (for all photos below)
          <CategorySelect value={category} onChange={setCategory} />
        </label>
        <label className="block text-sm font-medium">Date taken (optional)
          <input type="date" className={inputCls} value={takenOn} max={today()} onChange={(e) => setTakenOn(e.target.value)} />
        </label>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
        className="rounded-lg border-2 border-dashed border-gray-300 p-6 text-center"
      >
        <Upload className="mx-auto text-gray-400" size={28} aria-hidden="true" />
        <p className="mt-2 text-sm text-gray-600">Drag photos here, or</p>
        <button type="button" onClick={() => inputRef.current?.click()}
          className="mt-2 rounded bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700">
          Choose photos
        </button>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <p className="mt-2 text-xs text-gray-500">You can pick many at once. Phone photos are fine: we shrink them automatically (max {PHOTO_MAX_MB} MB each).</p>
      </div>

      {queue.length > 0 && (
        <ul className="space-y-2">
          {queue.map((it) => (
            <li key={it.key} className="flex gap-3 rounded border bg-white p-2">
              <img src={it.preview} alt="" className="h-20 w-24 shrink-0 rounded object-cover" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <input className="block w-full rounded border px-2 py-1 text-sm" value={it.title} maxLength={140}
                  placeholder="Title, e.g. Leopard resting on Perwa rocks" disabled={it.state !== "waiting"}
                  onChange={(e) => patch(it.key, { title: e.target.value })} />
                <input className="block w-full rounded border px-2 py-1 text-sm" value={it.caption} maxLength={600}
                  placeholder="Caption (optional): what is happening, where" disabled={it.state !== "waiting"}
                  onChange={(e) => patch(it.key, { caption: e.target.value })} />
                {it.state === "uploading" && <Bar value={it.progress} />}
                {it.state === "done" && <p className="flex items-center gap-1 text-xs font-semibold text-green-700"><Check size={14} /> Added</p>}
                {it.state === "error" && <p className="text-xs font-semibold text-red-600">{it.error}</p>}
              </div>
              {(it.state === "waiting" || it.state === "error" || it.state === "done") && !busy && (
                <button type="button" onClick={() => removeItem(it.key)} className="self-start rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Remove from list">
                  <X size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!waiting || busy} onClick={uploadAll}
          className="rounded bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
          {busy ? "Uploading…" : `Upload ${waiting || ""} photo${waiting === 1 ? "" : "s"}`}
        </button>
        {done > 0 && !busy && (
          <button type="button" onClick={() => setQueue((q) => q.filter((x) => x.state !== "done"))} className="text-sm text-gray-600 underline">
            Clear finished
          </button>
        )}
      </div>
    </div>
  );
}

// ---- Add a video file -------------------------------------------------------
function AddVideo({ onDone }) {
  const [form, setForm] = useState({ title: "", caption: "", category: "leopards", taken_on: "" });
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [msg, setMsg] = useState({ error: "", ok: "" });
  const job = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function pick(f) {
    setMsg({ error: "", ok: "" });
    if (!f) return setFile(null);
    if (f.size > VIDEO_MAX_MB * 1024 * 1024) {
      setFile(null);
      return setMsg({ error: `This video is ${Math.round(f.size / 1024 / 1024)} MB; the limit is ${VIDEO_MAX_MB} MB. Trim it on your phone, or upload it to YouTube and use "YouTube link".`, ok: "" });
    }
    const seconds = Math.round(await videoSeconds(f));
    if (seconds > VIDEO_MAX_SECONDS + 1) {
      setFile(null);
      return setMsg({ error: `This video is ${seconds} seconds long; the limit is ${VIDEO_MAX_SECONDS}. Trim it on your phone, or upload it to YouTube and use "YouTube link".`, ok: "" });
    }
    setFile(f);
    if (!form.title) setForm((x) => ({ ...x, title: titleFromFile(f.name) }));
  }

  async function submit(e) {
    e.preventDefault();
    if (!file) return setMsg({ error: "Please choose a video", ok: "" });
    if (form.title.trim().length < 3) return setMsg({ error: "Please give the video a title", ok: "" });
    setMsg({ error: "", ok: "" });
    setProgress(0);
    job.current = adminUploadGallery("video", file, form, setProgress);
    try {
      await job.current.promise;
      setMsg({ error: "", ok: "Uploaded. It is now being converted for fast playback (usually 1–3 minutes) and appears on the site when done." });
      setFile(null);
      setForm((f) => ({ ...f, title: "", caption: "" }));
      onDone();
    } catch (err) {
      if (!err.cancelled) setMsg({ error: err.message, ok: "" });
    } finally {
      setProgress(null);
      job.current = null;
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium">Video file (MP4 or MOV from your phone, up to {VIDEO_MAX_SECONDS} seconds and {VIDEO_MAX_MB} MB)
        <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" className={`${inputCls} text-sm`}
          onChange={(e) => pick(e.target.files[0])} disabled={progress !== null} />
      </label>
      {file && <p className="text-xs text-gray-500">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</p>}
      <label className="block text-sm font-medium">Title *
        <input className={inputCls} value={form.title} onChange={set("title")} maxLength={140} placeholder="e.g. Leopard cubs playing at sunrise" />
      </label>
      <label className="block text-sm font-medium">Caption (optional)
        <textarea className={inputCls} rows={2} value={form.caption} onChange={set("caption")} maxLength={600} placeholder="What is happening, where, when" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Subject
          <CategorySelect value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
        </label>
        <label className="block text-sm font-medium">Date filmed (optional)
          <input type="date" className={inputCls} value={form.taken_on} max={today()} onChange={set("taken_on")} />
        </label>
      </div>
      {progress !== null && (
        <div className="space-y-1">
          <Bar value={progress} />
          <p className="text-xs text-gray-600">{progress < 1 ? `Uploading… ${Math.round(progress * 100)}%` : "Saving…"}</p>
        </div>
      )}
      {msg.error && <p className="text-sm text-red-600">{msg.error}</p>}
      {msg.ok && <p className="text-sm text-green-700">{msg.ok}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={progress !== null}
          className="rounded bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
          Upload video
        </button>
        {progress !== null && progress < 1 && (
          <button type="button" onClick={() => job.current?.abort()} className="text-sm text-gray-600 underline">Cancel</button>
        )}
      </div>
    </form>
  );
}

// ---- Add a YouTube link -----------------------------------------------------
function AddYoutube({ onDone }) {
  const [form, setForm] = useState({ url: "", title: "", caption: "", category: "leopards", taken_on: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ error: "", ok: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg({ error: "", ok: "" });
    try {
      await adminAddGalleryYoutube(form);
      setMsg({ error: "", ok: "Added to the gallery." });
      setForm((f) => ({ ...f, url: "", title: "", caption: "" }));
      onDone();
    } catch (err) {
      setMsg({ error: err.message || "Could not add", ok: "" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-gray-600">Best for long videos: they play from YouTube, so they cost no space on our server. Paste the link from YouTube's Share button.</p>
      <label className="block text-sm font-medium">YouTube link *
        <input className={inputCls} value={form.url} onChange={set("url")} placeholder="https://youtu.be/…" required />
      </label>
      <label className="block text-sm font-medium">Title *
        <input className={inputCls} value={form.title} onChange={set("title")} maxLength={140} required placeholder="e.g. A morning leopard safari in Jawai" />
      </label>
      <label className="block text-sm font-medium">Caption (optional)
        <textarea className={inputCls} rows={2} value={form.caption} onChange={set("caption")} maxLength={600} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Subject
          <CategorySelect value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
        </label>
        <label className="block text-sm font-medium">Date filmed (optional)
          <input type="date" className={inputCls} value={form.taken_on} max={today()} onChange={set("taken_on")} />
        </label>
      </div>
      {msg.error && <p className="text-sm text-red-600">{msg.error}</p>}
      {msg.ok && <p className="text-sm text-green-700">{msg.ok}</p>}
      <button type="submit" disabled={saving} className="rounded bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
        {saving ? "Adding…" : "Add video"}
      </button>
    </form>
  );
}

// ---- One item in the list ---------------------------------------------------
function ItemRow({ it, onChange, onRemove }) {
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(patch) {
    setBusy(true);
    setError("");
    try {
      await adminUpdateGallery(it.id, patch);
      onChange({ ...it, ...patch });
      setEdit(null);
    } catch (err) {
      setError(err.message || "Could not save");
    } finally {
      setBusy(false);
    }
  }

  const status = it.status === "processing"
    ? <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-blue-700"><Loader2 size={12} className="animate-spin" /> Converting…</span>
    : it.status === "failed"
      ? <span className="inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700"><AlertTriangle size={12} /> Failed</span>
      : null;

  return (
    <li className="rounded border bg-white p-2">
      <div className="flex items-start gap-3">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-gray-100">
          {it.image && <img src={resolveImageSrc(it.image)} alt="" className="h-full w-full object-cover" loading="lazy" />}
          {it.kind === "video" && (
            <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[10px] font-semibold text-white">
              {it.youtube_id ? "YouTube" : fmtDuration(it.duration) || "video"}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{it.title}</p>
          <p className="text-xs text-gray-500">
            {CATEGORY_LABEL[it.category] || it.category}{it.taken_on ? ` · ${it.taken_on}` : ""} · added {it.created}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {status}
            {it.featured && <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600"><Star size={12} fill="currentColor" /> Favourite</span>}
          </div>
          {it.status === "failed" && it.error && <p className="mt-1 text-xs text-red-600">{it.error}</p>}
        </div>
        <div className="flex shrink-0 gap-1">
          {it.status === "ready" && (
            <>
              <button type="button" disabled={busy} onClick={() => save({ featured: !it.featured })} title={it.featured ? "Remove from favourites" : "Mark as favourite (shown first, bigger)"}
                className={`rounded p-1.5 hover:bg-gray-100 ${it.featured ? "text-amber-500" : "text-gray-400"}`} aria-label="Favourite">
                <Star size={16} fill={it.featured ? "currentColor" : "none"} />
              </button>
              <button type="button" onClick={() => setEdit(edit ? null : { title: it.title, caption: it.caption || "", category: it.category, taken_on: it.taken_on || "" })}
                className="rounded p-1.5 text-gray-500 hover:bg-gray-100" aria-label="Edit"><Pencil size={16} /></button>
            </>
          )}
          {it.status !== "processing" && (
            <button type="button" onClick={() => onRemove(it)} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="Delete"><Trash2 size={16} /></button>
          )}
        </div>
      </div>
      {edit && (
        <div className="mt-3 space-y-2 border-t pt-3">
          <input className="block w-full rounded border px-2 py-1.5 text-sm" value={edit.title} maxLength={140}
            onChange={(e) => setEdit({ ...edit, title: e.target.value })} aria-label="Title" />
          <textarea className="block w-full rounded border px-2 py-1.5 text-sm" rows={2} value={edit.caption} maxLength={600}
            onChange={(e) => setEdit({ ...edit, caption: e.target.value })} aria-label="Caption" placeholder="Caption" />
          <div className="grid gap-2 sm:grid-cols-2">
            <select className="rounded border px-2 py-1.5 text-sm" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} aria-label="Subject">
              {CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <input type="date" className="rounded border px-2 py-1.5 text-sm" value={edit.taken_on} max={today()}
              onChange={(e) => setEdit({ ...edit, taken_on: e.target.value })} aria-label="Date taken" />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => save(edit)} className="rounded bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Save</button>
            <button type="button" onClick={() => setEdit(null)} className="rounded border px-3 py-1.5 text-sm">Cancel</button>
          </div>
        </div>
      )}
    </li>
  );
}

// ---- Page -------------------------------------------------------------------
const ADD_TABS = [
  ["photos", "Photos", Camera],
  ["video", "Video file", Clapperboard],
  ["youtube", "YouTube link", Youtube],
];

export default function AdminGallery() {
  const [addTab, setAddTab] = useState("photos");
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(LIST_STEP);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    adminGetGallery()
      .then((rows) => setList(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err?.message || "Could not load the gallery"))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  // While a video converts, check again every 5 seconds.
  const converting = list.some((x) => x.status === "processing");
  useEffect(() => {
    if (!converting) return undefined;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [converting, load]);

  async function remove(it) {
    if (!window.confirm(`Delete "${it.title}" from the gallery? This cannot be undone.`)) return;
    try {
      await adminDeleteGallery(it.id);
      setList((l) => l.filter((x) => x.id !== it.id));
    } catch (err) {
      setError(err?.message || "Could not delete");
    }
  }

  const photos = list.filter((x) => x.kind === "photo").length;
  const videos = list.length - photos;
  const shown = filter === "all" ? list : list.filter((x) => x.kind === filter);

  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Gallery</h1>
        <div className="flex gap-3 text-sm font-semibold text-orange-700">
          <Link to="/gallery" className="underline">View photos</Link>
          <Link to="/gallery/videos" className="underline">View videos</Link>
        </div>
      </div>

      <details className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <summary className="cursor-pointer font-semibold">Tips: a gallery that sells safaris</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Only your own photos and videos (or guests' with their permission). Never photos from the internet.</li>
          <li>Give each a real title: "Leopardess on Perwa rocks at sunset" helps Google Images far more than "IMG_2034".</li>
          <li>Mark your 4–6 best shots as favourites (★): they show first and bigger.</li>
          <li>Video files can be up to {VIDEO_MAX_SECONDS} seconds (10–30 works best). For anything longer, upload to YouTube and paste the link.</li>
          <li>Upload as many as you like: each photo and video is made small for phones automatically, and visitors load only 12 at a time.</li>
          <li>Visitors see new items immediately; Google's copy of the page updates within about 5 minutes.</li>
        </ul>
      </details>

      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-1 border-b pb-3" role="tablist" aria-label="What to add">
          {ADD_TABS.map(([k, label, Icon]) => (
            <button key={k} type="button" role="tab" aria-selected={addTab === k} onClick={() => setAddTab(k)}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-semibold ${addTab === k ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}>
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {addTab === "photos" && <AddPhotos onDone={load} />}
        {addTab === "video" && <AddVideo onDone={load} />}
        {addTab === "youtube" && <AddYoutube onDone={load} />}
      </section>

      <div className="mb-2 mt-8 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">In the gallery ({list.length})</h2>
        <div className="flex gap-1 text-sm">
          {[["all", `All ${list.length}`], ["photo", `Photos ${photos}`], ["video", `Videos ${videos}`]].map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setFilter(k); setLimit(LIST_STEP); }} aria-pressed={filter === k}
              className={`rounded px-2.5 py-1 font-medium ${filter === k ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}>{l}</button>
          ))}
        </div>
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="rounded border border-dashed p-4 text-center text-sm text-gray-500">Nothing here yet.</p>
      ) : (
        <ul className="space-y-2">
          {shown.slice(0, limit).map((it) => (
            <ItemRow key={it.id} it={it} onRemove={remove} onChange={(n) => setList((l) => l.map((x) => (x.id === n.id ? n : x)))} />
          ))}
        </ul>
      )}
      {!loading && shown.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + LIST_STEP)} className="mt-3 w-full rounded border bg-white py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Show more ({shown.length - limit} left)
        </button>
      )}
    </div>
  );
}
