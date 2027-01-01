// Ahmedabad to Jawai: a weekend leopard trip for Gujarat travellers. Road,
// train and a Friday-night / weekend plan.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";
import { SAFARI_TIMES } from "../../lib/season";

const PATH = "/jawai-guide/ahmedabad-to-jawai";

const faqs = [
  {
    q: "How far is Jawai from Ahmedabad?",
    a: "Jawai is about 300 km from Ahmedabad by road, usually 5.5 to 6.5 hours with a tea break.",
  },
  {
    q: "Is there a train from Ahmedabad to Jawai?",
    a: "Yes. Jawai Bandh and Falna stations are on the line from Ahmedabad towards Ajmer, so several trains run from Ahmedabad. Check the latest timings on the railway booking app and tell us your train for pickup.",
  },
  {
    q: "Can I do Jawai in a weekend from Ahmedabad?",
    a: "Yes. Leave on Friday night or early Saturday, take the Saturday evening safari and the Sunday morning safari, and drive back on Sunday afternoon.",
  },
  {
    q: "Is Jawai good for a family weekend from Gujarat?",
    a: "Yes. The drive is manageable, safaris are only 2–3 hours, and stays range from homestays to luxury camps. Many Gujarat families combine Jawai with Mount Abu or Ranakpur.",
  },
];

export default function AhmedabadToJawai() {
  return (
    <GuidePage
      path={PATH}
      title="Ahmedabad to Jawai: Weekend Leopard Safari Trip"
      description="Ahmedabad to Jawai: about 300 km, 5.5–6.5 hours by road or by train to Jawai Bandh or Falna, with a weekend plan for two leopard safaris."
      h1="Ahmedabad to Jawai: A Weekend Leopard Safari"
      intro="Jawai is one of the easiest wildlife weekends from Gujarat. Here is how to get there from Ahmedabad and how to fit two leopard safaris into a weekend."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Ahmedabad to Jawai" }]}
      answer={
        <>
          Jawai is about <strong>300 km from Ahmedabad</strong>, usually <strong>5.5 to 6.5 hours by road</strong>, or a train ride to{" "}
          <strong>Jawai Bandh or Falna</strong> station. For a weekend, arrive by Saturday afternoon for the <strong>evening safari</strong>,
          stay the night, take the <strong>Sunday morning safari</strong> and head home after lunch.
        </>
      }
      facts={[
        ["Distance", "About 300 km by road"],
        ["Drive time", "About 5.5–6.5 hours"],
        ["By train", "To Jawai Bandh or Falna station"],
        ["Weekend plan", "Saturday evening + Sunday morning safari"],
        ["Leave Ahmedabad", "By 8 AM Saturday (or Friday night)"],
        ["Combine with", "Mount Abu, Ranakpur"],
      ]}
      sections={[
        {
          id: "road",
          h2: "By road",
          body: (
            <p>
              Most drivers go north via Palanpur and Abu Road, then up through Sirohi towards Sumerpur and Jawai. It is highway for most of
              the way, with village roads for the last stretch, so try to arrive before dark. A private taxi or your own car both work well;
              take a break around Palanpur or Abu Road.
            </p>
          ),
        },
        {
          id: "train",
          h2: "By train",
          body: (
            <p>
              <strong>Jawai Bandh</strong> station is the closest to the leopard hills, and <strong>Falna</strong> nearby has more trains.
              Both are on the line from Ahmedabad towards Ajmer. An overnight or early train lets you rest before the evening safari. Tell us
              your train number and we will plan the pickup. More options in{" "}
              <Link to="/jawai-guide/how-to-reach-jawai">how to reach Jawai</Link>.
            </p>
          ),
        },
        {
          id: "weekend",
          h2: "A weekend plan",
          body: (
            <ol>
              <li><strong>Saturday:</strong> leave Ahmedabad by 8 AM (or travel Friday night), reach Jawai by 2–2:30 PM, lunch, then the evening safari ({SAFARI_TIMES.evening}).</li>
              <li><strong>Sunday:</strong> morning safari ({SAFARI_TIMES.morning}), breakfast, a short village visit or the reservoir, lunch, and drive home.</li>
              <li><strong>Long weekend:</strong> add the bird watching safari (winter) or a stop at Ranakpur or Mount Abu. See our plans for <Link to="/jawai-guide/diwali-in-jawai">Diwali</Link> and <Link to="/jawai-guide/new-year-in-jawai">New Year</Link>.</li>
            </ol>
          ),
        },
        {
          id: "families",
          h2: "Tips for families from Gujarat",
          body: (
            <ul>
              <li>Winter mornings in open jeeps are cold: bring jackets, caps and a blanket for children.</li>
              <li>Ask your stay about food: most can cook simple vegetarian and Jain meals with notice.</li>
              <li>If you bring your own driver, ask about driver rooms and meals; see <Link to="/jawai-guide/travel-awareness/driver-family-facilities">driver and family facilities</Link>.</li>
              <li>Budget for safaris per jeep, not per person; see <Link to="/jawai-guide/jawai-safari-cost-for-2-4-families">costs for families</Link>.</li>
            </ul>
          ),
        },
        {
          id: "next",
          h2: "Plan it",
          body: (
            <p>
              Estimate your weekend in the <Link to="/price-calculator">price calculator</Link>, check{" "}
              <Link to="/jawai-guide/best-time-to-visit">the best time to visit</Link>, or browse{" "}
              <Link to="/hotels">stays in Jawai</Link>. Coming from Rajasthan instead? See{" "}
              <Link to="/jawai-guide/udaipur-to-jawai">Udaipur to Jawai</Link>.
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
