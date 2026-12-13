// Admin > Email: write an email and send it to anyone, with or without an
// account. Two kinds:
//   "Ask for a review" - a "Would you review us?" email with stars and a
//                        personal link that fills in the review form
//   "Your own email"   - your heading, message and an optional button
// Each person gets their own copy from info@ (nobody sees the other
// addresses), with an unsubscribe link. Unsubscribed people are skipped.
// The automatic "How was your safari?" email the day after a trip is
// separate and needs nothing from here.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import AdminNav from "./AdminNav";
import { adminEmailContacts, adminEmailLog, adminSendEmail } from "../../lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const parseList = (text) => [...new Set(String(text).split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
const inputCls = "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500";

const STATUS = {
  sent: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  skipped: "bg-gray-200 text-gray-700",
};

export default function AdminEmail() {
  const [kind, setKind] = useState("review");
  const [recipients, setRecipients] = useState("");
  const [subject, setSubject] = useState("Would you review your Jawai trip?");
  const [heading, setHeading] = useState("");
  const [message, setMessage] = useState("");
  const [buttonLabel, setButtonLabel] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [contacts, setContacts] = useState([]);
  const [log, setLog] = useState({ sending: false, rows: [] });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadLog = useCallback(() => adminEmailLog().then(setLog).catch(() => {}), []);
  useEffect(() => {
    adminEmailContacts().then((c) => setContacts(Array.isArray(c) ? c : [])).catch(() => {});
    loadLog();
  }, [loadLog]);
  // While a list is being sent, refresh the history every few seconds.
  useEffect(() => {
    if (!log.sending) return undefined;
    const t = setInterval(loadLog, 4000);
    return () => clearInterval(t);
  }, [log.sending, loadLog]);

  function switchKind(k) {
    setKind(k);
    if (k === "review" && !subject.trim()) setSubject("Would you review your Jawai trip?");
    if (k === "custom" && subject === "Would you review your Jawai trip?") setSubject("");
  }

  const list = useMemo(() => parseList(recipients), [recipients]);
  const invalid = list.filter((e) => !EMAIL_RE.test(e));
  const unsubscribed = useMemo(() => new Set(contacts.filter((c) => c.unsubscribed).map((c) => c.email)), [contacts]);
  const willSkip = list.filter((e) => unsubscribed.has(e));
  const guests = contacts.filter((c) => c.isGuest && !c.unsubscribed);
  const users = contacts.filter((c) => c.isUser && !c.unsubscribed);

  const addAll = (people) => setRecipients((cur) => parseList(`${cur}\n${people.map((c) => c.email).join("\n")}`).join("\n"));

  const payload = (test) => ({
    kind, subject, heading, message, buttonLabel, buttonUrl, test,
    recipients: test ? [] : list,
  });

  async function send(test) {
    setError("");
    setNotice("");
    if (!subject.trim()) return setError("Please write a subject.");
    if (kind === "custom" && message.trim().length < 10) return setError("Please write the message.");
    if (!test) {
      if (!list.length) return setError("Please add at least one email address.");
      if (invalid.length) return setError(`These addresses don't look right: ${invalid.slice(0, 5).join(", ")}`);
      const n = list.length - willSkip.length;
      const what = kind === "review" ? "a review request" : `"${subject}"`;
      if (!window.confirm(`Send ${what} to ${n} ${n === 1 ? "person" : "people"}?${willSkip.length ? `\n${willSkip.length} unsubscribed will be skipped.` : ""}\n\nThis cannot be undone.`)) return;
    }
    setBusy(true);
    try {
      const res = await adminSendEmail(payload(test));
      if (test) {
        setNotice(`Test sent to ${res.to}. Check that inbox before sending to guests.`);
      } else {
        setNotice(`Sending to ${res.sending} ${res.sending === 1 ? "person" : "people"}${res.skipped?.length ? ` (${res.skipped.length} skipped: unsubscribed)` : ""}. Results appear below.`);
        setRecipients("");
        setLog((l) => ({ ...l, sending: res.sending > 0 }));
        setTimeout(loadLog, 1500);
      }
    } catch (err) {
      setError(err?.message || "Could not send the email.");
    } finally {
      setBusy(false);
    }
  }

  // History, grouped by send.
  const batches = useMemo(() => {
    const map = new Map();
    for (const r of log.rows || []) {
      if (!map.has(r.batch_id)) map.set(r.batch_id, { id: r.batch_id, subject: r.subject, kind: r.kind, at: r.created_at, rows: [] });
      map.get(r.batch_id).rows.push(r);
    }
    return [...map.values()];
  }, [log.rows]);

  return (
    <div className="mx-auto max-w-3xl p-3 sm:p-6">
      <AdminNav />
      <h1 className="text-2xl font-bold">Send an email</h1>
      <p className="mt-1 text-sm text-gray-600">
        Goes from info@jawaiunfiltered.com to anyone, with or without an account. Each person gets their own copy.
        The "How was your safari?" email the day after a trip is sent automatically and is separate.
      </p>

      <div className="mt-4 inline-flex rounded-lg border border-gray-300 bg-white p-1 text-sm font-semibold">
        {[["review", "⭐ Ask for a review"], ["custom", "✉️ Your own email"]].map(([k, label]) => (
          <button key={k} type="button" onClick={() => switchKind(k)}
            className={`rounded-md px-3 py-1.5 ${kind === k ? "bg-gray-900 text-white" : "text-gray-700"}`}>{label}</button>
        ))}
      </div>

      <section className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <div>
          <label className="block text-sm font-semibold" htmlFor="em-to">To</label>
          <textarea id="em-to" rows={4} value={recipients} onChange={(e) => setRecipients(e.target.value)} className={inputCls}
            placeholder={"One or more emails, separated by commas or new lines\npriya@example.com, rahul@example.com"} />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <button type="button" onClick={() => addAll(guests)} disabled={!guests.length}
              className="rounded-md border border-gray-300 px-2.5 py-1 font-semibold text-gray-800 disabled:opacity-40">+ All past guests ({guests.length})</button>
            <button type="button" onClick={() => addAll(users)} disabled={!users.length}
              className="rounded-md border border-gray-300 px-2.5 py-1 font-semibold text-gray-800 disabled:opacity-40">+ All registered users ({users.length})</button>
            {list.length > 0 && <button type="button" onClick={() => setRecipients("")} className="text-gray-500 underline">Clear</button>}
            <span className="ml-auto text-gray-600">
              {list.length} {list.length === 1 ? "address" : "addresses"}
              {invalid.length > 0 && <span className="text-red-600"> · {invalid.length} not valid</span>}
              {willSkip.length > 0 && <span> · {willSkip.length} unsubscribed (skipped)</span>}
            </span>
          </div>
        </div>

        <label className="block text-sm font-semibold">
          Subject
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} className={inputCls} />
        </label>

        {kind === "custom" && (
          <label className="block text-sm font-semibold">
            Heading in the email <span className="font-normal text-gray-500">(optional, the subject is used if empty)</span>
            <input value={heading} onChange={(e) => setHeading(e.target.value)} maxLength={120} className={inputCls} placeholder="Winter leopard season is here" />
          </label>
        )}

        <label className="block text-sm font-semibold">
          {kind === "review" ? <>Your message <span className="font-normal text-gray-500">(optional, a friendly default is used if empty)</span></> : "Message"}
          <textarea rows={kind === "review" ? 4 : 8} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={5000} className={inputCls}
            placeholder={kind === "review"
              ? "Thank you for travelling with us last winter! We would love to hear how it went…"
              : "Write your message. Leave an empty line between paragraphs.\n\nWrite {name} to use each person's first name."} />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            "Hi {"{name}"}," is added at the top for you. {"{name}"} anywhere becomes the person's first name ("there" if we don't know it).
            {kind === "review" && " Stars, the Write my review button and the Google button (once set up) are added below your message."}
          </span>
        </label>

        {kind === "custom" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Button text <span className="font-normal text-gray-500">(optional)</span>
              <input value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} maxLength={40} className={inputCls} placeholder="Plan your safari" />
            </label>
            <label className="block text-sm font-semibold">
              Button link
              <input value={buttonUrl} onChange={(e) => setButtonUrl(e.target.value)} maxLength={500} className={inputCls} placeholder="https://www.jawaiunfiltered.com/safaris" />
            </label>
          </div>
        )}

        {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
        {notice && <p className="rounded-md bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{notice}</p>}

        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => send(true)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 disabled:opacity-50">Send a test to me</button>
          <button type="button" disabled={busy || log.sending || !list.length} onClick={() => send(false)}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50">
            {busy ? "Sending…" : `Send to ${Math.max(0, list.length - willSkip.length)} ${list.length - willSkip.length === 1 ? "person" : "people"}`}
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Only email people who booked, enquired or agreed to hear from you. Every email has an unsubscribe link, and
          unsubscribed people are skipped automatically. At most 100 people per send. Your email plan may also limit how
          many emails go out each day.
        </p>
      </section>

      <h2 className="mt-8 text-lg font-bold">
        Sent emails {log.sending && <span className="ml-2 text-sm font-semibold text-orange-700">sending now…</span>}
      </h2>
      {!batches.length && <p className="mt-2 text-sm text-gray-500">Nothing sent from here yet.</p>}
      <ul className="mt-2 space-y-2">
        {batches.map((b) => {
          const count = (s) => b.rows.filter((r) => r.status === s).length;
          return (
            <li key={b.id} className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <span>{b.kind === "review" ? "⭐" : "✉️"}</span>
                  <span className="font-semibold">{b.subject}</span>
                  <span className="text-xs text-gray-500">{new Date(b.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                  <span className="ml-auto text-xs text-gray-600">
                    {count("sent")} sent{count("failed") ? ` · ${count("failed")} failed` : ""}{count("skipped") ? ` · ${count("skipped")} skipped` : ""}
                  </span>
                </summary>
                <ul className="mt-2 space-y-1">
                  {b.rows.map((r) => (
                    <li key={r.id} className="flex items-center gap-2 text-xs">
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${STATUS[r.status] || ""}`}>{r.status}</span>
                      <span className="truncate">{r.to_email}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
