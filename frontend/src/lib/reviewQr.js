// QR code for GOOGLE_REVIEW_URL (lib/contact.js), printed on guest bills and
// shown on the contact page. Stored as data so no QR library ships with the
// site: 29x29 modules (QR version 3, error correction M), one hex
// string per row, 1 = dark. Made with the "qrcode" npm package from
// https://g.page/r/CRr7sVpq5505ECE/review ; if that link ever changes,
// regenerate these rows from the new link.
const SIZE = 29;
const ROWS = [
  "fe2c8bf8",
  "82514a08",
  "baeab2e8",
  "baefcae8",
  "baa09ae8",
  "82cbaa08",
  "feaaabf8",
  "00fbb800",
  "be774be0",
  "346a9788",
  "e71f2180",
  "b09212d0",
  "5bc9e860",
  "d0ac9f88",
  "4b9f80e0",
  "781c9090",
  "4f5a6d60",
  "ddd80fa8",
  "aea98a20",
  "909b9310",
  "9af96fb8",
  "00cf88f8",
  "fe0faae0",
  "82843888",
  "bab36fa0",
  "ba899878",
  "baf99af0",
  "825b8d50",
  "fef507a0",
];

let cache = null;
// [[true, false, ...], ...]: true = dark module
export function reviewQrModules() {
  if (cache) return cache;
  cache = ROWS.map((hex) => {
    const bits = [...hex].map((h) => parseInt(h, 16).toString(2).padStart(4, "0")).join("");
    return [...bits.slice(0, SIZE)].map((b) => b === "1");
  });
  return cache;
}

// One SVG path for all dark modules (1 unit per module, no quiet zone).
export function reviewQrPath() {
  const m = reviewQrModules();
  let d = "";
  m.forEach((row, y) => {
    let x = 0;
    while (x < SIZE) {
      if (!row[x]) { x += 1; continue; }
      let run = 1;
      while (x + run < SIZE && row[x + run]) run += 1;
      d += `M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
  });
  return d;
}

export const REVIEW_QR_SIZE = SIZE;
