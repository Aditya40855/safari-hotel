// Building blocks shared by Admin > Bills and Admin > Driver slips.
import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { STATUS } from "../../../lib/billing";

export const inputCls =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-[15px] text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30";

export function Field({ label, hint, required, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[13px] font-semibold text-gray-700">
        {label}
        {required && <span className="text-orange-600"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

// A numbered section of a form: "1  Guest details".
export function Section({ step, title, subtitle, right, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      <header className="flex items-start gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
        {step != null && (
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gray-900 text-xs font-bold text-white">{step}</span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
        {right}
      </header>
      <div className="space-y-4 px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
      {Object.entries(options).map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
            value === v ? "bg-white text-gray-900 shadow-sm ring-1 ring-gray-200" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function StatusPill({ status }) {
  const s = STATUS[status] || STATUS.due;
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ring-inset ${s.cls}`}>{s.label}</span>;
}

export function Stat({ label, value, sub, tone = "gray" }) {
  const tones = {
    gray: "text-gray-900",
    green: "text-emerald-700",
    red: "text-rose-700",
    orange: "text-orange-700",
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${tones[tone]}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

// Icon button used in list rows. Shows a spinner while `onClick` runs.
export function IconAction({ icon: Icon, label, onClick, href, tone = "gray", disabled, showLabel = false }) {
  const [busy, setBusy] = useState(false);
  const tones = {
    gray: "border-gray-200 text-gray-700 hover:bg-gray-50",
    orange: "border-orange-200 text-orange-700 hover:bg-orange-50",
    green: "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
    red: "border-transparent text-gray-400 hover:bg-rose-50 hover:text-rose-600",
  };
  const cls = `inline-flex items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${tones[tone]}`;
  const inner = (
    <>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      <span className={showLabel ? "" : "sr-only sm:not-sr-only"}>{label}</span>
    </>
  );
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" title={label} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <button
      type="button"
      title={label}
      disabled={disabled || busy}
      className={cls}
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        try {
          await onClick?.(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      {inner}
    </button>
  );
}

// Live PDF preview: rebuilt a moment after the form stops changing.
export function PdfPreview({ build, data, aspect = "aspect-[210/297]" }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const last = useRef("");
  const key = JSON.stringify(data);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const blob = await build(JSON.parse(key));
        if (cancelled) return;
        const next = URL.createObjectURL(blob);
        if (last.current) URL.revokeObjectURL(last.current);
        last.current = next;
        setUrl(next);
        setError("");
      } catch (e) {
        if (!cancelled) setError(e?.message || "Could not draw the preview");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [build, key]);

  useEffect(() => () => last.current && URL.revokeObjectURL(last.current), []);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100 shadow-inner ${aspect}`}>
      {url && (
        <iframe
          title="PDF preview"
          src={`${url}#toolbar=0&navpanes=0&view=FitH`}
          className="absolute inset-0 h-full w-full"
        />
      )}
      {loading && (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-gray-600 shadow">
          <Loader2 className="h-3 w-3 animate-spin" /> Updating
        </span>
      )}
      {error && <p className="absolute inset-x-3 bottom-3 rounded bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

// Opens a PDF in a new tab (phones have no side preview). The tab is opened
// before the PDF is drawn, so pop-up blockers allow it.
export async function openPdfInTab(build, data) {
  const w = window.open("", "_blank");
  try {
    const blob = await build(data);
    const url = URL.createObjectURL(blob);
    if (w) w.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  } catch (e) {
    w?.close();
    throw e;
  }
}

export function Notice({ tone = "green", children, onClose }) {
  const tones = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-800",
    red: "border-rose-200 bg-rose-50 text-rose-800",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone]}`} role="status">
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} className="text-lg leading-none opacity-60 hover:opacity-100" aria-label="Close">
          ×
        </button>
      )}
    </div>
  );
}

export const PageShell = ({ children }) => <div className="mx-auto max-w-6xl p-3 pb-28 sm:p-6 sm:pb-16">{children}</div>;
