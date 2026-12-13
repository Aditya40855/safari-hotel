// Admin: approve, reply to or remove guest reviews. New reviews arrive as
// "pending" (with a Telegram alert) and appear on the site once approved.
// Rule of thumb: approve every genuine review, good or bad; reject only spam,
// abuse, personal data or reviews that are not about a real visit.
import React, { useCallback, useEffect, useState } from "react";
import AdminNav from "./AdminNav";
import { adminGetReviews, adminUpdateReview, adminDeleteReview } from "../../lib/api";
import { resolveImageSrc } from "../../components/SafeImage";
import { Stars } from "../../components/GuestReviews";

const TABS = [["pending", "Waiting"], ["approved", "Live"], ["rejected", "Rejected"]];
const BADGE = { pending: "bg-amber-100 text-amber-800", approved: "bg-green-100 text-green-800", rejected: "bg-gray-200 text-gray-700" };

function ReviewRow({ r, onChange, onDelete }) {
  const [reply, setReply] = useState(r.reply || "");
  const [busy, setBusy] = useState(false);
  const act = async (patch) => {
    setBusy(true);
    try { await onChange(r.id, patch); } finally { setBusy(false); }
  };
  return (
    <li className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{r.full_name}</span>
          {r.verified && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800">Verified guest</span>}
          <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${BADGE[r.status] || ""}`}>{r.status}</span>
        </div>
        <Stars value={r.rating} size={15} />
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {r.email} · {String(r.created_at).slice(0, 10)}
        {r.visit_month ? ` · visited ${r.visit_month}` : ""} · {r.item_name || "Jawai trip in general"}
      </p>
      <p className="mt-2 whitespace-pre-line text-gray-800">{r.comment}</p>
      {r.images?.length > 0 && (
        <div className="mt-2 flex gap-2">
          {r.images.map((src) => (
            <a key={src} href={resolveImageSrc(src)} target="_blank" rel="noopener noreferrer">
              <img src={resolveImageSrc(src)} alt="" className="h-20 w-20 rounded object-cover" />
            </a>
          ))}
        </div>
      )}
      <label className="mt-3 block text-sm font-medium">
        Your public reply (optional)
        <textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1500}
          className="mt-1 block w-full rounded border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          placeholder="Thank them, or answer a concern politely." />
      </label>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {r.status !== "approved" && (
          <button type="button" disabled={busy} onClick={() => act({ status: "approved", reply })}
            className="rounded bg-green-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Approve{reply.trim() ? " + reply" : ""}</button>
        )}
        {r.status === "approved" && (
          <button type="button" disabled={busy || reply === (r.reply || "")} onClick={() => act({ reply })}
            className="rounded bg-orange-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Save reply</button>
        )}
        {r.status !== "rejected" && (
          <button type="button" disabled={busy} onClick={() => act({ status: "rejected" })}
            className="rounded border px-3 py-1.5 font-semibold disabled:opacity-50">{r.status === "approved" ? "Hide" : "Reject"}</button>
        )}
        <button type="button" disabled={busy} onClick={() => onDelete(r)}
          className="ml-auto rounded border border-red-200 px-3 py-1.5 font-semibold text-red-600 disabled:opacity-50">Delete</button>
      </div>
    </li>
  );
}

export default function AdminReviews() {
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    adminGetReviews()
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch((e) => setError(e.message || "Could not load reviews"))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const change = async (id, patch) => {
    setError("");
    try {
      await adminUpdateReview(id, patch);
      load();
    } catch (e) {
      setError(e.message || "Could not save");
    }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete the review from ${r.full_name}? This cannot be undone.`)) return;
    try {
      await adminDeleteReview(r.id);
      setRows((list) => list.filter((x) => x.id !== r.id));
    } catch (e) {
      setError(e.message || "Could not delete");
    }
  };

  const list = rows.filter((r) => r.status === tab);
  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6">
      <AdminNav />
      <h1 className="text-2xl font-bold">Guest reviews</h1>
      <p className="mt-1 text-sm text-gray-600">
        Approve every genuine review, good or bad. Reject only spam, abuse, or reviews that are not about a real visit.
        Approved reviews appear on the site within about 5 minutes.
      </p>
      <div className="mt-4 flex gap-1 border-b">
        {TABS.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setTab(v)}
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${tab === v ? "border-orange-600 text-gray-900" : "border-transparent text-gray-500"}`}>
            {l} ({rows.filter((r) => r.status === v).length})
          </button>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-gray-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="mt-4 rounded border border-dashed p-4 text-center text-sm text-gray-500">Nothing here.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((r) => <ReviewRow key={r.id} r={r} onChange={change} onDelete={remove} />)}
        </ul>
      )}
    </div>
  );
}
