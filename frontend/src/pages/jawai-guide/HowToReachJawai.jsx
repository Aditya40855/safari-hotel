import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const faqs = [
  {
    q: "What is the nearest railway station to Jawai?",
    a: "Jawai Bandh railway station is the closest, a short drive from the leopard hills. Falna station nearby has more trains stopping. Both are on the Ahmedabad–Ajmer line.",
  },
  {
    q: "What is the nearest airport to Jawai?",
    a: "Udaipur and Jodhpur airports are the nearest, each about 3 to 3.5 hours away by road. Choose whichever has the better flight from your city.",
  },
  {
    q: "Can I reach Jawai by road?",
    a: "Yes. Jawai is well connected by road from Udaipur, Jodhpur and Ahmedabad. A private taxi is the most comfortable option, and the last stretch passes through villages, so plan to arrive before dark.",
  },
  {
    q: "Do you offer pickup from the station or airport?",
    a: "Yes. Pickup and drop from the railway station or airport can be added to your trip plan; ask us on WhatsApp or add it in the price calculator.",
  },
  {
    q: "How many days do I need in Jawai?",
    a: "Two days and one night is enough for an evening and a morning safari. Three days lets you add a private safari, a village visit and some rest.",
  },
];

export default function HowToReachJawai() {
  return (
    <GuidePage
      path="/jawai-guide/how-to-reach-jawai"
      title="How to Reach Jawai: Nearest Station, Airport & Distances"
      description="How to reach Jawai: nearest stations Jawai Bandh and Falna with direct trains from Delhi and Mumbai, Udaipur and Jodhpur airports 3–3.5 hours away, and pickup."
      h1="How to Reach Jawai: Train, Flight and Road"
      intro="Jawai sits in the Pali district of Rajasthan, between Udaipur and Jodhpur, near the town of Sumerpur. Here is how to get there and what to plan for."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "How to reach Jawai" }]}
      answer={
        <>
          The easiest way to reach Jawai is by train to <strong>Jawai Bandh</strong> or <strong>Falna</strong> station, or by flight
          to <strong>Udaipur</strong> or <strong>Jodhpur</strong> and then about 3 to 3.5 hours by road. We can arrange pickup from
          the station or airport. Plan to arrive by afternoon so you can join the evening safari.
        </>
      }
      facts={[
        ["Location", "Jawai, Pali district, Rajasthan, near Sumerpur"],
        ["Nearest stations", "Jawai Bandh, Falna"],
        ["Nearest airports", "Udaipur, Jodhpur (about 3–3.5 hours by road)"],
        ["From Ahmedabad", "About 5.5–6.5 hours by road (about 300 km)"],
        ["Pickup", "Station or airport pickup on request"],
        ["Ideal stay", "2 days / 1 night or longer"],
      ]}
      sections={[
        {
          id: "by-train",
          h2: "How to reach Jawai by train",
          body: (
            <>
              <p>
                Train is often the simplest option. <strong>Jawai Bandh</strong> station is the closest to the leopard hills, and{" "}
                <strong>Falna</strong> is a larger stop nearby with more trains. Both lie on the line between Ahmedabad and Ajmer, so
                there are direct trains from Delhi, Jaipur, Ajmer, Ahmedabad and Mumbai.
              </p>
              <p>
                Overnight trains work well: you arrive in the morning, rest, and go out on the evening safari. Check the latest
                timings on the railway booking app, and tell us your train so we can plan the pickup.
              </p>
            </>
          ),
        },
        {
          id: "by-air",
          h2: "How to reach Jawai by flight",
          body: (
            <>
              <p>
                The nearest airports are <strong>Udaipur</strong> and <strong>Jodhpur</strong>. From either one, the drive to Jawai
                takes about 3 to 3.5 hours. Udaipur often suits travellers from Mumbai and Delhi; Jodhpur works well if you are
                combining Jawai with the rest of Marwar.
              </p>
              <p>Book a morning flight if you want to make the evening safari on the same day.</p>
            </>
          ),
        },
        {
          id: "by-road",
          h2: "How to reach Jawai by road",
          body: (
            <>
              <p>Jawai is well connected by highway. Approximate driving times:</p>
              <ul>
                <li>Udaipur to Jawai: about 3 to 3.5 hours (<Link to="/jawai-guide/udaipur-to-jawai">route and stops</Link>)</li>
                <li>Jodhpur to Jawai: about 3 to 3.5 hours</li>
                <li>Ahmedabad to Jawai: about 5.5 to 6.5 hours (<Link to="/jawai-guide/ahmedabad-to-jawai">weekend plan</Link>)</li>
              </ul>
              <p>
                The last part of the drive runs through villages and farmland. Drive in daylight where you can, watch for cattle
                on the road, and keep our number handy. If you bring your own driver, see{" "}
                <Link to="/jawai-guide/travel-awareness/driver-family-facilities">facilities for drivers and family</Link>.
              </p>
            </>
          ),
        },
        {
          id: "pickup",
          h2: "Pickup and drop",
          body: (
            <p>
              We can pick you up from the railway station or airport and drop you back after your trip. Add "Pickup & drop" in the{" "}
              <Link to="/price-calculator">price calculator</Link> or ask us on WhatsApp with your arrival time.
            </p>
          ),
        },
        {
          id: "when",
          h2: "When to plan your trip",
          body: (
            <p>
              October to March is the best season for pleasant weather and frequent sightings, and safaris run all year. See the{" "}
              <Link to="/jawai-guide/best-time-to-visit">best time to visit Jawai</Link> and our{" "}
              <Link to="/jawai-guide/jawai-2-day-itinerary">2-day Jawai itinerary</Link> to plan your days.
            </p>
          ),
        },
      ]}
      faqs={faqs}
      updated="December 2026"
      updatedIso="2026-12-11"
    >
      <SafariLinks />
    </GuidePage>
  );
}
