// Bird watching in Jawai: the reservoir in winter, what you may see, best
// months and how the Bird Watching Safari works.
import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../../components/GuidePage";

const PATH = "/jawai-guide/jawai-bird-watching";

const faqs = [
  {
    q: "What is the best time for bird watching in Jawai?",
    a: "November to February is best. Migratory birds arrive from around October and most leave by March. Early mornings are the most active time.",
  },
  {
    q: "Which birds can you see at Jawai Bandh?",
    a: "In winter you may see greater flamingos, bar-headed geese, ruddy shelducks, many kinds of ducks and waders, pelicans in some years, and raptors such as eagles and falcons over the hills. Resident birds like painted storks, herons, kingfishers and peafowl are seen all year.",
  },
  {
    q: "Are flamingos always at Jawai?",
    a: "No. Flamingos and other shallow-water birds depend on the water level. In years when the reservoir is very full, they gather in the shallow backwaters and may be fewer or harder to reach. Your guide knows where they are feeding that week.",
  },
  {
    q: "Can I combine bird watching with a leopard safari?",
    a: "Yes. Many guests do an evening leopard safari, a morning leopard safari and a bird watching safari over two days. The morning leopard drive also passes birds around the reservoir.",
  },
  {
    q: "Do I need my own binoculars?",
    a: "Binoculars make a big difference: 8x42 or 10x42 is ideal. Bring your own if you have them; ask us in advance if you need a pair.",
  },
];

export default function JawaiBirdWatching() {
  return (
    <GuidePage
      path={PATH}
      title="Bird Watching in Jawai: Best Months & Birds to See"
      description="Bird watching at Jawai Bandh: flamingos, bar-headed geese and other winter migrants, the best months (Nov–Feb) and how the bird watching safari works."
      h1="Bird Watching in Jawai: Jawai Bandh in Winter"
      intro="Every winter the Jawai Bandh reservoir and its backwaters fill with migratory birds, a quieter side of Jawai that pairs well with the leopard safaris."
      crumbs={[{ label: "Jawai Guide", to: "/jawai-guide" }, { label: "Bird watching" }]}
      answer={
        <>
          Jawai is a good winter birding spot. From about <strong>October to March</strong>, and best from <strong>November to February</strong>,
          migrants such as <strong>flamingos, bar-headed geese and ruddy shelducks</strong> gather on the Jawai Bandh reservoir and its
          backwaters, with raptors over the granite hills. The <Link to="/safaris/bird-watching-safari">Bird Watching Safari</Link> takes
          2–3 hours with a local guide, ideally in the early morning.
        </>
      }
      facts={[
        ["Best months", "November to February"],
        ["Season", "About October to March"],
        ["Best time of day", "Early morning, then late afternoon"],
        ["Where", "Jawai Bandh reservoir, backwaters and hills"],
        ["Safari length", "2–3 hours with a local guide"],
        ["Bring", "Binoculars (8x42 / 10x42), muted clothes"],
      ]}
      sections={[
        {
          id: "why",
          h2: "Why Jawai is good for birds",
          body: (
            <p>
              Jawai has two habitats side by side: a large reservoir with shallow edges and backwaters, and dry granite hills with scrub
              and farmland. Water birds feed in the shallows, while raptors, larks and other dry-country birds use the hills and fields.
              In one morning you can see both, often with the hills reflected in the water.
            </p>
          ),
        },
        {
          id: "what",
          h2: "Birds you may see",
          body: (
            <>
              <p>Sightings change every week with the water level and the weather. These are the groups guests most often see:</p>
              <ul>
                <li><strong>Winter visitors on the water:</strong> greater flamingos, bar-headed geese, ruddy shelducks, northern pintails and other ducks, and in some years pelicans.</li>
                <li><strong>Waders on the edges:</strong> stilts, sandpipers, avocets in some winters, herons and egrets.</li>
                <li><strong>Raptors over the hills:</strong> eagles, falcons and kites, which ride the warm air rising off the rocks.</li>
                <li><strong>All-year residents:</strong> painted storks, kingfishers, peafowl, francolins and many small birds of the scrub.</li>
              </ul>
              <p className="text-sm text-stone-500">
                This is a guide, not a guaranteed checklist. Ask your guide what has been seen that week.
              </p>
            </>
          ),
        },
        {
          id: "when",
          h2: "When to go",
          body: (
            <ul>
              <li><strong>October:</strong> the first migrants arrive; the reservoir is usually full after the monsoon.</li>
              <li><strong>November to February:</strong> the peak, with the most species and cool, clear mornings. More in <Link to="/jawai-guide/winter-safari-in-jawai">winter safaris in Jawai</Link>.</li>
              <li><strong>March:</strong> birds begin to leave; days get warmer.</li>
              <li><strong>April to September:</strong> resident birds only; the monsoon (July–September) makes the hills green.</li>
            </ul>
          ),
        },
        {
          id: "water-level",
          h2: "How the water level changes what you see",
          body: (
            <p>
              Flamingos and waders need shallow water. When the reservoir is very full, they move to the backwaters and village ponds,
              which can be farther from the road. As the water drops through winter, more shallow edges appear. A local guide checks
              where birds are feeding before you set out, which matters more here than at a fixed sanctuary.
            </p>
          ),
        },
        {
          id: "how",
          h2: "How the Bird Watching Safari works",
          body: (
            <>
              <p>
                The <Link to="/safaris/bird-watching-safari">Bird Watching Safari</Link> picks you up from your stay and drives to the
                reservoir edges and backwaters with the best birds that week. You stop often, step out where it is safe, and scan with
                binoculars. It takes about 2–3 hours.
              </p>
              <ul>
                <li>Wear muted colours and keep voices low; birds flush easily.</li>
                <li>Stay away from the water's edge: the reservoir has mugger crocodiles.</li>
                <li>A 300–600 mm lens is useful for photos; see the <Link to="/jawai-guide/jawai-safari-photography-guide">photography guide</Link>.</li>
              </ul>
            </>
          ),
        },
        {
          id: "combine",
          h2: "Combine birds and leopards",
          body: (
            <p>
              A good winter plan: evening leopard safari on day one, morning leopard safari on day two, and the bird watching safari on
              the second afternoon or a third morning. See <Link to="/jawai-guide/things-to-do-in-jawai">things to do in Jawai</Link> and
              the <Link to="/jawai-guide/best-time-to-visit">best time to visit</Link>.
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
