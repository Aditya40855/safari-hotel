// Jawai safari rules (2026): the High Court order and the forest department's
// draft SOP for leopard tourism, what it means for visitors, and the ethics we
// follow. Written carefully: the SOP's final text may differ, so details are
// given as "reported" and visitors are pointed to what does not change.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const PATH = "/jawai-guide/jawai-safari-rules";

const faqs = [
  {
    q: "Is the Jawai leopard safari legal?",
    a: "Yes. Leopard safaris in Jawai run on village tracks and private and revenue land around the hills. In 2026 the authorities moved to regulate them more strictly, with registered vehicles and rules on behaviour near leopards, rather than to stop them.",
  },
  {
    q: "Is Jawai a national park or sanctuary?",
    a: "No. Jawai is not a national park or wildlife sanctuary. Parts of it are notified by the Rajasthan Forest Department as the Jawai Bandh Leopard Conservation Reserve, and the leopards live among villages and farms.",
  },
  {
    q: "Are night safaris allowed in Jawai?",
    a: "No. Night safaris are among the activities reported as serious violations under the draft rules, and we do not run them. Safaris run in the morning and evening light.",
  },
  {
    q: "Can I fly a drone in Jawai?",
    a: "Do not fly drones near leopard caves or during a safari. Drone use near leopard caves is reported as a serious violation, and drones disturb leopards and birds.",
  },
  {
    q: "How do I know my safari operator follows the rules?",
    a: "Ask whether the jeep is registered for Jawai safaris, whether it carries the required tracking, and how they behave at a sighting: no baiting, no chasing, no blocking a leopard's path, engines off and voices low. A genuine operator answers clearly.",
  },
];

export default function JawaiSafariRules() {
  return (
    <GuidePage
      path={PATH}
      title="Jawai Safari Rules 2026: New Leopard Tourism SOP"
      description="Jawai safari rules 2026: the High Court order and draft SOP (registered GPS jeeps; no night safaris, baiting or drones) and what it means for visitors."
      h1="Jawai Safari Rules 2026: What Changed and What It Means for You"
      intro="In 2026 Rajasthan moved to regulate leopard tourism in Jawai. Here is what has been reported, what it means when you book, and the rules every good safari follows anyway."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Safari rules 2026" }]}
      answer={
        <>
          After a <strong>Rajasthan High Court order in 2026</strong>, the forest department drafted a{" "}
          <strong>Standard Operating Procedure (SOP)</strong> for leopard tourism in Jawai. Reported points include{" "}
          <strong>registered safari jeeps with forest-department-approved GPS</strong>, a pause on new tourism licences and construction, and
          bans on <strong>night safaris, baiting, noise and drones near leopard caves</strong>. For visitors, it means booking a registered
          operator and expecting calm, respectful sightings. Safaris themselves continue.
        </>
      }
      facts={[
        ["Status", "Draft SOP after a 2026 High Court order; final text may differ"],
        ["Vehicles", "Registered jeeps with approved GPS (reported)"],
        ["Not allowed", "Night safaris, baiting, noise, drones near caves"],
        ["Where it applies", "Forest, revenue, community and private land in leopard areas (reported)"],
        ["New licences", "Paused until further orders (reported)"],
        ["Protection", "Jawai Bandh Leopard Conservation Reserve (notified 2010, extended 2018)"],
      ]}
      sections={[
        {
          id: "why",
          h2: "Why Jawai needed rules",
          body: (
            <p>
              Jawai's leopards live outside a national park, in caves in granite hills between villages, farms and temples. That openness
              is what makes Jawai special, but as tourism grew, more jeeps crowded the same hills, some at night, some with lights or noise,
              and new resorts came up close to leopard areas. In 2026 the Rajasthan High Court took up the issue and the state moved to
              bring safaris under one set of rules.
            </p>
          ),
        },
        {
          id: "what",
          h2: "What the draft SOP reportedly includes",
          body: (
            <>
              <ul>
                <li><strong>Registration:</strong> only safari vehicles registered with a Jawai safari and eco-tourism coordination committee may operate.</li>
                <li><strong>GPS tracking:</strong> each registered vehicle carries a tracker approved by the forest department.</li>
                <li><strong>Serious violations:</strong> night safaris, baiting wildlife, noise disturbance and flying drones near leopard caves.</li>
                <li><strong>Wider area:</strong> the rules cover not only forest land but also revenue land, community grazing land and private land on leopard movement routes.</li>
                <li><strong>Licences and building:</strong> no new tourism licences or construction until further orders, and the court restricted new commercial projects close to the notified conservation reserves.</li>
              </ul>
              <p className="text-sm text-stone-500">
                These points come from news reports on the court order and the draft SOP. Details such as distances and hours may change in
                the final rules. We update this page when they are published.
              </p>
            </>
          ),
        },
        {
          id: "visitors",
          h2: "What it means for you as a visitor",
          body: (
            <ul>
              <li><strong>Book a registered operator.</strong> Cheap rides offered on the roadside may not be allowed to operate.</li>
              <li><strong>Safaris run in daylight.</strong> Morning and evening drives continue; there are no night drives.</li>
              <li><strong>Sightings are watched from a distance.</strong> No getting out near caves, no spotlights, no calling or feeding animals.</li>
              <li><strong>Leave the drone at home</strong> for safaris, and ask before flying one anywhere near the hills.</li>
              <li><strong>Prices may reflect compliance.</strong> Registered jeeps, trained trackers and tracking equipment cost more than an informal ride.</li>
            </ul>
          ),
        },
        {
          id: "how-we-work",
          h2: "How we run our safaris",
          body: (
            <>
              <p>Whatever the final wording, these are the rules we already follow on every drive:</p>
              <ul>
                <li>No baiting, no luring with sounds, and no chasing or surrounding a leopard.</li>
                <li>Engines off and voices low at a sighting; we leave when the leopard moves away.</li>
                <li>We never block a leopard's path to its cave, water or the herders' flocks.</li>
                <li>Morning and evening light only; no night drives.</li>
                <li>Respect for the villages: slow driving, no littering, and photos of people only with permission.</li>
              </ul>
              <p>
                See <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari">how to book a genuine Jawai safari</Link> and the{" "}
                <Link to="/jawai-guide/travel-awareness/jawai-safari-safety">Jawai safari safety guide</Link>.
              </p>
            </>
          ),
        },
        {
          id: "good-for-leopards",
          h2: "Why the rules are good news",
          body: (
            <p>
              Fewer, better-behaved jeeps mean calmer leopards, and calm leopards stay on the rocks longer. That makes for better sightings and
              photographs. The rules also protect the Rabari herders and villages who make coexistence possible; read{" "}
              <Link to="/jawai-guide/rabari-shepherds-and-leopards">how the Rabari live with leopards</Link>.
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
