// Admin > Telegram alerts: is each bot working, what to fix if not, and a
// "Send test" button. Tokens are set in Railway and never shown here.
import React, { useCallback, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, CircleDashed, Copy, RefreshCw, Send } from "lucide-react";
import { adminTelegramStatus, adminTelegramTest } from "../../lib/api";

const when = (v) => new Date(v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function CopyId({ id }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(id).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }).catch(() => {})}
      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 font-mono text-sm text-stone-900 hover:bg-stone-50"
    >
      {id} <Copy size={14} aria-hidden /> <span className="font-sans text-xs text-stone-500">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

function Bot({ bot, onTested }) {
  const [state, setState] = useState({ busy: false, ok: "", error: "" });
  const test = async () => {
    setState({ busy: true, ok: "", error: "" });
    try {
      await adminTelegramTest(bot.key);
      setState({ busy: false, ok: "Sent. Check Telegram on your phone.", error: "" });
      onTested();
    } catch (e) {
      setState({ busy: false, ok: "", error: e.message });
    }
  };
  const off = !bot.tokenSet && !bot.needed;
  const Icon = bot.ok ? CircleCheck : off ? CircleDashed : CircleAlert;
  return (
    <section className={`rounded-2xl border bg-white p-4 shadow-sm sm:p-5 ${bot.ok || off ? "border-stone-200" : "border-rose-300"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <Icon size={22} aria-hidden className={`mt-0.5 shrink-0 ${bot.ok ? "text-emerald-600" : off ? "text-stone-400" : "text-rose-600"}`} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">
            {bot.name} <span className={`ml-1 text-sm font-medium ${bot.ok ? "text-emerald-700" : off ? "text-stone-500" : "text-rose-700"}`}>{bot.ok ? "Working" : off ? "Off (optional)" : "Not working"}</span>
          </h2>
          <p className="mt-0.5 text-sm text-stone-600">{bot.about}</p>
          {bot.username && (
            <p className="mt-1 text-sm text-stone-600">
              {bot.shared ? "Uses " : "Bot: "}
              <a className="font-medium text-orange-700 underline" href={`https://t.me/${bot.username}`} target="_blank" rel="noreferrer">@{bot.username}</a>
              {bot.chats.some((c) => !c.problem) && <>, writes to {bot.chats.filter((c) => !c.problem).map((c) => c.name || c.id).join(", ")}</>}
            </p>
          )}
          {off && <p className="mt-1 text-sm text-stone-500">To use it, add <code>{bot.vars[0]}</code> in Railway.</p>}
          {bot.problem && <p className="mt-2 text-sm font-medium text-rose-700">{bot.problem}</p>}
          {bot.chats.filter((c) => c.problem).map((c) => <p key={c.id} className="mt-2 text-sm font-medium text-rose-700">Chat id {c.id}: {c.problem}</p>)}
          {bot.tokenSet && bot.username && !bot.ok && (
            <div className="mt-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
              {bot.found.length ? (
                <>
                  <p>These people wrote to this bot. Put your number in Railway as <code>TELEGRAM_CHAT_ID</code>:</p>
                  <ul className="mt-2 space-y-2">{bot.found.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-2"><CopyId id={c.id} /> {c.name}</li>)}</ul>
                </>
              ) : (
                <p>To find your chat id: open <a className="font-medium text-orange-700 underline" href={`https://t.me/${bot.username}`} target="_blank" rel="noreferrer">@{bot.username}</a>, press Start, send it “hi”, then press “Check again” here.</p>
              )}
            </div>
          )}
          {state.ok && <p role="status" className="mt-2 text-sm font-medium text-emerald-700">{state.ok}</p>}
          {state.error && <p role="alert" className="mt-2 text-sm font-medium text-rose-700">{state.error}</p>}
        </div>
        {bot.tokenSet && (
          <button type="button" onClick={test} disabled={state.busy} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
            <Send size={15} aria-hidden /> {state.busy ? "Sending…" : "Send test"}
          </button>
        )}
      </div>
    </section>
  );
}

export default function AdminTelegram() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try { setData(await adminTelegramStatus()); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto max-w-3xl px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Telegram alerts</h1>
        <button type="button" onClick={load} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-60">
          <RefreshCw size={15} aria-hidden className={busy ? "animate-spin" : ""} /> Check again
        </button>
      </div>
      <p className="mt-1 text-sm text-stone-600">Every booking and message from the website is sent to your Telegram straight away. If Telegram is down, it is saved and sent later.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {!data && !error && <div className="mt-6 h-40 animate-pulse rounded-2xl bg-stone-100" />}
      {data && (
        <>
          {data.waiting > 0 && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {data.waiting} {data.waiting === 1 ? "message is" : "messages are"} waiting to be sent. {data.waiting === 1 ? "It goes" : "They go"} out within a minute once the bookings bot works.
            </p>
          )}
          {data.lastSent && <p className="mt-4 text-sm text-stone-600">Last customer message sent: {when(data.lastSent)}</p>}
          <div className="mt-4 space-y-4">{data.bots.map((b) => <Bot key={b.key} bot={b} onTested={load} />)}</div>
          <p className="mt-6 text-sm text-stone-500">Bot tokens and the chat id are kept in Railway, in your backend service under Variables. After a change there, press Deploy, wait a minute, then “Check again”.</p>
        </>
      )}
    </div>
  );
}
