// Admin > Driver slips > New / edit. A small PDF for the driver: date, pickup
// time and place, customer, how many people and their names. Can be filled in
// from a bill (?bill=3) or a website booking (?booking=12).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Eye, Loader2, MessageCircle, Save, Send, Users } from "lucide-react";
import AdminNav from "./AdminNav";
import { adminGetBill, adminGetSlip, adminListSlips, adminListBills, adminSaveSlip, getHotels, listBookings } from "../../lib/api";
import { SLOTS, todayYmd, toTimeInput, fmtDate, digits } from "../../lib/billing";
import { buildSlipPdf, downloadPdf, sharePdf, whatsappLink, slipMessage, loadPdfAssets } from "../../lib/billPdf";
import { Field, Section, Segmented, PdfPreview, Notice, PageShell, inputCls, openPdfInTab } from "./billing/ui";

const PICKUP_TIMES = {
  morning: ["05:30", "05:45", "06:00", "06:15", "06:30"],
  evening: ["14:30", "15:00", "15:30", "16:00"],
  "full-day": ["05:30", "06:00", "06:30"],
  other: [],
};

const emptySlip = () => ({
  trip_date: todayYmd(1),
  customer_name: "",
  customer_phone: "",
  people: 2,
  people_names: "",
  hotel: "",
  pickup_time: "",
  safari_slot: "morning",
  driver_name: "",
  driver_phone: "",
  vehicle_no: "",
  notes: "",
  bill_id: null,
});
const toPayload = (f) => ({ ...f, people: Number(f.people) || 1 });
const fromServer = (s) => ({
  ...emptySlip(),
  ...s,
  customer_phone: s.customer_phone || "",
  people_names: s.people_names || "",
  hotel: s.hotel || "",
  pickup_time: s.pickup_time || "",
  driver_name: s.driver_name || "",
  driver_phone: s.driver_phone || "",
  vehicle_no: s.vehicle_no || "",
  notes: s.notes || "",
});
const keyOf = (f) => JSON.stringify(toPayload(f));
const ampm = (t) => `${Number(t.slice(0, 2)) % 12 || 12}:${t.slice(3)} ${Number(t.slice(0, 2)) < 12 ? "AM" : "PM"}`;

export default function AdminSlipEditor() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isNew = !id;

  const [form, setForm] = useState(emptySlip);
  const [savedKey, setSavedKey] = useState(() => (isNew ? keyOf(emptySlip()) : ""));
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [hotels, setHotels] = useState([]);
  const [drivers, setDrivers] = useState([]); // [{ name, phone, vehicle }] from earlier slips

  useEffect(() => {
    loadPdfAssets().catch(() => {});
    if (id) {
      adminGetSlip(id)
        .then((s) => {
          const f = fromServer(s);
          setForm(f);
          setSavedKey(keyOf(f));
        })
        .catch((e) => setError(e?.status === 404 ? "This driver slip no longer exists." : e?.message || "Could not load the driver slip"))
        .finally(() => setLoading(false));
      return;
    }
    const billId = search.get("bill");
    const bookingId = search.get("booking");
    if (billId) {
      adminGetBill(billId)
        .then((b) => {
          setForm((f) => ({
            ...f,
            customer_name: b.guest_name || "",
            customer_phone: b.guest_phone || "",
            people: (Number(b.guests) || 1) + (Number(b.children) || 0),
            hotel: b.hotel || "",
            pickup_time: toTimeInput(b.pickup_time) || b.pickup_time || "",
            trip_date: b.safari_date || f.trip_date,
            safari_slot: b.safari_slot || "morning",
            bill_id: b.id,
          }));
          setNotice(`Filled in from bill ${b.bill_no}. Add the guests' names and the driver, then save.`);
        })
        .catch(() => setError("Could not load that bill"));
    } else if (bookingId) {
      listBookings()
        .then((rows) => {
          const b = (rows || []).find((x) => String(x.id) === String(bookingId));
          if (!b) return;
          setForm((f) => ({
            ...f,
            customer_name: b.name || "",
            customer_phone: b.contact || "",
            people: b.guests || 1,
            hotel: b.booking_type === "hotel" ? b.item_name || "" : "",
            pickup_time: toTimeInput(b.pickup_time),
            trip_date: String(b.start_date).slice(0, 10),
            safari_slot: /even/i.test(b.time_slot || "") ? "evening" : "morning",
          }));
          setNotice(`Filled in from website booking #${b.id}. Add the guests' names and the driver, then save.`);
        })
        .catch(() => {});
    }
  }, [id, search]);

  // Suggestions: hotels, and drivers used before (picking one fills phone + vehicle).
  useEffect(() => {
    Promise.allSettled([getHotels(), adminListBills(), adminListSlips()]).then(([h, b, s]) => {
      const names = new Set();
      (h.value || []).forEach((x) => x?.name && names.add(x.name));
      (b.value || []).forEach((x) => x?.hotel && names.add(x.hotel));
      (s.value || []).forEach((x) => x?.hotel && names.add(x.hotel));
      setHotels([...names].sort());
      const byName = new Map();
      (s.value || []).forEach((x) => {
        const n = (x.driver_name || "").trim();
        if (n && !byName.has(n.toLowerCase())) byName.set(n.toLowerCase(), { name: n, phone: x.driver_phone || "", vehicle: x.vehicle_no || "" });
      });
      setDrivers([...byName.values()]);
    });
  }, []);

  const payload = useMemo(() => toPayload(form), [form]);
  const dirty = keyOf(form) !== savedKey;
  const saved = !isNew && !dirty;
  const nameCount = form.people_names.split("\n").filter((s) => s.trim()).length;

  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e?.target ? e.target.value : e }));
  function setDriverName(e) {
    const name = e.target.value;
    const known = drivers.find((d) => d.name.toLowerCase() === name.trim().toLowerCase());
    setForm((f) => ({
      ...f,
      driver_name: name,
      driver_phone: known && !f.driver_phone ? known.phone : f.driver_phone,
      vehicle_no: known && !f.vehicle_no ? known.vehicle : f.vehicle_no,
    }));
  }

  function validate() {
    if (form.customer_name.trim().length < 2) return "Please write the customer's name.";
    if (!form.trip_date) return "Please pick the date.";
    return "";
  }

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
      const s = await adminSaveSlip({ ...payload, id: isNew ? undefined : Number(id) });
      const f = fromServer(s);
      setForm(f);
      setSavedKey(keyOf(f));
      if (isNew) navigate(`/admin/driver-slips/${s.id}`, { replace: true, state: { notice: `Driver slip ${s.slip_no} saved.` } });
      else if (!quiet) setNotice(`Driver slip ${s.slip_no} saved.`);
      return s;
    } catch (e) {
      setError(e?.message || "Could not save the driver slip");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function saveAndDownload() {
    const s = dirty || isNew ? await save({ quiet: true }) : { ...payload, slip_no: form.slip_no, id: form.id };
    if (!s) return;
    try {
      await downloadPdf("slip", s);
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  async function send() {
    try {
      const r = await sharePdf("slip", { ...payload, slip_no: form.slip_no });
      if (r === "downloaded") setNotice("Your browser can't share files directly, so the PDF was downloaded. Attach it in WhatsApp.");
    } catch (e) {
      setError(e?.message || "Could not make the PDF");
    }
  }

  const build = useCallback((data) => buildSlipPdf(data), []);
  const previewData = { ...payload, slip_no: form.slip_no };
  const driverPhoneOk = digits(form.driver_phone).length >= 10;

  if (loading) {
    return (
      <PageShell>
        <AdminNav />
        <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading driver slip…</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <AdminNav />

      <div className="mb-5">
        <Link to="/admin/driver-slips" className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> All driver slips
        </Link>
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-gray-900">
          {isNew ? "New driver slip" : `Driver slip ${form.slip_no}`}
          {dirty && !isNew && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Unsaved changes</span>}
        </h1>
        <p className="text-sm text-gray-500">{isNew ? "Everything the driver needs for one pickup, on one small page." : fmtDate(form.trip_date)}</p>
      </div>

      <div className="space-y-3">
        {error && <Notice tone="red" onClose={() => setError("")}>{error}</Notice>}
        {notice && <Notice onClose={() => setNotice("")}>{notice}</Notice>}
      </div>

      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Section step={1} title="Trip" subtitle="When and where to pick up">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" required>
                <input className={inputCls} type="date" value={form.trip_date} onChange={set("trip_date")} />
                <span className="mt-1.5 flex gap-1.5">
                  {[["Today", 0], ["Tomorrow", 1]].map(([l, o]) => (
                    <button key={l} type="button" onClick={() => setForm((f) => ({ ...f, trip_date: todayYmd(o) }))}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${form.trip_date === todayYmd(o) ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600 hover:border-gray-400"}`}>
                      {l}
                    </button>
                  ))}
                </span>
              </Field>
              <Field label="Pickup time">
                <input className={inputCls} type="time" value={toTimeInput(form.pickup_time) || form.pickup_time} onChange={set("pickup_time")} />
                {PICKUP_TIMES[form.safari_slot]?.length > 0 && (
                  <span className="mt-1.5 flex flex-wrap gap-1.5">
                    {PICKUP_TIMES[form.safari_slot].map((t) => (
                      <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, pickup_time: t }))}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toTimeInput(form.pickup_time) === t ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600 hover:border-gray-400"}`}>
                        {ampm(t)}
                      </button>
                    ))}
                  </span>
                )}
              </Field>
            </div>
            <div>
              <span className="mb-1 block text-[13px] font-semibold text-gray-700">Safari</span>
              <Segmented value={form.safari_slot} onChange={set("safari_slot")} options={SLOTS} />
            </div>
            <Field label="Coming from (hotel / pickup point)" hint="The PDF gets a “Open in Google Maps” link for the driver">
              <input className={inputCls} list="slip-hotels" value={form.hotel} onChange={set("hotel")} maxLength={160} placeholder="e.g. Castle Bera" />
              <datalist id="slip-hotels">{hotels.map((h) => <option key={h} value={h} />)}</datalist>
            </Field>
          </Section>

          <Section step={2} title="Customer & people" subtitle="Who the driver is picking up">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer name" required>
                <input className={inputCls} value={form.customer_name} onChange={set("customer_name")} maxLength={120} placeholder="e.g. Riya Sharma" autoFocus={isNew && !search.get("bill")} />
              </Field>
              <Field label="Customer phone" hint="The driver can tap it in the PDF to call">
                <input className={inputCls} type="tel" inputMode="tel" value={form.customer_phone} onChange={set("customer_phone")} maxLength={30} placeholder="98765 43210" />
              </Field>
            </div>
            <Field label="Number of people">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setForm((f) => ({ ...f, people: Math.max(1, (Number(f.people) || 1) - 1) }))} className="grid h-10 w-10 place-items-center rounded-lg border border-gray-300 bg-white text-lg font-bold text-gray-700 hover:bg-gray-50" aria-label="One less">−</button>
                <div className="w-20"><input className={`${inputCls} text-center`} type="number" min={1} max={500} value={form.people} onChange={set("people")} aria-label="Number of people" /></div>
                <button type="button" onClick={() => setForm((f) => ({ ...f, people: (Number(f.people) || 0) + 1 }))} className="grid h-10 w-10 place-items-center rounded-lg border border-gray-300 bg-white text-lg font-bold text-gray-700 hover:bg-gray-50" aria-label="One more">+</button>
              </div>
            </Field>
            <Field
              label="People's names"
              hint={
                <span className={nameCount && nameCount !== Number(form.people) ? "text-amber-700" : ""}>
                  One name per line · {nameCount} of {form.people || 0} written
                  {nameCount > Number(form.people) ? " (more names than people)" : ""}
                </span>
              }
            >
              <textarea className={inputCls} rows={Math.min(10, Math.max(3, nameCount + 1))} value={form.people_names} onChange={set("people_names")} placeholder={"Riya Sharma\nAmit Sharma\nKabir Sharma"} />
            </Field>
          </Section>

          <Section step={3} title="Driver & vehicle" subtitle="Optional. Pick a driver you used before to fill in their phone and vehicle.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Driver name">
                <input className={inputCls} list="slip-drivers" value={form.driver_name} onChange={setDriverName} maxLength={80} placeholder="e.g. Ramesh" />
                <datalist id="slip-drivers">{drivers.map((d) => <option key={d.name} value={d.name} />)}</datalist>
              </Field>
              <Field label="Driver phone">
                <input className={inputCls} type="tel" inputMode="tel" value={form.driver_phone} onChange={set("driver_phone")} maxLength={30} placeholder="98765 43210" />
              </Field>
              <Field label="Vehicle no.">
                <input className={`${inputCls} uppercase`} value={form.vehicle_no} onChange={(e) => setForm((f) => ({ ...f, vehicle_no: e.target.value.toUpperCase() }))} maxLength={30} placeholder="RJ22 AB 1234" />
              </Field>
            </div>
          </Section>

          <Section step={4} title="Note for the driver" subtitle="Optional. e.g. senior guests, carry water, call on arrival">
            <textarea className={inputCls} rows={3} value={form.notes} onChange={set("notes")} maxLength={1000} placeholder="e.g. Call the guest 15 minutes before reaching. Two senior citizens." />
          </Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-gray-900 text-white"><Users className="h-5 w-5" /></span>
              <div className="min-w-0 text-sm">
                <p className="truncate font-bold text-gray-900">{form.customer_name || "Customer"} · {form.people || 0} people</p>
                <p className="truncate text-gray-500">{form.hotel || "Pickup point"}{form.pickup_time ? ` · ${ampm(toTimeInput(form.pickup_time) || "00:00")}` : ""}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              <button type="button" onClick={() => save()} disabled={saving || (!dirty && !isNew)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-40">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isNew ? "Save driver slip" : dirty ? "Save changes" : "Saved"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={saveAndDownload} disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50">
                  <Download className="h-4 w-4" /> {dirty || isNew ? "Save & PDF" : "Download PDF"}
                </button>
                <button type="button" onClick={send} disabled={!saved} title={saved ? "Send the PDF to the driver" : "Save first"} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm font-bold text-orange-800 hover:bg-orange-100 disabled:opacity-40">
                  <Send className="h-4 w-4" /> Send PDF
                </button>
              </div>
              <a
                href={saved && driverPhoneOk ? whatsappLink(form.driver_phone, slipMessage(previewData)) : undefined}
                target="_blank"
                rel="noreferrer"
                aria-disabled={!saved || !driverPhoneOk}
                title={!driverPhoneOk ? "Add the driver's phone number" : !saved ? "Save first" : "Open WhatsApp with the duty details for the driver"}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 ${saved && driverPhoneOk ? "" : "pointer-events-none opacity-40"}`}
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp the driver
              </a>
              <button type="button" onClick={() => openPdfInTab(build, previewData).catch((e) => setError(e.message))} className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 lg:hidden">
                <Eye className="h-4 w-4" /> Preview PDF
              </button>
            </div>
          </div>

          <div className="hidden lg:block">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Live preview (A6, phone size)</p>
            <PdfPreview build={build} data={previewData} aspect="aspect-[105/148]" />
          </div>
        </aside>
      </div>

      {/* Phones: the main actions stay at the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-gray-900">{form.customer_name || "New driver slip"}</p>
            <p className="truncate text-xs text-gray-500">{form.people || 0} people{form.pickup_time ? ` · ${ampm(toTimeInput(form.pickup_time) || "00:00")}` : ""}</p>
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
