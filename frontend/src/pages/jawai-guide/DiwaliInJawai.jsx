// How the Diwali 2026 holiday week went in Jawai and how to plan the next one.
// Hindi version: pages/hi/DiwaliHi.jsx (same content: change both together).
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { CompareTable, SafariLinks } from "../../components/GuidePage";
import GuidePhoto, { guideShareImage } from "../../components/GuidePhoto";
import SeasonStories from "../../components/SeasonStories";
import { SAFARI_TIMES, monthInfo } from "../../lib/season";

const PATH = "/jawai-guide/diwali-in-jawai";

const faqs = [
  {
    q: "When is Diwali in 2027?",
    a: "Diwali 2027 is expected on Friday, 29 October. Festival dates follow the lunar calendar, so check your local panchang before you book trains and stays.",
  },
  {
    q: "Are safaris open in Jawai on Diwali?",
    a: "Yes. Jawai is not a national park with gates and holidays, so morning and evening safaris run through the Diwali week. On the evening of Lakshmi Puja many drivers and trackers want to be home with their families, so tell us early if you need that slot.",
  },
  {
    q: "Is Diwali a good time for a Jawai leopard safari?",
    a: "Yes. Diwali falls between mid-October and mid-November, when the days are pleasant, the mornings are fresh and the main safari season has begun. Sightings are good from October to March, but no one can promise a leopard.",
  },
  {
    q: "How busy is Jawai in the Diwali week?",
    a: "Busier than a normal week, because schools and offices are closed. The days just after Diwali are usually the fullest. It is still calmer than the last week of December.",
  },
  {
    q: "Can we burst crackers in Jawai?",
    a: "Please don't, especially near the hills. Loud crackers frighten leopards, birds and the herders' animals. Lamps, sweets and a quiet dinner suit this place much better.",
  },
  {
    q: "How many days should we plan for a Diwali trip?",
    a: "Two nights are enough for two or three safaris, a sunset at Jawai Bandh and a village visit. Add a third day for Ranakpur or Kumbhalgarh.",
  },
];

export default function DiwaliInJawai() {
  const oct = monthInfo("2026-10");
  const nov = monthInfo("2026-11");
  return (
    <GuidePage
      path={PATH}
      title="Diwali in Jawai: How 2026 Went, Tips for Diwali 2027"
      description="How the Diwali 2026 week went in Jawai: pleasant days, fresh mornings and a busy start to the season. Village Diwali, safaris and a plan for 2027."
      h1="Diwali in Jawai: How the 2026 Holiday Week Went"
      intro="Diwali is when our winter season really begins. Here is how the 2026 holiday week was in Jawai, what the festival looks like in the villages, and how to plan a Diwali safari trip of your own."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Diwali in Jawai" }]}
      image={guideShareImage(10)}
      answer={
        <>
          <strong>Diwali 2026 was on Sunday, 8 November, and the holiday week was a good, busy start to our season.</strong> Days were
          pleasant, mornings were fresh, and safaris ran morning and evening. Diwali 2027 is expected on{" "}
          <strong>Friday, 29 October</strong>. Book early: the days just after Diwali fill up first.
        </>
      }
      photo={
        <GuidePhoto
          id={10}
          eager
          focus="50% 78%"
          alt="The houses of Sena village below a big granite hill in Jawai, seen from a hilltop"
          caption="Sena village below its granite hill, from our gallery."
        />
      }
      facts={[
        ["Diwali 2026", "Sunday, 8 November"],
        ["Diwali 2027", "Friday, 29 October (expected)"],
        ["Usual weather", `Mornings ${nov.morning} in November, ${oct.morning} in late October; days ${nov.day} to ${oct.day}`],
        ["Crowd", "Busy, most of all in the days after Diwali"],
        ["Safaris", `Morning ${SAFARI_TIMES.morning}, evening ${SAFARI_TIMES.evening}`],
        ["Safari price", "About ₹3,600–₹5,600 per jeep (up to 7 people)"],
      ]}
      sections={[
        {
          id: "how-it-went",
          h2: "How the Diwali week went in 2026",
          body: (
            <>
              <p>
                After the quiet, green months of the monsoon, the Diwali week is when Jawai wakes up for visitors. In 2026 it gave our season a
                good, busy start, with holiday-week traffic and weather that suits everyone, from children to grandparents.
              </p>
              <p>
                Morning and evening safaris went out as usual, and the afternoons are perfect at this time of year for the dam, the temples or
                simply sitting outside with tea. What followed in December was even bigger: read{" "}
                <Link to="/jawai-guide/new-year-in-jawai">how New Year's Eve went in Jawai</Link>.
              </p>
            </>
          ),
        },
        {
          id: "village-diwali",
          h2: "What Diwali looks like in the villages around Jawai",
          body: (
            <>
              <p>
                Jawai is not a fenced park. Its leopards live on hills that stand right beside villages like Sena, so a Diwali trip here is a
                village festival and a wildlife trip at the same time.
              </p>
              <ul>
                <li><strong>Clean, painted homes</strong> with rangoli at the door and rows of oil lamps in the evening.</li>
                <li><strong>Family members back home</strong> from the cities, sweets going from house to house, and visitors made welcome.</li>
                <li><strong>Govardhan Puja</strong> after Diwali, when cattle are honoured. It means a lot in a place where herding is a way of life: see <Link to="/jawai-guide/rabari-shepherds-and-leopards">the Rabari and the leopards</Link>.</li>
              </ul>
              <p>
                Go with a local guide, take off your shoes where others do, and ask before you photograph people. A small box of sweets is a
                better gift than money.
              </p>
            </>
          ),
        },
        {
          id: "safaris",
          h2: "Leopard safaris in the Diwali season",
          body: (
            <>
              <p>
                By Diwali the rains are over, the air is clear and the hills still have some green on them. The fields between the hills are
                being farmed again, and the jeep tracks run right past them.
              </p>
              <GuidePhoto
                id={16}
                focus="50% 66%"
                alt="View from an open jeep on a dirt track beside green farm fields in Jawai"
                caption="Video: a jeep ride past green fields on the quiet back side of Jawai."
              />
              <p>
                Take one <Link to="/safaris/evening-leopard-safari">evening safari</Link> and one{" "}
                <Link to="/safaris/morning-leopard-safari">morning safari</Link>. That gives you the best chance of a leopard and shows you the
                hills in both kinds of light. Travelling with parents or small children? The{" "}
                <Link to="/safaris/special-private-safari">private safari</Link> goes at your own pace, and our guide for{" "}
                <Link to="/jawai-guide/travel-awareness/driver-family-facilities">drivers and elderly family members</Link> covers the rest.
              </p>
            </>
          ),
        },
        {
          id: "diwali-or-new-year",
          h2: "Diwali or New Year: which is better for Jawai?",
          body: (
            <>
              <CompareTable
                caption="Jawai at Diwali and at New Year"
                head={["Compare", "Diwali", "New Year"]}
                rows={[
                  ["Next date", "29 October 2027 (expected)", "31 December 2027"],
                  ["Mornings", "Fresh, 12–21°C", "Cold, 8–12°C"],
                  ["Afternoons", "Warm, 29–34°C", "Sunny, 25–27°C"],
                  ["Crowd", "Busy for about a week", "Busiest two weeks of the year"],
                  ["Birds at the dam", "First arrivals", "At their best"],
                  ["Good for", "Families, village life", "Couples and groups, celebrations"],
                ]}
              />
              <p>
                If you can choose freely, late November, January and February have the same season with fewer people. See{" "}
                <Link to="/jawai-guide/winter-safari-in-jawai">winter safaris in Jawai</Link> and the{" "}
                <Link to="/jawai-guide/best-time-to-visit">best time to visit Jawai</Link>.
              </p>
            </>
          ),
        },
        {
          id: "plan",
          h2: "A 3-day Diwali plan for Jawai",
          body: (
            <>
              <p>Want Lakshmi Puja at home? Do the puja with your family and leave the next morning. Many trips work best this way.</p>
              <ol>
                <li><strong>Day 1:</strong> reach Jawai by lunch, evening safari, dinner at your stay.</li>
                <li><strong>Day 2:</strong> morning safari, rest, a village visit in the late afternoon and sunset at Jawai Bandh.</li>
                <li><strong>Day 3:</strong> bird watching or a last morning safari, then home through <Link to="/jawai-guide/things-to-do-in-jawai">Ranakpur</Link>.</li>
              </ol>
              <p>
                From Gujarat, see <Link to="/jawai-guide/ahmedabad-to-jawai">Ahmedabad to Jawai</Link>; from Mewar,{" "}
                <Link to="/jawai-guide/udaipur-to-jawai">Udaipur to Jawai</Link>. Work out the cost with the{" "}
                <Link to="/price-calculator">price calculator</Link> or read{" "}
                <Link to="/jawai-guide/jawai-safari-cost-for-2-4-families">Jawai safari cost for families</Link>.
              </p>
            </>
          ),
        },
        {
          id: "kind-diwali",
          h2: "Keep Diwali quiet for the leopards",
          body: (
            <p>
              Sound travels far over bare granite. Please keep crackers away from the hills, the dam and the herders' animals, and never use
              lights or noise to find a leopard. The <Link to="/jawai-guide/jawai-safari-rules">Jawai safari rules</Link> say the same. A row of
              lamps and a sky full of stars is the better show here anyway.
            </p>
          ),
        },
      ]}
      faqs={faqs}
      updated="January 2027"
      updatedIso="2027-01-01"
    >
      <SafariLinks />
      <SeasonStories />
    </GuidePage>
  );
}
