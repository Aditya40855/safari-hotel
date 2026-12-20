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

// Google review link from the Google Business Profile ("Ask for reviews").
// Leave empty until the profile is set up; the "Review us on Google" buttons
// appear automatically once it is filled in.
export const GOOGLE_REVIEW_URL = "https://g.page/r/CRr7sVpq5505EAI/review";
