// Counts the taps that bring clients (WhatsApp, calls, booking requests) in
// Google Analytics and Microsoft Clarity. Both are loaded in index.html.
// Never pass a name, phone, email or message here: see the privacy policy.

const PRIVATE = /^\/(admin|login|signup|bookings)/;
// Only the real website counts; testing on localhost or a preview doesn't.
const LIVE = /(^|\.)jawaiunfiltered\.com$/;

export function track(event, details = {}) {
  if (typeof window === "undefined" || !LIVE.test(window.location.hostname) || PRIVATE.test(window.location.pathname)) return;
  try {
    window.gtag?.("event", event, details);
    window.clarity?.("event", event);
  } catch {
    /* an ad blocker: fine to skip */
  }
}

// Every WhatsApp and call link on the site, with one listener.
export function trackContactLinks() {
  const onClick = (e) => {
    const href = e.target.closest?.("a[href]")?.getAttribute("href") || "";
    if (/^https:\/\/wa\.me\//.test(href)) track("whatsapp_click");
    else if (href.startsWith("tel:")) track("call_click");
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
