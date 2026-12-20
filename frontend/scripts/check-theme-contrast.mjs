// Checks every site theme's colours are readable (WCAG AA, 4.5:1 for text):
//   node scripts/check-theme-contrast.mjs
// Strip text and link on the strip; accent 400 on the dark hero, dark text on
// accent 500, white text on 600 and 700, and 700 on the sand page.
import { THEME_CORE, luminance } from "../src/themes/core.js";

const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const hexes = (css) => (css.match(/#[0-9a-f]{6}(?![0-9a-f])/gi) || []);
let bad = 0;
const check = (key, what, a, b, min = 4.5) => {
  const r = ratio(a, b);
  if (r < min) { bad++; console.log(`✗ ${key.padEnd(13)} ${what.padEnd(28)} ${a} on ${b}: ${r.toFixed(2)}`); }
};
for (const [key, c] of Object.entries(THEME_CORE)) {
  const bgs = hexes(c[0]);
  if (/repeating-linear-gradient\(0deg, #fffdf8/.test(c[0])) bgs.push("#f3eee6");
  for (const bg of bgs) {
    check(key, "strip text", c[1], bg);
    check(key, "strip link", c[2], bg);
  }
  if (c[3]) {
    check(key, "accent 400 on dark hero", c[3], "#0f0a17");
    check(key, "dark text on accent 500", "#0f0a17", c[4]);
    check(key, "white text on accent 600", "#ffffff", c[5]);
    check(key, "white text on accent 700", "#ffffff", c[6]);
    check(key, "accent 700 on sand page", c[6], "#fbf7f1");
  }
}
console.log(bad ? `${bad} problem(s)` : `All ${Object.keys(THEME_CORE).length} themes pass.`);
process.exit(bad ? 1 : 0);
