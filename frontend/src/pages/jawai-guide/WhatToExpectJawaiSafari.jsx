import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const faqs = [
  {
    q: "How long is a Jawai leopard safari?",
    a: "Morning and evening safaris take about 2 to 3 hours. The Special Private Safari takes about 5 hours.",
  },
  {
    q: "How many people fit in one safari jeep?",
    a: "One open jeep seats up to 7 people. The price is for the whole jeep, so a group of 1 to 7 pays the same.",
  },
  {
    q: "Am I guaranteed to see a leopard in Jawai?",
    a: "No one can guarantee a sighting of a wild animal, but Jawai has a high chance of leopard sightings. Doing one evening and one morning safari gives you the best chance.",
  },
  {
    q: "What should I wear on a Jawai safari?",
    a: "Earth-coloured clothes, closed shoes, and a warm layer for October to March mornings. In summer, wear a cap, sunglasses and light cotton.",
  },
  {
    q: "Is a Jawai safari safe for children and older people?",
    a: "Yes, as long as everyone stays seated in the jeep and follows the guide. Tell us about young children or older family members when you book so we can plan around them.",
  },
];

export default function WhatToExpectJawaiSafari() {
  return (
    <GuidePage
      path="/jawai-guide/what-to-expect-on-jawai-safari"
      title="Your First Jawai Safari: What to Expect & What to Wear"
      description="What to expect on a Jawai leopard safari: timings, the open jeep, what to wear and carry, safety rules, sightings and how booking works. For first-timers."
      h1="Your First Jawai Leopard Safari: What to Expect"
      intro="New to Jawai? Here is how a leopard safari works from booking to the drive back, what to wear and carry, and how to make the most of it."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "What to expect on safari" }]}
      answer={
        <>
          A Jawai leopard safari is a <strong>2- to 3-hour drive in an open jeep</strong> (up to 7 people) through the granite hills,
          around sunrise or into sunset, with a local driver and tracker who scan the rocks for leopards. Wear earth-coloured
          clothes and closed shoes, carry water and a warm layer in winter, and stay seated and quiet during sightings.
        </>
      }
      facts={[
        ["Duration", "About 2–3 hours (private safari about 5)"],
        ["Vehicle", "Open jeep, up to 7 people"],
        ["Timings", <>Morning 5:30–6:00 AM, evening 3:30–4:00 PM (<Link to="/jawai-guide/jawai-safari-timings">safari timings</Link>)</>],
        ["Price", "Per jeep: ₹3,600–₹5,600 (private ₹5,000–₹7,000)"],
        ["Wear", "Earth tones, closed shoes, warm layer Oct–Mar"],
        ["Sightings", "Frequent, never guaranteed"],
      ]}
      sections={[
        {
          id: "booking",
          h2: "Before the safari: booking and pickup",
          body: (
            <ol>
              <li>Send a free booking request on the safari page, or WhatsApp us.</li>
              <li>We call or WhatsApp to confirm your slot, then a small confirmation amount secures the jeep.</li>
              <li>The day before, we share your pickup time and place.</li>
            </ol>
          ),
        },
        {
          id: "the-drive",
          h2: "During the drive",
          body: (
            <>
              <p>
                You ride in an open jeep through the granite hills and village tracks around the Jawai dam. The tracker reads the
                hillsides, listens for alarm calls from birds and langurs, and checks the spots where leopards usually rest. When a
                leopard is spotted, the driver stops at a calm distance so everyone gets a clear view.
              </p>
              <p>
                Along the way you will see Rabari herders with their flocks, small hill temples and plenty of birds. Read about the{" "}
                <Link to="/jawai-guide/jawai-safari-routes">Jawai safari routes</Link>.
              </p>
            </>
          ),
        },
        {
          id: "what-to-wear",
          h2: "What to wear",
          body: (
            <ul>
              <li>Earth-coloured clothes (khaki, olive, brown, grey); avoid bright colours.</li>
              <li>Closed, comfortable shoes.</li>
              <li>October to March: a jacket or warm layer for the morning safari; it is cold in an open jeep.</li>
              <li>April to June: a cap, sunglasses and light cotton clothes.</li>
            </ul>
          ),
        },
        {
          id: "what-to-carry",
          h2: "What to carry",
          body: (
            <ul>
              <li>Drinking water.</li>
              <li>Binoculars, if you have them.</li>
              <li>
                A camera with a zoom lens or a phone with good zoom. See the{" "}
                <Link to="/jawai-guide/jawai-safari-photography-guide">Jawai photography guide</Link>.
              </li>
              <li>Sunscreen and a scarf for dust.</li>
              <li>A charged phone with our number saved.</li>
            </ul>
          ),
        },
        {
          id: "rules",
          h2: "Safety and good manners",
          body: (
            <>
              <ul>
                <li>Stay seated inside the jeep at all times.</li>
                <li>Keep your voice low during a sighting and never call out to a leopard.</li>
                <li>No flash photography at the animals.</li>
                <li>Follow the driver and tracker; they decide where and how close to go.</li>
                <li>Respect village homes, temples and herders' animals.</li>
              </ul>
              <p>
                More in the <Link to="/jawai-guide/travel-awareness/jawai-safari-safety">Jawai safari safety guide</Link>.
              </p>
            </>
          ),
        },
        {
          id: "sightings",
          h2: "Will you see a leopard?",
          body: (
            <p>
              Jawai has frequent leopard sightings, but these are wild animals and no one can promise one. Your chances are best
              if you do an evening and a morning safari, and in the October to March season. See the{" "}
              <Link to="/jawai-guide/best-time-to-visit">best time to visit Jawai</Link> and our{" "}
              <Link to="/jawai-guide/jawai-2-day-itinerary">2-day itinerary</Link>.
            </p>
          ),
        },
        {
          id: "cancellation",
          h2: "If your plans change",
          body: (
            <p>
              Cancel at least 24 hours before a weekday safari or 2 days before a Saturday or Sunday safari for a full refund
              within 48 hours, or move the amount to another safari. See the <Link to="/legal#refund">refund policy</Link>.
            </p>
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
