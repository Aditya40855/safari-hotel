// Data baked into a pre-rendered page at build time (see scripts/prerender.mjs).
// The build sets globalThis.__JU_DATA__ while rendering, and writes the same
// data into the page as window.__JU_DATA__, so the browser's first render
// matches the HTML exactly. Pages still fetch fresh data after loading.
export function initialData(key) {
  const data = globalThis.__JU_DATA__;
  return data && Array.isArray(data[key]) ? data[key] : null;
}
