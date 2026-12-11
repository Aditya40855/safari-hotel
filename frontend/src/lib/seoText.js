// A search-result description (meta description) from free text, without
// cutting a word in half. Google shows about 155-160 characters.
//   - whole sentences while they fit (best: reads as a finished thought)
//   - otherwise cut at the last whole word and add "…"
//   - `tail` (optional) is added when the result is short and it still fits
export function metaDescription(text, fallback = "", max = 158, tail = "") {
  const clean = String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return fallback;
  const withTail = (d) => (tail && d.length < 120 && d.length + 1 + tail.length <= max ? `${d} ${tail}` : d);
  if (clean.length <= max) return withTail(clean);

  const sentences = clean.match(/[^.!?]+[.!?]+(\s|$)/g) || [];
  let out = "";
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  out = out.trim();
  if (out.length >= 90) return withTail(out);

  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:–-]+$/, "")}…`;
}
