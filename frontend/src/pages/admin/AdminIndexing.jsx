// Admin > Indexing: which sitemap pages Google has indexed, checked daily
// with the Search Console URL Inspection API (backend: services/indexStatus.js).
// Google has no way to request indexing in bulk, so each page that is not
// indexed has a button that opens it in Search Console, where
// "Request indexing" is one click (about 10 a day are allowed).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import AdminNav from "./AdminNav";
import { adminIndexStatus, adminIndexCheck } from "../../lib/api";

const LABEL = {
  indexed: ["Indexed", "bg-green-100 text-green-800"],
  waiting: ["Not crawled yet", "bg-amber-100 text-amber-800"],
  not_indexed: ["Not indexed", "bg-red-100 text-red-800"],
  error: ["Check failed", "bg-gray-200 text-gray-700"],
};
const FILTERS = [["todo", "Needs attention"], ["indexed", "Indexed"], ["all", "All"]];

const path = (u) => String(u).replace(/^https?:\/\/[^/]+/, "") || "/";
const day = (v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "–");
const inspectLink = (siteUrl, url) =>
  `https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(siteUrl)}&id=${encodeURIComponent(url)}`;

// What the reasons Google gives mean, and what to do.
function advice(r) {
  const c = String(r.coverage_state || "");
  if (/crawled.*not indexed/i.test(c)) return "Google saw it but chose not to index it yet. Add more useful content or links to it, then request indexing.";
  if (/discovered.*not indexed/i.test(c)) return "Google knows the page but has not visited it yet. Request indexing to speed it up.";
  if (/unknown to google/i.test(c)) return "Google has not found this page yet. Request indexing, and link to it from another page.";
  if (/duplicate|canonical/i.test(c)) return "Google treats another page as the main version. Check the canonical link.";
  if (/redirect/i.test(c)) return "This address redirects. It should not be in the sitemap.";
  if (/not found|404/i.test(c)) return "Google got a 'not found' error. Check the page opens.";
  if (/noindex/i.test(c)) return "The page tells Google not to index it.";
  return "";
}

export default function AdminIndexing() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("todo");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => adminIndexStatus().then(setData).catch((e) => setError(e.message || "Could not load")), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!data?.running) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [data?.running, load]);

  async function checkNow() {
    setError("");
    setNotice("");
    try {
      await adminIndexCheck();
      setNotice("Checking every page with Google. This takes about a minute; the list updates by itself.");
      setData((d) => ({ ...d, running: true }));
    } catch (e) {
      setError(e.message || "Could not start the check");
    }
  }

  const rows = useMemo(() => (data?.rows || []).filter((r) => r.in_sitemap), [data]);
  const count = (s) => rows.filter((r) => r.status === s).length;
  const shown = rows.filter((r) => (filter === "all" ? true : filter === "indexed" ? r.status === "indexed" : r.status !== "indexed"));
  const lastCheck = rows.reduce((m, r) => (r.checked_at && (!m || r.checked_at > m) ? r.checked_at : m), null);
  const old = (data?.rows || []).filter((r) => !r.in_sitemap);

  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6">
      <AdminNav />
      <h1 className="text-2xl font-bold">Google indexing</h1>
      <p className="mt-1 text-sm text-gray-600">
        Every page in the sitemap is checked with Google once a day (8 AM). Changes come to the server Telegram bot.
      </p>

      {data && !data.configured && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Not connected to Google Search Console yet.</p>
          <p className="mt-1">
            It needs a Google service account added as a user in Search Console, and two settings on the server
            (GSC_CREDENTIALS_FILE and GSC_SITE_URL). Ask your developer to finish the setup.
          </p>
        </div>
      )}

      {data?.configured && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <div className="text-2xl font-bold text-green-700">{count("indexed")}</div>
              <div className="text-xs text-gray-600">of {rows.length} indexed</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <div className="text-2xl font-bold text-red-700">{count("not_indexed") + count("error")}</div>
              <div className="text-xs text-gray-600">not indexed</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <div className="text-2xl font-bold text-amber-700">{count("waiting")}</div>
              <div className="text-xs text-gray-600">not crawled yet</div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={checkNow} disabled={data.running}
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
              {data.running ? "Checking…" : "Check now"}
            </button>
            <span className="text-xs text-gray-500">Last checked: {lastCheck ? new Date(lastCheck).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "never"}</span>
          </div>
          {notice && <p className="mt-2 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
          {data.lastError && !data.running && <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">Last check failed: {data.lastError}</p>}

          <div className="mt-5 flex gap-1 border-b border-gray-200 text-sm font-semibold">
            {FILTERS.map(([k, l]) => (
              <button key={k} type="button" onClick={() => setFilter(k)}
                className={`-mb-px border-b-2 px-3 py-2 ${filter === k ? "border-orange-600 text-gray-900" : "border-transparent text-gray-500"}`}>{l}</button>
            ))}
          </div>

          {!rows.length && <p className="mt-4 text-sm text-gray-500">No results yet. Press "Check now".</p>}
          {rows.length > 0 && !shown.length && <p className="mt-4 text-sm text-gray-500">Nothing here. 🎉</p>}
          <ul className="mt-3 space-y-2">
            {shown.map((r) => {
              const [label, cls] = LABEL[r.status] || LABEL.error;
              const tip = r.status === "indexed" ? "" : advice(r);
              return (
                <li key={r.url} className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-semibold text-gray-900 hover:underline">{path(r.url)}</a>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {r.error ? `Error: ${r.error}` : r.coverage_state || "–"} · last crawl {day(r.last_crawl)}
                    {r.indexed_since ? ` · indexed since ${day(r.indexed_since)}` : ""}
                  </p>
                  {tip && <p className="mt-1 text-xs text-gray-700">{tip}</p>}
                  {r.status !== "indexed" && (
                    <a href={inspectLink(data.siteUrl, r.url)} target="_blank" rel="noopener noreferrer"
                      className="mt-2 inline-block rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold text-gray-800 hover:bg-gray-50">
                      Open in Search Console → Request indexing
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {old.length > 0 && filter === "all" && (
            <p className="mt-4 text-xs text-gray-500">{old.length} page(s) checked before are no longer in the sitemap.</p>
          )}
          <p className="mt-6 text-xs text-gray-500">
            Google allows about 10 "Request indexing" clicks a day. Start with the pages closest to a booking: safaris,
            prices, hotels. New pages usually get indexed within a few days to two weeks.
          </p>
        </>
      )}
      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
