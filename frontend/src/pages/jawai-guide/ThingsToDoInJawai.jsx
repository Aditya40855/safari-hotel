// Things to do in Jawai: the leopard safaris first, then the dam, birds,
// Rabari villages, temples and day trips (Ranakpur, Kumbhalgarh).
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";
import { SAFARI_TIMES } from "../../lib/season";

const PATH = "/jawai-guide/things-to-do-in-jawai";

const faqs = [
  {
    q: "What is Jawai famous for?",
    a: "Jawai is famous for wild leopards that live in caves in granite hills around villages, alongside Rabari herders, without a national park fence. It is also known for the Jawai Bandh reservoir, its mugger crocodiles and its winter birds.",
  },
  {
    q: "How many days are enough for Jawai?",
    a: "Two days and one night is enough for an evening and a morning leopard safari. Stay a second night if you want a bird watching safari, a village walk or a day trip to Ranakpur or Kumbhalgarh.",
  },
  {
    q: "What can you do in Jawai apart from the leopard safari?",
    a: "Watch the sunset at Jawai Bandh, go bird watching around the reservoir in winter, look for mugger crocodiles on the banks, visit a Rabari village and the small hill temples, and take a day trip to the Ranakpur Jain temple or Kumbhalgarh Fort.",
  },
  {
    q: "Is Jawai good for families with children?",
    a: "Yes. Safaris are in open jeeps with a driver and tracker, last about 2–3 hours and stay on village tracks, which suits children who can sit through a drive. Many families add the bird watching safari and a village visit.",
  },
  {
    q: "Can you visit Ranakpur and Kumbhalgarh from Jawai?",
    a: "Yes. Both work as day trips or as stops on the way between Udaipur and Jawai. Ranakpur is roughly 1.5 hours by road and Kumbhalgarh roughly 2.5 hours, depending on the route.",
  },
];

const THINGS = [
  {
    id: "leopard-safari",
    h2: "Go on a leopard safari (the reason to come)",
    body: (
      <>
        <p>
          Jawai's leopards live in caves in the granite hills between villages and farms. An open jeep with a local driver and tracker
          takes you along village tracks at the times leopards come out onto the rocks: the{" "}
          <Link to="/safaris/morning-leopard-safari">morning safari</Link> starts {SAFARI_TIMES.morning} and the{" "}
          <Link to="/safaris/evening-leopard-safari">evening safari</Link> {SAFARI_TIMES.evening}, each about {SAFARI_TIMES.duration}.
        </p>
        <p>
          Do one evening and one morning drive for the best chance of a sighting. See <Link to="/jawai-guide/jawai-safari-timings">safari timings</Link>{" "}
          and <Link to="/jawai-guide/what-to-expect-on-jawai-safari">what to expect on your first safari</Link>.
        </p>
      </>
    ),
  },
  {
    id: "jawai-bandh",
    h2: "Watch the sunset over Jawai Bandh",
    body: (
      <p>
        Jawai Bandh is the large reservoir the area is named after: a dam on the Jawai River near Sumerpur, built under Maharaja Umaid
        Singh of Jodhpur from 1946 and described as the largest dam in western Rajasthan. In the evening the granite hills turn gold
        over the water. It is a calm place to end a day, and the evening safari route often passes close to it.
      </p>
    ),
  },
  {
    id: "birds",
    h2: "Go bird watching around the reservoir",
    body: (
      <p>
        From roughly October to March, migratory birds come to the reservoir and its backwaters: flamingos, bar-headed geese, ruddy
        shelducks and many ducks and waders, with raptors over the hills. The{" "}
        <Link to="/safaris/bird-watching-safari">Bird Watching Safari</Link> goes out with a local guide for 2–3 hours. Read the{" "}
        <Link to="/jawai-guide/jawai-bird-watching">Jawai bird watching guide</Link> for the best months and what you may see.
      </p>
    ),
  },
  {
    id: "crocodiles",
    h2: "Look for mugger crocodiles",
    body: (
      <p>
        The reservoir is home to mugger (marsh) crocodiles, which bask on the banks and rocks on sunny winter days. You see them from a
        safe distance from the jeep or the bank; never walk down to the water's edge.
      </p>
    ),
  },
  {
    id: "rabari",
    h2: "Visit a Rabari village",
    body: (
      <p>
        The Rabari are herders, known for their red turbans and flocks of sheep, goats and camels, who have shared these hills with
        leopards for generations. A short, respectful village visit with a local guide shows daily life, cattle pens and the small
        shrines in the hills. Read <Link to="/jawai-guide/rabari-shepherds-and-leopards">how the Rabari live with leopards</Link>{" "}
        before you go, and always ask before taking photos of people.
      </p>
    ),
  },
  {
    id: "temples",
    h2: "See the hill temples",
    body: (
      <p>
        Small temples sit on and inside the granite hills, some reached by steps cut into the rock. Leopards are sometimes seen near
        them, because the caves the temples use are the same kind of caves leopards live in. Visit in daylight, dress modestly and
        follow your guide.
      </p>
    ),
  },
  {
    id: "ranakpur",
    h2: "Day trip to the Ranakpur Jain temple",
    body: (
      <p>
        The marble Jain temple at Ranakpur, famous for its hundreds of carved pillars, is roughly 1.5 hours from Jawai by road. It fits
        well between a morning safari and an evening safari, or as a stop on the drive from <Link to="/jawai-guide/udaipur-to-jawai">Udaipur to Jawai</Link>.
        Check the temple's visiting hours for tourists before you go.
      </p>
    ),
  },
  {
    id: "kumbhalgarh",
    h2: "Day trip to Kumbhalgarh Fort",
    body: (
      <p>
        Kumbhalgarh, a hill fort with one of the longest walls in the world, is roughly 2.5 hours away. It makes a full day out, or a
        stop on the Udaipur route if you leave early. Many travellers combine Kumbhalgarh, Ranakpur and Jawai in a three-day loop.
      </p>
    ),
  },
  {
    id: "photography",
    h2: "Photograph the granite landscape",
    body: (
      <p>
        Even without a leopard, Jawai is one of the most photogenic landscapes in Rajasthan: domed granite hills, the reservoir, herders
        with their flocks and huge skies. See the <Link to="/jawai-guide/jawai-safari-photography-guide">Jawai photography guide</Link>{" "}
        for light, lenses and the best spots.
      </p>
    ),
  },
  {
    id: "stargazing",
    h2: "Slow down: stars, village food and quiet",
    body: (
      <p>
        Away from city lights, winter nights are clear and full of stars. Many <Link to="/hotels">stays in Jawai</Link> serve simple
        Rajasthani food cooked at home or in a village kitchen. Jawai is best enjoyed slowly: two safaris, good meals and a quiet evening.
        It is a lovely way to spend <Link to="/jawai-guide/new-year-in-jawai">New Year's Eve</Link> or the <Link to="/jawai-guide/diwali-in-jawai">Diwali holidays</Link>, too.
      </p>
    ),
  },
];

export default function ThingsToDoInJawai() {
  return (
    <GuidePage
      path={PATH}
      title="Things to Do in Jawai: 10 Best Experiences (2026)"
      description="Best things to do in Jawai: leopard safaris, Jawai Bandh sunsets, winter birds, crocodiles, Rabari villages, hill temples, Ranakpur and Kumbhalgarh day trips."
      h1="Things to Do in Jawai, Rajasthan"
      intro="Leopard safaris come first, but Jawai has more: a vast reservoir, winter birds, Rabari villages, hill temples and two famous day trips."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Things to do" }]}
      answer={
        <>
          The top thing to do in Jawai is a <strong>leopard safari in an open jeep</strong>: one evening and one morning drive gives the
          best chance of a sighting. Add a <strong>sunset at Jawai Bandh</strong>, <strong>bird watching</strong> in winter, a visit to a{" "}
          <strong>Rabari village</strong> and the hill temples, and a day trip to <strong>Ranakpur</strong> or <strong>Kumbhalgarh</strong>.
        </>
      }
      facts={[
        ["Must do", "Evening + morning leopard safari"],
        ["Best months", "October to March (birds and cool weather)"],
        ["Time needed", "2 days / 1 night; 3 days with day trips"],
        ["Day trips", "Ranakpur (~1.5 h), Kumbhalgarh (~2.5 h)"],
        ["Good for", "Wildlife, photography, families, slow travel"],
      ]}
      sections={[
        ...THINGS,
        {
          id: "plan",
          h2: "How to fit it all in",
          body: (
            <>
              <p>
                <strong>Two days:</strong> arrive by lunch, evening safari, sunset at the reservoir, morning safari, village visit, leave
                after lunch. <strong>Three days:</strong> add the bird watching safari and a day trip to Ranakpur or Kumbhalgarh.
              </p>
              <p>
                See the <Link to="/jawai-guide/jawai-2-day-itinerary">Jawai 2-day itinerary</Link>, the{" "}
                <Link to="/jawai-guide/best-time-to-visit">best time to visit</Link>, and estimate your trip in the{" "}
                <Link to="/price-calculator">price calculator</Link>.
              </p>
            </>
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
