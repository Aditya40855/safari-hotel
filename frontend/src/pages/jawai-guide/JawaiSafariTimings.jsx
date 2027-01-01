// Jawai safari timings: morning and evening slots, how long a safari takes,
// what decides the exact pickup, and sunrise / sunset for every month.
// The month-by-month table and "this month" block are computed (lib/season.js),
// so the page stays correct every month without edits.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";
import SeasonNote from "../../components/SeasonNote";
import { SAFARI_TIMES, monthInfo, seasonLabel, yearTable } from "../../lib/season";

const PATH = "/jawai-guide/jawai-safari-timings";

export default function JawaiSafariTimings() {
  const now = monthInfo();
  const season = seasonLabel();
  const months = yearTable(now.year);
  // The "this month" block and table change every month, so the page really is
  // updated monthly: its date follows (never before the first publish).
  const updatedIso = `${now.key}-01` > "2026-12-20" ? `${now.key}-01` : "2026-12-20";

  const faqs = [
    {
      q: "What time does the Jawai morning safari start?",
      a: `Morning safaris in Jawai usually start between ${SAFARI_TIMES.morning}, so you are on the trails as the light comes up and leopards are still active. We confirm your exact pickup time the day before.`,
    },
    {
      q: "What time does the Jawai evening safari start?",
      a: `Evening safaris usually start between ${SAFARI_TIMES.evening} and run into sunset, when leopards leave their caves and come out onto the rocks.`,
    },
    {
      q: "How long is a Jawai leopard safari?",
      a: `A morning or evening leopard safari takes about ${SAFARI_TIMES.duration}, depending on the route, the season and how long you stay with a sighting. The Special Private Safari is longer, about 5 hours.`,
    },
    {
      q: "Which is better in Jawai: the morning or the evening safari?",
      a: "Both are good for leopards. Mornings are cooler and calmer, with leopards returning to their rocks; evenings bring warm light and leopards stepping out at dusk. Doing one of each gives you the best chance of a sighting.",
    },
    {
      q: "Do Jawai safari timings change with the season?",
      a: `Yes, a little. Sunrise in Jawai moves from about ${months[5].sunrise} in June to about ${months[0].sunrise} in January, and sunset from about ${months[11].sunset} in December to about ${months[6].sunset} in July, so pickups are adjusted to the light. Your hotel's distance and the route also change the pickup time.`,
    },
    {
      q: "Is Jawai a national park with fixed gate timings?",
      a: "No. Jawai's leopards live in open granite hills around villages and the Jawai Bandh reservoir, not inside a national park, so there are no park gates or zone draws. Timings follow the light and the leopards' routine.",
    },
  ];

  return (
    <GuidePage
      path={PATH}
      title={`Jawai Safari Timings ${season}: Morning & Evening Slots`}
      description={`Jawai safari timings: morning safaris start ${SAFARI_TIMES.morning}, evening safaris ${SAFARI_TIMES.evening}, and each lasts ${SAFARI_TIMES.duration}. Sunrise, sunset and tips for ${now.label}.`}
      h1="Jawai Safari Timings: Morning and Evening Safaris"
      intro="When Jawai leopard safaris start, how long they last, which slot to choose and how the timings change through the year."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Safari timings" }]}
      answer={
        <>
          Jawai has two daily leopard safaris. The <strong>morning safari starts between {SAFARI_TIMES.morning}</strong> and the{" "}
          <strong>evening safari between {SAFARI_TIMES.evening}</strong>. Each one lasts about <strong>{SAFARI_TIMES.duration}</strong>.
          The exact pickup depends on the season (sunrise and sunset), how far your hotel is and the route, and we confirm it the day before.
        </>
      }
      facts={[
        ["Morning safari", `Starts ${SAFARI_TIMES.morning}`],
        ["Evening safari", `Starts ${SAFARI_TIMES.evening}`],
        ["Duration", `${SAFARI_TIMES.duration} (private safari about 5 hours)`],
        [`Sunrise · sunset (${now.name})`, `${now.sunrise} · ${now.sunset}`],
        ["Pickup", "From your hotel or homestay; time confirmed the day before"],
        ["Best plan", "One evening and one morning safari"],
      ]}
      sections={[
        {
          id: "this-month",
          h2: `Safari timings in ${now.label}`,
          body: <SeasonNote compact narrow headingAs="h3" showLinks={false} />,
        },
        {
          id: "morning",
          h2: "Morning safari: what happens and when",
          body: (
            <>
              <p>
                The <Link to="/safaris/morning-leopard-safari">Morning Leopard Safari</Link> starts between {SAFARI_TIMES.morning}. Your
                jeep picks you up from your stay and heads into the granite hills while it is still cool and quiet. As the light comes up,
                leopards return from the night's hunt and settle on the rocks and cave mouths, which is when the tracker scans the hills.
              </p>
              <ul>
                <li>Duration: about {SAFARI_TIMES.duration}, back in time for breakfast.</li>
                <li>Good for: cooler weather, calm light, birds around Jawai Bandh.</li>
                <li>
                  In winter (December–January) the morning drive is cold in an open jeep: bring a jacket, cap and gloves.
                  See <Link to="/jawai-guide/winter-safari-in-jawai">winter safaris in Jawai</Link>.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "evening",
          h2: "Evening safari: what happens and when",
          body: (
            <>
              <p>
                The <Link to="/safaris/evening-leopard-safari">Evening Leopard Safari</Link> starts between {SAFARI_TIMES.evening} and
                runs into sunset. Through the late afternoon the hills glow gold, and as it cools down leopards wake up and step out of
                their caves to start the evening.
              </p>
              <ul>
                <li>Duration: about {SAFARI_TIMES.duration}, ending around or soon after sunset.</li>
                <li>Good for: warm golden light, photography and guests who prefer not to wake up early.</li>
                <li>In summer (April–June) the evening slot avoids the hottest part of the day.</li>
              </ul>
            </>
          ),
        },
        {
          id: "how-long",
          h2: "How long does a Jawai safari take?",
          body: (
            <p>
              A morning or evening leopard safari takes about {SAFARI_TIMES.duration}. It can be a little shorter or longer depending
              on the route, the season and how long you stay with a sighting: we never rush a leopard. The{" "}
              <Link to="/safaris/special-private-safari">Special Private Safari</Link> is about 5 hours, at your own pace.
            </p>
          ),
        },
        {
          id: "what-decides",
          h2: "What decides your exact pickup time",
          body: (
            <ul>
              <li><strong>The season:</strong> pickups follow sunrise and sunset, which move by more than an hour through the year.</li>
              <li><strong>Your hotel's distance:</strong> stays farther from the hills get an earlier pickup.</li>
              <li><strong>The route:</strong> the tracker picks the hill range with the latest leopard activity.</li>
              <li><strong>Weather:</strong> in the monsoon, heavy rain can move a drive to the next slot.</li>
            </ul>
          ),
        },
        {
          id: "month-by-month",
          h2: `Sunrise and sunset in Jawai, month by month (${now.year})`,
          body: (
            <>
              <p>Times for the middle of each month in Jawai (India time). Morning safaris head out before sunrise; evening safaris end around sunset.</p>
              <div className="overflow-x-auto rounded-2xl ring-1 ring-stone-200/70">
                <table className="w-full min-w-[480px] bg-white text-left text-sm">
                  <thead className="bg-sand-100 text-xs uppercase tracking-wide text-stone-600">
                    <tr>
                      <th className="px-3 py-2">Month</th>
                      <th className="px-3 py-2">Sunrise</th>
                      <th className="px-3 py-2">Sunset</th>
                      <th className="px-3 py-2">Season</th>
                      <th className="px-3 py-2">Day / morning</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m) => (
                      <tr key={m.key} className={`border-t border-stone-100 ${m.key === now.key ? "bg-saffron-50 font-semibold" : ""}`}>
                        <td className="px-3 py-2">{m.name}{m.key === now.key ? " (now)" : ""}</td>
                        <td className="px-3 py-2">{m.sunrise}</td>
                        <td className="px-3 py-2">{m.sunset}</td>
                        <td className="px-3 py-2">{m.season}</td>
                        <td className="px-3 py-2">{m.day} / {m.morning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-stone-500">Temperatures are typical ranges for the Jawai area, not forecasts.</p>
            </>
          ),
        },
        {
          id: "plan",
          h2: "How to plan your safaris",
          body: (
            <>
              <p>
                For the best chance of a sighting, do <strong>one evening and one morning safari</strong>: arrive by lunch, take the
                evening safari, stay the night and go out again at dawn. See the{" "}
                <Link to="/jawai-guide/jawai-2-day-itinerary">Jawai 2-day itinerary</Link>, check{" "}
                <Link to="/jawai-guide/jawai-safari-price-2026-27">safari prices for {season}</Link>, or read{" "}
                <Link to="/jawai-guide/what-to-expect-on-jawai-safari">what to expect on your first safari</Link>.
              </p>
            </>
          ),
        },
      ]}
      faqs={faqs}
      updated={now.label}
      updatedIso={updatedIso}
      published="2026-12-20"
    >
      <SafariLinks />
    </GuidePage>
  );
}
