import { SAFARIS, findSafari } from "../data/safaris";
import { calculateLocally } from "./priceEngine";

// ===============================
// API BASE
// ===============================
// VITE_API_URL is the backend's address (see .env.example). Without it the
// built site has no backend: it makes no server calls, uses the safaris in
// data/safaris.js and sends bookings to WhatsApp.
const trimUrl = (v) => String(v || "").trim().replace(/\/+$/, "");
const apiUrl = trimUrl(import.meta.env.VITE_API_URL) || (import.meta.env.DEV ? "http://localhost:4000" : "");
export const API_BASE = apiUrl && !apiUrl.endsWith("/api") ? `${apiUrl}/api` : apiUrl;
export const HAS_BACKEND = Boolean(API_BASE);

// ===============================
// ASSET BASE (IMAGES)
// ===============================
// Uploaded photos ("/uploads/...") are served by the backend.
export const ASSET_BASE = trimUrl(import.meta.env.VITE_ASSET_URL) || API_BASE.replace(/\/api$/, "");

// Optional alias (safe to keep)
export const BASE = API_BASE;

if (import.meta.env.DEV) {
  console.info("[API] BASE =", API_BASE);
  console.info("[ASSET] BASE =", ASSET_BASE);
}

// True when the server is missing, unreachable or broken, as opposed to an
// answer such as "please enter a valid date".
export const isServerDown = (err) => !err?.status || err.status >= 500;

// ==========================================
// 2. AUTH TOKEN HELPERS
// ==========================================

export function setAuthToken(token) {
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
}

export function getAuthToken() {
  if (!HAS_BACKEND || typeof localStorage === "undefined") return null; // no backend: an old saved login means nothing
  return localStorage.getItem("token");
}

// ==========================================
// 3. BACKEND WARNING BANNER (only on a developer's machine)
// ==========================================

let _bannerShown = false;
function showBackendWarning(message) {
  if (!import.meta.env.DEV || _bannerShown) return; // never shown to visitors
  _bannerShown = true;
  if (typeof document === "undefined") return;

  try {
    const el = document.createElement("div");
    el.id = "backend-warning";
    el.style.position = "fixed";
    el.style.left = "12px";
    el.style.right = "12px";
    el.style.top = "70px";
    el.style.zIndex = 99999;
    el.style.padding = "12px 16px";
    el.style.borderRadius = "10px";
    el.style.background = "#fff3f3";
    el.style.color = "#8a1d1d";
    el.style.fontWeight = "600";
    el.style.boxShadow = "0 6px 18px rgba(0,0,0,0.12)";
    el.style.display = "flex";
    el.style.alignItems = "center";
    el.style.justifyContent = "space-between";
    el.textContent = `⚠️ Backend unreachable at ${BASE}`;

    const btn = document.createElement("button");
    btn.textContent = "Dismiss";
    btn.style.marginLeft = "12px";
    btn.style.background = "#8a1d1d";
    btn.style.color = "#fff";
    btn.style.border = "none";
    btn.style.padding = "6px 10px";
    btn.style.borderRadius = "6px";
    btn.onclick = () => el.remove();

    el.appendChild(btn);
    document.body.prepend(el);

    setTimeout(() => el.remove(), 30000);
  } catch (e) {
    console.warn("[API] banner error", e);
  }
}

// ==========================================
// 4. CORE FETCH JSON HANDLER (SAFE)
// ==========================================

async function fetchJson(path, opts = {}) {
  if (!HAS_BACKEND) throw new Error("This part of the site is not available right now. Please message us on WhatsApp.");
  const url = `${BASE}${path}`;

  // Content-Type only when there is a body: on a plain GET it would force the
  // browser to send an extra CORS "preflight" request first (a full round trip).
  const headers = Object.assign(
    opts.body ? { "Content-Type": "application/json" } : {},
    opts.headers || {}
  );

  const token = getAuthToken();
  if (token && !opts.skipAuth) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(url, { ...opts, headers });
  } catch (err) {
    console.error("[API] Network error:", url, err);
    showBackendWarning(err?.message || "Network error");
    throw err;
  }

  if (res.status === 204) return null;

  const text = await res.text();

  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    console.error("[API] Non-JSON response:", url, text);
    const err = new Error(`Invalid JSON response (${res.status})`);
    err.status = res.status;
    throw err;
  }

  if (res.ok) return json;

  const apiErr = new Error(json?.error || json?.message || `API error ${res.status}`);
  apiErr.status = res.status;
  apiErr.payload = json;
  throw apiErr;
}

// A stuck server must not leave a guest waiting on "Sending…": after 20
// seconds the forms offer WhatsApp instead. (Older browsers: no limit.)
const sendTimeout = () => (typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined);

// Helper: GET list (404 → [])
async function getList(path, opts = {}) {
  try {
    return await fetchJson(path, { method: "GET", ...opts });
  } catch (err) {
    if (err?.status === 404) return [];
    throw err;
  }
}

// ------------------------------------------------------------------
// Public data (safaris, stays, cities, reviews): fetched without the login
// token (none of these need it, and the header forces a preflight), kept in
// memory for a minute so moving between pages doesn't wait again, and the
// same request is never sent twice at the same time.
// ------------------------------------------------------------------
const PUBLIC_TTL_MS = 60 * 1000;
const _publicCache = new Map(); // path -> { at, promise }

function publicGet(path, { list = false } = {}) {
  if (!HAS_BACKEND) return Promise.resolve(list ? [] : null);
  const hit = _publicCache.get(path);
  if (hit && Date.now() - hit.at < PUBLIC_TTL_MS) return hit.promise;
  const promise = fetchJson(path, { method: "GET", skipAuth: true }).catch((err) => {
    _publicCache.delete(path); // never remember a failure
    if (list && err?.status === 404) return [];
    throw err;
  });
  _publicCache.set(path, { at: Date.now(), promise });
  return promise;
}

/** Forget remembered public data (after an admin or review change). */
export function clearPublicCache() {
  _publicCache.clear();
}
// Clear before and after a change, so nothing reads the old list meanwhile.
function changes(promise) {
  return promise.finally(clearPublicCache);
}

// ==========================================
// 5. PUBLIC API
// ==========================================

// Cities
export async function getCities(opts = {}) {
  return publicGet("/cities", { list: true });
}

// Safaris
export async function getAllSafaris(opts = {}) {
  if (!HAS_BACKEND) return SAFARIS;
  return publicGet("/safaris", { list: true });
}

export async function getSafaris(opts = {}) {
  if (!HAS_BACKEND) return SAFARIS;
  return publicGet("/safaris", { list: true });
}

export async function getSafarisByCity(slug, opts = {}) {
  if (!slug) return getSafaris(opts);
  return publicGet(`/safaris?city=${encodeURIComponent(slug)}`, { list: true });
}

export async function getSafariById(id, opts = {}) {
  if (!HAS_BACKEND) return findSafari(id);
  return publicGet(`/safaris/${encodeURIComponent(id)}`);
}
// ==========================================
// 5.x PRICE CALCULATOR
// ==========================================

export async function calculatePrice(payload, opts = {}) {
  if (!HAS_BACKEND) return calculateLocally(payload);
  try {
    return await fetchJson("/price-calculator/calculate", {
      method: "POST",
      body: JSON.stringify(payload),
      ...opts,
    });
  } catch (err) {
    if (isServerDown(err)) return calculateLocally(payload);
    throw err;
  }
}

// CREATE BOOKING REQUEST (PRICE CALCULATOR → ADMIN)
export async function createBookingRequest(payload, opts = {}) {
  return fetchJson("/booking-requests", {
    method: "POST",
    body: JSON.stringify(payload),
    signal: sendTimeout(),
    ...opts,
  });
}

// Hotels
// Hotels (FINAL – keep this)
export async function getHotels(opts = {}) {
  return publicGet("/hotels", { list: true });
}

export async function getHotelById(id, opts = {}) {
  return publicGet(`/hotels/${encodeURIComponent(id)}`);
}

// Bookings
export async function listBookings(opts = {}) {
  return getList("/bookings", opts);
}

export async function createBooking(data, opts = {}) {
  return fetchJson("/bookings", {
    method: "POST",
    body: JSON.stringify(data),
    signal: sendTimeout(),
    ...opts,
  });
}

export async function deleteBooking(id) {
  return fetchJson(`/bookings/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export async function getHotelsByCity(slug, opts = {}) {
  if (!slug) return getHotels(opts); // ✅ SAME AS SAFARIS
  return publicGet(`/hotels?city=${encodeURIComponent(slug)}`, { list: true });
}
// UPDATE HOTEL DISCOUNT
export async function updateHotelDiscount(id, discount_percent) {
  const token = getAuthToken();

  const res = await fetch(`${API_BASE}/hotels/${id}/discount`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ discount_percent }),
  });

  if (!res.ok) {
    throw new Error("Failed to update hotel discount");
  }

  return res.json();
}

// UPDATE SAFARI DISCOUNT
export async function updateSafariDiscount(id, discount_percent) {
  const token = getAuthToken();

  const res = await fetch(`${API_BASE}/safaris/${id}/discount`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ discount_percent }),
  });

  if (!res.ok) {
    throw new Error("Failed to update safari discount");
  }

  return res.json();
}

// ==========================================
// 6. AUTH
// ==========================================

export async function login(email, password) {
  return fetchJson("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuth: true,
  });
}

export async function signup(data) {
  return fetchJson("/auth/signup", {
    method: "POST",
    body: JSON.stringify(data),
    skipAuth: true,
  });
}


// ==========================================
// 7. ADMIN
// ==========================================

// ADMIN – BOOKING REQUESTS (PRICE CALCULATOR)
export async function adminGetBookingRequests(opts = {}) {
  return getList("/admin/booking-requests", opts);
}

export async function adminGetBookingRequestById(id, opts = {}) {
  return fetchJson(`/admin/booking-requests/${encodeURIComponent(id)}`, {
    method: "GET",
    ...opts,
  });
}

export async function adminDeleteBookingRequest(id) {
  return fetchJson(`/admin/booking-requests/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function adminUpdateBookingRequestStatus(id, status) {
  return fetchJson(`/admin/booking-requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function adminCreateHotel(payload) {
  clearPublicCache();
  return changes(fetchJson("/admin/hotels", {
    method: "POST",
    body: JSON.stringify(payload),
  }));
}

export async function adminCreateSafari(payload) {
  clearPublicCache();
  return changes(fetchJson("/admin/safaris", {
    method: "POST",
    body: JSON.stringify(payload),
  }));
}

// Edit an existing safari / hotel (only the fields sent change; the web
// address stays the same).
export async function adminUpdateSafari(id, payload) {
  clearPublicCache();
  return changes(fetchJson(`/admin/safaris/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  }));
}

export async function adminUpdateHotel(id, payload) {
  clearPublicCache();
  return changes(fetchJson(`/admin/hotels/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  }));
}

// extras: { pickup_time } when confirming, { reason } when rejecting / cancelling.
export async function updateBookingStatus(id, status, extras = {}) {
  const body = { status };
  if (typeof extras === "string") extras = { pickup_time: extras };
  if (extras.pickup_time) body.pickup_time = extras.pickup_time;
  if (extras.reason) body.reason = extras.reason;
  return fetchJson(`/bookings/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function setBookingPickup(id, pickupTime) {
  return fetchJson(`/bookings/${encodeURIComponent(id)}/pickup`, {
    method: "PATCH",
    body: JSON.stringify({ pickup_time: pickupTime }),
  });
}

export async function deleteHotel(id) {
  clearPublicCache();
  return changes(fetchJson(`/admin/hotels/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

export async function deleteSafari(id) {
  clearPublicCache();
  return changes(fetchJson(`/admin/safaris/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

// Recent sightings (public list; admins add / remove)
export async function getSightings() {
  return publicGet("/sightings", { list: true });
}

export async function adminCreateSighting(payload) {
  clearPublicCache();
  return changes(fetchJson("/admin/sightings", {
    method: "POST",
    body: JSON.stringify(payload),
  }));
}

export async function adminDeleteSighting(id) {
  clearPublicCache();
  return changes(fetchJson(`/admin/sightings/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

// Photo & video gallery (admins add / edit / remove). Visitors get one screen
// at a time, never the whole list: { items, total, counts: [photos, videos],
// categories: [["birds", 4], …] }. null without a backend.
export async function getGalleryPage({ kind, category, limit, offset = 0 }) {
  const q = new URLSearchParams({ limit: String(limit) });
  if (kind) q.set("kind", kind);
  if (category) q.set("category", category);
  if (offset) q.set("offset", String(offset));
  const page = await publicGet(`/gallery?${q}`);
  if (page && !Array.isArray(page.items)) throw new Error("Unexpected gallery answer");
  return page;
}

// One photo or video: { item, prev, next, related }. Fails with status 404 when it is gone.
export async function getGalleryItem(id) {
  return publicGet(`/gallery/item/${encodeURIComponent(id)}`);
}

export async function adminGetGallery() {
  return fetchJson("/admin/gallery", { method: "GET" });
}

// kind: "photo" | "video". fields: { title, caption, category, taken_on, featured }.
// onProgress(0..1) while the file uploads. Returns { abort, promise }.
export function adminUploadGallery(kind, file, fields = {}, onProgress) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== "") form.append(k, String(v));
    form.append("file", file); // last, so the fields arrive first
    xhr.open("POST", `${API_BASE}/admin/gallery/${kind === "video" ? "video" : "photo"}`);
    const token = getAuthToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      let json = {};
      try { json = JSON.parse(xhr.responseText || "{}"); } catch { /* not JSON */ }
      clearPublicCache();
      if (xhr.status >= 200 && xhr.status < 300) resolve(json);
      else reject(new Error(json.error || (xhr.status === 413 ? "File is too large" : `Upload failed (${xhr.status || "network"})`)));
    };
    xhr.onerror = () => reject(new Error("Network problem: the upload did not finish. Please try again."));
    xhr.onabort = () => reject(Object.assign(new Error("Cancelled"), { cancelled: true }));
    xhr.send(form);
  });
  return { abort: () => xhr.abort(), promise };
}

export async function adminAddGalleryYoutube(payload) {
  clearPublicCache();
  return changes(fetchJson("/admin/gallery/youtube", { method: "POST", body: JSON.stringify(payload) }));
}

export async function adminUpdateGallery(id, patch) {
  clearPublicCache();
  return changes(fetchJson(`/admin/gallery/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }));
}

export async function adminDeleteGallery(id) {
  clearPublicCache();
  return changes(fetchJson(`/admin/gallery/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

// ==========================================
// 8. REVIEWS
// ==========================================

// Approved reviews. With no arguments: the newest across the whole site.
export async function getReviews(type, itemId) {
  if (!type) return publicGet("/reviews", { list: true });
  return publicGet(`/reviews?type=${encodeURIComponent(type)}&itemId=${encodeURIComponent(itemId)}`, { list: true });
}

// A new review waits for admin approval before it is shown.
export async function createReview(data) {
  return fetchJson("/reviews", { method: "POST", body: JSON.stringify(data) });
}

// Photo for a review (no login needed). Returns "/uploads/rv-....webp".
export async function uploadReviewPhoto(file) {
  const formData = new FormData();
  formData.append("photo", file);
  const res = await fetch(`${API_BASE}/reviews/photo`, { method: "POST", body: formData });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json.url;
}

// Details behind a personal link from the review request email.
export async function getReviewInvite(token) {
  return fetchJson(`/reviews/invite?t=${encodeURIComponent(token)}`, { method: "GET" });
}

// Admin: email a past guest asking for a review.
export async function adminSendReviewRequest(bookingId) {
  return fetchJson(`/admin/bookings/${encodeURIComponent(bookingId)}/review-request`, { method: "POST" });
}

// Admin > Indexing: is each page in Google?
export async function adminIndexStatus() {
  return fetchJson("/admin/index-status", { method: "GET" });
}
export async function adminIndexCheck() {
  return fetchJson("/admin/index-status/check", { method: "POST" });
}

// Admin > Email
export async function adminEmailContacts() {
  return fetchJson("/admin/email/contacts", { method: "GET" });
}
export async function adminEmailLog() {
  return fetchJson("/admin/email/log", { method: "GET" });
}
// data: { kind: "review" | "custom", recipients, subject, heading, message, buttonLabel, buttonUrl, test }
export async function adminSendEmail(data) {
  return fetchJson("/admin/email/send", { method: "POST", body: JSON.stringify(data) });
}

export async function adminGetReviews() {
  return fetchJson("/admin/reviews", { method: "GET" });
}

export async function adminUpdateReview(id, patch) {
  clearPublicCache();
  return changes(fetchJson(`/admin/reviews/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }));
}

export async function adminDeleteReview(id) {
  clearPublicCache();
  return changes(fetchJson(`/admin/reviews/${encodeURIComponent(id)}`, { method: "DELETE" }));
}

// ==========================================
// 9. IMAGE UPLOAD
// ==========================================

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("photo", file);

  const token = getAuthToken();
  // FIXED: Removed the .replace('/api', '') to use the standard API_BASE
  const res = await fetch(`${API_BASE}/upload`, { 
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error || "Upload failed");
  }

  const data = await res.json();
  // This will return something like "/uploads/opt-123.webp"
  return data.url; 
}
// Admin > Bills and Admin > Driver slips (stored details; the PDFs are made in
// the browser, see lib/billPdf.js)
export const adminListBills = () => fetchJson("/admin/bills");
export const adminGetBill = (id) => fetchJson(`/admin/bills/${encodeURIComponent(id)}`);
export const adminSaveBill = (bill) =>
  fetchJson(bill.id ? `/admin/bills/${encodeURIComponent(bill.id)}` : "/admin/bills", {
    method: bill.id ? "PUT" : "POST",
    body: JSON.stringify(bill),
  });
export const adminDeleteBill = (id) => fetchJson(`/admin/bills/${encodeURIComponent(id)}`, { method: "DELETE" });

export const adminListSlips = () => fetchJson("/admin/driver-slips");
export const adminGetSlip = (id) => fetchJson(`/admin/driver-slips/${encodeURIComponent(id)}`);
export const adminSaveSlip = (slip) =>
  fetchJson(slip.id ? `/admin/driver-slips/${encodeURIComponent(slip.id)}` : "/admin/driver-slips", {
    method: slip.id ? "PUT" : "POST",
    body: JSON.stringify(slip),
  });
export const adminDeleteSlip = (id) => fetchJson(`/admin/driver-slips/${encodeURIComponent(id)}`, { method: "DELETE" });

// Admin home (dashboard): today's safaris and what is waiting.
export const adminOverview = () => fetchJson("/admin/overview");

// Admin > Google Search (Search Console). refresh: skip the server's cache.
const q = (refresh) => (refresh ? "refresh=1" : "");
export const adminSearchStatus = (refresh) => fetchJson(`/admin/search/status?${q(refresh)}`);
export const adminSearchSummary = () => fetchJson("/admin/search/summary");
export const adminSearchPerformance = (days = 28, refresh) => fetchJson(`/admin/search/performance?days=${days}&${q(refresh)}`);
export const adminSearchSitemaps = (refresh) => fetchJson(`/admin/search/sitemaps?${q(refresh)}`);

// Admin > Telegram alerts
export const adminTelegramStatus = () => fetchJson("/admin/telegram");
export const adminTelegramTest = (bot) => fetchJson("/admin/telegram/test", { method: "POST", body: JSON.stringify({ bot }) });

// Contact page: a copy of the message for the owner's Telegram. WhatsApp opens
// at the same moment, so nothing waits for this; keepalive lets it finish even
// if the phone switches to the WhatsApp app.
// Resolves to true when we have it.
export async function sendContactMessage(data) {
  if (!HAS_BACKEND) return false;
  try {
    await fetchJson("/contact", { method: "POST", body: JSON.stringify(data), skipAuth: true, keepalive: true });
    return true;
  } catch {
    return false;
  }
}

// Site themes: public (every page: which theme each page group has today)
// and Admin > Site themes.
export const getSiteThemes = () => fetchJson("/site/themes", { skipAuth: true });
export const adminListThemes = () => fetchJson("/admin/themes");
export const adminSaveTheme = (t) =>
  fetchJson(t.id ? `/admin/themes/${encodeURIComponent(t.id)}` : "/admin/themes", {
    method: t.id ? "PUT" : "POST",
    body: JSON.stringify(t),
  });
export const adminPinTheme = (id, pinned) =>
  fetchJson(`/admin/themes/${encodeURIComponent(id)}/pin`, { method: "POST", body: JSON.stringify({ pinned }) });
export const adminDeleteTheme = (id) => fetchJson(`/admin/themes/${encodeURIComponent(id)}`, { method: "DELETE" });
export const adminSetThemeActive = (id, active) =>
  fetchJson(`/admin/themes/${encodeURIComponent(id)}/active`, { method: "POST", body: JSON.stringify({ active }) });
