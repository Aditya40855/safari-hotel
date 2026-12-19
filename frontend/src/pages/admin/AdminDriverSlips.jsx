// Admin > Driver slips: pickups grouped by day (today first), each one ready
// to download or send to the driver as a small PDF.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, FileText, Loader2, MapPin, MessageCircle, Pencil, Plus, Search, Send, Trash2, Truck, Users } from "lucide-react";
import AdminNav from "./AdminNav";
import { adminDeleteSlip, adminListSlips } from "../../lib/api";
import { SLOTS, fmtDate, fmtTime, todayYmd, digits, toTimeInput } from "../../lib/billing";
import { downloadPdf, sharePdf, whatsappLink, slipMessage, loadPdfAssets } from "../../lib/billPdf";
import { IconAction, Notice, PageShell, inputCls } from "./billing/ui";

const FILTERS = [
  { key: "today", label: "Today", test: (d) => d === todayYmd(0) },
  { key: "tomorrow", label: "Tomorrow", test: (d) => d === todayYmd(1) },
  { key: "upcoming", label: "Upcoming", test: (d) => d >= todayYmd(0) },
  { key: "past", label: "Past", test: (d) => d < todayYmd(0) },
  { key: "all", label: "All", test: () => true },
];
const dayName = (d) => (d === todayYmd(0) ? "Today" : d === todayYmd(1) ? "Tomorrow" : d === todayYmd(-1) ? "Yesterday" : "");

export default function AdminDriverSlips() {
  const navigate = useNavigate();
  const [slips, setSlips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("upcoming");
  const [q, setQ] = useState("");

  useEffect(() => {
    loadPdfAssets().catch(() => {});
    adminListSlips()
      .then((rows) => setSlips(rows || []))
      .catch((e) => setError(e?.message || "Could not load driver slips"))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, slips.filter((s) => f.test(s.trip_date)).length])), [slips]);

  // Grouped by date: upcoming days soonest first, past days latest first.
  const groups = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter);
    const needle = q.trim().toLowerCase();
    const list = slips.filter((s) => {
      if (!f.test(s.trip_date)) return false;
      if (!needle) return true;
      return [s.slip_no, s.customer_name, s.hotel, s.driver_name, s.vehicle_no, s.people_names, s.customer_phone]
        .some((v) => String(v || "").toLowerCase().includes(needle));
    });
    const byDay = new Map();
    for (const s of list) {
      if (!byDay.has(s.trip_date)) byDay.set(s.trip_date, []);
      byDay.get(s.trip_date).push(s);
    }
    const days = [...byDay.keys()].sort();
    if (filter === "past" || filter === "all") days.reverse();
    return days.map((d) => ({
      day: d,
      slips: byDay.get(d).sort((a, b) => (toTimeInput(a.pickup_time) || "99").localeCompare(toTimeInput(b.pickup_time) || "99")),
    }));
  }, [slips, filter, q]);

  async function remove(s) {
    if (!window.confirm(`Delete driver slip ${s.slip_no} (${s.customer_name})?`)) return;
    try {
      await adminDeleteSlip(s.id);
      setSlips((list) => list.filter((x) => x.id !== s.id));
      setNotice(`Driver slip ${s.slip_no} deleted.`);
    } catch (e) {
      setError(e?.message || "Could not delete");
    }
  }

  async function send(s) {
    try {
      const r = await sharePdf("slip", s);
      if (r === "downloaded") setNotice(`${s.slip_no} downloaded. Attach the PDF in WhatsApp.`);
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  return (
    <PageShell>
      <AdminNav />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Driver slips</h1>
          <p className="text-sm text-gray-500">One small PDF per pickup: send it to the driver on WhatsApp.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/bills" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            <FileText className="h-4 w-4" /> Bills
          </Link>
          <Link to="/admin/driver-slips/new" className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700">
            <Plus className="h-4 w-4" /> New driver slip
          </Link>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        {error && <Notice tone="red" onClose={() => setError("")}>{error}</Notice>}
        {notice && <Notice onClose={() => setNotice("")}>{notice}</Notice>}
      </div>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm md:flex-row md:items-center">
        <div className="ju-noscroll flex gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${filter === f.key ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {f.label}
              <span className={`ml-1.5 rounded-full px-1.5 text-xs ${filter === f.key ? "bg-white/20" : "bg-gray-100 text-gray-500"}`}>{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer, hotel, driver, vehicle…" aria-label="Search driver slips" />
        </div>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 p-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading driver slips…</p>
      ) : slips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <Truck className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 font-semibold text-gray-800">No driver slips yet</p>
          <p className="mt-1 text-sm text-gray-500">Make one from scratch, or from a bill with its “Driver slip” button.</p>
          <Link to="/admin/driver-slips/new" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">
            <Plus className="h-4 w-4" /> New driver slip
          </Link>
        </div>
      ) : groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          No pickups {filter === "all" ? "match your search" : `for “${FILTERS.find((f) => f.key === filter).label.toLowerCase()}”`}.
        </p>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const people = g.slips.reduce((n, s) => n + (Number(s.people) || 0), 0);
            return (
              <section key={g.day}>
                <h2 className="mb-2 flex flex-wrap items-baseline gap-2 px-1">
                  <span className="text-base font-bold text-gray-900">{fmtDate(g.day)}</span>
                  {dayName(g.day) && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">{dayName(g.day)}</span>}
                  <span className="text-xs text-gray-500">
                    {g.slips.length} pickup{g.slips.length > 1 ? "s" : ""} · {people} people
                  </span>
                </h2>
                <ul className="space-y-2.5">
                  {g.slips.map((s) => {
                    const names = String(s.people_names || "").split("\n").filter((x) => x.trim());
                    const driverOk = digits(s.driver_phone).length >= 10;
                    return (
                      <li key={s.id} onClick={() => navigate(`/admin/driver-slips/${s.id}`)} className="cursor-pointer rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition hover:border-gray-300 hover:shadow sm:p-4">
                        <div className="flex gap-3 sm:gap-4">
                          {/* Pickup time block */}
                          <div className="w-20 shrink-0 rounded-xl bg-gray-900 px-2 py-2 text-center text-white">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-300">Pickup</p>
                            <p className="text-base font-bold leading-tight">{fmtTime(s.pickup_time) || "—"}</p>
                            <p className="mt-0.5 text-[10px] text-gray-300">{(SLOTS[s.safari_slot] || "").replace(" safari", "")}</p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-bold text-gray-400">{s.slip_no}</span>
                            </div>
                            <p className="truncate text-base font-bold text-gray-900">{s.customer_name}</p>
                            <p className="flex items-center gap-1 truncate text-sm text-gray-600">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" /> {s.hotel || "Pickup point not set"}
                            </p>
                            <p className="flex items-center gap-1 truncate text-xs text-gray-500">
                              <Users className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                              {s.people} {s.people === 1 ? "person" : "people"}
                              {names.length ? ` · ${names.join(", ")}` : ""}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                              <Truck className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                              {[s.driver_name, s.vehicle_no].filter(Boolean).join(" · ") || <span className="text-amber-700">No driver set</span>}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3" onClick={(e) => e.stopPropagation()}>
                          <IconAction icon={Download} label="PDF" tone="orange" showLabel onClick={() => downloadPdf("slip", s).catch((e) => setError(e?.message || "Could not make the PDF"))} />
                          <IconAction icon={Send} label="Send" showLabel onClick={() => send(s)} />
                          {driverOk && <IconAction icon={MessageCircle} label="WhatsApp driver" tone="green" href={whatsappLink(s.driver_phone, slipMessage(s))} />}
                          <Link to={`/admin/driver-slips/${s.id}`} title="Edit" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                            <Pencil className="h-4 w-4" /> <span className="sr-only sm:not-sr-only">Edit</span>
                          </Link>
                          <span className="ml-auto">
                            <IconAction icon={Trash2} label="Delete" tone="red" onClick={() => remove(s)} />
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
