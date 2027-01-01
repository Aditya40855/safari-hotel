// Udaipur to Jawai: distance, drive time, the Ranakpur / Kumbhalgarh stops,
// day trip vs overnight, and how to time the drive for the evening safari.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";
import { SAFARI_TIMES } from "../../lib/season";

const PATH = "/jawai-guide/udaipur-to-jawai";

const faqs = [
  {
    q: "How far is Jawai from Udaipur?",
    a: "Jawai is about 135–155 km from Udaipur by road, depending on the route, and the drive takes about 3 to 3.5 hours.",
  },
  {
    q: "Can I do Jawai as a day trip from Udaipur?",
    a: "It is possible but tiring: about 6–7 hours of driving for one safari. If you only have a day, leave Udaipur by 11 AM, take the evening safari and drive back after dark. Staying one night in Jawai is far better, because you get an evening and a morning safari.",
  },
  {
    q: "Is it worth stopping at Ranakpur on the way?",
    a: "Yes. The Ranakpur Jain temple is on one of the routes between Udaipur and Jawai and is worth an hour or two. Leave Udaipur early so you still reach Jawai in time for the evening safari.",
  },
  {
    q: "What is the best way to travel from Udaipur to Jawai?",
    a: "A private taxi is the easiest: door to door, with stops where you like. There is no direct train. We can arrange pickup from Udaipur city or Udaipur airport.",
  },
];

export default function UdaipurToJawai() {
  return (
    <GuidePage
      path={PATH}
      title="Udaipur to Jawai: Distance, Route & Day Trip Plan"
      description="Udaipur to Jawai: about 135–155 km and 3–3.5 hours by road. Routes, the Ranakpur stop, day trip vs overnight, and timing for the evening leopard safari."
      h1="Udaipur to Jawai: Distance, Route and How to Plan It"
      intro="Udaipur is the most popular gateway to Jawai. Here is how long the drive takes, what to see on the way and how to time it for the leopard safaris."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Udaipur to Jawai" }]}
      answer={
        <>
          Jawai is about <strong>135–155 km from Udaipur</strong>, roughly <strong>3 to 3.5 hours by road</strong>. The easiest way is a
          private taxi; you can stop at the <strong>Ranakpur Jain temple</strong> on the way. Leave Udaipur by late morning to reach Jawai
          for the evening safari ({SAFARI_TIMES.evening}), and stay one night so you can add the morning safari.
        </>
      }
      facts={[
        ["Distance", "About 135–155 km by road"],
        ["Drive time", "About 3–3.5 hours"],
        ["Best way", "Private taxi; pickup from Udaipur or the airport"],
        ["Stop on the way", "Ranakpur Jain temple; Kumbhalgarh with an early start"],
        ["Leave Udaipur by", "11 AM for the evening safari (by 9 AM with a Ranakpur stop)"],
        ["Ideal stay", "1–2 nights in Jawai"],
      ]}
      sections={[
        {
          id: "routes",
          h2: "The routes from Udaipur",
          body: (
            <>
              <p>There are two common ways to drive, and your driver will pick the better road on the day:</p>
              <ul>
                <li><strong>Via Ranakpur:</strong> through the Aravalli hills past the Ranakpur Jain temple. Scenic, with winding stretches; about 3–3.5 hours without stops.</li>
                <li><strong>Via the highway:</strong> a faster, more open road through Pindwara and Sirohi, then north towards Sumerpur and Jawai.</li>
              </ul>
              <p>The last part passes villages and farm roads, so arrive before dark where you can.</p>
            </>
          ),
        },
        {
          id: "timing",
          h2: "Timing the drive for the safaris",
          body: (
            <>
              <p>
                The evening safari starts {SAFARI_TIMES.evening}, so plan to reach Jawai by about 2:30 PM, check in, have lunch and rest. That
                means leaving Udaipur by around 11 AM, or by 9 AM if you stop at Ranakpur.
              </p>
              <p>
                Stay the night and go out again on the morning safari ({SAFARI_TIMES.morning}), then return to Udaipur after breakfast and
                lunch. See <Link to="/jawai-guide/jawai-safari-timings">safari timings</Link>.
              </p>
            </>
          ),
        },
        {
          id: "day-trip",
          h2: "Day trip or overnight?",
          body: (
            <ul>
              <li><strong>Day trip:</strong> one evening safari and 6–7 hours in a car on the same day. Possible, but you get one chance at a sighting and a late drive back.</li>
              <li><strong>One night (recommended):</strong> evening + morning safari, a calmer pace and a far better chance of seeing a leopard.</li>
              <li><strong>Two nights:</strong> add the bird watching safari, a village visit or a day trip to Kumbhalgarh. In the holidays, see <Link to="/jawai-guide/new-year-in-jawai">New Year in Jawai</Link> and <Link to="/jawai-guide/diwali-in-jawai">Diwali in Jawai</Link>.</li>
            </ul>
          ),
        },
        {
          id: "loop",
          h2: "A three-day loop: Udaipur, Kumbhalgarh, Ranakpur, Jawai",
          body: (
            <ol>
              <li><strong>Day 1:</strong> Udaipur to Kumbhalgarh (about 2.5–3 hours). Explore the fort and its walls; stay nearby.</li>
              <li><strong>Day 2:</strong> Kumbhalgarh to Ranakpur temple, then on to Jawai for the evening safari.</li>
              <li><strong>Day 3:</strong> morning safari, breakfast, drive back to Udaipur or on to Jodhpur.</li>
            </ol>
          ),
        },
        {
          id: "pickup",
          h2: "Pickup from Udaipur city or airport",
          body: (
            <p>
              We can arrange a taxi from your Udaipur hotel or from Udaipur airport straight to your stay in Jawai, and back. Add pickup in
              the <Link to="/price-calculator">price calculator</Link> or ask us on WhatsApp. Coming from elsewhere? See{" "}
              <Link to="/jawai-guide/how-to-reach-jawai">how to reach Jawai</Link> and{" "}
              <Link to="/jawai-guide/ahmedabad-to-jawai">Ahmedabad to Jawai</Link>.
            </p>
          ),
        },
      ]}
      faqs={faqs}
      updated="December 2026"
      updatedIso="2026-12-21"
    >
      <SafariLinks />
    </GuidePage>
  );
}
