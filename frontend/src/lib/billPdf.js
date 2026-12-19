// PDFs for Admin > Bills (A4 guest bill) and Admin > Driver slips (small A6
// slip a driver reads on a phone). Drawn in the browser with jsPDF, which is
// loaded only when a PDF is first made, so it never slows the public site.
//
// Fonts: Noto Sans (body, has the ₹ sign) and Fraunces (brand headline), both
// SIL Open Font License, cut down to Latin + ₹ in /public/fonts/pdf/.
import { PHONE_DISPLAY, EMAIL, ADDRESS } from "./contact";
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
      import("jspdf-autotable"),
      Promise.all(Object.keys(FONT_FILES).map((f) => fetchB64(`/fonts/pdf/${f}`).then((b64) => [f, b64]))),
      fetchB64("/android-chrome-192x192.png"),
    ]).then(([jspdf, autotable, fonts, logo]) => ({
      jsPDF: jspdf.jsPDF,
      autoTable: autotable.autoTable || autotable.default,
      fonts,
      logo: `data:image/png;base64,${logo}`,
    })).catch((e) => {
      assetsPromise = null; // try again next time
      throw e;
    });
  }
  return assetsPromise;
}

async function newDoc(format) {
  const a = await loadPdfAssets();
  const doc = new a.jsPDF({ unit: "mm", format, compress: true });
  for (const [file, b64] of a.fonts) {
    doc.addFileToVFS(file, b64);
    doc.addFont(file, ...FONT_FILES[file]);
  }
  doc.setLineHeightFactor(1.3);
  return { doc, logo: a.logo, autoTable: a.autoTable };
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
      doc.text(text.toUpperCase(), x, y, opts);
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
// Guest bill (A4)
// ============================================================================
export async function buildBillPdf(bill) {
  const { doc, logo, autoTable } = await newDoc("a4");
  const p = pen(doc);
  const W = 210, H = 297, M = 16, R = W - M;
  const t = billTotals(bill);
  const number = bill.bill_no || "DRAFT";

  doc.setProperties({ title: `Bill ${number} - ${bill.guest_name || ""}`, author: "Jawai Unfiltered", creator: "Jawai Unfiltered" });

  // ---- Header band ----------------------------------------------------------
  doc.setFillColor(...BLACK);
  doc.rect(0, 0, W, 40, "F");
  doc.addImage(logo, "PNG", M, 11, 18, 18);
  p.serif(21, [255, 255, 255]);
  doc.text("Jawai Unfiltered", M + 23, 20.5);
  p.body(8.5, [190, 186, 182]);
  doc.text("Leopard safaris & stays · Jawai, Rajasthan", M + 23, 26.8);

  p.serif(24, [255, 255, 255]);
  doc.text("Bill", R, 20.5, { align: "right" });
  p.body(8.5, [190, 186, 182]);
  doc.text(`No.  ${number}`, R, 26.8, { align: "right" });
  doc.text(`Date  ${fmtDateShort(bill.bill_date)}`, R, 31.6, { align: "right" });

  doc.setFillColor(...ACCENT);
  doc.rect(0, 40, W, 1.4, "F");

  // ---- Our contact line ---------------------------------------------------------
  p.body(7.8, MUTED);
  const contact = `${PHONE_DISPLAY}   ·   ${EMAIL}   ·   ${SITE}   ·   ${ADDRESS}`;
  doc.text(doc.splitTextToSize(contact, R - M), W / 2, 48.5, { align: "center" });

  // ---- Billed to / Safari details cards ---------------------------------------
  const cardY = 55;
  const gap = 6;
  const cw = (R - M - gap) / 2;
  const lx = M, rx = M + cw + gap;

  // Right card rows: [label, value]
  const rows = [
    ["Safari date", bill.safari_date ? fmtDate(bill.safari_date) : "—"],
    ["Safari", SLOTS[bill.safari_slot] || "—"],
    ["Pickup time", fmtTime(bill.pickup_time) || "—"],
    ["Pickup from", bill.hotel || "—"],
    ["Guests", guestsText(bill.guests, bill.children)],
  ];
  const valX = rx + 29, valW = rx + cw - 5 - valX;
  p.semi(9);
  const rowLines = rows.map(([, v]) => doc.splitTextToSize(String(v), valW));
  const rightH = 13 + rowLines.reduce((s, l) => s + p.lh(l.length) + 1.6, 0) + 2;

  p.bold(12.5);
  const nameLines = doc.splitTextToSize(bill.guest_name || "—", cw - 10);
  const leftRows = [
    bill.guest_phone && ["Phone", prettyPhone(bill.guest_phone)],
    bill.guest_email && ["Email", bill.guest_email],
  ].filter(Boolean);
  const leftH = 13 + p.lh(nameLines.length) + 2 + leftRows.length * 9.5 + 2;
  const cardH = Math.max(rightH, leftH, 38);

  doc.setFillColor(...SAND);
  doc.roundedRect(lx, cardY, cw, cardH, 2.5, 2.5, "F");
  doc.roundedRect(rx, cardY, cw, cardH, 2.5, 2.5, "F");

  // Left: guest
  p.label("Billed to", lx + 5, cardY + 8);
  p.bold(12.5);
  doc.text(nameLines, lx + 5, cardY + 15);
  let ly = cardY + 15 + p.lh(nameLines.length) + 1.5;
  for (const [k, v] of leftRows) {
    p.body(7.5, MUTED);
    doc.text(k, lx + 5, ly);
    p.semi(9.2);
    doc.text(doc.splitTextToSize(v, cw - 10)[0], lx + 5, ly + 4.4);
    if (k === "Phone") doc.link(lx + 5, ly + 1, cw - 10, 4.6, { url: `tel:+${intlPhone(v)}` });
    if (k === "Email") doc.link(lx + 5, ly + 1, cw - 10, 4.6, { url: `mailto:${v}` });
    ly += 9.5;
  }

  // Right: safari details
  p.label("Safari details", rx + 5, cardY + 8);
  let ry = cardY + 14.5;
  rows.forEach(([k], i) => {
    p.body(8, MUTED);
    doc.text(k, rx + 5, ry);
    p.semi(9);
    doc.text(rowLines[i], valX, ry);
    ry += p.lh(rowLines[i].length) + 1.6;
  });

  // ---- Items ------------------------------------------------------------------
  const items = Array.isArray(bill.items) ? bill.items : [];
  const align = { 0: "center", 2: "center", 3: "right", 4: "right" };
  autoTable(doc, {
    startY: cardY + cardH + 8,
    margin: { left: M, right: M, top: 18, bottom: 26 },
    head: [["#", "Description", "Qty", "Rate", "Amount"]],
    body: items.map((it, i) => [
      String(i + 1),
      it.description,
      String(it.qty),
      inr(it.rate),
      inr((Number(it.qty) || 0) * (Number(it.rate) || 0)),
    ]),
    theme: "plain",
    styles: { font: "NotoSans", fontSize: 9.4, textColor: INK, cellPadding: { top: 3.2, bottom: 3.2, left: 3, right: 3 }, valign: "middle" },
    headStyles: { fillColor: BLACK, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: SAND },
    columnStyles: {
      0: { cellWidth: 10, textColor: MUTED },
      2: { cellWidth: 16 },
      3: { cellWidth: 30 },
      4: { cellWidth: 32, fontStyle: "bold" },
    },
    didParseCell: (d) => {
      if (align[d.column.index]) d.cell.styles.halign = align[d.column.index];
    },
  });
  let y = (doc.lastAutoTable?.finalY || cardY + cardH + 30) + 2;
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.line(M, y, R, y);

  const ensure = (h) => {
    if (y + h > H - 30) {
      doc.addPage();
      y = 20;
    }
  };

  // ---- Totals (right) + amount in words (left) -------------------------------------
  ensure(52);
  y += 7;
  const tx = R - 78;
  const totalRow = (label, value, opts = {}) => {
    (opts.strong ? p.bold : p.body)(opts.strong ? 10.5 : 9, opts.strong ? INK : MUTED);
    doc.text(label, tx, y);
    (opts.strong ? p.bold : p.semi)(opts.strong ? 11 : 9.4, opts.color || INK);
    doc.text(value, R, y, { align: "right" });
    y += opts.strong ? 7 : 6;
  };
  const wordsY = y;
  totalRow("Subtotal", inr(t.subtotal));
  if (t.discount) totalRow("Discount", `− ${inr(t.discount)}`, { color: GREEN });
  doc.setDrawColor(...LINE);
  doc.line(tx, y - 3, R, y - 3);
  y += 1.5;
  totalRow("Total", inr(t.total), { strong: true });
  if (t.paid) {
    const mode = PAY_MODES[bill.payment_mode] && bill.payment_mode ? ` (${PAY_MODES[bill.payment_mode]})` : "";
    totalRow(t.balance ? `Advance paid${mode}` : `Paid${mode}`, inr(t.paid), { color: GREEN });
  }
  // Balance box
  const boxY = y - 2;
  doc.setFillColor(...(t.balance ? ACCENT : t.total ? GREEN : MUTED));
  doc.roundedRect(tx - 4, boxY, R - tx + 4, 11, 2, 2, "F");
  p.bold(9.5, [255, 255, 255]);
  doc.text(t.balance || !t.total ? "Balance due" : "Paid in full", tx, boxY + 7.1);
  p.bold(12, [255, 255, 255]);
  doc.text(inr(t.balance || t.total), R - 3.5, boxY + 7.3, { align: "right" });
  const totalsEnd = boxY + 11;

  // Left: amount in words + status
  const leftW = tx - M - 14;
  p.label("Amount in words", M, wordsY);
  p.semi(9.2);
  const words = doc.splitTextToSize(amountInWords(t.total), leftW);
  doc.text(words, M, wordsY + 5.5);
  let wy = wordsY + 5.5 + p.lh(words.length) + 3;
  if (t.status === "paid") {
    // A simple "PAID" stamp
    doc.setDrawColor(...GREEN);
    doc.setLineWidth(0.7);
    doc.roundedRect(M, wy, 30, 11, 2, 2, "S");
    p.bold(12, GREEN);
    doc.setCharSpace(1.2);
    doc.text("PAID", M + 15, wy + 7.6, { align: "center" });
    doc.setCharSpace(0);
    wy += 15;
  }

  y = Math.max(totalsEnd, wy) + 10;

  // ---- Notes ------------------------------------------------------------------------
  if (bill.notes && bill.notes.trim()) {
    p.body(9.2);
    const lines = doc.splitTextToSize(bill.notes.trim(), R - M);
    ensure(10 + p.lh(lines.length));
    p.label("Notes", M, y);
    p.body(9.2);
    doc.text(lines, M, y + 5.5);
    y += 5.5 + p.lh(lines.length) + 6;
  }

  // ---- Good to know -------------------------------------------------------------------
  const tips = [
    "Please be ready at the pickup point 10 minutes before the pickup time.",
    "Carry a valid photo ID for every guest.",
    "Safari timings may shift a little with sunrise, sunset and weather.",
  ];
  ensure(8 + tips.length * 5);
  p.label("Good to know", M, y, MUTED);
  p.body(8.4, MUTED);
  tips.forEach((tip, i) => doc.text(`•  ${tip}`, M, y + 5.5 + i * 4.8));

  // ---- Footer on every page -------------------------------------------------------------
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, H - 22, R, H - 22);
    p.serif(10.5);
    doc.text("Thank you for travelling with Jawai Unfiltered.", M, H - 15.5);
    p.body(7.5, MUTED);
    doc.text("This is a computer-generated bill and needs no signature.", M, H - 10.5);
    p.semi(8.5, ACCENT);
    doc.textWithLink(SITE, R, H - 15.5, { url: SITE_URL, align: "right" });
    p.body(7.5, MUTED);
    doc.text(pages > 1 ? `${number}  ·  Page ${i} of ${pages}` : number, R, H - 10.5, { align: "right" });
  }

  return doc.output("blob");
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
