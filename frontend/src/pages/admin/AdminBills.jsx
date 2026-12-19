// Admin > Bills: every bill made for a guest. Search, filter by month and by
// payment, download or send each one as a PDF, or export the list as CSV.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Download, FileSpreadsheet, FileText, Loader2, MessageCircle, Pencil, Plus, Search, Send, Trash2, Truck,
} from "lucide-react";
import AdminNav from "./AdminNav";
import { adminDeleteBill, adminListBills } from "../../lib/api";
import { SLOTS, billTotals, inr, fmtDateShort, fmtTime, guestsText, digits, toCsv, downloadBlob, PAY_MODES } from "../../lib/billing";
import { downloadPdf, sharePdf, whatsappLink, billMessage, loadPdfAssets } from "../../lib/billPdf";
import { IconAction, Notice, PageShell, Segmented, Stat, StatusPill, inputCls } from "./billing/ui";

const STATUS_FILTERS = { all: "All", due: "Due", partly: "Part paid", paid: "Paid" };
const monthLabel = (ym) =>
  new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

export default function AdminBills() {
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("all");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    loadPdfAssets().catch(() => {});
    adminListBills()
      .then((rows) => setBills((rows || []).map((b) => ({ ...b, t: billTotals(b) }))))
      .catch((e) => setError(e?.message || "Could not load bills"))
      .finally(() => setLoading(false));
  }, []);

  const months = useMemo(() => [...new Set(bills.map((b) => b.bill_date.slice(0, 7)))].sort().reverse(), [bills]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const needleDigits = digits(q);
    return bills.filter((b) => {
      if (month !== "all" && !b.bill_date.startsWith(month)) return false;
      if (status !== "all" && b.t.status !== status) return false;
      if (!needle) return true;
      return (
        [b.bill_no, b.guest_name, b.hotel, b.guest_email].some((v) => String(v || "").toLowerCase().includes(needle)) ||
        (needleDigits.length >= 3 && digits(b.guest_phone).includes(needleDigits))
      );
    });
  }, [bills, q, month, status]);

  const sum = useMemo(
    () => shown.reduce((s, b) => ({ total: s.total + b.t.total, paid: s.paid + b.t.paid, balance: s.balance + b.t.balance }), { total: 0, paid: 0, balance: 0 }),
    [shown]
  );

  async function remove(b) {
    if (!window.confirm(`Delete bill ${b.bill_no} for ${b.guest_name}? This cannot be undone.`)) return;
    try {
      await adminDeleteBill(b.id);
      setBills((list) => list.filter((x) => x.id !== b.id));
      setNotice(`Bill ${b.bill_no} deleted.`);
    } catch (e) {
      setError(e?.message || "Could not delete the bill");
    }
  }

  async function send(b) {
    try {
      const r = await sharePdf("bill", b);
      if (r === "downloaded") setNotice(`${b.bill_no} downloaded. Attach the PDF in WhatsApp or email.`);
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  const download = (b) => downloadPdf("bill", b).catch((e) => setError(e?.message || "Could not make the PDF"));

  function exportCsv() {
    const rows = [
      ["Bill no", "Bill date", "Guest", "Phone", "Email", "Adults", "Children", "Hotel", "Safari date", "Safari", "Pickup", "Items", "Subtotal", "Discount", "Total", "Paid", "Balance", "Paid by", "Status"],
      ...shown.map((b) => [
        b.bill_no, b.bill_date, b.guest_name, b.guest_phone, b.guest_email, b.guests, b.children, b.hotel, b.safari_date || "",
        SLOTS[b.safari_slot] || "", fmtTime(b.pickup_time), b.items.map((it) => `${it.description} x${it.qty} @${it.rate}`).join("; "),
        b.t.subtotal, b.t.discount, b.t.total, b.t.paid, b.t.balance, PAY_MODES[b.payment_mode] || "", b.t.status,
      ]),
    ];
    const name = `jawai-unfiltered-bills-${month === "all" ? "all" : month}.csv`;
    downloadBlob(new Blob(["\ufeff" + toCsv(rows)], { type: "text/csv;charset=utf-8" }), name);
  }

  return (
    <PageShell>
      <AdminNav />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bills</h1>
          <p className="text-sm text-gray-500">Make a bill, download it as a PDF and send it to your guest.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/driver-slips" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            <Truck className="h-4 w-4" /> Driver slips
          </Link>
          <Link to="/admin/bills/new" className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-700">
            <Plus className="h-4 w-4" /> New bill
          </Link>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        {error && <Notice tone="red" onClose={() => setError("")}>{error}</Notice>}
        {notice && <Notice onClose={() => setNotice("")}>{notice}</Notice>}
      </div>

      {/* Totals for what is shown */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bills" value={shown.length} sub={month === "all" ? "All months" : monthLabel(month)} />
        <Stat label="Billed" value={inr(sum.total)} />
        <Stat label="Received" value={inr(sum.paid)} tone="green" />
        <Stat label="Balance due" value={inr(sum.balance)} tone={sum.balance ? "red" : "gray"} />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, bill no, hotel…" aria-label="Search bills" />
        </div>
        <select className={`${inputCls} lg:w-48`} value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
          <option value="all">All months</option>
          {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
        </select>
        <Segmented value={status} onChange={setStatus} options={STATUS_FILTERS} />
        <button type="button" onClick={exportCsv} disabled={!shown.length} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40" title="Download this list for Excel / Google Sheets">
          <FileSpreadsheet className="h-4 w-4" /> CSV
        </button>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 p-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading bills…</p>
      ) : bills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 font-semibold text-gray-800">No bills yet</p>
          <p className="mt-1 text-sm text-gray-500">Make your first bill: guest, safari, pickup and price. It takes a minute.</p>
          <Link to="/admin/bills/new" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">
            <Plus className="h-4 w-4" /> New bill
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">No bills match these filters.</p>
      ) : (
        <ul className="space-y-2.5">
          {shown.map((b) => {
            const phoneOk = digits(b.guest_phone).length >= 10;
            return (
              <li
                key={b.id}
                onClick={() => navigate(`/admin/bills/${b.id}`)}
                className="cursor-pointer rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition hover:border-gray-300 hover:shadow sm:p-4"
              >
                <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                  {/* Who + when */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-gray-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">{b.bill_no}</span>
                      <StatusPill status={b.t.status} />
                      <span className="text-xs text-gray-400">{fmtDateShort(b.bill_date)}</span>
                    </div>
                    <p className="mt-1 truncate text-base font-bold text-gray-900">{b.guest_name}</p>
                    <p className="text-sm text-gray-600">
                      {b.safari_date ? `${fmtDateShort(b.safari_date)} · ${SLOTS[b.safari_slot] || ""}` : "No safari date"}
                      {b.pickup_time ? ` · pickup ${fmtTime(b.pickup_time)}` : ""}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {guestsText(b.guests, b.children)}
                      {b.hotel ? ` · ${b.hotel}` : ""}
                      {b.guest_phone ? ` · ${b.guest_phone}` : ""}
                    </p>
                  </div>
                  {/* Money */}
                  <div className="text-right">
                    <p className="text-lg font-bold tabular-nums text-gray-900">{inr(b.t.total)}</p>
                    {b.t.balance > 0 ? (
                      <p className="text-xs font-semibold text-rose-700">Balance {inr(b.t.balance)}</p>
                    ) : (
                      <p className="text-xs font-semibold text-emerald-700">Fully paid</p>
                    )}
                  </div>
                </div>
                {/* Actions */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3" onClick={(e) => e.stopPropagation()}>
                  <IconAction icon={Download} label="PDF" tone="orange" onClick={() => download(b)} showLabel />
                  <IconAction icon={Send} label="Send" onClick={() => send(b)} showLabel />
                  {phoneOk && <IconAction icon={MessageCircle} label="WhatsApp" tone="green" href={whatsappLink(b.guest_phone, billMessage(b))} />}
                  <Link to={`/admin/driver-slips/new?bill=${b.id}`} title="Make a driver slip from this bill" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    <Truck className="h-4 w-4" /> <span className="sr-only sm:not-sr-only">Driver slip</span>
                  </Link>
                  <Link to={`/admin/bills/${b.id}`} title="Edit" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    <Pencil className="h-4 w-4" /> <span className="sr-only sm:not-sr-only">Edit</span>
                  </Link>
                  <span className="ml-auto">
                    <IconAction icon={Trash2} label="Delete" tone="red" onClick={() => remove(b)} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
