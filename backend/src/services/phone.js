// Guest phone numbers. Indian numbers are kept as 10 digits ("9876543210"),
// every other country with its code ("+447911123456"). The booking form
// (frontend/src/lib/phone.js) sends them in the same two shapes.

const digits = (v) => String(v || '').replace(/\D/g, '');
const isIndianMobile = (d) => /^[6-9]\d{9}$/.test(d);
const international = (raw) => /^\s*(\+|00)/.test(String(raw || ''));

// What we store, or null when it can't be a real mobile number.
// "98765 43210", "+91 98765-43210", "09876543210" -> "9876543210"
// "+44 7911 123456", "0044 7911 123456"           -> "+447911123456"
function normalizePhone(raw) {
  const d = digits(raw);
  if (international(raw)) {
    const n = d.replace(/^00/, '');
    if (n.startsWith('91')) return isIndianMobile(n.slice(2)) ? n.slice(2) : null;
    return /^[1-9]\d{6,14}$/.test(n) ? `+${n}` : null;
  }
  const n = d.replace(/^(91|0)(?=\d{10}$)/, '');
  return isIndianMobile(n) ? n : null;
}

// Country code + number for tel: and wa.me links ("919876543210"), or "" when
// the text isn't a phone number. Ten digits alone are an Indian number.
function intlDigits(raw) {
  const d = digits(raw);
  if (international(raw)) {
    const n = d.replace(/^00/, '');
    return /^[1-9]\d{6,14}$/.test(n) ? n : '';
  }
  const n = d.replace(/^(91|0)(?=\d{10}$)/, '');
  return n.length === 10 ? `91${n}` : '';
}

// "+91 98765 43210"; other countries as "+447911123456"; odd text unchanged.
function prettyPhone(raw) {
  const n = intlDigits(raw);
  if (!n) return String(raw || '').trim();
  return /^91\d{10}$/.test(n) ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : `+${n}`;
}

module.exports = { normalizePhone, intlDigits, prettyPhone };
