import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const faqs = [
  {
    q: "Is 2 days enough for Jawai?",
    a: "Yes. Two days and one night gives you an evening safari and a morning safari, which are the two best chances to see leopards, plus time for a village visit.",
  },
  {
    q: "How many safaris should I do in Jawai?",
    a: "At least two: one evening and one morning. Leopards behave differently at each time, so two drives roughly double your chances of a good sighting.",
  },
  {
    q: "How much does a 2-day Jawai trip cost?",
    a: "Two jeep safaris cost about ₹7,200–₹11,200 in total (per jeep, up to 7 people), plus your stay, meals and transport. Use the price calculator for an estimate for your group.",
  },
  {
    q: "What else can I do in Jawai besides safaris?",
    a: "Visit Rabari villages and hill temples, watch birds around the Jawai dam, enjoy a bonfire evening, or celebrate a birthday or anniversary in the hills.",
  },
];

export default function JawaiItinerary() {
  return (
    <GuidePage
      path="/jawai-guide/jawai-2-day-itinerary"
      title="Jawai 2-Day Itinerary: Leopard Safaris & Village Life"
      description="A simple 2-day Jawai itinerary: evening and morning leopard safaris, a Rabari village visit, bird watching and where to fit them in. With costs and tips."
      h1="Jawai 2-Day Itinerary: Leopard Safaris and Village Life"
      intro="Two days is the sweet spot for a first visit to Jawai. This plan fits two leopard safaris, a village visit and time to rest, with an optional third day."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "2-day itinerary" }]}
      answer={
        <>
          Arrive on day 1 by afternoon and go on the <strong>evening leopard safari</strong>. On day 2, take the{" "}
          <strong>morning leopard safari</strong> at sunrise, then visit a Rabari village and the hill temples before you leave.
          Two safaris cost about ₹7,200–₹11,200 in total per jeep (up to 7 people).
        </>
      }
      facts={[
        ["Days", "2 days / 1 night (3 days if you can)"],
        ["Safaris", "1 evening + 1 morning"],
        ["Safari length", "About 2–3 hours each"],
        ["Safari cost", "About ₹3,600–₹5,600 per jeep, per safari"],
        ["Best season", "October to March"],
        ["Getting there", "Train, or fly to Udaipur / Jodhpur"],
      ]}
      sections={[
        {
          id: "day-1",
          h2: "Day 1: Arrive and evening leopard safari",
          body: (
            <ul>
              <li>
                <strong>Morning to early afternoon:</strong> travel to Jawai. See{" "}
                <Link to="/jawai-guide/how-to-reach-jawai">how to reach Jawai</Link>.
              </li>
              <li>
                <strong>Afternoon:</strong> check in, have lunch and rest. We confirm your pickup time on WhatsApp.
              </li>
              <li>
                <strong>Late afternoon to sunset:</strong> the <Link to="/safaris/evening-leopard-safari">Evening Leopard Safari</Link>.
                As the heat drops, leopards leave their caves and move across the rocks. The sunset over the granite hills is a
                highlight on its own.
              </li>
              <li>
                <strong>Evening:</strong> dinner, and a bonfire evening if you have asked for one.
              </li>
            </ul>
          ),
        },
        {
          id: "day-2",
          h2: "Day 2: Morning safari and Rabari villages",
          body: (
            <ul>
              <li>
                <strong>Sunrise:</strong> the <Link to="/safaris/morning-leopard-safari">Morning Leopard Safari</Link>. Leopards often
                sit out on the rocks to catch the first warm light, and the soft light is the best for photos.
              </li>
              <li>
                <strong>Late morning:</strong> breakfast, then a visit to a Rabari village and the hill temples to see how people and
                leopards share this land.
              </li>
              <li>
                <strong>Afternoon:</strong> check out and travel on, or stay for day 3.
              </li>
            </ul>
          ),
        },
        {
          id: "day-3",
          h2: "Optional day 3: Private safari and birds",
          body: (
            <p>
              With a third day, book the <Link to="/safaris/special-private-safari">Special Private Safari</Link>: your own jeep and
              guide for about 5 hours, at your own pace. Or try the <Link to="/safaris/bird-watching-safari">Bird Watching Safari</Link>{" "}
              around the Jawai dam.
            </p>
          ),
        },
        {
          id: "budget",
          h2: "What it costs",
          body: (
            <>
              <p>
                Safaris are priced per jeep (up to 7 people), not per person. Two safaris cost about ₹7,200–₹11,200 in total;
                add a private safari at about ₹5,000–₹7,000 per jeep. Stay, meals and transport are extra and depend on the stay
                you choose.
              </p>
              <p>
                Get an estimate for your group with the <Link to="/price-calculator">price calculator</Link>, or read the{" "}
                <Link to="/jawai-guide/safari-pricing-guide">Jawai safari cost guide</Link>.
              </p>
            </>
          ),
        },
        {
          id: "tips",
          h2: "Tips for your trip",
          body: (
            <ul>
              <li>Book the evening safari first: if the first drive is quiet, the morning drive is your second chance.</li>
              <li>October to March mornings are cold in an open jeep; carry a warm layer.</li>
              <li>
                Coming in the holidays? There is a ready plan for <Link to="/jawai-guide/new-year-in-jawai">New Year in Jawai</Link> and one for{" "}
                <Link to="/jawai-guide/diwali-in-jawai">Diwali in Jawai</Link>.
              </li>
              <li>
                Read <Link to="/jawai-guide/what-to-expect-on-jawai-safari">what to expect on your first safari</Link> before you go.
              </li>
            </ul>
          ),
        },
      ]}
      faqs={faqs}
      updated="December 2026"
      updatedIso="2026-12-20"
    >
      <SafariLinks />
    </GuidePage>
  );
}
