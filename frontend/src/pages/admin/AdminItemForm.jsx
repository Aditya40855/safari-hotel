// Add or edit a safari / hotel. One form for both:
//   /admin/safaris/new        /admin/hotels/new         -> add
//   /admin/safaris/:id/edit   /admin/hotels/:id/edit    -> edit (fields filled in)
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminNav from "./AdminNav";
import PhotoList from "./PhotoList";
import {
  getCities,
  getSafariById,
  getHotelById,
  adminCreateSafari,
  adminCreateHotel,
  adminUpdateSafari,
  adminUpdateHotel,
  clearPublicCache,
} from "../../lib/api";

const KINDS = {
  safari: {
    label: "Safari",
    load: getSafariById,
    create: adminCreateSafari,
    update: adminUpdateSafari,
    publicPath: (row) => `/safaris/${row.slug || row.id}`,
    afterCreate: () => "/safaris",
  },
  hotel: {
    label: "Hotel",
    load: getHotelById,
    create: adminCreateHotel,
    update: adminUpdateHotel,
    publicPath: (row) => `/hotels/${row.slug || row.id}`,
    afterCreate: (city) => `/hotels?city=${encodeURIComponent(city)}`,
  },
};

const EMPTY = { name: "", city_slug: "", price: "", discount_percent: "0", duration: "", rating: "", description: "", images: [] };

const inputCls = "mt-1 block w-full rounded border px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500";

export default function AdminItemForm({ kind }) {
  const cfg = KINDS[kind];
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [original, setOriginal] = useState(null); // the record as loaded, when editing
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const set = (field) => (e) => {
    setSaved(false);
    setForm((f) => ({ ...f, [field]: e && e.target ? e.target.value : e }));
  };

  // Cities (we only operate in Jawai for now)
  useEffect(() => {
    let alive = true;
    getCities()
      .then((all) => {
        if (!alive) return;
        const list = (all || []).filter((c) => c.slug === "jawai");
        setCities(list);
        if (!editing && list.length) setForm((f) => (f.city_slug ? f : { ...f, city_slug: list[0].slug }));
      })
      .catch(() => alive && setError("Could not load cities"));
    return () => {
      alive = false;
    };
  }, [editing]);

  // The record to edit, fresh from the server
  useEffect(() => {
    if (!editing) return;
    let alive = true;
    setLoading(true);
    clearPublicCache();
    cfg
      .load(id)
      .then((row) => {
        if (!alive) return;
        if (!row) throw new Error("Not found");
        setOriginal(row);
        setForm({
          name: row.name || row.title || "",
          city_slug: row.city_slug || "jawai",
          price: row.price ?? "",
          discount_percent: String(row.discount_percent ?? 0),
          duration: row.duration || "",
          rating: row.rating ?? "",
          description: row.description || "",
          images: Array.isArray(row.images) ? row.images : [],
        });
      })
      .catch(() => alive && setError(`Could not load this ${cfg.label.toLowerCase()}.`))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [editing, id, cfg]);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.city_slug) e.city = "City is required";
    const price = String(form.price).trim();
    if (kind === "hotel" && !price) e.price = "Price is required";
    if (price && !/^\d+$/.test(price)) e.price = "Price must be a whole number, e.g. 4500";
    const d = String(form.discount_percent).trim();
    if (d && (!/^\d+$/.test(d) || Number(d) > 100)) e.discount = "Discount must be 0 to 100";
    if (kind === "safari" && !form.duration.trim()) e.duration = "Duration is required";
    if (kind === "hotel" && String(form.rating).trim()) {
      const r = Number(form.rating);
      if (!Number.isFinite(r) || r < 0 || r > 5) e.rating = "Rating must be between 0 and 5, e.g. 4.5";
    }
    setFieldErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setError("");
    setSaved(false);
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      city_slug: form.city_slug,
      price: String(form.price).trim() ? Number(form.price) : null,
      discount_percent: Number(String(form.discount_percent).trim() || 0),
      description: form.description.trim() || null,
      images: form.images,
    };
    if (kind === "safari") {
      payload.title = payload.name;
      payload.duration = form.duration.trim();
    } else {
      payload.rating = String(form.rating).trim() ? Number(form.rating) : null;
    }

    setSubmitting(true);
    try {
      if (editing) {
        const row = await cfg.update(id, payload);
        if (row && row.id) setOriginal(row);
        setSaved(true);
      } else {
        await cfg.create(payload);
        navigate(cfg.afterCreate(form.city_slug));
      }
    } catch (err) {
      setError(err?.message || "Server error");
    } finally {
      setSubmitting(false);
    }
  }

  const title = editing ? `Edit ${cfg.label}` : `Add New ${cfg.label}`;

  return (
    <div className="mx-auto max-w-3xl px-3 pb-10 pt-4 sm:px-6">
      <AdminNav />
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">{title}</h1>
        {editing && original && (
          <a href={cfg.publicPath(original)} target="_blank" rel="noreferrer" className="text-sm font-semibold text-orange-700 underline">
            View live page ↗
          </a>
        )}
      </div>

      {loading ? (
        <div className="p-10 text-center text-gray-500">Loading…</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border bg-white p-4 shadow sm:p-6">
          <div>
            <label className="block text-sm font-medium">{kind === "safari" ? "Safari title" : "Hotel name"}</label>
            <input
              value={form.name}
              onChange={set("name")}
              className={inputCls}
              placeholder={kind === "safari" ? "e.g. Morning Leopard Safari" : "Hotel name"}
            />
            {fieldErrors.name && <div className="mt-1 text-xs text-red-600">{fieldErrors.name}</div>}
            {editing && original?.slug && (
              <div className="mt-1 text-xs text-gray-500">
                Web address stays <span className="font-mono">{cfg.publicPath(original)}</span> even if you rename it.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">City</label>
              <select value={form.city_slug} onChange={set("city_slug")} className={inputCls}>
                <option value="">Select city</option>
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
                {form.city_slug && !cities.some((c) => c.slug === form.city_slug) && (
                  <option value={form.city_slug}>{form.city_slug}</option>
                )}
              </select>
              {fieldErrors.city && <div className="mt-1 text-xs text-red-600">{fieldErrors.city}</div>}
            </div>

            {kind === "safari" ? (
              <div>
                <label className="block text-sm font-medium">Duration</label>
                <input value={form.duration} onChange={set("duration")} className={inputCls} placeholder="e.g. 3 Hours" />
                {fieldErrors.duration && <div className="mt-1 text-xs text-red-600">{fieldErrors.duration}</div>}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium">Rating (e.g. 4.5)</label>
                <input value={form.rating} onChange={set("rating")} className={inputCls} placeholder="4.5" inputMode="decimal" />
                {fieldErrors.rating && <div className="mt-1 text-xs text-red-600">{fieldErrors.rating}</div>}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">{kind === "safari" ? "Price per jeep (₹)" : "Price per night (₹)"}</label>
              <input value={form.price} onChange={set("price")} className={inputCls} placeholder="4500" inputMode="numeric" />
              {fieldErrors.price && <div className="mt-1 text-xs text-red-600">{fieldErrors.price}</div>}
            </div>
            <div>
              <label className="block text-sm font-medium">Discount (%)</label>
              <input value={form.discount_percent} onChange={set("discount_percent")} className={inputCls} placeholder="0" inputMode="numeric" />
              {fieldErrors.discount && <div className="mt-1 text-xs text-red-600">{fieldErrors.discount}</div>}
              {/^\d+$/.test(String(form.price)) && Number(form.discount_percent) > 0 && Number(form.discount_percent) <= 100 && (
                <div className="mt-1 text-xs text-gray-500">
                  Guests pay ₹{Math.round(Number(form.price) * (1 - Number(form.discount_percent) / 100)).toLocaleString("en-IN")}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Photos</label>
            <PhotoList images={form.images} onChange={set("images")} />
          </div>

          <div>
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={set("description")}
              className={inputCls}
              rows={8}
              placeholder={kind === "safari" ? "Describe the safari experience…" : "Describe the stay…"}
            />
            <div className="mt-1 text-xs text-gray-500">{form.description.trim().length} characters</div>
          </div>

          {error && <div className="rounded bg-red-50 p-3 text-red-600">{error}</div>}
          {saved && (
            <div className="rounded bg-green-50 p-3 text-sm text-green-800">
              Saved. Visitors see the changes straight away; the version Google reads updates at the next deploy.
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-orange-600 px-6 py-2 font-semibold text-white transition hover:bg-orange-700 disabled:opacity-70"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : `Create ${cfg.label.toLowerCase()}`}
            </button>
            {editing ? (
              <Link to="/admin/inventory" className="rounded border px-6 py-2 transition hover:bg-gray-50">
                Back to inventory
              </Link>
            ) : (
              <button type="button" onClick={() => navigate(-1)} className="rounded border px-6 py-2 transition hover:bg-gray-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
