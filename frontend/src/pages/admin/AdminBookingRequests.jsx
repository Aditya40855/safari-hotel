import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminGetBookingRequests,
  adminUpdateBookingRequestStatus,
  adminDeleteBookingRequest,
} from "../../lib/api";
import AdminNav from "./AdminNav";

// Trip plans sent from the price calculator.
// Field names come from mapBookingRequest() in backend/src/server.js.

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "converted", label: "Converted" },
  { value: "closed", label: "Closed" },
];
const FILTERS = [...STATUSES, { value: "all", label: "All" }];

const SOURCE_LABELS = {
  price_calculator: "Finish button",
  price_calculator_budget_help: "Budget help form",
};

const DOT = { new: "bg-blue-500", contacted: "bg-amber-400", converted: "bg-green-500", closed: "bg-gray-300" };
const STATUS_TEXT = { new: "text-blue-700", contacted: "text-amber-700", converted: "text-green-700", closed: "text-gray-400" };

const rupees = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? `₹${n.toLocaleString("en-IN")}` : "—";
};
const guestsText = (r) => {
  const adults = Number(r.adults) || 0;
  const children = Number(r.children) || 0;
  if (!adults && !children) return "";
  return [adults && `${adults} adult${adults === 1 ? "" : "s"}`, children && `${children} child${children === 1 ? "" : "ren"}`].filter(Boolean).join(" + ");
};
const when = (v) => {
  const t = new Date(v);
  if (!v || isNaN(t)) return "—";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return m < 1 ? "just now" : `${m} min ago`;
  if (m < 24 * 60) return `${Math.round(m / 60)} h ago`;
  return t.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
const dateTime = (v) =>
  v ? new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
const phone10 = (v) => String(v || "").replace(/\D/g, "").slice(-10);

export default function AdminBookingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [filter, setFilter] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminGetBookingRequests();
      const list = Array.isArray(data) ? data : [];
      setRequests(list);
      setFilter((f) => f || (list.some((r) => r.status === "new") ? "new" : "all"));
    } catch (err) {
      setError(
        err?.status === 401 || err?.status === 403
          ? "You need to be logged in as an admin to see trip plans."
          : `Could not load trip plans: ${err?.message || "unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: requests.length };
    for (const s of STATUSES) c[s.value] = requests.filter((r) => (r.status || "new") === s.value).length;
    return c;
  }, [requests]);

  const shown = useMemo(
    () => requests.filter((r) => filter === "all" || !filter || (r.status || "new") === filter),
    [requests, filter]
  );

  function flash(text) {
    setNotice(text);
    setTimeout(() => setNotice(""), 4000);
  }

  const updateStatus = async (id, status) => {
    const previous = requests.find((r) => r.id === id)?.status;
    setSavingId(id);
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      await adminUpdateBookingRequestStatus(id, status);
    } catch (err) {
      // Roll back so the screen never shows a status that was not saved.
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: previous } : r)));
      alert(`Status not saved: ${err?.message || "unknown error"}`);
    } finally {
      setSavingId(null);
    }
  };

  async function removeMany(ids) {
    if (!ids.length) return;
    const one = ids.length === 1 ? requests.find((r) => r.id === ids[0]) : null;
    const what = one ? `trip plan #${one.id} (${one.guest_name || "no name"})` : `${ids.length} trip plans`;
    if (!window.confirm(`Delete ${what} permanently?\n\nUse this for test or junk entries. Real ones you can mark "Closed" instead.`)) return;
    setDeleting(true);
    const gone = [];
    let failed = 0;
    for (const id of ids) {
      try {
        await adminDeleteBookingRequest(id);
        gone.push(id);
      } catch {
        failed += 1;
      }
    }
    setRequests((prev) => prev.filter((r) => !gone.includes(r.id)));
    setPicked(new Set());
    setOpenId(null);
    if (gone.length && !failed) setSelecting(false);
    setDeleting(false);
    flash(failed ? `Deleted ${gone.length}, ${failed} failed – try again` : `Deleted ${gone.length} trip plan${gone.length === 1 ? "" : "s"}`);
  }

  function togglePick(id) {
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  const allShownPicked = shown.length > 0 && shown.every((r) => picked.has(r.id));

  return (
    <div className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pt-6">
      <AdminNav />

      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
            Trip plans {counts.new > 0 && <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 align-middle text-xs font-bold text-blue-800">{counts.new} new</span>}
          </h1>
          <p className="text-xs text-gray-500">Sent from the price calculator, newest first.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setSelecting((s) => !s); setPicked(new Set()); }}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${selecting ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
          >
            {selecting ? "Done" : "Select"}
          </button>
          <button type="button" onClick={load} disabled={loading} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700" aria-label="Refresh">↻</button>
        </div>
      </div>

      <div className="ju-noscroll -mx-3 mb-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => { setFilter(f.value); setOpenId(null); }}
            className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium ${filter === f.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
          >
            {f.label} <span className={filter === f.value ? "text-gray-300" : "text-gray-400"}>{counts[f.value] ?? 0}</span>
          </button>
        ))}
      </div>

      {notice && <div role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{notice}</div>}
      {error && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {selecting && shown.length > 0 && (
        <label className="mb-2 flex items-center gap-2 px-1 text-sm text-gray-600">
          <input
            type="checkbox"
            className="h-4 w-4 accent-orange-600"
            checked={allShownPicked}
            onChange={() => setPicked(allShownPicked ? new Set() : new Set(shown.map((r) => r.id)))}
          />
          Select all {shown.length} shown
        </label>
      )}

      {loading && requests.length === 0 ? (
        <div className="p-10 text-center text-gray-500">Loading trip plans…</div>
      ) : !error && shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {requests.length ? "Nothing in this list." : "No trip plans yet. Plans sent from the price calculator appear here."}
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {shown.map((r) => {
            const status = r.status || "new";
            const open = openId === r.id && !selecting;
            const phone = phone10(r.guest_phone);
            const plan = [r.stay_name, r.safari_name].filter(Boolean).join(" + ") || "No stay or safari chosen";
            return (
              <li key={r.id} className={`${savingId === r.id || deleting ? "opacity-60" : ""} ${open ? "bg-orange-50/40" : ""}`}>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  {selecting && (
                    <input type="checkbox" checked={picked.has(r.id)} onChange={() => togglePick(r.id)} className="h-4 w-4 shrink-0 accent-orange-600" aria-label={`Select trip plan #${r.id}`} />
                  )}
                  <button
                    type="button"
                    onClick={() => (selecting ? togglePick(r.id) : setOpenId(open ? null : r.id))}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    aria-expanded={open}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[status] || DOT.new}`} title={status} />
                    <span className="w-14 shrink-0 text-xs font-semibold text-gray-500">{when(r.created_at)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-gray-900">{r.guest_name || "No name"}</span>
                      <span className="block truncate text-xs text-gray-500">{plan}{guestsText(r) ? ` · ${guestsText(r)}` : ""} · #{r.id}</span>
                    </span>
                    <span className="hidden w-32 shrink-0 truncate text-xs text-gray-500 lg:block">{r.guest_phone}</span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-bold text-gray-900">{rupees(r.estimated_total)}</span>
                      <span className={`block text-[11px] font-semibold ${STATUS_TEXT[status] || ""}`}>{STATUSES.find((s) => s.value === status)?.label || status}</span>
                    </span>
                  </button>
                  {!selecting && <span className={`shrink-0 text-gray-400 transition ${open ? "rotate-180" : ""}`} aria-hidden>▾</span>}
                </div>

                {open && (
                  <div className="space-y-2.5 px-3 pb-3 pl-8 text-sm">
                    <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                      {phone && <a href={`tel:+91${phone}`} className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-gray-800">📞 {r.guest_phone}</a>}
                      {phone && (
                        <a
                          href={`https://wa.me/91${phone}?text=${encodeURIComponent(`Hello ${r.guest_name || ""}, this is Jawai Unfiltered about the trip plan you sent us.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-md border border-green-300 bg-green-50 px-2.5 py-1.5 text-green-800"
                        >
                          WhatsApp
                        </a>
                      )}
                      {r.guest_email && <a href={`mailto:${r.guest_email}`} className="max-w-full truncate rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-gray-700">✉ {r.guest_email}</a>}
                    </div>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-gray-700">
                      <dt className="text-gray-400">Stay</dt><dd>{r.stay_name || "—"}</dd>
                      <dt className="text-gray-400">Safari</dt><dd>{r.safari_name || "—"}</dd>
                      <dt className="text-gray-400">Guests</dt><dd>{guestsText(r) || "—"}</dd>
                      <dt className="text-gray-400">Extras</dt><dd>{Array.isArray(r.extras) && r.extras.length ? r.extras.join(", ") : "None"}</dd>
                      <dt className="text-gray-400">Budget</dt><dd>{rupees(r.budget_amount)}</dd>
                      <dt className="text-gray-400">Estimate</dt><dd className="font-semibold">{rupees(r.estimated_total)}</dd>
                      <dt className="text-gray-400">Received</dt><dd>{dateTime(r.created_at)} · {SOURCE_LABELS[r.source] || r.source || "—"}</dd>
                    </dl>
                    {r.calculator_snapshot?.result?.priceNarrative && <p className="text-xs text-gray-500">{r.calculator_snapshot.result.priceNarrative}</p>}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {STATUSES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          disabled={savingId === r.id}
                          onClick={() => updateStatus(r.id, s.value)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${status === s.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700"}`}
                        >
                          {s.label}
                        </button>
                      ))}
                      <button type="button" disabled={deleting} onClick={() => removeMany([r.id])} className="ml-auto rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">🗑 Delete</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <span className="text-sm text-gray-600">{picked.size} selected</span>
            <button
              type="button"
              disabled={!picked.size || deleting}
              onClick={() => removeMany([...picked])}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              {deleting ? "Deleting…" : `Delete ${picked.size || ""}`.trim()}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
