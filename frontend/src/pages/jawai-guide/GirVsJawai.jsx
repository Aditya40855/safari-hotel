import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks, CompareTable } from "../../components/GuidePage";

// Gir (lions) vs Jawai (leopards). Gir figures are what was published for the
// 2026–27 season; the page tells readers to confirm on the official site.
const GIR_OFFICIAL = "https://girlion.gujarat.gov.in";

const faqs = [
  {
    q: "Can you see lions in Jawai?",
    a: "No. Jawai has leopards, not lions or tigers. Wild Asiatic lions live only in Gujarat's Saurashtra region, in and around Gir.",
  },
  {
    q: "Can you see leopards in Gir?",
    a: "Yes, Gir has leopards too, but safaris there are planned around lions and leopard sightings are less predictable. If leopards are the goal, Jawai is the better bet.",
  },
  {
    q: "Is Gir open in the monsoon?",
    a: "The Gir Jungle Trail closes every year from 16 June to 15 October. Devalia Safari Park usually stays open (it is normally closed on Wednesdays), and Jawai runs safaris all year.",
  },
  {
    q: "How much does a Gir safari cost?",
    a: "For Indian visitors the Jungle Trail permit is about ₹800 per jeep on weekdays and ₹1,000 on weekends and festivals, plus the jeep (about ₹2,500–₹4,500) and the guide (about ₹400–₹700), paid at Sasan. Fees were under review in 2026, so check the official site before you book.",
  },
  {
    q: "Where do I book Gir safari permits?",
    a: "Only on the Gujarat Forest Department's official site, girlion.gujarat.gov.in. Avoid look-alike websites and agents who promise guaranteed permits.",
  },
  {
    q: "How far is Gir from Jawai?",
    a: "About 650 km by road, or 11 to 13 hours of driving. Most people break the journey in Ahmedabad, which is about 300 km (5.5 to 6.5 hours) from Jawai.",
  },
  {
    q: "Which is better for a first safari, Gir or Jawai?",
    a: "Both work. Gir has set routes and timed slots and suits travellers in Gujarat who want lions. Jawai is open all year with flexible drives and suits travellers in Rajasthan who want leopards.",
  },
  {
    q: "Do you book Gir safaris?",
    a: "No. We run leopard safaris in Jawai only. For Gir, book directly on the official site.",
  },
];

export default function GirVsJawai() {
  return (
    <GuidePage
      path="/jawai-guide/gir-vs-jawai"
      title="Gir vs Jawai: Lion or Leopard Safari? (2026–27 Guide)"
      description="Gir or Jawai? Gir permits, fees, safari timings and the June–October closure, how it compares with Jawai's leopards, and how to see both in one trip."
      h1="Gir vs Jawai: Lion Safari or Leopard Safari?"
      intro="Gir is the only place where Asiatic lions live in the wild. Jawai is India's best-known leopard landscape outside a national park. Here is how a Gir safari works, what it costs, when it runs, and how it compares with Jawai, from a team that runs safaris in Jawai."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Gir vs Jawai" }]}
      answer={
        <>
          Choose <strong>Gir</strong> if seeing wild Asiatic lions is the goal: book a Gir Jungle Trail permit on the official site for any
          date from 16 October to 15 June. Choose <strong>Jawai</strong> for leopards on open granite hills, with flexible routes, all year.
          With 5 to 6 days you can do both: they are about 650 km apart, best split with a night in Ahmedabad.
        </>
      }
      facts={[
        ["Gir's big cat", "Asiatic lion (leopards too)"],
        ["Jawai's big cat", "Leopard (no lions or tigers)"],
        ["Gir Jungle Trail", "Open 16 October – 15 June"],
        ["Jawai safaris", "All year, morning and evening"],
        ["Gir permit, Indian visitors", "About ₹800 weekdays, ₹1,000 weekends, per jeep, plus jeep and guide"],
        ["Gir to Jawai", "About 650 km, 11–13 hours by road"],
      ]}
      sections={[
        {
          id: "at-a-glance",
          h2: "Gir and Jawai at a glance",
          body: (
            <CompareTable
              caption="Gir and Jawai safaris compared"
              head={["Feature", "Gir (Gujarat)", "Jawai (Rajasthan)"]}
              rows={[
                ["Main animal", "Asiatic lion", "Leopard"],
                ["Also seen", "Leopard, spotted deer, sambar, nilgai, crocodiles", "Crocodiles, hyenas, winter birds at Jawai Dam"],
                ["Landscape", "Dry teak forest and grassland", "Granite hills, villages, temples, a large reservoir"],
                ["Season", "16 October – 15 June (trail closed in the monsoon)", "All year"],
                ["How you book", "Online permit on the official site", "With a local safari operator"],
                ["Safari format", "Three timed slots a day on set routes", "Morning and evening drives that follow the leopards"],
                ["Jeep", "Up to 6 visitors", "Up to 7 people"],
                ["Rough cost per jeep", "₹3,700–₹6,200 for Indian visitors (permit, jeep, guide)", "₹3,600–₹5,600; private ₹5,000–₹7,000"],
                ["Crowds", "Moderate, busy on holidays", "Low"],
              ]}
            />
          ),
        },
        {
          id: "gir-lions",
          h2: "Why Gir matters: the last wild Asiatic lions",
          body: (
            <>
              <p>
                Asiatic lions once ranged from the Middle East across north India. Today they survive in the wild only in Saurashtra, in
                and around Gir. The 2025 lion census counted <strong>891 lions</strong>, up from 674 in 2020, and a large share now live
                outside the sanctuary, in farmland, scrub and along the coast.
              </p>
              <p>
                Gir is also home to leopards, spotted deer, sambar, nilgai and marsh crocodiles. Maldhari herders still live in small
                settlements inside the forest with their buffaloes, much as Rabari shepherds live alongside the leopards of Jawai (see{" "}
                <Link to="/jawai-guide/rabari-shepherds-and-leopards">Rabari shepherds and leopards</Link>).
              </p>
            </>
          ),
        },
        {
          id: "gir-safaris",
          h2: "Gir safari options",
          body: (
            <ul>
              <li>
                <strong>Gir Jungle Trail (Sasan Gir):</strong> the main safari, a drive of about three hours in a permitted open jeep along
                set routes through the sanctuary. This is where most lion sightings happen. Open 16 October to 15 June.
              </li>
              <li>
                <strong>Devalia Safari Park (Gir Interpretation Zone):</strong> a fenced part of the forest near Sasan with a shorter drive.
                Lions are easier to find here, so it is a useful backup when Jungle Trail permits are sold out or during the monsoon
                closure. It is usually closed on Wednesdays.
              </li>
              <li>
                <strong>Ambardi Safari Park:</strong> a similar fenced park near Dhari, on the eastern side of Gir, often quieter than Sasan.
              </li>
            </ul>
          ),
        },
        {
          id: "permits",
          h2: "Gir permits, fees and how to book",
          body: (
            <>
              <p>
                Book only on the Gujarat Forest Department's official site,{" "}
                <a href={GIR_OFFICIAL} target="_blank" rel="noopener noreferrer">girlion.gujarat.gov.in</a>. Look-alike websites and agents
                selling "guaranteed" permits are common, so check the address before you pay.
              </p>
              <ul>
                <li>
                  <strong>Permit:</strong> one permit covers one jeep of up to 6 visitors. For Indian visitors it is about ₹800 on weekdays and
                  ₹1,000 on weekends and festivals; foreign visitors pay much more (about ₹5,600 and ₹7,000).
                </li>
                <li>
                  <strong>Jeep and guide:</strong> paid separately at Sasan, roughly ₹2,500–₹4,500 for the jeep and ₹400–₹700 for the guide.
                </li>
                <li>
                  <strong>Fee changes:</strong> a fee revision was under discussion in 2026, so confirm the current rate on the official site.
                </li>
                <li>
                  <strong>Book early:</strong> permits for weekends, Diwali and the Christmas–New Year week sell out fast. Carry the same photo
                  ID you booked with.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "timings",
          h2: "Gir safari timings and the best season",
          body: (
            <>
              <p>
                The Gir Jungle Trail is closed every year from <strong>16 June to 15 October</strong> for the monsoon and the breeding season.
                The 2026–27 season runs from 16 October 2026 to 15 June 2027.
              </p>
              <p>
                There are three slots a day, and the times shift with the season: roughly 6:45–9:45, 8:30–11:30 and 3:00–6:00 PM from
                October to February, and about 6:00–9:00, 8:30–11:30 and 4:00–7:00 PM from March to mid-June. Always go by the time printed
                on your permit.
              </p>
              <p>
                December to February is the most comfortable time. March to May is hot, but the forest thins out and lions rest close to
                water, so many photographers prefer it.
              </p>
            </>
          ),
        },
        {
          id: "jawai-different",
          h2: "How a Jawai safari is different",
          body: (
            <>
              <p>
                <strong>Leopards, not lions.</strong> Jawai's leopards live on granite hills among villages, temples and farmland, with
                crocodiles and winter birds at Jawai Dam. There are no lions or tigers here.
              </p>
              <p>
                <strong>No fixed zones.</strong> Jawai is not a national park, so drives go where the leopards are, morning and evening, all
                year. Safaris follow the 2026 rules for leopard tourism: registered GPS-tracked jeeps, no night safaris, no baiting and no
                drones (see <Link to="/jawai-guide/jawai-safari-rules">Jawai safari rules</Link>).
              </p>
              <p>
                <strong>Simple pricing.</strong> Morning and evening safaris cost about ₹3,600–₹5,600 per jeep for up to 7 people, and the
                longer private safari ₹5,000–₹7,000 (see the <Link to="/jawai-guide/safari-pricing-guide">Jawai safari cost guide</Link>).
              </p>
            </>
          ),
        },
        {
          id: "which",
          h2: "Which should you choose?",
          body: (
            <ul>
              <li>
                <strong>Choose Gir</strong> if lions are the goal, you are already in Saurashtra (Somnath, Diu, Junagadh), you travel between
                mid-October and mid-June, and you are happy with set routes and timed slots.
              </li>
              <li>
                <strong>Choose Jawai</strong> if you want leopards, quieter and more flexible drives, a trip that fits with Udaipur, Jodhpur,
                Kumbhalgarh or Ranakpur, or you are travelling in the monsoon.
              </li>
              <li>
                <strong>Do both</strong> if you have 5 to 6 days: lions in Gir, then leopards in Jawai. For tigers as well, compare all three
                in <Link to="/jawai-guide/jawai-vs-ranthambore-vs-gir">Jawai vs Ranthambore vs Gir</Link>.
              </li>
            </ul>
          ),
        },
        {
          id: "both",
          h2: "Lions and leopards in one trip: a 5-day plan",
          body: (
            <>
              <p>Gir and Jawai are about 650 km apart, too far to drive comfortably in one day. A simple plan:</p>
              <ol>
                <li>Day 1: reach Sasan Gir and settle in. Take an afternoon Jungle Trail slot if you have a permit, or visit Devalia.</li>
                <li>Day 2: morning Jungle Trail. Afternoon at Devalia if you are still hoping for lions.</li>
                <li>Day 3: drive to Ahmedabad (about 7 to 8 hours) and stay the night.</li>
                <li>
                  Day 4: Ahmedabad to Jawai, about 300 km or 5.5 to 6.5 hours (
                  <Link to="/jawai-guide/ahmedabad-to-jawai">route and stops</Link>). Evening leopard safari.
                </li>
                <li>Day 5: morning leopard safari, then leave via Udaipur or Jodhpur, or by train from Jawai Bandh or Falna.</li>
              </ol>
              <p>
                Coming the other way works too. For trains and airports near Jawai, see{" "}
                <Link to="/jawai-guide/how-to-reach-jawai">how to reach Jawai</Link>.
              </p>
            </>
          ),
        },
        {
          id: "honest-note",
          h2: "A note from us",
          body: (
            <p>
              We run leopard safaris in Jawai only. We do not sell Gir permits or Gir packages, and we gain nothing if you choose Gir. If
              lions are what you want, go to Gir and book on the official site; if leopards are, we would love to show you Jawai.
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
