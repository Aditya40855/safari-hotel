// Jawai safari prices for the 2026-27 season: the main, dated price page.
// Safari prices: per jeep, as decided by the team. Stay and add-on prices:
// the same numbers the price calculator charges (backend/price-calculator/data).
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const th = "border-b border-stone-200 px-3 py-2 text-left text-xs font-bold uppercase tracking-wide text-stone-500";
const td = "border-b border-stone-100 px-3 py-2 align-top";

function Table({ caption, head, rows }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[30rem] border-collapse rounded-2xl bg-white text-sm ring-1 ring-stone-200/70">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>{r.map((c, i) => (i === 0 ? <th key={i} scope="row" className={`${td} font-semibold text-stone-900`}>{c}</th> : <td key={i} className={td}>{c}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const faqs = [
  {
    q: "What is the Jawai safari price for 2026-27?",
    a: "A morning, evening or bird watching safari costs ₹3,600–₹5,600 per jeep, and the Special Private Safari costs ₹5,000–₹7,000 per jeep. One jeep seats up to 7 people, so the price is shared by your group.",
  },
  {
    q: "Is the Jawai safari price per person or per jeep?",
    a: "Per jeep. A couple and a group of seven pay the same for one jeep. Groups of more than 7 people book a second jeep.",
  },
  {
    q: "How much does a 2-day Jawai trip cost for a couple?",
    a: "With 2 nights in a mid-range heritage stay and two safaris, a couple spends about ₹22,200–₹30,200 in total, or roughly ₹11,100–₹15,100 each. With a simpler eco stay, it is about ₹16,200–₹22,200.",
  },
  {
    q: "Why is the price a range and not one number?",
    a: "The exact price depends on the safari and the date you pick. Each safari page shows its current price, and the price is confirmed with you before you pay anything.",
  },
  {
    q: "Do I pay anything to book a Jawai safari?",
    a: "Sending a booking request is free. After we confirm your safari on call or WhatsApp, you pay a small confirmation amount to hold the jeep.",
  },
  {
    q: "Can I get a refund if I cancel?",
    a: "Yes. Cancel at least 24 hours before a weekday safari, or 2 days before a Saturday or Sunday safari, for a full refund within 48 hours. You can also move the amount to another safari.",
  },
  {
    q: "Is Jawai cheaper than Ranthambore or Gir?",
    a: "Jawai prices are for the whole jeep, not per seat, which works out well for families and groups. Our Jawai vs Ranthambore vs Gir comparison sets the three side by side.",
  },
];

export default function JawaiSafariPrice2026() {
  return (
    <GuidePage
      path="/jawai-guide/jawai-safari-price-2026-27"
      title="Jawai Safari Price 2026-27: Per Jeep Rates & Trip Costs"
      description="Jawai safari prices for 2026-27: ₹3,600–₹5,600 per jeep for morning and evening safaris, ₹5,000–₹7,000 private. Stay rates and full trip budgets."
      h1="Jawai Safari Price 2026–27: Jeep Rates, Stays and Total Trip Cost"
      intro="Every price you need to budget a Jawai leopard safari this season, from the jeep to the room to the full trip, with worked examples for couples, families and groups."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Safari price 2026–27" }]}
      answer="A Jawai leopard safari costs ₹3,600–₹5,600 per jeep for a morning or evening drive and ₹5,000–₹7,000 per jeep for the Special Private Safari, for the 2026–27 season. One open jeep seats up to 7 people, so the cost per person drops as your group grows. A 2-night trip for a couple, with stay and two safaris, comes to roughly ₹16,000–₹30,000 in total."
      facts={[
        ["Morning / evening safari", "₹3,600–₹5,600 per jeep, about 2–3 hours"],
        ["Special Private Safari", "₹5,000–₹7,000 per jeep, about 5 hours"],
        ["Bird watching safari", "₹3,600–₹5,600 per jeep, about 3 hours"],
        ["Seats per jeep", "Up to 7 people"],
        ["Stays", "₹4,500–₹14,000 per room per night"],
        ["Best season", "October to March"],
      ]}
      updated="December 2026"
      updatedIso="2026-12-20"
      sections={[
        {
          id: "safari-prices",
          h2: "How much does each Jawai safari cost in 2026–27?",
          body: (
            <>
              <p>All our safaris run in an open jeep with a local driver and tracker. The price is for the whole jeep, for up to 7 people.</p>
              <Table
                caption="Jawai safari prices per jeep, 2026-27"
                head={["Safari", "Duration", "Price per jeep", "Best for"]}
                rows={[
                  [<Link key="m" to="/safaris/morning-leopard-safari">Morning Leopard Safari</Link>, "About 3 hours", "₹3,600–₹5,600", "First-timers, families"],
                  [<Link key="e" to="/safaris/evening-leopard-safari">Evening Leopard Safari</Link>, "About 3 hours", "₹3,600–₹5,600", "Sunset light, photographers"],
                  [<Link key="p" to="/safaris/special-private-safari">Special Private Safari</Link>, "About 5 hours", "₹5,000–₹7,000", "Couples, serious photographers"],
                  [<Link key="b" to="/safaris/bird-watching-safari">Bird Watching Safari</Link>, "About 3 hours", "₹3,600–₹5,600", "Birders, October to March"],
                ]}
              />
              <p>The exact price within each range depends on the safari and the date. Each safari page shows the current price, and we confirm it with you before you pay.</p>
            </>
          ),
        },
        {
          id: "per-person",
          h2: "What does a Jawai safari cost per person?",
          body: (
            <>
              <p>Because you pay per jeep, the cost per person depends on how many of you share it:</p>
              <Table
                caption="Jawai safari cost per person by group size"
                head={["People in the jeep", "Morning / evening, each pays about", "Private, each pays about"]}
                rows={[
                  ["2 people", "₹1,800–₹2,800", "₹2,500–₹3,500"],
                  ["4 people", "₹900–₹1,400", "₹1,250–₹1,750"],
                  ["6 people", "₹600–₹935", "₹835–₹1,170"],
                  ["7 people", "₹515–₹800", "₹715–₹1,000"],
                ]}
              />
              <p>Children take a seat like adults, so count them when you work out how many jeeps you need.</p>
            </>
          ),
        },
        {
          id: "stay-prices",
          h2: "How much do stays in Jawai cost per night?",
          body: (
            <>
              <p>These are the room rates our <Link to="/price-calculator">price calculator</Link> uses, per room per night, with two adults to a room:</p>
              <Table
                caption="Jawai stay prices per room per night"
                head={["Type of stay", "Per room, per night", "What it is like"]}
                rows={[
                  ["Eco heritage stay", "₹4,500–₹5,500", "Simple heritage-style rooms in nature"],
                  ["Heritage stay", "₹7,500–₹9,500", "Traditional property, home-style Rajasthani meals"],
                  ["Luxury safari lodge", "₹10,000–₹14,000", "Premium rooms, private sit-out, fine dining"],
                ]}
              />
              <p>See the stays we work with on the <Link to="/hotels">Jawai hotels page</Link>. The cancellation terms for a stay are shared with you when we confirm it.</p>
            </>
          ),
        },
        {
          id: "add-ons",
          h2: "What do add-ons cost?",
          body: (
            <Table
              caption="Jawai trip add-on prices"
              head={["Add-on", "Price", "Details"]}
              rows={[
                ["Pickup and drop", "₹1,500", "Railway station or airport transfers"],
                ["Village and temple visit", "₹1,000", "Rabari villages and hill temples"],
                ["Photography help", "₹2,000", "Guidance for your wildlife shots"],
                ["Guided hill walk, bonfire evening", "Quoted on request", "Depends on group and date"],
              ]}
            />
          ),
        },
        {
          id: "trip-budgets",
          h2: "How much does a full Jawai trip cost?",
          body: (
            <>
              <p>Most guests stay 2 nights and take two safaris: one evening and one morning. Here is what that costs, before transfers and add-ons:</p>
              <Table
                caption="Sample Jawai trip budgets for 2 nights and 2 safaris"
                head={["Who", "Stay (2 nights)", "Safaris", "Total", "Per person"]}
                rows={[
                  ["Couple, eco stay", "₹9,000–₹11,000 (1 room)", "₹7,200–₹11,200 (2 shared)", "₹16,200–₹22,200", "₹8,100–₹11,100"],
                  ["Couple, heritage stay", "₹15,000–₹19,000 (1 room)", "₹7,200–₹11,200 (2 shared)", "₹22,200–₹30,200", "₹11,100–₹15,100"],
                  ["4 adults, luxury lodge", "₹40,000–₹56,000 (2 rooms)", "₹8,600–₹12,600 (1 shared, 1 private)", "₹48,600–₹68,600", "₹12,150–₹17,150"],
                  ["6 friends, eco stay", "₹27,000–₹33,000 (3 rooms)", "₹7,200–₹11,200 (2 shared)", "₹34,200–₹44,200", "₹5,700–₹7,370"],
                ]}
              />
              <p>Want your own number? The <Link to="/price-calculator">Jawai trip price calculator</Link> works it out for your dates, group and stay, and you can send the plan to us for free.</p>
            </>
          ),
        },
        {
          id: "included",
          h2: "What is included in the safari price?",
          body: (
            <ul>
              <li><strong>Included:</strong> the open safari jeep for the full drive, the driver, and a local tracker who knows the leopards' hills.</li>
              <li><strong>Not included:</strong> your stay, meals, transfers from the railway station or airport (₹1,500), and tips.</li>
              <li><strong>Payment:</strong> sending a booking request is free. You pay a small confirmation amount once we confirm your safari.</li>
              <li><strong>Cancellation:</strong> full refund if you cancel 24 hours before a weekday safari, or 2 days before a Saturday or Sunday safari. Details on our <Link to="/legal#refund">refund policy</Link>.</li>
            </ul>
          ),
        },
        {
          id: "save-money",
          h2: "How can you save money on a Jawai safari?",
          body: (
            <ul>
              <li><strong>Fill the jeep.</strong> Seven people pay the same as two, so travelling with friends or family cuts the cost per person to as little as ₹515.</li>
              <li><strong>Pick the right stay.</strong> An eco stay costs about half of a luxury lodge, and you are out on safari for the best hours anyway.</li>
              <li><strong>Book two shared safaris instead of one private.</strong> An evening and a morning drive give you two chances to see a leopard.</li>
              <li><strong>Book directly with a local team.</strong> Read <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari">how to book a genuine Jawai safari</Link> and <Link to="/jawai-guide/travel-awareness/common-booking-mistakes">common booking mistakes</Link>.</li>
            </ul>
          ),
        },
      ]}
      faqs={faqs}
    >
      <section className="mt-12 rounded-2xl bg-sand-50 p-5 ring-1 ring-stone-200/60">
        <h2 className="font-display text-xl font-semibold text-stone-900">More on Jawai costs</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-saffron-700 [&_a]:underline">
          <li><Link to="/jawai-guide/safari-pricing-guide">Jawai safari cost and budget guide</Link></li>
          <li><Link to="/jawai-guide/jawai-safari-cost-for-2-4-families">Jawai safari cost for families of 2 to 4</Link></li>
          <li><Link to="/jawai-guide/is-jawai-safari-worth-it">Is a Jawai safari worth it?</Link></li>
          <li><Link to="/jawai-guide/jawai-vs-ranthambore-vs-gir">Jawai vs Ranthambore vs Gir</Link></li>
        </ul>
      </section>
      <SafariLinks />
    </GuidePage>
  );
}
