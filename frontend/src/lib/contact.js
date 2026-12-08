// Single source for public contact details used across the site.
export const WA_NUMBER = "919351411559";
export const PHONE_DISPLAY = "+91 93514 11559";
export const PHONE_TEL = "tel:+919351411559";
export const EMAIL = "info@JawaiUnfiltered.com";
export const ADDRESS = "04 Band Line, Paota, Jodhpur, Rajasthan 342006";

export const wa = (text = "Hello Jawai Unfiltered, I want to plan a Jawai leopard safari.") =>
  `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
