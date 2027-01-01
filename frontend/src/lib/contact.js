import { track } from "./track";

// Single source for public contact details used across the site.
export const WA_NUMBER = "917742540855";
export const PHONE_DISPLAY = "+91 77425 40855";
export const PHONE_TEL = "tel:+917742540855";
export const EMAIL = "info@JawaiUnfiltered.com";
export const ADDRESS = "04 Band Line, Paota, Jodhpur, Rajasthan 342006"; // registered office
// Where the safaris run from (printed on bills as "Local base: Jawai, ...").
export const LOCAL_REGION = "Pali district, Rajasthan";

export const wa = (text = "Hello Jawai Unfiltered, I want to plan a Jawai leopard safari.") =>
  `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

// Open WhatsApp with a message ready to send. Call it straight from a tap:
// browsers block new tabs opened later. If one is blocked anyway (some in-app
// browsers), go to WhatsApp in the same tab.
export function openWhatsApp(text) {
  track("whatsapp_click");
  const url = wa(text);
  const tab = window.open(url, "_blank");
  if (tab) tab.opener = null;
  else window.location.href = url;
}

// Google review link from the Google Business Profile ("Ask for reviews").
// Leave empty until the profile is set up; the "Review us on Google" buttons
// appear automatically once it is filled in. The QR code on bills is made from
// this exact link (lib/reviewQr.js): change both together.
export const GOOGLE_REVIEW_URL = "https://g.page/r/CRr7sVpq5505ECE/review";
// The Business Profile itself (Google Maps), for "sameAs" in the site's schema.
export const GOOGLE_PROFILE_URL = "https://g.page/r/CRr7sVpq5505ECE";

// Instagram
export const INSTAGRAM_HANDLE = "jawaiunfiltered";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;
