// Every Jawai Guide article, grouped by topic. The guide hub lists these, and
// each article ends with links to others on the same topic (RelatedGuides),
// so every page is reachable in a click or two and well linked for Google.
import {
  Calculator, CalendarDays, PawPrint, Scale, Wallet, Users, ThumbsUp, ShieldCheck, BadgeCheck,
  AlertTriangle, Route, Heart, Camera, BedDouble, MapPin, CalendarRange, ClipboardList, Clock,
  Compass, Bird, Gavel, Tent, Car, TrainFront, Crown,
} from "lucide-react";

export const GUIDES = [
  { cat: "exp", icon: Crown, title: "Gir vs Jawai: Lions or Leopards?", description: "Gir permits, fees, timings and the June–October closure, how Gir compares with Jawai, and a 5-day plan to see lions and leopards in one trip.", link: "/jawai-guide/gir-vs-jawai", anchor: "Gir vs Jawai" },
  { cat: "exp", icon: Compass, title: "Things to Do in Jawai", description: "Leopard safaris, Jawai Bandh sunsets, winter birds, crocodiles, Rabari villages, hill temples and day trips to Ranakpur and Kumbhalgarh.", link: "/jawai-guide/things-to-do-in-jawai", anchor: "Things to do in Jawai" },
  { cat: "safety", icon: Gavel, title: "Jawai Safari Rules 2026", description: "The 2026 High Court order and draft SOP for leopard tourism: registered GPS jeeps, no night safaris, baiting or drones, and what it means for you.", link: "/jawai-guide/jawai-safari-rules", anchor: "Jawai safari rules 2026" },
  { cat: "plan", icon: Car, title: "Udaipur to Jawai", description: "Distance, drive time and routes from Udaipur, the Ranakpur stop, day trip vs overnight, and timing for the evening safari.", link: "/jawai-guide/udaipur-to-jawai", anchor: "Udaipur to Jawai" },
  { cat: "plan", icon: TrainFront, title: "Ahmedabad to Jawai", description: "A weekend leopard safari from Ahmedabad by road or train, with a Saturday–Sunday plan for families from Gujarat.", link: "/jawai-guide/ahmedabad-to-jawai", anchor: "Ahmedabad to Jawai" },
  { cat: "exp", icon: Bird, title: "Bird Watching in Jawai", description: "Flamingos, bar-headed geese and other winter migrants at Jawai Bandh: best months, what you may see and how the bird safari works.", link: "/jawai-guide/jawai-bird-watching", anchor: "Jawai bird watching guide" },
  { cat: "exp", icon: Tent, title: "The Rabari and the Leopards", description: "How Rabari herders and wild leopards share Jawai's granite hills, why it works, and how to visit villages respectfully.", link: "/jawai-guide/rabari-shepherds-and-leopards", anchor: "Rabari shepherds and leopards" },
  { cat: "plan", icon: Wallet, title: "Jawai Safari Price 2026–27", description: "Per-jeep safari prices, stay rates per night, add-ons and full trip budgets for couples, families and groups this season.", link: "/jawai-guide/jawai-safari-price-2026-27", anchor: "See Jawai safari prices for 2026–27" },
  { cat: "plan", icon: Clock, title: "Jawai Safari Timings", description: "When morning and evening safaris start, how long they last, and sunrise and sunset in Jawai for every month.", link: "/jawai-guide/jawai-safari-timings", anchor: "See Jawai safari timings" },
  { cat: "plan", icon: MapPin, title: "How to Reach Jawai", description: "Train, flight and road options to Jawai, travel times from Udaipur, Jodhpur and Ahmedabad, and pickup.", link: "/jawai-guide/how-to-reach-jawai", anchor: "See how to reach Jawai" },
  { cat: "plan", icon: CalendarRange, title: "Jawai 2-Day Itinerary", description: "A simple 2-day plan with an evening and a morning leopard safari, a village visit and an optional third day.", link: "/jawai-guide/jawai-2-day-itinerary", anchor: "Plan your days with the Jawai 2-day itinerary" },
  { cat: "exp", icon: ClipboardList, title: "Your First Jawai Safari: What to Expect", description: "How a Jawai leopard safari works, what to wear and carry, safety rules and your chances of a sighting.", link: "/jawai-guide/what-to-expect-on-jawai-safari", anchor: "Read what to expect on your first Jawai safari" },
  { cat: "plan", icon: Calculator, title: "Safari Price Calculator", description: "Instantly estimate your complete Jawai safari budget with transparent pricing.", link: "/jawai-guide/jawai-safari-price-calculator", anchor: "Calculate your Jawai safari costs instantly" },
  { cat: "plan", icon: CalendarDays, title: "Best Time to Visit", description: "Month-wise weather, sightings, and pricing for every type of traveler.", link: "/jawai-guide/best-time-to-visit", anchor: "See the best time to visit Jawai" },
  { cat: "plan", icon: PawPrint, title: "Leopard Safari Guide", description: "Safari formats, vehicle types, booking tips, and ethical travel advice.", link: "/jawai-guide/leopard-safari-guide", anchor: "Explore the full Jawai Leopard Safari guide" },
  { cat: "plan", icon: Scale, title: "Jawai vs Other Safaris", description: "How Jawai compares to Ranthambore, Gir, and other top destinations.", link: "/jawai-guide/jawai-vs-other-safaris", anchor: "Compare Jawai with other Indian safaris" },
  { cat: "plan", icon: Wallet, title: "Safari Cost & Budget", description: "Detailed breakdown of every cost element — from safari to stay to travel.", link: "/jawai-guide/safari-pricing-guide", anchor: "Read the complete Jawai safari cost breakdown" },
  { cat: "plan", icon: Wallet, title: "Jawai Safari Price vs Experience", description: "Understand why Jawai safari prices vary and how cost impacts routes, time, and overall experience.", link: "/jawai-guide/price-vs-experience", anchor: "Learn how price changes your Jawai safari experience" },
  { cat: "plan", icon: Users, title: "Jawai Safari Cost for Couples & Families", description: "Exact cost breakdown for couples, families, kids, room allocation logic, and how safari pricing is calculated.", link: "/jawai-guide/jawai-safari-cost-for-2-4-families", anchor: "See Jawai safari costs for families and couples" },
  { cat: "safety", icon: ShieldCheck, title: "Jawai Safari Safety Guide", description: "A detailed safety guide covering leopard behavior, safari vehicles, family safety, and common myths.", link: "/jawai-guide/travel-awareness/jawai-safari-safety", anchor: "Read full Jawai Safari safety guide" },
  { cat: "safety", icon: BadgeCheck, title: "How to Book a Genuine Jawai Safari", description: "Step-by-step guide to booking a genuine Jawai safari, avoiding scams, and ensuring verified confirmations.", link: "/jawai-guide/travel-awareness/book-genuine-jawai-safari", anchor: "See how to book a genuine Jawai safari" },
  { cat: "safety", icon: AlertTriangle, title: "Common Mistakes While Booking Jawai Safari", description: "Learn the most common booking mistakes travelers make in Jawai — from unrealistic pricing to route shortcuts — and how to avoid compromising your safari experience.", link: "/jawai-guide/travel-awareness/common-booking-mistakes", anchor: "Avoid common Jawai safari booking mistakes" },
  { cat: "safety", icon: Users, title: "What About Drivers and Elderly Family Members?", description: "How we support drivers, elderly parents, young children and guests with health concerns during your Jawai trip.", link: "/jawai-guide/travel-awareness/driver-family-facilities", anchor: "See facilities for drivers & elderly family" },
  { cat: "safety", icon: ShieldCheck, title: "Leopard Safari vs Tiger Safari Safety", description: "A factual safety comparison based on animal behavior, safari structure, and on-ground reality.", link: "/jawai-guide/travel-awareness/leopard-vs-tiger-safari-safety", anchor: "See leopard vs tiger safari safety comparison" },
  { cat: "exp", icon: Route, title: "Jawai Safari Routes Explained", description: "Understand Jawai’s open safari routes, hill ranges, dam zones, and how different terrains affect sightings and experience.", link: "/jawai-guide/jawai-safari-routes", anchor: "Explore Jawai safari routes and zones" },
  { cat: "exp", icon: Scale, title: "Jawai vs Ranthambore vs Gir", description: "A clear comparison of crowd levels, animal behavior, safety, photography freedom, and overall safari experience.", link: "/jawai-guide/jawai-vs-ranthambore-vs-gir", anchor: "See Jawai vs Ranthambore vs Gir comparison" },
  { cat: "exp", icon: Heart, title: "Why Jawai Safari Feels More Personal", description: "Explore why Jawai safaris feel slower, quieter, and more personal compared to national parks.", link: "/jawai-guide/why-jawai-safari-feels-personal", anchor: "Learn why Jawai safaris feel more personal" },
  { cat: "exp", icon: ThumbsUp, title: "Is Jawai Safari Worth It?", description: "Who Jawai safari is best for, who should skip it, and how to decide if it matches your travel style.", link: "/jawai-guide/is-jawai-safari-worth-it", anchor: "Find out who should choose Jawai safari" },
  { cat: "exp", icon: Camera, title: "Jawai Photography Guide", description: "Best photo spots, landscapes and light for wildlife and landscape photography in Jawai.", link: "/jawai-guide/jawai-safari-photography-guide", anchor: "Read the Jawai photography guide" },
  { cat: "plan", icon: BedDouble, title: "Jawai Safari Packages", description: "How Jawai packages combine safaris, stays and village experiences, from budget to luxury.", link: "/jawai-guide/jawai-safari-package", anchor: "Compare Jawai safari packages" },
  { cat: "safety", icon: ShieldCheck, title: "Travel Safety in Jawai", description: "What first-time visitors should know about roads, night travel, wildlife and local etiquette.", link: "/jawai-guide/travel-safety", anchor: "Read travel safety tips for Jawai" },
];

export const CATS = [
  { value: "", label: "All guides" },
  { value: "plan", label: "Planning & Costs" },
  { value: "safety", label: "Safety & Awareness" },
  { value: "exp", label: "Experience & Comparisons" },
];
