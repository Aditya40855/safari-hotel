// Shared helpers for Admin > Bills and Admin > Driver slips (formatting, totals,
// amount in words). No heavy imports here: the PDF code lives in billPdf.js.

export const SLOTS = {
  morning: "Morning safari",
  evening: "Evening safari",
  "full-day": "Full day",
  other: "Other",
};

export const PAY_MODES = {
  "": "Not set",
  cash: "Cash",
  upi: "UPI",
  bank: "Bank transfer",
  card: "Card",
  other: "Other",
};

// "YYYY-MM-DD" for today, in this browser's time zone.
export const todayYmd = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-CA");
};

const asDate = (v) => new Date(`${String(v).slice(0, 10)}T00:00:00`);

// "Sun, 21 Dec 2026"
export const fmtDate = (v) =>
  v ? asDate(v).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
// "21 Dec 2026"
export const fmtDateShort = (v) =>
  v ? asDate(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

// "06:15" -> "6:15 AM". Anything else (e.g. "6:15 AM" typed by hand) is kept.
export function fmtTime(v) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "").trim());
  if (!m) return String(v || "").trim();
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

// "6:15 AM" / "6.15 am" / "18:30" -> "06:15" / "18:30" for <input type="time">.
export function toTimeInput(v) {
  const m = /^(\d{1,2})[:.](\d{2})\s*([ap]\.?m\.?)?$/i.exec(String(v || "").trim());
  if (!m) return "";
  let h = Number(m[1]);
  const ap = (m[3] || "").toLowerCase();
  if (ap.startsWith("p") && h < 12) h += 12;
  if (ap.startsWith("a") && h === 12) h = 0;
  return h > 23 ? "" : `${String(h).padStart(2, "0")}:${m[2]}`;
}

export const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export const digits = (v) => String(v || "").replace(/\D/g, "");
// Phone number for wa.me / tel: links. 10 digits are taken as an Indian number.
export function intlPhone(v) {
  const d = digits(v);
  if (d.length === 10) return `91${d}`;
  if (d.length === 11 && d.startsWith("0")) return `91${d.slice(1)}`;
  return d;
}

export function billTotals(bill) {
  const items = Array.isArray(bill.items) ? bill.items : [];
  const subtotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const discount = Math.min(Number(bill.discount) || 0, subtotal);
  const total = subtotal - discount;
  const paid = Math.min(Number(bill.advance_paid) || 0, total);
  const balance = total - paid;
  const status = total > 0 && balance === 0 ? "paid" : paid > 0 ? "partly" : "due";
  return { subtotal, discount, total, paid, balance, status };
}

export const STATUS = {
  paid: { label: "Paid", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  partly: { label: "Part paid", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  due: { label: "Due", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
};

// 125000 -> "One Lakh Twenty-Five Thousand" (Indian numbering).
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function below100(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}
function below1000(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}
export function amountInWords(amount) {
  let n = Math.round(Number(amount) || 0);
  if (n === 0) return "Rupees Zero Only";
  const parts = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${below1000(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (n) parts.push(below1000(n));
  return `Rupees ${parts.join(" ")} Only`;
}

export const guestsText = (adults, children) => {
  const a = Number(adults) || 0;
  const c = Number(children) || 0;
  const aText = `${a} ${a === 1 ? "adult" : "adults"}`;
  return c ? `${aText}, ${c} ${c === 1 ? "child" : "children"}` : aText;
};

// File name for a PDF: "JU-2026-0001-Riya-Sharma.pdf"
export const pdfName = (number, name) =>
  `${[number, name].filter(Boolean).join(" ").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "document"}.pdf`;

// Download any data as a file (CSV export, PDFs).
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function toCsv(rows) {
  const cell = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}
