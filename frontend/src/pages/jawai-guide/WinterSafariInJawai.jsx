// The winter season 2026-27 in Jawai: how it has gone, why winter brings more
// visitors, leopards, weather, crowds. Hindi version: pages/hi/WinterSafariHi.jsx
// (same content: change both together).
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { CompareTable, SafariLinks } from "../../components/GuidePage";
import GuidePhoto, { guideShareImage } from "../../components/GuidePhoto";
import SeasonStories from "../../components/SeasonStories";
import { SAFARI_TIMES, monthInfo } from "../../lib/season";

const PATH = "/jawai-guide/winter-safari-in-jawai";

const MONTHS = [
  ["2026-11", "Busy around Diwali, then calm"],
  ["2026-12", "The last two weeks are the busiest of the year"],
  ["2027-01", "Normal after the first days"],
  ["2027-02", "Calm, good for a quiet trip"],
];

const faqs = [
  {
    q: "Is winter a good time for a leopard safari in Jawai?",
    a: "Yes. From October to March the weather is comfortable and the chance of seeing a leopard is about 70 to 85%. Leopards often sit out on sun-warmed rocks on cold mornings. Sightings are even more frequent in the hot months, March to June, but winter is the most pleasant time to be in an open jeep.",
  },
  {
    q: "Which winter month is best for Jawai?",
    a: "January and February, if you want good weather with fewer people. December has the holiday mood but also the biggest crowds. November is greener and a little warmer.",
  },
  {
    q: "How cold does it get on a Jawai safari?",
    a: "Early mornings in December and January are usually between 6 and 12°C, and it feels colder in a moving open jeep. Afternoons reach about 24 to 27°C.",
  },
  {
    q: "Morning or evening safari in winter?",
    a: "Do one of each if you can. The morning is colder, with leopards coming out to warm up on the rocks. The evening is more comfortable for small children and older guests and ends in beautiful light.",
  },
  {
    q: "What birds can I see in Jawai in winter?",
    a: "Flamingos, bar-headed geese, cranes, ducks and waders gather at Jawai Bandh, most of all from November to February.",
  },
  {
    q: "Do safaris cost more in winter?",
    a: "In the 2026–27 season a morning, evening or bird safari costs about ₹3,600 to ₹5,600 per jeep for up to 7 people. Stays usually charge more around Diwali, Christmas and New Year than in January and February.",
  },
];

export default function WinterSafariInJawai() {
  const months = MONTHS.map(([key, crowd]) => ({ ...monthInfo(key), crowd }));
  return (
    <GuidePage
      path={PATH}
      title="Jawai in Winter 2026–27: Leopards, Weather & Crowds"
      description="How winter 2026–27 is going in Jawai and why it brings more safaris: leopards on warm rocks, birds at the dam, temperatures, crowds and what to wear."
      h1="Winter Safaris in Jawai: How the 2026–27 Season Is Going"
      intro="Every winter brings more people to Jawai, and this one has been the same. Here is how the season has gone so far, what leopards do in the cold months, and what to expect in January and February."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Winter safaris" }]}
      image={guideShareImage(1)}
      answer={
        <>
          <strong>Winter, from November to February, is the most popular time for a Jawai safari.</strong> Days are sunny, leopards warm up on
          the rocks on cold mornings, and migratory birds fill the dam. The 2026–27 season had a busy Diwali week and a very busy end of
          December. <strong>January and February are calmer</strong>, with the same weather, so this is a good time to come.
        </>
      }
      photo={
        <GuidePhoto
          id={1}
          eager
          focus="50% 80%"
          alt="Bright winter sun and white clouds above a bare granite hill in Jawai"
          caption="Winter sun over one of Jawai's granite hills, from our gallery."
        />
      }
      facts={[
        ["Season", "November to February"],
        ["Leopard sightings", "About 70–85% from October to March, never guaranteed"],
        ["Coldest mornings", "6–10°C in January"],
        ["Afternoons", "Sunny, 24–31°C"],
        ["Birds", "Best from November to February"],
        ["Quietest winter weeks", "Mid-January to the end of February"],
      ]}
      sections={[
        {
          id: "so-far",
          h2: "How this winter has gone so far",
          body: (
            <>
              <p>
                The season opened with the <Link to="/jawai-guide/diwali-in-jawai">Diwali holiday week</Link> in November. The
                heaviest traffic came in the last two weeks of December, right up to{" "}
                <Link to="/jawai-guide/new-year-in-jawai">New Year's Eve</Link>. Through all of it the weather was kind: blue skies, cool
                mornings and warm afternoons.
              </p>
              <p>
                On 1 January the rush began to ease. Jawai is now back to normal crowds, with two months of good winter weather still to come.
              </p>
            </>
          ),
        },
        {
          id: "why-winter",
          h2: "Why does winter bring more safaris to Jawai?",
          body: (
            <ul>
              <li><strong>You can enjoy the open jeep.</strong> In May the afternoons pass 40°C. In winter you can sit outside all day.</li>
              <li><strong>Leopards use the sun.</strong> After a cold night they often come out and lie on warm rock, in plain sight.</li>
              <li><strong>The dam is full of birds</strong>, including flamingos and bar-headed geese: see <Link to="/jawai-guide/jawai-bird-watching">bird watching in Jawai</Link>.</li>
              <li><strong>Crocodiles bask too.</strong> Muggers lie on the banks of Jawai Bandh on sunny days.</li>
              <li><strong>The holidays fall here:</strong> Diwali, Christmas, New Year and the long weekends of January.</li>
              <li><strong>Clear air</strong> makes for sharp photos: see the <Link to="/jawai-guide/jawai-safari-photography-guide">photography guide</Link>.</li>
            </ul>
          ),
        },
        {
          id: "leopards",
          h2: "What do leopards do in winter?",
          body: (
            <>
              <p>
                Jawai's leopards live in caves and cracks in the granite, close to villages and herders. In winter they have no reason to hide
                from the heat, so they stay out longer after sunrise and step out earlier in the evening. Trackers look first at the rocks that
                catch the morning sun.
              </p>
              <GuidePhoto
                id={12}
                alt="Granite rocks in Jawai where a leopard and her two cubs were filmed from a safari jeep"
                caption="Video: a leopard with two cubs on the granite rocks, filmed from our jeep this winter."
              />
              <p>
                If you see a mother with cubs, patience is everything. We stop at a distance, switch the engine off and leave if she looks
                uneasy. And to be honest about numbers: the chance of a leopard in winter is about 70–85%, and the hot months from March to June
                are higher still. The <Link to="/jawai-guide/best-time-to-visit">best time to visit</Link> guide compares every season.
              </p>
            </>
          ),
        },
        {
          id: "months",
          h2: "Jawai in November, December, January and February",
          body: (
            <>
              <CompareTable
                caption="Winter months in Jawai: temperatures, daylight and crowds"
                minWidth={560}
                scrollHint="Swipe the table sideways to see all columns."
                head={["Month", "Morning", "Afternoon", "Sunrise · sunset", "Crowd"]}
                rows={months.map((m) => [m.label, m.morning, m.day, `${m.sunrise} · ${m.sunset}`, m.crowd])}
              />
              <p>
                Temperatures are usual ranges, not a forecast. Times are for the middle of the month; see{" "}
                <Link to="/jawai-guide/jawai-safari-timings">Jawai safari timings</Link> for the whole year.
              </p>
            </>
          ),
        },
        {
          id: "wear",
          h2: "What to wear on a winter safari",
          body: (
            <>
              <ul>
                <li><strong>Morning:</strong> a warm jacket, cap, gloves and closed shoes. The wind in an open jeep is the cold part.</li>
                <li><strong>After 10 AM:</strong> layers you can take off, sunglasses and sunscreen.</li>
                <li><strong>For children:</strong> a blanket for the jeep, and the evening drive if they do not like the cold.</li>
                <li><strong>Colours:</strong> brown, green or grey rather than white or bright red.</li>
              </ul>
              <p>First time? Read <Link to="/jawai-guide/what-to-expect-on-jawai-safari">what to expect on a Jawai safari</Link>.</p>
            </>
          ),
        },
        {
          id: "january-february",
          h2: "Planning a trip for January or February",
          body: (
            <>
              <p>
                Two nights and three safaris is a good plan: evening, morning, and one more of your choice. The{" "}
                <Link to="/safaris/morning-leopard-safari">morning safari</Link> starts between {SAFARI_TIMES.morning} and the{" "}
                <Link to="/safaris/evening-leopard-safari">evening safari</Link> between {SAFARI_TIMES.evening}. Try the{" "}
                <Link to="/jawai-guide/jawai-2-day-itinerary">2-day itinerary</Link>, check{" "}
                <Link to="/jawai-guide/jawai-safari-price-2026-27">this season's prices</Link> and see{" "}
                <Link to="/hotels">stays in Jawai</Link>. Weekends and Republic Day (26 January) still fill up, so weekdays are best for a quiet drive.
              </p>
              <p>
                With Jawai Unfiltered you plan directly with a local team: tell us your dates, we suggest the drives, and you pay nothing to
                ask. More <Link to="/about">about us</Link>, or look through the <Link to="/gallery">photos and videos</Link> from our safaris.
              </p>
            </>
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
