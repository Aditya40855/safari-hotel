// The Rabari herders and Jawai's leopards: how people and big cats share the
// hills, why it works, and how visitors can be respectful guests.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const PATH = "/jawai-guide/rabari-shepherds-and-leopards";

const faqs = [
  {
    q: "Who are the Rabari of Jawai?",
    a: "The Rabari are a pastoral community of western India who herd sheep, goats, cattle and camels. In Jawai the men are often recognised by their white clothes and red turbans, and the community has grazed these granite hills for generations.",
  },
  {
    q: "Do leopards attack people in Jawai?",
    a: "Attacks on people in Jawai are very rare. Leopards here are used to herders and villages and avoid people. They do sometimes take livestock, which the community has long accepted as part of living in the hills.",
  },
  {
    q: "Why do Jawai's people tolerate leopards?",
    a: "Partly faith and tradition: many hill caves hold temples, and leopards are seen as part of that sacred landscape. Partly long experience: herders know the leopards' routines and keep their flocks safe at night. Tourism also now gives local families jobs as drivers, trackers and hosts.",
  },
  {
    q: "Can I visit a Rabari village?",
    a: "Yes, with a local guide and with respect. Ask before taking photos of people, dress modestly, do not enter homes or pens unless invited, and keep the visit short.",
  },
];

export default function RabariAndLeopards() {
  return (
    <GuidePage
      path={PATH}
      title="Rabari Shepherds and Leopards: How Jawai Coexists"
      description="How Rabari herders and wild leopards share Jawai's granite hills: faith, hill temples, livestock, why attacks are rare, and how to visit villages respectfully."
      h1="The Rabari and the Leopards of Jawai"
      intro="Jawai's leopards are famous because they live among people. The story of the Rabari herders is the story of how that works."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Rabari and leopards" }]}
      answer={
        <>
          In Jawai, wild leopards share the granite hills with the <strong>Rabari</strong>, a herding community known for red turbans and
          flocks of sheep, goats and camels. Many hill caves hold <strong>temples</strong>, leopards are treated as part of that landscape,
          and herders know their routines. Leopards occasionally take livestock, but <strong>attacks on people are very rare</strong>. That
          tolerance is why you can see leopards here outside any national park.
        </>
      }
      facts={[
        ["Community", "Rabari pastoralists (herders)"],
        ["Herds", "Sheep, goats, cattle, camels"],
        ["Shared space", "Granite hills, caves, grazing land, temples"],
        ["Conflict", "Occasional livestock losses; attacks on people very rare"],
        ["Visiting", "With a local guide; ask before photos"],
      ]}
      sections={[
        {
          id: "who",
          h2: "Who the Rabari are",
          body: (
            <p>
              The Rabari are a pastoral community found across Rajasthan and Gujarat. Around Jawai, families graze their flocks on the
              slopes between the granite hills and the fields, often walking out at first light and returning before dark. Their red
              turbans, silver jewellery and herds moving across the rocks are as much a part of a Jawai safari as the leopards.
            </p>
          ),
        },
        {
          id: "how",
          h2: "How people and leopards share the hills",
          body: (
            <>
              <p>
                Leopards in Jawai rest by day in caves and on rocky ledges, and move at dawn, dusk and night. Herders graze by day and pen
                their animals at night. The two routines overlap only at the edges of the day, which is exactly when safaris go out.
              </p>
              <ul>
                <li><strong>Knowledge:</strong> herders know which hills leopards use and keep flocks away from cave mouths.</li>
                <li><strong>Faith:</strong> many caves hold small temples, and the leopard is seen as part of that sacred landscape.</li>
                <li><strong>Acceptance:</strong> an occasional goat or sheep taken by a leopard is treated as a cost of living in the hills.</li>
              </ul>
            </>
          ),
        },
        {
          id: "temples",
          h2: "Leopards and hill temples",
          body: (
            <p>
              Some of the best-known leopard sightings in Jawai happen near temples on the rocks: steps, a painted shrine, a priest ringing
              a bell, and a leopard resting on a boulder above. Leopards and worshippers use the same hills at different hours. If you visit
              a temple, go in daylight, remove your shoes where asked and follow your guide.
            </p>
          ),
        },
        {
          id: "tourism",
          h2: "What tourism changes",
          body: (
            <p>
              Safaris bring income to the villages: jobs as drivers, trackers, cooks and hosts, and reasons to keep the hills wild. They also
              bring pressure, more vehicles and new buildings, which is why Rajasthan began regulating leopard tourism in 2026 (see{" "}
              <Link to="/jawai-guide/jawai-safari-rules">Jawai safari rules 2026</Link>). Local, small-group safaris keep the benefits in the
              villages and the disturbance low.
            </p>
          ),
        },
        {
          id: "visit",
          h2: "How to be a good guest",
          body: (
            <ul>
              <li>Ask before photographing people, especially women and children.</li>
              <li>Do not enter homes, pens or temples unless invited, and remove shoes where asked.</li>
              <li>Give way to flocks on the road; slow down and switch off music.</li>
              <li>Buy local: tea, a meal or crafts from the village are welcome.</li>
              <li>Never ask anyone to show you a leopard's cave on foot.</li>
            </ul>
          ),
        },
        {
          id: "see",
          h2: "See it for yourself",
          body: (
            <p>
              On an <Link to="/safaris/evening-leopard-safari">evening safari</Link> you will often pass herders bringing their flocks home as
              leopards wake up on the rocks above. Add a village visit to your plan; see{" "}
              <Link to="/jawai-guide/things-to-do-in-jawai">things to do in Jawai</Link>,{" "}
              <Link to="/jawai-guide/diwali-in-jawai">Diwali in the villages of Jawai</Link> and{" "}
              <Link to="/jawai-guide/why-jawai-safari-feels-personal">why a Jawai safari feels personal</Link>.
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
