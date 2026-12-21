// PDFs for Admin > Bills (phone-shaped guest bill) and Admin > Driver slips (small A6
// slip a driver reads on a phone). Drawn in the browser with jsPDF, which is
// loaded only when a PDF is first made, so it never slows the public site.
//
// Fonts: Noto Sans (body, has the ₹ sign) and Fraunces (brand headline), both
// SIL Open Font License, cut down to Latin + ₹ in /public/fonts/pdf/.
import { PHONE_DISPLAY, EMAIL, ADDRESS, LOCAL_REGION, GOOGLE_REVIEW_URL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "./contact";
import { reviewQrModules, REVIEW_QR_SIZE } from "./reviewQr";
import {
  SLOTS, PAY_MODES, fmtDate, fmtDateShort, fmtTime, inr, billTotals, amountInWords,
  guestsText, pdfName, digits, intlPhone, downloadBlob,
} from "./billing";

const SITE = "www.jawaiunfiltered.com";
const SITE_URL = "https://www.jawaiunfiltered.com";

// Colours (RGB)
const INK = [28, 25, 23];
const MUTED = [120, 113, 108];
const LINE = [231, 229, 228];
const SAND = [250, 246, 240];
const ACCENT = [251, 68, 44]; // the J in the logo
const GREEN = [21, 128, 61];
const BLACK = [17, 17, 17];

const FONT_FILES = {
  "NotoSans-Regular.ttf": ["NotoSans", "normal"],
  "NotoSans-Bold.ttf": ["NotoSans", "bold"],
  "NotoSans-SemiBold.ttf": ["NotoSansSemi", "normal"],
  "Fraunces-SemiBold.ttf": ["Fraunces", "normal"],
};

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

let assetsPromise = null;
// Fonts, logo and the PDF library, fetched once and kept.
export function loadPdfAssets() {
  if (!assetsPromise) {
    const fetchB64 = (url) => fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${url}`);
      return r.arrayBuffer();
    }).then(toBase64);
    assetsPromise = Promise.all([
      import("jspdf"),
      Promise.all(Object.keys(FONT_FILES).map((f) => fetchB64(`/fonts/pdf/${f}`).then((b64) => [f, b64]))),
      fetchB64("/android-chrome-192x192.png"),
    ]).then(([jspdf, fonts, logo]) => ({
      jsPDF: jspdf.jsPDF,
      fonts,
      logo: `data:image/png;base64,${logo}`,
    })).catch((e) => {
      assetsPromise = null; // try again next time
      throw e;
    });
  }
  return assetsPromise;
}

function makeDoc(a, format) {
  const doc = new a.jsPDF({ unit: "mm", format, compress: true });
  for (const [file, b64] of a.fonts) {
    doc.addFileToVFS(file, b64);
    doc.addFont(file, ...FONT_FILES[file]);
  }
  doc.setLineHeightFactor(1.3);
  return doc;
}

async function newDoc(format) {
  const a = await loadPdfAssets();
  const doc = new a.jsPDF({ unit: "mm", format, compress: true });
  for (const [file, b64] of a.fonts) {
    doc.addFileToVFS(file, b64);
    doc.addFont(file, ...FONT_FILES[file]);
  }
  doc.setLineHeightFactor(1.3);
  return { doc, logo: a.logo };
}

// Small drawing helpers bound to one document.
function pen(doc) {
  const font = (family, size, color = INK, style = "normal") => {
    doc.setFont(family, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  return {
    font,
    body: (size, color) => font("NotoSans", size, color),
    bold: (size, color) => font("NotoSans", size, color, "bold"),
    semi: (size, color) => font("NotoSansSemi", size, color),
    serif: (size, color) => font("Fraunces", size, color),
    // Small spaced capitals: "BILLED TO"
    label: (text, x, y, color = ACCENT, size = 6.8, opts = {}) => {
      font("NotoSans", size, color, "bold");
      doc.setCharSpace(0.45);
      // jsPDF leaves letter spacing out when aligning right: shift it back in.
      const shift = opts.align === "right" ? 0.45 * (text.length - 1) : 0;
      doc.text(text.toUpperCase(), x - shift, y, opts);
      doc.setCharSpace(0);
    },
    // Height in mm of `lines` lines at the current font size.
    lh: (lines = 1) => lines * doc.getFontSize() * 0.3528 * 1.3,
  };
}

const prettyPhone = (v) => {
  const d = digits(v);
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  return String(v || "").trim();
};

// ============================================================================
// Guest bill: a phone-shaped page (100 mm wide, as tall as the bill needs),
// so it reads without zooming when the guest opens it on WhatsApp.
// ============================================================================
const BILL_W = 100;

export async function buildBillPdf(bill) {
  const a = await loadPdfAssets();
  // First pass on a very tall page only measures the height; the second
  // draws it on a page cut to fit.
  const height = drawBill(makeDoc(a, [BILL_W, 3000]), a.logo, bill);
  const doc = makeDoc(a, [BILL_W, Math.ceil(height)]);
  drawBill(doc, a.logo, bill);
  return doc.output("blob");
}

const STATUS_STYLE = {
  paid: { text: "PAID", fg: GREEN, bg: [220, 252, 231] },
  partly: { text: "PART PAID", fg: [180, 83, 9], bg: [254, 243, 199] },
  due: { text: "PAYMENT DUE", fg: [190, 18, 60], bg: [255, 228, 230] },
};

// Draws the bill and returns the height it used (mm).
function drawBill(doc, logo, bill) {
  const p = pen(doc);
  const W = BILL_W, M = 7, R = W - M, CW = R - M;
  const t = billTotals(bill);
  const number = bill.bill_no || "DRAFT";
  const items = Array.isArray(bill.items) ? bill.items : [];

  doc.setProperties({ title: `Bill ${number} - ${bill.guest_name || ""}`, author: "Jawai Unfiltered", creator: "Jawai Unfiltered" });

  const hr = (yy, x1 = M, x2 = R) => {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(x1, yy, x2, yy);
  };

  // White page (phone viewers in dark mode would otherwise show it dark).
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, doc.internal.pageSize.getHeight(), "F");

  // ---- Brand ---------------------------------------------------------------
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, W, 1.6, "F");
  let y = 8;
  doc.addImage(logo, "PNG", M, y, 12, 12);
  p.serif(14.5);
  doc.text("Jawai Unfiltered", M + 15, y + 5.4);
  p.body(6.9, MUTED);
  doc.text("Local leopard safaris & stays", M + 15, y + 9.4);
  p.semi(6.9, ACCENT);
  doc.text(`Jawai, ${LOCAL_REGION}`, M + 15, y + 12.6);
  y += 18;
  hr(y);

  // ---- Title + status ---------------------------------------------------------
  y += 9;
  p.serif(17);
  doc.text("Bill", M, y);
  const st = STATUS_STYLE[t.status];
  p.bold(6.6, st.fg);
  doc.setCharSpace(0.4);
  const textW = doc.getTextWidth(st.text) + 0.4 * (st.text.length - 1); // with letter spacing
  const chipW = textW + 6;
  doc.setFillColor(...st.bg);
  doc.roundedRect(R - chipW, y - 4.6, chipW, 6, 3, 3, "F");
  doc.text(st.text, R - chipW + 3, y - 0.6);
  doc.setCharSpace(0);

  // Bill no. / date
  y += 7;
  const half = M + CW / 2;
  p.label("Bill no.", M, y, MUTED, 5.8);
  p.label("Bill date", half, y, MUTED, 5.8);
  y += 4.4;
  p.semi(9);
  doc.text(number, M, y);
  doc.text(fmtDateShort(bill.bill_date), half, y);
  y += 6;

  // ---- Cards ------------------------------------------------------------------
  const card = (title, drawBody) => {
    // measure by drawing into a throwaway position is costly; instead the body
    // returns its height when called with draw = false.
    const bodyH = drawBody(false, 0);
    const h = bodyH + 11;
    doc.setFillColor(...SAND);
    doc.roundedRect(M, y, CW, h, 2.2, 2.2, "F");
    p.label(title, M + 4, y + 5.6, ACCENT, 5.8);
    drawBody(true, y + 10.4);
    y += h + 3.5;
  };

  // Billed to
  card("Billed to", (draw, top) => {
    p.bold(11);
    const name = doc.splitTextToSize(bill.guest_name || "—", CW - 8);
    let h = p.lh(name.length);
    const lines = [bill.guest_phone && prettyPhone(bill.guest_phone), bill.guest_email].filter(Boolean);
    if (draw) {
      doc.text(name, M + 4, top + 1.2);
      let ly = top + 1.2 + p.lh(name.length) + 0.4;
      lines.forEach((l, i) => {
        p.body(8, INK);
        doc.text(l, M + 4, ly);
        const url = i === 0 && bill.guest_phone ? `tel:+${intlPhone(bill.guest_phone)}` : `mailto:${l}`;
        doc.link(M + 4, ly - 3, doc.getTextWidth(l), 4, { url });
        ly += 4.4;
      });
    }
    return h + lines.length * 4.4 - 1;
  });

  // Safari details: 2 x 2 grid, then "pickup from" across
  card("Safari details", (draw, top) => {
    const cells = [
      ["Date", bill.safari_date ? fmtDate(bill.safari_date) : "—"],
      ["Safari", SLOTS[bill.safari_slot] || "—"],
      ["Pickup time", fmtTime(bill.pickup_time) || "—"],
      ["Guests", guestsText(bill.guests, bill.children)],
    ];
    p.semi(8.6);
    const hotel = doc.splitTextToSize(bill.hotel || "—", CW - 8);
    const rowH = 9.6;
    if (draw) {
      cells.forEach(([k, v], i) => {
        const x = i % 2 ? half + 1 : M + 4;
        const yy = top + Math.floor(i / 2) * rowH;
        p.body(6.6, MUTED);
        doc.text(k, x, yy);
        p.semi(8.6);
        doc.text(doc.splitTextToSize(v, CW / 2 - 6)[0], x, yy + 4);
      });
      const yy = top + 2 * rowH;
      p.body(6.6, MUTED);
      doc.text("Pickup from", M + 4, yy);
      p.semi(8.6);
      doc.text(hotel, M + 4, yy + 4);
    }
    return 2 * rowH + 4 + p.lh(hotel.length) - 1.5;
  });

  // ---- Items ------------------------------------------------------------------
  y += 3;
  p.label("Item", M, y, MUTED, 5.8);
  p.label("Amount", R, y, MUTED, 5.8, { align: "right" });
  y += 2.2;
  hr(y);
  y += 5;
  items.forEach((it) => {
    const qty = Number(it.qty) || 0;
    const rate = Number(it.rate) || 0;
    p.semi(8.8);
    const desc = doc.splitTextToSize(it.description || "", CW - 24);
    doc.text(desc, M, y);
    p.bold(8.8);
    doc.text(inr(qty * rate), R, y, { align: "right" });
    y += p.lh(desc.length) - 0.6;
    p.body(7.2, MUTED);
    doc.text(`${qty} × ${inr(rate)}`, M, y);
    y += 3;
    hr(y);
    y += 5;
  });

  // ---- Totals -----------------------------------------------------------------
  const row = (label, value, color = INK) => {
    p.body(8.2, MUTED);
    doc.text(label, M, y);
    p.semi(8.6, color);
    doc.text(value, R, y, { align: "right" });
    y += 5.2;
  };
  row("Subtotal", inr(t.subtotal));
  if (t.discount) row("Discount", `− ${inr(t.discount)}`, GREEN);
  y -= 1.6;
  hr(y);
  y += 5.6;
  p.bold(10.5);
  doc.text("Total", M, y);
  doc.text(inr(t.total), R, y, { align: "right" });
  y += 6;
  if (t.paid) {
    const mode = bill.payment_mode && PAY_MODES[bill.payment_mode] ? ` · ${PAY_MODES[bill.payment_mode]}` : "";
    row(`${t.balance ? "Advance paid" : "Paid"}${mode}`, inr(t.paid), GREEN);
  }
  // Balance band
  y += 0.5;
  doc.setFillColor(...(t.balance ? ACCENT : t.total ? GREEN : MUTED));
  doc.roundedRect(M, y, CW, 11, 2.2, 2.2, "F");
  p.bold(8.8, [255, 255, 255]);
  doc.text(t.balance || !t.total ? "Balance due" : "Paid in full", M + 4, y + 7);
  p.bold(12, [255, 255, 255]);
  doc.text(inr(t.balance || t.total), R - 4, y + 7.3, { align: "right" });
  y += 16.5;

  // Amount in words
  p.label("Amount in words", M, y, MUTED, 5.8);
  p.semi(8);
  const words = doc.splitTextToSize(amountInWords(t.total), CW);
  doc.text(words, M, y + 4.4);
  y += 4.4 + p.lh(words.length) + 3.5;

  // ---- Notes ------------------------------------------------------------------
  if (bill.notes && bill.notes.trim()) {
    p.body(8);
    const lines = doc.splitTextToSize(bill.notes.trim(), CW - 8);
    const h = p.lh(lines.length) + 10;
    doc.setFillColor(255, 247, 237);
    doc.roundedRect(M, y, CW, h, 2.2, 2.2, "F");
    p.label("Note", M + 4, y + 5.4, ACCENT, 5.8);
    p.body(8);
    doc.text(lines, M + 4, y + 9.6);
    y += h + 5;
  }

  // ---- Good to know -------------------------------------------------------------
  p.label("Good to know", M, y, MUTED, 5.8);
  y += 4.2;
  p.body(7, MUTED);
  [
    "Be ready at the pickup point 10 minutes early.",
    "Carry a valid photo ID for every guest.",
    "Safari timings may shift a little with sunrise, sunset and weather.",
  ].forEach((tip) => {
    const l = doc.splitTextToSize(tip, CW - 3);
    doc.text("•", M, y);
    doc.text(l, M + 3, y);
    y += p.lh(l.length) + 0.4;
  });
  y += 4;

  // ---- Review us on Google (QR) + Instagram -------------------------------------
  y = drawReviewCard(doc, p, M, CW, y);

  // ---- Footer: thank you, Jawai base, registered office, contact ----------------
  doc.setFillColor(...BLACK);
  const footTop = y;
  p.body(7);
  const office = doc.splitTextToSize(ADDRESS, CW - 8);
  const footH = 44 + p.lh(office.length);
  doc.rect(0, footTop, W, footH + 4, "F");
  y = footTop + 8;
  p.serif(10.5, [255, 255, 255]);
  doc.text("Thank you for exploring Jawai with us.", M, y);
  y += 7;
  p.label("Local base", M, y, ACCENT, 5.6);
  y += 3.9;
  p.semi(7.6, [255, 255, 255]);
  doc.text(`Jawai, ${LOCAL_REGION}`, M, y);
  y += 5.6;
  p.label("Registered office", M, y, ACCENT, 5.6);
  y += 3.9;
  p.body(7, [214, 211, 209]);
  doc.text(office, M, y);
  y += p.lh(office.length) + 3;
  p.semi(7.4, [255, 255, 255]);
  doc.textWithLink(PHONE_DISPLAY, M, y, { url: `tel:+${intlPhone(PHONE_DISPLAY)}` });
  doc.textWithLink(EMAIL, R, y, { url: `mailto:${EMAIL}`, align: "right" });
  y += 4.6;
  p.semi(7.4, ACCENT);
  doc.textWithLink(SITE, M, y, { url: SITE_URL });
  p.body(6.2, [168, 162, 158]);
  doc.text(number, R, y, { align: "right" });
  y += 5.2;
  p.body(6, [168, 162, 158]);
  doc.text("Computer-generated bill. No signature required.", M, y);
  return Math.max(footTop + footH + 4, y + 5);
}

// A sand card: the Google review QR code on the left (scan it from the printed
// bill or from another screen), the same link to tap on the right, and the
// Instagram handle. Returns the y below the card.
function drawReviewCard(doc, p, M, CW, y) {
  if (!GOOGLE_REVIEW_URL) return y;
  const qr = 24; // mm, including a white quiet zone of 2 modules
  const pad = 4;
  const qx = M + pad;
  const tx = qx + qr + 4.5;
  const tw = M + CW - pad - tx;

  // Lay the text out first: the card is as tall as the taller of the QR code
  // and the text beside it. Baselines are measured from the card's inner top.
  p.serif(9.6);
  const head = doc.splitTextToSize("Loved it? Review us on Google", tw);
  const headH = p.lh(head.length);
  p.body(6.6, MUTED);
  const help = doc.splitTextToSize("Scan with your phone camera or tap the link. One minute of yours helps other travellers find us.", tw);
  const helpH = p.lh(help.length);
  const bLabel = 3.2;
  const bHead = bLabel + 4.8;
  const bHelp = bHead + headH + 0.6;
  const bLink = bHelp + helpH + 1.2;
  const bInsta = bLink + 4.4;
  const textH = bInsta + 1.8; // the last line's descenders
  const inner = Math.max(qr, textH);
  const h = inner + pad * 2;

  doc.setFillColor(...SAND);
  doc.roundedRect(M, y, CW, h, 2.2, 2.2, "F");

  // QR, centred against the text: white square, then each horizontal run of
  // dark modules as one rectangle
  const qy = y + pad + (inner - qr) / 2;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(qx, qy, qr, qr, 1.2, 1.2, "F");
  const unit = qr / (REVIEW_QR_SIZE + 4);
  doc.setFillColor(...BLACK);
  reviewQrModules().forEach((row, r) => {
    let c = 0;
    while (c < REVIEW_QR_SIZE) {
      if (!row[c]) { c += 1; continue; }
      let run = 1;
      while (c + run < REVIEW_QR_SIZE && row[c + run]) run += 1;
      // a hair taller than one module so viewers draw no seams between rows
      doc.rect(qx + (c + 2) * unit, qy + (r + 2) * unit, run * unit, unit + 0.03, "F");
      c += run;
    }
  });
  doc.link(qx, qy, qr, qr, { url: GOOGLE_REVIEW_URL });

  // Text
  const top = y + pad;
  p.label("After your safari", tx, top + bLabel, ACCENT, 5.6);
  p.serif(9.6);
  doc.text(head, tx, top + bHead);
  p.body(6.6, MUTED);
  doc.text(help, tx, top + bHelp);
  p.semi(7.2, ACCENT);
  doc.textWithLink("Write a Google review", tx, top + bLink, { url: GOOGLE_REVIEW_URL });
  p.semi(7.2, INK);
  doc.textWithLink(`Instagram @${INSTAGRAM_HANDLE}`, tx, top + bInsta, { url: INSTAGRAM_URL });
  return y + h + 5;
}

// ============================================================================
// Driver slip (A6, 105 x 148 mm: reads well on a phone)
// ============================================================================
export async function buildSlipPdf(slip) {
  const { doc, logo } = await newDoc("a6");
  const p = pen(doc);
  const W = 105, H = 148, M = 8, R = W - M;
  const number = slip.slip_no || "DRAFT";

  doc.setProperties({ title: `Driver slip ${number} - ${slip.customer_name || ""}`, author: "Jawai Unfiltered" });

  const header = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, W, H, "F");
    doc.setFillColor(...BLACK);
    doc.rect(0, 0, W, 18, "F");
    doc.addImage(logo, "PNG", M, 4, 10, 10);
    p.serif(12, [255, 255, 255]);
    doc.text("Jawai Unfiltered", M + 13, 9.2);
    p.label("Driver duty slip", M + 13, 13.6, ACCENT, 5.8);
    p.body(6.4, [190, 186, 182]);
    doc.text(number, R, 9.2, { align: "right" });
    doc.setFillColor(...ACCENT);
    doc.rect(0, 18, W, 0.8, "F");
  };
  header();

  // Date + slot
  let y = 26;
  p.bold(11.5);
  doc.text(fmtDate(slip.trip_date) || "—", M, y);
  p.semi(7.8, MUTED);
  doc.text(SLOTS[slip.safari_slot] || "", R, y, { align: "right" });

  // Pickup time + people
  y += 3.2;
  doc.setFillColor(...SAND);
  doc.roundedRect(M, y, R - M, 16, 2, 2, "F");
  p.label("Pickup time", M + 4, y + 5, ACCENT, 5.6);
  p.serif(18);
  doc.text(fmtTime(slip.pickup_time) || "—", M + 4, y + 12.6);
  p.label("People", R - 4, y + 5, ACCENT, 5.6, { align: "right" });
  p.serif(18);
  doc.text(String(slip.people || "—"), R - 4, y + 12.6, { align: "right" });
  y += 22.5;

  const ensure = (h) => {
    if (y + h > H - 13) {
      doc.addPage();
      header();
      y = 26;
    }
  };
  const section = (title, draw, right) => {
    ensure(13);
    p.label(title, M, y, MUTED, 5.8);
    if (right) right();
    y += 4.3;
    draw();
    y += 2.4;
  };

  // "Open in Google Maps" sits on the label line, right-aligned.
  const mapsLink = () => {
    if (!slip.hotel) return;
    p.semi(7.2, ACCENT);
    const q = encodeURIComponent(`${slip.hotel}, Jawai, Rajasthan`);
    doc.textWithLink("Open in Google Maps", R, y, { url: `https://www.google.com/maps/search/?api=1&query=${q}`, align: "right" });
  };
  section("Pickup from", () => {
    p.bold(10.5);
    const lines = doc.splitTextToSize(slip.hotel || "—", R - M);
    doc.text(lines, M, y);
    y += p.lh(lines.length) - 0.6;
  }, mapsLink);

  section("Customer", () => {
    p.bold(10.5);
    const lines = doc.splitTextToSize(slip.customer_name || "—", R - M);
    doc.text(lines, M, y);
    y += p.lh(lines.length) - 0.6;
    if (slip.customer_phone) {
      p.semi(9, INK);
      const ph = prettyPhone(slip.customer_phone);
      doc.textWithLink(`${ph}   (tap to call)`, M, y + 1, { url: `tel:+${intlPhone(slip.customer_phone)}` });
      y += 5;
    }
  });

  const names = String(slip.people_names || "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (names.length) {
    ensure(14);
    p.label(`Guest names (${names.length})`, M, y, MUTED, 5.8);
    y += 4.3;
    p.body(8.6);
    const twoCols = names.length > 5;
    const colW = twoCols ? (R - M) / 2 : R - M;
    const step = p.lh(1);
    const perCol = twoCols ? Math.ceil(names.length / 2) : names.length;
    for (let i = 0; i < perCol; i++) {
      ensure(step);
      [names[i], twoCols ? names[i + perCol] : null].forEach((n, c) => {
        if (!n) return;
        const idx = i + c * perCol + 1;
        p.body(8.6, MUTED);
        doc.text(`${idx}.`, M + c * colW, y);
        p.body(8.6);
        doc.text(doc.splitTextToSize(n, colW - 7)[0], M + c * colW + 5, y);
      });
      y += step;
    }
    y += 2;
  }

  const driverBits = [slip.driver_name, slip.driver_phone && prettyPhone(slip.driver_phone), slip.vehicle_no].filter(Boolean);
  if (driverBits.length) {
    section("Driver & vehicle", () => {
      p.semi(9);
      const lines = doc.splitTextToSize(driverBits.join("   ·   "), R - M);
      doc.text(lines, M, y);
      y += p.lh(lines.length) - 1;
    });
  }

  if (slip.notes && slip.notes.trim()) {
    p.body(8.4);
    const lines = doc.splitTextToSize(slip.notes.trim(), R - M - 6);
    ensure(9 + p.lh(lines.length));
    doc.setFillColor(255, 247, 237);
    doc.roundedRect(M, y - 1.5, R - M, p.lh(lines.length) + 7.5, 1.8, 1.8, "F");
    p.label("Notes", M + 3, y + 2.6, ACCENT, 5.8);
    p.body(8.4);
    doc.text(lines, M + 3, y + 6.8);
    y += p.lh(lines.length) + 9;
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(M, H - 10, R, H - 10);
    p.body(6.6, MUTED);
    doc.textWithLink(`Office: ${PHONE_DISPLAY}`, M, H - 5.6, { url: `tel:+${intlPhone(PHONE_DISPLAY)}` });
    doc.text(pages > 1 ? `Page ${i} of ${pages}` : SITE, R, H - 5.6, { align: "right" });
  }

  return doc.output("blob");
}

// ============================================================================
// Download / share
// ============================================================================
export const billFileName = (bill) => pdfName(bill.bill_no || "Bill", bill.guest_name);
export const slipFileName = (slip) => pdfName(slip.slip_no || "Driver-slip", slip.customer_name);

export async function downloadPdf(kind, data) {
  const blob = kind === "bill" ? await buildBillPdf(data) : await buildSlipPdf(data);
  downloadBlob(blob, kind === "bill" ? billFileName(data) : slipFileName(data));
}

// Message that goes with the PDF.
export function billMessage(bill) {
  const t = billTotals(bill);
  const lines = [
    `Hello ${bill.guest_name || ""}, greetings from Jawai Unfiltered!`,
    "",
    `Your bill ${bill.bill_no || ""} is attached.`,
    bill.safari_date && `Safari: ${fmtDate(bill.safari_date)}${SLOTS[bill.safari_slot] ? `, ${SLOTS[bill.safari_slot]}` : ""}`,
    bill.pickup_time && `Pickup: ${fmtTime(bill.pickup_time)}${bill.hotel ? ` from ${bill.hotel}` : ""}`,
    `Total: ${inr(t.total)}${t.paid ? ` · Paid: ${inr(t.paid)}` : ""}${t.balance && t.paid ? ` · Balance: ${inr(t.balance)}` : ""}`,
    "",
    "Thank you for choosing us. See you in the wild!",
    GOOGLE_REVIEW_URL && "",
    GOOGLE_REVIEW_URL && `After your safari, a quick Google review helps us a lot: ${GOOGLE_REVIEW_URL}`,
    `Safari photos and sightings on Instagram: ${INSTAGRAM_URL}`,
  ];
  return lines.filter((l) => l !== false && l !== undefined && l !== null).join("\n");
}

export function slipMessage(slip) {
  const names = String(slip.people_names || "").split("\n").filter((s) => s.trim());
  return [
    `Duty ${slip.slip_no || ""}: ${fmtDate(slip.trip_date)}${SLOTS[slip.safari_slot] ? ` (${SLOTS[slip.safari_slot]})` : ""}`,
    `Pickup ${fmtTime(slip.pickup_time) || "time to be confirmed"}${slip.hotel ? ` from ${slip.hotel}` : ""}`,
    `Customer: ${slip.customer_name}${slip.customer_phone ? `, ${prettyPhone(slip.customer_phone)}` : ""}`,
    `People: ${slip.people}${names.length ? ` (${names.join(", ")})` : ""}`,
    slip.notes && `Note: ${slip.notes}`,
  ].filter(Boolean).join("\n");
}

// Share the PDF itself (phones: WhatsApp, Gmail, ...). Where a browser cannot
// share files, the PDF is downloaded instead. Returns "shared" | "downloaded" | "cancelled".
export async function sharePdf(kind, data) {
  const blob = kind === "bill" ? await buildBillPdf(data) : await buildSlipPdf(data);
  const name = kind === "bill" ? billFileName(data) : slipFileName(data);
  const file = new File([blob], name, { type: "application/pdf" });
  const text = kind === "bill" ? billMessage(data) : slipMessage(data);
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, title: name });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
      // NotAllowedError etc.: fall through to download
    }
  }
  downloadBlob(blob, name);
  return "downloaded";
}

// wa.me link with the message filled in (the PDF is attached by hand on a computer).
export function whatsappLink(phone, text) {
  const n = intlPhone(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
