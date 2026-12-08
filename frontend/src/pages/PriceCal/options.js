// Calculator choices. Ids and prices must match backend/price-calculator/data/*.json,
// which is what the price API actually charges.
import { Leaf, Landmark, Crown, Sunrise, Sunset, CarFront, Camera, Mountain, Flame, Bird } from "lucide-react";

export const STAYS = [
  {
    id: "eco",
    name: "Eco Heritage Stay",
    tag: "Simple & peaceful",
    icon: Leaf,
    price: 9000,
    level: 1,
    levelLabel: "Most affordable",
    text: "Simple heritage-style rooms surrounded by nature.",
    features: ["Nature views", "Easy on the budget"],
  },
  {
    id: "heritage",
    name: "Heritage Stay",
    tag: "Local charm",
    icon: Landmark,
    price: 14000,
    level: 2,
    levelLabel: "Mid-range",
    text: "A traditional heritage property with home-style Rajasthani meals.",
    features: ["Heritage property", "Traditional meals"],
  },
  {
    id: "luxury",
    name: "Luxury Safari Lodge",
    tag: "Premium",
    icon: Crown,
    price: 22000,
    level: 3,
    levelLabel: "Top of the range",
    text: "A premium lodge with luxury rooms, a private sit-out and fine dining.",
    features: ["Luxury room", "Private sit-out", "Premium meals"],
  },
];

export const SAFARIS = [
  {
    id: "morning",
    name: "Morning Leopard Safari",
    short: "Morning",
    icon: Sunrise,
    price: 5000,
    jeep: "Shared jeep",
    text: "Cool air and soft light as the granite hills wake up.",
    bestFor: "First-timers & families",
  },
  {
    id: "evening",
    name: "Evening Leopard Safari",
    short: "Evening",
    icon: Sunset,
    price: 6500,
    jeep: "Shared jeep",
    text: "Golden-hour light and sunset over the hills.",
    bestFor: "Photographers & sunsets",
  },
  {
    id: "private",
    name: "Private Jeep Safari",
    short: "Private",
    icon: Crown,
    price: 12000,
    jeep: "Private jeep",
    text: "The whole jeep and guide to yourselves, with flexible timing.",
    bestFor: "Couples & small groups",
    premium: true,
  },
];

// price: null = not in the price API yet, so it is quoted by the team.
export const EXTRAS = [
  { id: "pickup", name: "Pickup & drop", text: "Railway station or airport transfers", icon: CarFront, price: 1500 },
  { id: "village", name: "Village & temple visit", text: "Rabari villages and hill temples", icon: Landmark, price: 1000 },
  { id: "photography", name: "Photography help", text: "Guidance for your wildlife shots", icon: Camera, price: 2000 },
  { id: "trekking", name: "Guided hill walk", text: "Granite hills with a local guide", icon: Mountain, price: null },
  { id: "bonfire", name: "Bonfire evening", text: "Music and stories under the stars", icon: Flame, price: null },
  { id: "birding", name: "Bird watching", text: "Around the Jawai dam backwaters", icon: Bird, price: null },
];

export const BUDGETS = [
  { value: 0, label: "No fixed budget" },
  { value: 20000, label: "Up to ₹20k" },
  { value: 30000, label: "Up to ₹30k" },
  { value: 60000, label: "Up to ₹60k" },
  { value: 100000, label: "Up to ₹1L" },
];

export const inr = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
