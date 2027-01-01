// How 31 December 2026 went in Jawai and how to plan the next New Year's Eve.
// Hindi version: pages/hi/NewYearHi.jsx (same content: change both together).
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";
import GuidePhoto, { guideShareImage } from "../../components/GuidePhoto";
import SeasonStories from "../../components/SeasonStories";
import { SAFARI_TIMES, monthInfo } from "../../lib/season";

const PATH = "/jawai-guide/new-year-in-jawai";

const faqs = [
  {
    q: "How was 31 December 2026 in Jawai?",
    a: "Clear, sunny and busy. The last two weeks of December were the busiest of the season, the weather stayed good, and morning and evening safaris ran well. The feedback we got from our guests was very good.",
  },
  {
    q: "Is Jawai a good place to celebrate New Year's Eve?",
    a: "Yes, if you like nature more than a loud party. You can watch the last sunset of the year from a granite hill, have a quiet dinner under a clear sky and be on a leopard safari at sunrise on 1 January.",
  },
  {
    q: "Is there a night safari on 31 December?",
    a: "No. The 2026 rules for Jawai ban night safaris, and we do not run them on any date. The last safari of the year is the evening one, which ends around sunset.",
  },
  {
    q: "When should I book Jawai for New Year?",
    a: "As soon as your dates are fixed, ideally one to two months ahead. Jeeps and stays fill up first for the nights of 30 and 31 December.",
  },
  {
    q: "How cold is Jawai on New Year's Eve?",
    a: "Early mornings are usually about 8 to 12°C and feel colder in an open jeep. Afternoons are sunny, around 25 to 27°C. Bring a warm jacket, a cap and gloves for the morning drive.",
  },
  {
    q: "Is Jawai still crowded in January?",
    a: "The holiday rush ends in the first days of January. After that safaris run with normal crowds, and the weather is just as good.",
  },
];

export default function NewYearInJawai() {
  const dec = monthInfo("2026-12");
  return (
    <GuidePage
      path={PATH}
      title="New Year in Jawai: How 31 December Went, 2027 Tips"
      description="How 31 December 2026 went in Jawai: clear skies, the busiest two weeks of the season and good safaris. Plus a simple plan for New Year's Eve 2027."
      h1="New Year's Eve in Jawai: How 31 December Went, and How to Plan Yours"
      intro="The last two weeks of December were the busiest of our season. Here is how the 31st went in Jawai: the weather, the crowds and the safaris, and what to do if you want to be here next time."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "New Year in Jawai" }]}
      image={guideShareImage(11)}
      answer={
        <>
          <strong>31 December 2026 in Jawai was clear, sunny and very busy.</strong> The last two weeks of December brought the heaviest
          traffic of the season, yet the weather stayed lovely and the morning and evening safaris went well. The rush is now over and
          safaris are open with normal crowds. For the next New Year's Eve, book your jeep and stay one to two months ahead.
        </>
      }
      photo={
        <GuidePhoto
          id={11}
          eager
          focus="50% 62%"
          alt="Winter sunset behind a dark line of hills in Jawai, Rajasthan"
          caption="Sunset behind the Jawai hills, from our gallery."
        />
      }
      facts={[
        ["Weather on the 31st", "Clear blue sky, cool morning, sunny afternoon"],
        ["Crowd", "The last two weeks of December were the busiest of the season"],
        ["Now", "Normal crowds, morning and evening safaris open"],
        ["Usual late-December temperatures", `Mornings ${dec.morning}, afternoons ${dec.day}`],
        ["Safari price", "About ₹3,600–₹5,600 per jeep (up to 7 people)"],
        ["Next New Year's Eve", "Friday, 31 December 2027: a long weekend"],
      ]}
      sections={[
        {
          id: "how-it-went",
          h2: "How New Year's Eve 2026 went in Jawai",
          body: (
            <>
              <p>
                From the second-last week of December the roads around Jawai filled up, and they stayed full until the 31st. Everyone
                wanted the same few days, so it was one of the most crowded times of the year. It was also one of the best: lovely weather all
                the way through, clear winter nights and very good morning safaris.
              </p>
              <p>
                Our team had one aim through those two weeks: to give every guest the best we could. That means the same things in a full
                week as in a quiet one: a confirmed pickup time the day before, a tracker who knows the hills, and no rushing at a sighting.
                The feedback we got was very good, and we are thankful to everyone who ended the year with us. If you were here, you can{" "}
                <a href="https://g.page/r/CRr7sVpq5505ECE/review" target="_blank" rel="noopener noreferrer">leave us a Google review</a>; it
                helps other travellers.
              </p>
            </>
          ),
        },
        {
          id: "weather",
          h2: "What was the weather like on 31 December?",
          body: (
            <>
              <p>
                Exactly what you hope for in a Rajasthan winter. Our <Link to="/sightings">sightings post</Link> from the morning of
                31 December, near BJP hill, says it in a few words: a clear sky with a beautiful blue colour. Mornings at this time of year
                are cold in the open jeep, and by late morning a light layer is enough.
              </p>
              <GuidePhoto
                id={8}
                alt="Blue sky with thin white clouds over a smooth granite hilltop near Jawai Dam"
                caption="Winter sky over the granite near Jawai Dam."
              />
              <p>
                In late December the sun rises at about {dec.sunrise} and sets at about {dec.sunset}, so the first safari light of the year is
                easy to catch without waking up in the middle of the night.
              </p>
            </>
          ),
        },
        {
          id: "safaris",
          h2: "How the safaris ran in the busiest week",
          body: (
            <>
              <p>
                Jawai has two drives a day. The <Link to="/safaris/morning-leopard-safari">morning safari</Link> starts between{" "}
                {SAFARI_TIMES.morning} and the <Link to="/safaris/evening-leopard-safari">evening safari</Link> between {SAFARI_TIMES.evening},
                and each takes about {SAFARI_TIMES.duration}. On cold mornings leopards like to sit on rocks that catch the first sun, which is
                why many guests pick the morning drive in this season.
              </p>
              <GuidePhoto
                id={17}
                focus="50% 72%"
                alt="Open jeep on a dirt track through fields, driving towards a rocky hill in Jawai"
                caption="Video: an open jeep drive towards the Jawai hills."
              />
              <p>
                More visitors also means more jeeps on the same hills, so good manners matter most in this week: engines off, voices low, and
                space for the leopard to move. Leopards are wild and no drive can promise one. We post what guests really saw on our{" "}
                <Link to="/sightings">recent sightings</Link> page.
              </p>
            </>
          ),
        },
        {
          id: "why-jawai",
          h2: "Why celebrate New Year's Eve in Jawai?",
          body: (
            <>
              <p>Most places end the year with noise. Jawai ends it with a sunset, a quiet hill and a sky full of stars.</p>
              <ul>
                <li><strong>The last sunset of the year</strong> from the granite hills or beside <Link to="/jawai-guide/things-to-do-in-jawai">Jawai Bandh</Link>.</li>
                <li><strong>A dinner of your own.</strong> We can plan a private hilltop dinner, Rajasthani folk musicians and decoration on request: see <Link to="/celebrate">celebrations in Jawai</Link>.</li>
                <li><strong>A sunrise safari on 1 January.</strong> Few people can say their year began with a leopard safari.</li>
                <li><strong>Winter birds</strong> at the dam, at their best from November to February: see <Link to="/jawai-guide/jawai-bird-watching">bird watching in Jawai</Link>.</li>
              </ul>
              <p>
                One request: please keep music low near the hills and skip the fireworks. Leopards, birds and the herders' animals live right
                beside the stays. The <Link to="/jawai-guide/jawai-safari-rules">Jawai safari rules</Link> explain what is allowed.
              </p>
            </>
          ),
        },
        {
          id: "plan",
          h2: "A simple New Year plan: 30 December to 1 January",
          body: (
            <>
              <ol>
                <li><strong>30 December:</strong> arrive by lunch, rest, and take the evening safari.</li>
                <li><strong>31 December:</strong> morning safari, a slow breakfast, birds at the dam or a village walk, then the last sunset of the year and dinner.</li>
                <li><strong>1 January:</strong> sunrise safari, breakfast, and the drive home, perhaps through Ranakpur.</li>
              </ol>
              <p>
                Coming by road or train? See <Link to="/jawai-guide/how-to-reach-jawai">how to reach Jawai</Link>,{" "}
                <Link to="/jawai-guide/udaipur-to-jawai">Udaipur to Jawai</Link> and{" "}
                <Link to="/jawai-guide/ahmedabad-to-jawai">Ahmedabad to Jawai</Link>. In the holiday week leave extra time for the road.
              </p>
            </>
          ),
        },
        {
          id: "booking",
          h2: "What to book early for 31 December 2027",
          body: (
            <>
              <p>31 December 2027 is a Friday, so expect a full long weekend. In this order:</p>
              <ul>
                <li><strong>Your stay</strong> for 30 and 31 December. Many properties charge more on these dates, so ask early.</li>
                <li><strong>Your jeep.</strong> Prices are per jeep, not per person: see <Link to="/jawai-guide/jawai-safari-price-2026-27">Jawai safari prices</Link> or try the <Link to="/price-calculator">price calculator</Link>.</li>
                <li><strong>Any celebration</strong>, such as a dinner or musicians, at least a few weeks ahead.</li>
              </ul>
              <p>
                Check who you book with, too. Busy weeks attract unregistered jeeps: read{" "}
                <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari">how to book a genuine Jawai safari</Link>.
              </p>
            </>
          ),
        },
        {
          id: "january",
          h2: "Missed the 31st? January is calmer",
          body: (
            <p>
              The holiday rush is over and safaris are running with normal crowds again. January has the same blue skies, the same birds and
              fewer jeeps, which makes it a lovely time for a first visit. See{" "}
              <Link to="/jawai-guide/winter-safari-in-jawai">winter safaris in Jawai</Link> for what to expect until February.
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
