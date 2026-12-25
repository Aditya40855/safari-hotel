// The safaris we run, built into the site. Used whenever the site has no
// backend (VITE_API_URL is not set, see lib/api.js). With a backend, the
// safaris from Admin > Inventory are used instead and this list is ignored.
//
// price: full price per jeep in rupees. discount_percent: taken off that price.
// slug: part of the page address (/safaris/<slug>). Google has these pages
// indexed, so never change a slug.
export const SAFARIS = [
  {
    id: 2,
    name: "Morning Leopard Safari",
    slug: "morning-leopard-safari",
    city_slug: "jawai",
    duration: "3 Hours",
    price: 4500,
    discount_percent: 20,
    images: ["/opt-1767729050581-641085066.webp"],
    description:
      "Start at sunrise, when the granite hills of Jawai glow gold and leopards come out onto the rocks to soak up the first warm light. Our expert trackers take you to the best spots in an open jeep. You'll also see a peaceful countryside waking up, with herders and their flocks on the move.\nBest for: first-time visitors and early risers",
  },
  {
    id: 3,
    name: "Evening Leopard Safari",
    slug: "evening-leopard-safari",
    city_slug: "jawai",
    duration: "3 Hours",
    price: 5000,
    discount_percent: 20,
    images: ["/opt-1767729050581-641085066.webp"],
    description:
      "As the sun goes down, Jawai's leopards wake up and leave their caves to start the evening. This is one of the best times for sightings, and the sunset over the hills makes it even better.\nBest for: photographers and couples",
  },
  {
    id: 4,
    name: "Special Private Safari",
    slug: "special-private-safari",
    city_slug: "jawai",
    duration: "5 Hours",
    price: 7000,
    discount_percent: 20,
    images: ["/opt-1768222053694-793527083.webp"],
    description:
      "This is your own jeep, your own guide and your own pace, with no shared vehicles and no rush. Tell us what you want to see and we'll plan the whole drive around you. You can stop for as long as you like at a sighting, and enjoy a cup of tea in the hills.\nBest for: couples and serious photographers",
  },
  {
    id: 5,
    name: "Bird Watching Safari",
    slug: "bird-watching-safari",
    city_slug: "jawai",
    duration: "3 Hours",
    price: 4500,
    discount_percent: 20,
    images: ["/opt-1768222053694-793527083.webp"],
    description:
      "Jawai Dam draws more than 150 bird species, including flamingos, cranes, bar-headed geese and many raptors. A calm, guided morning by the water shows you a different side of Jawai.\nBest for: nature lovers and winter visitors (Oct–Mar)",
  },
];

export const findSafari = (id) => SAFARIS.find((s) => s.slug === String(id) || String(s.id) === String(id)) || null;
