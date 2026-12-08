import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  adminGetBookingRequests,
  adminUpdateBookingRequestStatus
} from "../../lib/api";

// Enquiries submitted from the "Plan my Safari" price calculator.
// Field names come from mapBookingRequest() in backend/src/server.js.

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "converted", label: "Converted" },
  { value: "closed", label: "Closed" }
];

const SOURCE_LABELS = {
  price_calculator: "Finish button",
  price_calculator_budget_help: "Budget help form"
};

const STATUS_STYLES = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-yellow-100 text-yellow-800",
  converted: "bg-green-100 text-green-800",
  closed: "bg-gray-200 text-gray-700"
};

const text = (v) => (typeof v === "string" && v.trim() ? v : "—");
const rupees = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? `₹${n.toLocaleString("en-IN")}` : "—";
};
const percent = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? `${n}%` : "—";
};
const guestsText = (r) => {
  const adults = Number(r.adults) || 0;
  const children = Number(r.children) || 0;
  if (!adults && !children) return "—";
  return `${adults} adult${adults === 1 ? "" : "s"}, ${children} child${children === 1 ? "" : "ren"}`;
};
const extrasText = (r) =>
  Array.isArray(r.extras) && r.extras.length ? r.extras.join(", ") : "None";
const dateTime = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
      })
    : "—";

export default function AdminBookingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminGetBookingRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.status === 401 || err?.status === 403
          ? "You need to be logged in as an admin to see booking requests."
          : `Could not load booking requests: ${err?.message || "unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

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

  const counts = STATUSES.map((s) => ({
    ...s,
    count: requests.filter((r) => r.status === s.value).length
  }));

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Safari Requests (Price Calculator)</h1>
          <p className="text-sm text-gray-500 mt-1">
            Every “Plan my Safari” submission, newest first.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/bookings" className="px-4 py-2 rounded border text-sm">
            ← Admin Dashboard
          </Link>
          <button
            onClick={load}
            disabled={loading}
            className="px-4 py-2 rounded bg-gray-800 text-white text-sm disabled:opacity-50"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      {!error && requests.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4 text-sm">
          <span className="px-3 py-1 rounded-full bg-gray-100">Total: {requests.length}</span>
          {counts.map((c) => (
            <span key={c.value} className={`px-3 py-1 rounded-full ${STATUS_STYLES[c.value]}`}>
              {c.label}: {c.count}
            </span>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded border border-red-200 bg-red-50 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border rounded-xl">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-3">Received</th>
              <th className="p-3">Guest</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Stay</th>
              <th className="p-3">Safari</th>
              <th className="p-3">Guests</th>
              <th className="p-3">Budget</th>
              <th className="p-3">Estimated</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && requests.length === 0 && (
              <tr><td colSpan="10" className="p-3 text-center text-gray-600">Loading booking requests…</td></tr>
            )}
            {!loading && !error && requests.length === 0 && (
              <tr>
                <td colSpan="10" className="p-3 text-center text-gray-600">
                  No booking requests yet. Requests from the Price Calculator will appear here.
                </td>
              </tr>
            )}
            {requests.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td className="p-3 whitespace-nowrap">{dateTime(r.created_at)}</td>
                <td className="p-3">
                  <div className="font-medium">{text(r.guest_name)}</div>
                  {r.guest_email && <div className="text-xs text-gray-500">{r.guest_email}</div>}
                </td>
                <td className="p-3 whitespace-nowrap">
                  {r.guest_phone ? <a className="text-blue-600" href={`tel:${r.guest_phone}`}>{r.guest_phone}</a> : "—"}
                </td>
                <td className="p-3">{text(r.stay_name)}</td>
                <td className="p-3">{text(r.safari_name)}</td>
                <td className="p-3 whitespace-nowrap">{guestsText(r)}</td>
                <td className="p-3 whitespace-nowrap">{rupees(r.budget_amount)}</td>
                <td className="p-3 whitespace-nowrap font-medium text-green-700">{rupees(r.estimated_total)}</td>
                <td className="p-3">
                  <select
                    value={r.status || "new"}
                    disabled={savingId === r.id}
                    onChange={(e) => updateStatus(r.id, e.target.value)}
                    className={`rounded px-2 py-1 border ${STATUS_STYLES[r.status] || ""}`}
                  >
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </td>
                <td className="p-3">
                  <button onClick={() => setSelected(r)} className="text-blue-600 underline">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          onClick={() => setSelected(null)}
        >
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} className="absolute top-3 right-3 text-gray-500" aria-label="Close">✕</button>
            <h2 className="text-xl font-semibold mb-4">Request #{selected.id}</h2>

            <div className="space-y-2 text-sm">
              <div><strong>Received:</strong> {dateTime(selected.created_at)}</div>
              <div><strong>Submitted via:</strong> {SOURCE_LABELS[selected.source] || text(selected.source)}</div>
              <hr />
              <div><strong>Name:</strong> {text(selected.guest_name)}</div>
              <div><strong>Phone:</strong> {text(selected.guest_phone)}</div>
              <div><strong>Email:</strong> {text(selected.guest_email)}</div>
              <hr />
              <div><strong>Stay:</strong> {text(selected.stay_name)}</div>
              <div><strong>Safari:</strong> {text(selected.safari_name)}</div>
              <div><strong>Guests:</strong> {guestsText(selected)}</div>
              <div><strong>Extras:</strong> {extrasText(selected)}</div>
              <hr />
              <div><strong>Budget (chosen by guest):</strong> {rupees(selected.budget_amount)}</div>
              <div><strong>Estimated total:</strong> {rupees(selected.estimated_total)}</div>
              <div><strong>Confidence score:</strong> {percent(selected.confidence_score)}</div>
              {selected.calculator_snapshot?.result?.priceNarrative && (
                <div className="text-gray-600">{selected.calculator_snapshot.result.priceNarrative}</div>
              )}
              <hr />
              <div>
                <strong>Status:</strong>{" "}
                <span className={`px-2 py-0.5 rounded ${STATUS_STYLES[selected.status] || ""}`}>
                  {STATUSES.find((s) => s.value === selected.status)?.label || text(selected.status)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
