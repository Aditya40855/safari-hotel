// Data baked into a pre-rendered page at build time (see scripts/prerender.mjs).
// The build sets globalThis.__JU_DATA__ while rendering, and writes the same
// data into the page as window.__JU_DATA__, so the browser's first render
// matches the HTML exactly. Pages still fetch fresh data after loading.
export function initialData(key) {
  const data = globalThis.__JU_DATA__;
  return data && Array.isArray(data[key]) ? data[key] : null;
}

// One record baked into a detail page (e.g. { safari: {...} }). Returned only
// when it is the record this URL asks for, since window.__JU_DATA__ stays the
// same while the visitor moves to other pages inside the app.
export function initialItem(key, id) {
  const item = globalThis.__JU_DATA__?.[key];
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  return String(item.slug) === String(id) || String(item.id) === String(id) ? item : null;
}
