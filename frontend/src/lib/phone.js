// Guest mobile numbers from any country. We store Indian numbers as 10 digits
// ("9876543210") and all others with their code ("+447911123456"); the server
// accepts the same two shapes (backend/src/services/phone.js).

// Country, calling code, and how many digits its mobile numbers have, from
// Google's libphonenumber data. Where countries share a code (US and Canada),
// the main one comes first.
const DATA =
  "US1:10 AG1:10 AI1:10 AS1:10 BB1:10 BM1:10 BS1:10 CA1:10 DM1:10 DO1:10 GD1:10 GU1:10 JM1:10 " +
  "KN1:10 KY1:10 LC1:10 MP1:10 MS1:10 PR1:10 SX1:10 TC1:10 TT1:10 VC1:10 VG1:10 VI1:10 RU7:10 " +
  "KZ7:10 EG20:10 ZA27:5-9 GR30:10 NL31:9-11 BE32:9 FR33:9 ES34:9 HU36:9 IT39:9-10 VA39:9-10 " +
  "RO40:9 CH41:9 AT43:7-13 GB44:10 GG44:10 IM44:10 JE44:10 DK45:8 SE46:9 NO47:8 SJ47:8 PL48:9 " +
  "DE49:10-11 PE51:9 MX52:10 CU53:8 AR54:10-11 BR55:10-11 CL56:9 CO57:10 VE58:10 MY60:9-10 AU61:9 " +
  "CC61:9 CX61:9 ID62:9-12 PH63:10 NZ64:8-10 SG65:8 TH66:9 JP81:10 KR82:9-10 VN84:9 CN86:11 " +
  "TR90:10 IN91:10 PK92:10 AF93:9 LK94:9 MM95:7-10 IR98:10 SS211:9 MA212:9 EH212:9 DZ213:9 TN216:8 " +
  "LY218:9 GM220:7-9 SN221:9 MR222:8 ML223:8 GN224:9 CI225:10 BF226:8 NE227:8 TG228:8 BJ229:10 " +
  "MU230:8 LR231:7-9 SL232:8 GH233:9 NG234:10 TD235:8 CF236:8 CM237:9 CV238:7 ST239:7 GQ240:9 " +
  "GA241:7-8 CG242:9 CD243:7-9 AO244:9 GW245:9 IO246:7 AC247:5 SC248:7 SD249:9 RW250:9 ET251:9 " +
  "SO252:7-9 DJ253:8 KE254:9 TZ255:9 UG256:9 BI257:8 MZ258:9 ZM260:9 MG261:9 RE262:9 YT262:9 " +
  "ZW263:9 NA264:9 MW265:9 LS266:8 BW267:8 SZ268:8 KM269:7 SH290:5 TA290:4 ER291:7 AW297:7 FO298:6 " +
  "GL299:6 GI350:8 PT351:9 LU352:9 IE353:9 IS354:7-9 AL355:9 MT356:8 CY357:8 FI358:6-10 AX358:6-10 " +
  "BG359:8-9 LT370:8 LV371:8 EE372:7-8 MD373:8 AM374:8 BY375:9 AD376:6-9 MC377:8-9 SM378:8 UA380:9 " +
  "RS381:8-10 ME382:8 XK383:8 HR385:8-9 SI386:8 BA387:8-9 MK389:8 CZ420:9 SK421:9 LI423:7-9 " +
  "FK500:5 BZ501:7 GT502:8 SV503:8 HN504:8 NI505:8 CR506:8 PA507:7-8 PM508:6-9 HT509:8 GP590:9 " +
  "BL590:9 MF590:9 BO591:8 GY592:7 EC593:9 GF594:9 PY595:9 MQ596:9 SR597:7 UY598:8 CW599:7-8 " +
  "BQ599:7 TL670:8 NF672:6 BN673:7 NR674:7 PG675:8 TO676:7 SB677:5-7 VU678:7 FJ679:7 PW680:7 " +
  "WF681:6 CK682:5 NU683:4-7 WS685:7-10 KI686:8 NC687:6 TV688:6-7 PF689:8 TK690:4-7 FM691:7 " +
  "MH692:7 KP850:10 HK852:8 MO853:8 KH855:8-9 LA856:9-10 BD880:10 TW886:9 MV960:7 LB961:7-8 " +
  "JO962:9 SY963:9 IQ964:10 KW965:8 SA966:9 YE967:9 OM968:8 PS970:9 AE971:9 IL972:9 BH973:8 " +
  "QA974:8 BT975:8 MN976:8 NP977:10 TJ992:9 TM993:8 AZ994:9 GE995:9 KG996:9 UZ998:9";

export const COUNTRIES = DATA.split(" ").map((entry) => {
  const [, iso, code, min, max] = entry.match(/^([A-Z]{2})(\d+):(\d+)-?(\d+)?$/);
  return { iso, code, min: Number(min), max: Number(max || min) };
});
const BY_ISO = Object.fromEntries(COUNTRIES.map((c) => [c.iso, c]));

// Where most foreign guests come from: listed first, under India.
export const COMMON = ["IN", "US", "GB", "AE", "AU", "CA", "DE", "FR", "SG", "NL", "IT", "ES", "CH", "NZ", "JP", "ZA"];

export const HOME = { country: "IN", number: "" };
export const countryOf = (iso) => BY_ISO[iso] || BY_ISO.IN;

let names;
export function countryName(iso) {
  try {
    names = names || new Intl.DisplayNames(["en"], { type: "region" });
    return names.of(iso) || iso;
  } catch {
    return iso; // very old browser
  }
}

const digits = (v) => String(v || "").replace(/\D/g, "");

// "447911123456" -> the United Kingdom. Calling codes never overlap, so the
// first match is the only one.
const byCode = (d) => COUNTRIES.find((c) => d.startsWith(c.code));

// What the guest typed or the phone filled in. A number with its own country
// code ("+44 7911...") switches the country, so the code is never there twice.
export function typePhone(phone, text) {
  const clean = String(text).replace(/[^\d+\s()-]/g, "");
  if (/^\s*\+/.test(clean)) {
    const match = byCode(digits(clean));
    if (match) {
      const same = countryOf(phone.country).code === match.code;
      return { country: same ? phone.country : match.iso, number: digits(clean).slice(match.code.length) };
    }
  }
  return { ...phone, number: clean };
}

// A number we stored earlier, back into the two parts of the form.
export const splitPhone = (stored) => typePhone(HOME, stored || "");

// The number without a leading 0 or a repeated country code, or null.
function nationalNumber({ code, iso, min, max }, typed) {
  const d = digits(typed);
  const fits = (n) => n.length >= min && n.length <= max && (iso !== "IN" || /^[6-9]/.test(n));
  const after = (prefix) => (d.startsWith(prefix) ? d.slice(prefix.length) : "");
  return [
    after(`00${code}`),
    after(code),
    d.startsWith("0") ? "" : d,
    after("0"),
    after(`${code}0`),
    code === "7" ? after("8") : "", // Russia and Kazakhstan dial 8 first
    d, // a few countries keep the 0 (Ivory Coast, Congo)
  ].find(fits) || null;
}

// { value, pretty } when the number is complete, otherwise { error }.
export function readPhone(phone) {
  const c = countryOf(phone.country);
  const n = nationalNumber(c, phone.number);
  if (n) {
    return c.iso === "IN"
      ? { value: n, pretty: `+91 ${n.slice(0, 5)} ${n.slice(5)}` }
      : { value: `+${c.code}${n}`, pretty: `+${c.code} ${n}` };
  }
  return {
    error: c.iso === "IN"
      ? "Please enter a valid 10-digit mobile number. If it isn't an Indian number, change the +91."
      : `Please check the mobile number: for ${countryName(c.iso)} it has ${c.min === c.max ? c.min : `${c.min} to ${c.max}`} digits after +${c.code}.`,
  };
}

// Country code + number for tel: and wa.me links ("919876543210"), or "" when
// it isn't a phone number. Ten digits alone are an Indian number.
export function intlPhone(v) {
  const d = digits(v);
  if (/^\s*(\+|00)/.test(String(v || ""))) {
    const n = d.replace(/^00/, "");
    return /^[1-9]\d{6,14}$/.test(n) ? n : "";
  }
  const n = d.replace(/^(91|0)(?=\d{10}$)/, "");
  return n.length === 10 ? `91${n}` : n.length > 10 ? n : "";
}

// "+91 98765 43210", "+44 7911123456"; odd text unchanged.
export function prettyPhone(v) {
  const n = intlPhone(v);
  if (/^91\d{10}$/.test(n)) return `+91 ${n.slice(2, 7)} ${n.slice(7)}`;
  const c = n && /^\s*(\+|00)/.test(String(v)) && byCode(n);
  return c ? `+${c.code} ${n.slice(c.code.length)}` : String(v || "").trim();
}
