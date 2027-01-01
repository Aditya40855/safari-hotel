// Guest reviews: rating summary, review cards and a "write a review" form.
//   <GuestReviews />                              all reviews (home page)
//   <GuestReviews type="safari" itemId={2} ... /> one safari / stay
// Reviews are pre-built into the page HTML (scripts/prerender.mjs), so Google
// reads them without JavaScript. New reviews wait for admin approval.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Camera, Star, X, MessageSquareQuote, ExternalLink } from "lucide-react";
import { getReviews, createReview, uploadReviewPhoto, getSafaris, getHotels, getReviewInvite, HAS_BACKEND } from "../lib/api";
import { resolveImageSrc } from "./SafeImage";
import { GOOGLE_REVIEW_URL } from "../lib/contact";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthLabel = (ym) => {
  const [y, m] = String(ym || "").split("-").map(Number);
  return y && m ? `${MONTHS[m - 1]} ${y}` : "";
};

// Reviews baked into this page at build time, if they are for this list.
export function bakedReviews(key) {
  const data = globalThis.__JU_DATA__;
  return data && data.reviewsKey === key && Array.isArray(data.reviews) ? data.reviews : null;
}

export function Stars({ value, size = 16, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden="true"
          className={n <= Math.round(value) ? "fill-saffron-500 text-saffron-500" : "fill-stone-200 text-stone-200"} />
      ))}
    </span>
  );
}

export function reviewSummary(reviews) {
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / count : 0;
  const bars = [5, 4, 3, 2, 1].map((n) => [n, reviews.filter((r) => Number(r.rating) === n).length]);
  return { count, avg: Math.round(avg * 10) / 10, bars };
}

function ReviewCard({ r, showItem }) {
  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-stone-200/70">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-stone-900">{r.name}</p>
          {r.verified && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700" title="Booked a safari with us">
              <BadgeCheck size={14} aria-hidden="true" /> Verified guest
            </p>
          )}
        </div>
        <Stars value={r.rating} size={15} />
      </header>
      <p className="mt-1 text-xs text-stone-500">
        {r.visit_month ? `Visited ${monthLabel(r.visit_month)}` : "Guest review"}
        {showItem && r.item_name && r.item_slug && (
          <> · <Link to={`/${r.item_type === "hotel" ? "hotels" : "safaris"}/${r.item_slug}`} className="underline hover:text-saffron-700">{r.item_name}</Link></>
        )}
      </p>
      <p className="mt-3 whitespace-pre-line text-stone-700">{r.comment}</p>
      {r.images?.length > 0 && (
        <div className="mt-3 flex gap-2">
          {r.images.map((src) => (
            <a key={src} href={resolveImageSrc(src)} target="_blank" rel="noopener noreferrer" className="block">
              <img src={resolveImageSrc(src)} alt={`Photo from ${r.name}'s Jawai trip`} loading="lazy"
                className="h-20 w-20 rounded-lg object-cover ring-1 ring-stone-200" />
            </a>
          ))}
        </div>
      )}
      {r.reply && (
        <div className="mt-4 rounded-xl bg-sand-50 p-3 text-sm ring-1 ring-sand-200">
          <p className="font-semibold text-stone-900">Reply from Jawai Unfiltered</p>
          <p className="mt-1 whitespace-pre-line text-stone-600">{r.reply}</p>
        </div>
      )}
    </article>
  );
}

const inputCls = "mt-1 block w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-stone-900 outline-none focus:border-saffron-500 focus:ring-2 focus:ring-saffron-400/40";

// `invite`: the guest came from our "How was your safari?" email. Their
// details are filled in and the review counts as a verified guest's.
function ReviewForm({ type, itemId, invite, onDone }) {
  const [form, setForm] = useState(() => ({
    name: invite?.name || "", email: invite?.email || "",
    rating: invite?.stars || 0, comment: "", visit_month: invite?.visit_month || "",
    target: invite?.item_id ? `${invite.item_type}:${invite.item_id}` : type && itemId ? `${type}:${itemId}` : "general:0",
    consent: false, website: "",
  }));
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [options, setOptions] = useState([]);
  const [hover, setHover] = useState(0);

  useEffect(() => {
    Promise.all([getSafaris().catch(() => []), getHotels().catch(() => [])]).then(([s, h]) => {
      setOptions([
        ...(s || []).map((x) => [`safari:${x.id}`, x.name]),
        ...(h || []).map((x) => [`hotel:${x.id}`, `Stay: ${x.name}`]),
      ]);
    });
  }, []);

  // the last 24 months, newest first
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 24 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return [v, monthLabel(v)];
    });
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function addPhotos(e) {
    const files = Array.from(e.target.files || []).slice(0, 3 - images.length);
    e.target.value = "";
    if (!files.length) return;
    setUploading(true);
    setError("");
    try {
      for (const file of files) {
        if (file.size > 20 * 1024 * 1024) throw new Error("Each photo must be under 20 MB");
        const url = await uploadReviewPhoto(file);
        setImages((list) => [...list, url].slice(0, 3));
      }
    } catch (err) {
      setError(err.message || "Photo upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.rating) return setError("Please choose a star rating.");
    if (form.comment.trim().length < 20) return setError("Please write at least a sentence about your experience.");
    if (!form.consent) return setError("Please confirm this review is about your own experience.");
    const [item_type, item_id] = form.target.split(":");
    setSending(true);
    try {
      const res = await createReview({
        name: form.name, email: form.email, rating: form.rating, comment: form.comment,
        visit_month: form.visit_month, item_type, item_id: Number(item_id), images,
        consent: form.consent, website: form.website, invite: invite?.token,
      });
      onDone({ verified: Boolean(res?.verified), comment: form.comment });
    } catch (err) {
      setError(err.message || "Could not send your review. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200/70 sm:p-6" noValidate>
      {invite && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <BadgeCheck size={18} className="mt-0.5 shrink-0" />
          <span>
            Hi {String(invite.name || "").split(" ")[0] || "there"}, thank you for joining us
            {invite.item_name ? ` for the ${invite.item_name}` : ""}. We have filled in your details
            {invite.verified ? ", and your review will carry the Verified guest badge." : "."}
          </span>
        </p>
      )}
      <div>
        <p className="text-sm font-semibold text-stone-900">Your rating *</p>
        <div className="mt-1 flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setForm((f) => ({ ...f, rating: n }))} onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={form.rating === n} className="p-0.5">
              <Star size={30} className={n <= (hover || form.rating) ? "fill-saffron-500 text-saffron-500" : "fill-stone-100 text-stone-300"} />
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-stone-800">
          What did you do with us?
          <select className={inputCls} value={form.target} onChange={set("target")}>
            <option value="general:0">My Jawai trip in general</option>
            {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-stone-800">
          When did you visit?
          <select className={inputCls} value={form.visit_month} onChange={set("visit_month")}>
            <option value="">Choose a month</option>
            {months.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium text-stone-800">
        Your review *
        <textarea className={inputCls} rows={5} maxLength={2000} value={form.comment} onChange={set("comment")} required
          placeholder="What did you see? How were the guide, the jeep and the stay? What should other travellers know?" />
      </label>
      <div>
        <p className="text-sm font-medium text-stone-800">Photos from your trip (optional, up to 3)</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {images.map((src) => (
            <span key={src} className="relative">
              <img src={resolveImageSrc(src)} alt="" className="h-20 w-20 rounded-lg object-cover ring-1 ring-stone-200" />
              <button type="button" onClick={() => setImages((l) => l.filter((x) => x !== src))} aria-label="Remove photo"
                className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-stone-900 text-white"><X size={14} /></button>
            </span>
          ))}
          {images.length < 3 && (
            <label className={`grid h-20 w-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-stone-300 text-stone-500 hover:border-saffron-500 ${uploading ? "opacity-60" : ""}`}>
              <span className="flex flex-col items-center text-xs"><Camera size={20} />{uploading ? "Uploading…" : "Add photo"}</span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={addPhotos} disabled={uploading} />
            </label>
          )}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-stone-800">
          Your name *
          <input className={inputCls} value={form.name} onChange={set("name")} maxLength={80} autoComplete="name" required />
          <span className="mt-1 block text-xs text-stone-500">Shown as first name and initial, e.g. "Priya S."</span>
        </label>
        <label className="block text-sm font-medium text-stone-800">
          Email *
          <input type="email" className={inputCls} value={form.email} onChange={set("email")} maxLength={254} autoComplete="email" required />
          <span className="mt-1 block text-xs text-stone-500">Never shown. Use the email you booked with to get the "Verified guest" badge.</span>
        </label>
      </div>
      {/* hidden from people; bots fill it in */}
      <label className="hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} /></label>
      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-saffron-600" checked={form.consent} onChange={set("consent")} />
        <span>This review is about my own experience, and I have not been paid or offered anything for it.</span>
      </label>
      {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
      <button type="submit" disabled={sending || uploading}
        className="rounded-xl bg-saffron-600 px-6 py-3 ju-btn text-white hover:bg-saffron-700 disabled:opacity-60">
        {sending ? "Sending…" : "Send my review"}
      </button>
    </form>
  );
}

function ThankYou({ result }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-stone-200/70">
      <p className="font-display text-2xl font-semibold text-stone-900">Thank you for your review!</p>
      <p className="mt-2 text-stone-600">
        Our team reads every review before it appears, usually within a day.
        {result.verified && " We found your booking, so it will carry the Verified guest badge."}
      </p>
      {GOOGLE_REVIEW_URL && (
        <div className="mt-5">
          <p className="text-sm text-stone-600">It helps other travellers a lot if you also share it on Google:</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => navigator.clipboard?.writeText(result.comment).then(() => setCopied(true)).catch(() => {})}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-base ju-btn text-stone-800">
              {copied ? "Copied ✓" : "Copy my review"}
            </button>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-base ju-btn text-white">
              Post it on Google <ExternalLink size={15} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GuestReviews({
  type, itemId, title = "What our guests say", headingId = "reviews",
  limit = 6, showItem = !type, className = "",
}) {
  const key = type ? `${type}:${itemId}` : "all";
  const [reviews, setReviews] = useState(() => bakedReviews(key) || []);
  const [showAll, setShowAll] = useState(false);
  const [writing, setWriting] = useState(false);
  const [done, setDone] = useState(null);
  const [invite, setInvite] = useState(null);
  const [goToForm, setGoToForm] = useState(false);

  // Personal link from the review request email: /?review=<token>&stars=5
  useEffect(() => {
    if (type || typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    const token = q.get("review");
    if (!token) return;
    const stars = Number(q.get("stars"));
    (HAS_BACKEND ? getReviewInvite(token) : Promise.resolve(null))
      .then((data) => {
        if (!data) return; // no backend: the Google review button is there instead
        setInvite({ ...data, token, stars: stars >= 1 && stars <= 5 ? stars : 0 });
        setWriting(true);
      })
      .catch(() => setWriting(true)) // old or broken link: still let them write one
      .finally(() => {
        // keep the token out of shared or bookmarked links
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
        setGoToForm(true);
      });
  }, [type]);

  // Runs once the form is on the page, however slow the phone is.
  useEffect(() => {
    if (!goToForm) return undefined;
    const t = setTimeout(() => document.getElementById(headingId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    return () => clearTimeout(t);
  }, [goToForm, headingId]);

  useEffect(() => {
    let alive = true;
    getReviews(type, itemId)
      .then((rows) => alive && Array.isArray(rows) && setReviews(rows))
      .catch(() => {}); // keep the pre-built list
    return () => { alive = false; };
  }, [type, itemId]);

  const { count, avg, bars } = reviewSummary(reviews);
  // Nothing until the first review is approved, except for a guest who came
  // from their review email (they write that first one here).
  if (HAS_BACKEND && !count && !writing && !done) return null;
  const shown = showAll ? reviews : reviews.slice(0, limit);

  return (
    <section id={headingId} aria-labelledby={`${headingId}-title`} className={`scroll-mt-24 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id={`${headingId}-title`} className="font-display text-3xl font-semibold tracking-tight text-stone-900 md:text-4xl">{title}</h2>
          {count > 0 ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-stone-600">
              <Stars value={avg} size={18} />
              <span><strong className="text-stone-900">{avg.toFixed(1)}</strong> out of 5 · {count} review{count === 1 ? "" : "s"}</span>
            </p>
          ) : (
            <p className="mt-2 text-stone-600">
              Been to Jawai with us? Tell other travellers how it went.
            </p>
          )}
        </div>
        {!HAS_BACKEND && GOOGLE_REVIEW_URL && (
          <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-saffron-600 px-5 py-3 ju-btn text-white hover:bg-saffron-700">
            <MessageSquareQuote size={18} /> <span>Review us on <em>Google</em></span>
          </a>
        )}
        {HAS_BACKEND && !writing && !done && (
          <button type="button" onClick={() => setWriting(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-saffron-600 px-5 py-3 ju-btn text-white hover:bg-saffron-700">
            <MessageSquareQuote size={18} /> <span>Write a <em>review</em></span>
          </button>
        )}
      </div>

      {count > 0 && (
        <div className="mt-5 max-w-sm space-y-1">
          {bars.map(([n, c]) => (
            <div key={n} className="flex items-center gap-2 text-sm text-stone-600">
              <span className="w-12">{n} star</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
                <span className="block h-full rounded-full bg-saffron-500" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
              </span>
              <span className="w-6 text-right">{c}</span>
            </div>
          ))}
        </div>
      )}

      {(writing || done) && (
        <div className="mt-6">
          {done ? <ThankYou result={done} /> : <ReviewForm key={invite ? "invite" : "plain"} type={type} itemId={itemId} invite={invite} onDone={(r) => { setDone(r); setWriting(false); }} />}
        </div>
      )}

      {count > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => <ReviewCard key={r.id} r={r} showItem={showItem} />)}
        </div>
      )}
      {count > limit && !showAll && (
        <button type="button" onClick={() => setShowAll(true)} className="mt-5 font-semibold text-saffron-700 underline">
          Show all {count} reviews
        </button>
      )}

      {HAS_BACKEND && <p className="mt-6 max-w-3xl text-xs text-stone-500">
        How reviews work: every review is written by a guest on this page. We check each one for spam before it
        appears and publish good and bad reviews alike. We never edit what guests write. "Verified guest" means the
        reviewer booked a safari with us. Read more in our <Link to="/legal#privacy" className="underline">privacy policy</Link>.
      </p>}
      {HAS_BACKEND && GOOGLE_REVIEW_URL && (
        <p className="mt-2 text-sm">
          <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-saffron-700 underline">
            Read and write reviews on Google
          </a>
        </p>
      )}
    </section>
  );
}
