// Admin > Bills > New bill / edit bill. The form on the left, a live preview
// of the PDF on the right (large screens). Saving gives the bill its number
// (JU-2026-0001); then it can be downloaded or sent to the guest.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Download, Eye, Loader2, MessageCircle, Plus, Save, Send, Trash2, Truck,
} from "lucide-react";
import AdminNav from "./AdminNav";
import { adminGetBill, adminListBills, adminSaveBill, getAllSafaris, getHotels, listBookings } from "../../lib/api";
import {
  SLOTS, PAY_MODES, billTotals, inr, todayYmd, toTimeInput, fmtDateShort, digits,
} from "../../lib/billing";
import { buildBillPdf, downloadPdf, sharePdf, whatsappLink, billMessage, loadPdfAssets } from "../../lib/billPdf";
import { Field, Section, Segmented, StatusPill, PdfPreview, Notice, PageShell, inputCls, openPdfInTab } from "./billing/ui";

const PICKUP_TIMES = {
  morning: ["05:30", "05:45", "06:00", "06:15", "06:30"],
  evening: ["14:30", "15:00", "15:30", "16:00"],
  "full-day": ["05:30", "06:00", "06:30"],
  other: [],
};
const GENERIC_ITEMS = [
  { description: "Jeep safari (per jeep)", rate: "" },
  { description: "Pickup & drop", rate: "" },
  { description: "Stay (per night)", rate: "" },
  { description: "Meals", rate: "" },
  { description: "Naturalist guide", rate: "" },
];

const blankItem = () => ({ description: "", qty: 1, rate: "" });
const emptyBill = () => ({
  bill_date: todayYmd(),
  guest_name: "",
  guest_phone: "",
  guest_email: "",
  guests: 2,
  children: 0,
  hotel: "",
  safari_date: "",
  safari_slot: "morning",
  pickup_time: "",
  items: [blankItem()],
  discount: "",
  advance_paid: "",
  payment_mode: "",
  notes: "",
  booking_id: null,
});

// What is sent to the server and drawn in the PDF: numbers as numbers, empty item rows dropped.
function toPayload(f) {
  return {
    ...f,
    guests: Number(f.guests) || 1,
    children: Number(f.children) || 0,
    discount: Number(f.discount) || 0,
    advance_paid: Number(f.advance_paid) || 0,
    items: f.items
      .filter((it) => String(it.description).trim())
      .map((it) => ({ description: String(it.description).trim(), qty: Number(it.qty) || 1, rate: Number(it.rate) || 0 })),
  };
}
const fromServer = (b) => ({
  ...emptyBill(),
  ...b,
  guest_phone: b.guest_phone || "",
  guest_email: b.guest_email || "",
  hotel: b.hotel || "",
  safari_date: b.safari_date || "",
  pickup_time: b.pickup_time || "",
  notes: b.notes || "",
  discount: b.discount || "",
  advance_paid: b.advance_paid || "",
  items: b.items?.length ? b.items.map((it) => ({ ...it })) : [blankItem()],
});
const keyOf = (f) => JSON.stringify(toPayload(f));

export default function AdminBillEditor() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isNew = !id;

  const [form, setForm] = useState(emptyBill);
  const [savedKey, setSavedKey] = useState(() => (isNew ? keyOf(emptyBill()) : ""));
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [hotels, setHotels] = useState([]);
  const [presets, setPresets] = useState(GENERIC_ITEMS);

  // Load the bill, or prefill a new one from a website booking (?booking=12).
  useEffect(() => {
    loadPdfAssets().catch(() => {});
    if (id) {
      adminGetBill(id)
        .then((b) => {
          const f = fromServer(b);
          setForm(f);
          setSavedKey(keyOf(f));
        })
        .catch((e) => setError(e?.status === 404 ? "This bill no longer exists." : e?.message || "Could not load the bill"))
        .finally(() => setLoading(false));
      return;
    }
    const bookingId = search.get("booking");
    if (bookingId) {
      listBookings()
        .then((rows) => {
          const b = (rows || []).find((x) => String(x.id) === String(bookingId));
          if (!b) return;
          const isSafari = b.booking_type === "safari";
          const nights = b.end_date ? Math.round((new Date(b.end_date) - new Date(b.start_date)) / 86400000) : 0;
          setForm((f) => ({
            ...f,
            guest_name: b.name || "",
            guest_phone: b.contact || "",
            guest_email: b.email || "",
            guests: b.guests || 1,
            hotel: isSafari ? "" : b.item_name || "",
            safari_date: isSafari ? String(b.start_date).slice(0, 10) : "",
            safari_slot: /even/i.test(b.time_slot || "") ? "evening" : "morning",
            pickup_time: toTimeInput(b.pickup_time),
            items: [{
              description: isSafari ? b.item_name || "Safari" : `${b.item_name || "Stay"}${nights ? ` (${nights} night${nights > 1 ? "s" : ""})` : ""}`,
              qty: 1,
              rate: b.amount || "",
            }],
            booking_id: b.id,
          }));
          setNotice(`Filled in from website booking #${b.id}. Check the details, then save.`);
        })
        .catch(() => {});
    }
  }, [id, search]);

  // Suggestions: hotel names and items with prices.
  useEffect(() => {
    Promise.allSettled([getHotels(), adminListBills(), getAllSafaris()]).then(([h, b, s]) => {
      const names = new Set();
      (h.value || []).forEach((x) => x?.name && names.add(x.name));
      (b.value || []).forEach((x) => x?.hotel && names.add(x.hotel));
      setHotels([...names].sort());
      const safaris = (s.value || [])
        .filter((x) => x?.name)
        .map((x) => ({
          description: x.name,
          rate: Math.round((Number(x.price) || 0) * (1 - (Number(x.discount_percent) || 0) / 100)) || "",
        }));
      setPresets([...safaris, ...GENERIC_ITEMS]);
    });
  }, []);

  const payload = useMemo(() => toPayload(form), [form]);
  const totals = billTotals(payload);
  const dirty = keyOf(form) !== savedKey;
  const saved = !isNew && !dirty;

  // Warn before leaving with unsaved changes (closing the tab / reloading).
  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e?.target ? e.target.value : e }));
  const setItem = (i, field) => (e) =>
    setForm((f) => ({ ...f, items: f.items.map((it, j) => (j === i ? { ...it, [field]: e.target.value } : it)) }));
  const removeItem = (i) => setForm((f) => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, j) => j !== i) : [blankItem()] }));
  const addItem = (preset) =>
    setForm((f) => {
      const items = f.items.filter((it) => String(it.description).trim() || it.rate);
      return { ...f, items: [...items, preset ? { description: preset.description, qty: 1, rate: preset.rate } : blankItem()] };
    });

  function validate() {
    if (form.guest_name.trim().length < 2) return "Please write the guest's name.";
    if (!payload.items.length) return "Please add at least one item (what the guest is paying for).";
    if (form.guest_phone && digits(form.guest_phone).length < 10) return "The phone number looks too short.";
    return "";
  }

  // Saves and returns the saved bill (with its number), or null.
  async function save({ quiet = false } = {}) {
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return null;
    }
    setError("");
    setSaving(true);
    try {
      const b = await adminSaveBill({ ...payload, id: isNew ? undefined : Number(id) });
      const f = fromServer(b);
      setForm(f);
      setSavedKey(keyOf(f));
      if (isNew) {
        navigate(`/admin/bills/${b.id}`, { replace: true, state: { notice: `Bill ${b.bill_no} saved.` } });
      } else if (!quiet) {
        setNotice(`Bill ${b.bill_no} saved.`);
      }
      return b;
    } catch (e) {
      setError(e?.message || "Could not save the bill");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function saveAndDownload() {
    const b = dirty || isNew ? await save({ quiet: true }) : { ...payload, bill_no: form.bill_no, id: form.id };
    if (!b) return;
    try {
      await downloadPdf("bill", b);
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  async function send() {
    try {
      const r = await sharePdf("bill", { ...payload, bill_no: form.bill_no });
      if (r === "downloaded") setNotice("Your browser can't share files directly, so the PDF was downloaded. Attach it in WhatsApp or email.");
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  const build = useCallback((data) => buildBillPdf(data), []);
  const previewData = { ...payload, bill_no: form.bill_no };
  const phoneOk = digits(form.guest_phone).length >= 10;

  if (loading) {
    return (
      <PageShell>
        <AdminNav />
        <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading bill…</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <AdminNav />

      {/* Title row */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/admin/bills" className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-gray-800">
            <ArrowLeft className="h-4 w-4" /> All bills
          </Link>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-gray-900">
            {isNew ? "New bill" : `Bill ${form.bill_no}`}
            {!isNew && <StatusPill status={totals.status} />}
            {dirty && !isNew && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Unsaved changes</span>}
          </h1>
          <p className="text-sm text-gray-500">
            {isNew ? "Fill in the details. The bill gets its number when you save it." : `Bill date ${fmtDateShort(form.bill_date)}`}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {error && <Notice tone="red" onClose={() => setError("")}>{error}</Notice>}
        {notice && <Notice onClose={() => setNotice("")}>{notice}</Notice>}
      </div>

      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* ---------------- Form ---------------- */}
        <div className="space-y-5">
          <Section step={1} title="Guest" subtitle="Who the bill is for">
            <Field label="Guest name" required>
              <input className={inputCls} value={form.guest_name} onChange={set("guest_name")} maxLength={120} placeholder="e.g. Riya Sharma" autoFocus={isNew} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone / WhatsApp" hint="Used for the WhatsApp button">
                <input className={inputCls} type="tel" inputMode="tel" value={form.guest_phone} onChange={set("guest_phone")} maxLength={30} placeholder="98765 43210" />
              </Field>
              <Field label="Email (optional)">
                <input className={inputCls} type="email" value={form.guest_email} onChange={set("guest_email")} maxLength={160} placeholder="guest@email.com" />
              </Field>
            </div>
          </Section>

          <Section step={2} title="Safari & pickup" subtitle="Printed on the bill so the guest knows when and where">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Safari date">
                <input className={inputCls} type="date" value={form.safari_date} onChange={set("safari_date")} />
              </Field>
              <Field label="Pickup time">
                <input className={inputCls} type="time" value={toTimeInput(form.pickup_time) || form.pickup_time} onChange={set("pickup_time")} />
              </Field>
            </div>
            <div>
              <span className="mb-1 block text-[13px] font-semibold text-gray-700">Safari</span>
              <Segmented value={form.safari_slot} onChange={set("safari_slot")} options={SLOTS} />
              {PICKUP_TIMES[form.safari_slot]?.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500">Quick pickup:</span>
                  {PICKUP_TIMES[form.safari_slot].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, pickup_time: t }))}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        toTimeInput(form.pickup_time) === t ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600 hover:border-gray-400"
                      }`}
                    >
                      {Number(t.slice(0, 2)) % 12 || 12}:{t.slice(3)} {Number(t.slice(0, 2)) < 12 ? "AM" : "PM"}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Field label="Hotel / pickup point" hint="Where the guest is staying">
              <input className={inputCls} list="bill-hotels" value={form.hotel} onChange={set("hotel")} maxLength={160} placeholder="e.g. Castle Bera" />
              <datalist id="bill-hotels">{hotels.map((h) => <option key={h} value={h} />)}</datalist>
            </Field>
            <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
              <Field label="Adults">
                <input className={inputCls} type="number" min={1} max={500} value={form.guests} onChange={set("guests")} />
              </Field>
              <Field label="Children">
                <input className={inputCls} type="number" min={0} max={500} value={form.children} onChange={set("children")} />
              </Field>
            </div>
          </Section>

          <Section step={3} title="What the guest pays for" subtitle="One line per item. Amount = qty × rate.">
            <div className="hidden grid-cols-[minmax(0,1fr)_70px_110px_100px_36px] gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500 sm:grid">
              <span>Description</span><span>Qty</span><span>Rate (₹)</span><span className="text-right">Amount</span><span />
            </div>
            <ul className="space-y-2">
              {form.items.map((it, i) => (
                <li key={i} className="grid grid-cols-[64px_minmax(0,1fr)_auto_36px] items-center gap-2 rounded-lg bg-gray-50 p-2 sm:grid-cols-[minmax(0,1fr)_70px_110px_100px_36px] sm:bg-transparent sm:p-0">
                  <input
                    className={`${inputCls} col-span-4 sm:col-span-1`}
                    value={it.description}
                    onChange={setItem(i, "description")}
                    maxLength={200}
                    placeholder="e.g. Leopard safari, Gypsy (4 seats)"
                    aria-label="Description"
                  />
                  <input className={inputCls} type="number" min={1} value={it.qty} onChange={setItem(i, "qty")} placeholder="Qty" aria-label="Quantity" />
                  <input className={inputCls} type="number" min={0} inputMode="numeric" value={it.rate} onChange={setItem(i, "rate")} placeholder="Rate ₹" aria-label="Rate in rupees" />
                  <span className="min-w-[4.5rem] text-right text-sm font-bold tabular-nums text-gray-900">
                    {inr((Number(it.qty) || 0) * (Number(it.rate) || 0))}
                  </span>
                  <button type="button" onClick={() => removeItem(i)} className="grid h-9 w-9 place-items-center rounded-lg text-gray-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove line">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-dashed border-gray-200 pt-3">
              <button type="button" onClick={() => addItem()} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                <Plus className="h-4 w-4" /> Add line
              </button>
              <span className="ml-1 text-xs text-gray-500">or quick add:</span>
              {presets.map((p) => (
                <button key={p.description} type="button" onClick={() => addItem(p)} className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:border-orange-300 hover:text-orange-700">
                  {p.description}{p.rate ? ` · ${inr(p.rate)}` : ""}
                </button>
              ))}
            </div>
          </Section>

          <Section step={4} title="Payment" subtitle="Discount, advance received and how it was paid">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discount (₹)">
                <input className={inputCls} type="number" min={0} inputMode="numeric" value={form.discount} onChange={set("discount")} placeholder="0" />
              </Field>
              <Field label="Paid so far (₹)" hint={totals.total ? `Total is ${inr(totals.total)}` : undefined}>
                <div className="flex gap-2">
                  <input className={inputCls} type="number" min={0} inputMode="numeric" value={form.advance_paid} onChange={set("advance_paid")} placeholder="0" />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, advance_paid: totals.total || "" }))} className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                    Full
                  </button>
                </div>
              </Field>
              <Field label="Paid by">
                <select className={inputCls} value={form.payment_mode} onChange={set("payment_mode")}>
                  {Object.entries(PAY_MODES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="Bill date">
                <input className={inputCls} type="date" value={form.bill_date} onChange={set("bill_date")} />
              </Field>
            </div>
          </Section>

          <Section step={5} title="Note for the guest" subtitle="Optional. Printed on the bill (e.g. what's included, payment details).">
            <textarea className={inputCls} rows={3} value={form.notes} onChange={set("notes")} maxLength={2000} placeholder="e.g. Includes jeep, driver and naturalist. Balance payable in cash or UPI before the safari." />
          </Section>
        </div>

        {/* ---------------- Summary, actions, preview ---------------- */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <dl className="space-y-1.5 text-sm">
              <Row label="Subtotal" value={inr(totals.subtotal)} />
              {totals.discount > 0 && <Row label="Discount" value={`− ${inr(totals.discount)}`} tone="text-emerald-700" />}
              <Row label="Total" value={inr(totals.total)} strong />
              {totals.paid > 0 && <Row label="Paid" value={inr(totals.paid)} tone="text-emerald-700" />}
            </dl>
            <div className={`mt-3 flex items-center justify-between rounded-xl px-3 py-2.5 ${totals.balance ? "bg-orange-600 text-white" : totals.total ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-500"}`}>
              <span className="text-sm font-semibold">{totals.balance ? "Balance due" : totals.total ? "Paid in full" : "Nothing to pay yet"}</span>
              <span className="text-lg font-bold tabular-nums">{inr(totals.balance || totals.total)}</span>
            </div>

            <div className="mt-4 grid gap-2">
              <button type="button" onClick={() => save()} disabled={saving || (!dirty && !isNew)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-40">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isNew ? "Save bill" : dirty ? "Save changes" : "Saved"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={saveAndDownload} disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50">
                  <Download className="h-4 w-4" /> {dirty || isNew ? "Save & PDF" : "Download PDF"}
                </button>
                <button type="button" onClick={send} disabled={!saved} title={saved ? "Send the PDF (WhatsApp, email…)" : "Save the bill first"} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm font-bold text-orange-800 hover:bg-orange-100 disabled:opacity-40">
                  <Send className="h-4 w-4" /> Send PDF
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={saved && phoneOk ? whatsappLink(form.guest_phone, billMessage({ ...payload, bill_no: form.bill_no })) : undefined}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={!saved || !phoneOk}
                  title={!phoneOk ? "Add the guest's phone number" : !saved ? "Save the bill first" : "Open WhatsApp with a message to the guest"}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 ${saved && phoneOk ? "" : "pointer-events-none opacity-40"}`}
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
                <Link
                  to={saved ? `/admin/driver-slips/new?bill=${form.id}` : "#"}
                  aria-disabled={!saved}
                  title={saved ? "Make a driver slip from this bill" : "Save the bill first"}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 ${saved ? "" : "pointer-events-none opacity-40"}`}
                >
                  <Truck className="h-4 w-4" /> Driver slip
                </Link>
              </div>
              <button type="button" onClick={() => openPdfInTab(build, previewData).catch((e) => setError(e.message))} className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 lg:hidden">
                <Eye className="h-4 w-4" /> Preview PDF
              </button>
              <p className="text-center text-xs text-gray-500">On a phone, “Send PDF” opens WhatsApp, Gmail and other apps. On a computer, download the PDF and attach it in WhatsApp.</p>
            </div>
          </div>

          <div className="hidden lg:block">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Live preview (phone size)</p>
            <PdfPreview build={build} data={previewData} aspect="h-[760px]" />
          </div>
        </aside>
      </div>

      {/* Phones: the main actions stay at the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{totals.balance ? "Balance due" : "Total"}</p>
            <p className="text-lg font-bold tabular-nums text-gray-900">{inr(totals.balance || totals.total)}</p>
          </div>
          {saved ? (
            <button type="button" onClick={send} className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm font-bold text-orange-800">
              <Send className="h-4 w-4" /> Send
            </button>
          ) : (
            <button type="button" onClick={() => save()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-3 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
            </button>
          )}
          <button type="button" onClick={saveAndDownload} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            <Download className="h-4 w-4" /> PDF
          </button>
        </div>
      </div>
    </PageShell>
  );
}

function Row({ label, value, strong, tone = "text-gray-900" }) {
  return (
    <div className={`flex items-center justify-between ${strong ? "border-t border-gray-100 pt-1.5 text-base font-bold" : ""}`}>
      <dt className={strong ? "text-gray-900" : "text-gray-500"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-gray-900" : `font-semibold ${tone}`}`}>{value}</dd>
    </div>
  );
}
