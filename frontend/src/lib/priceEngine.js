// Price calculator that runs in the browser: used when there is no backend, or
// it cannot be reached. Same rules, prices and answer as the backend's
// (backend/price-calculator/engine/estimate.js, data/*.json and the route).
// Change prices in both places.
const STAYS = [
  { id: "eco", label: "Eco Heritage Stay", priceMin: 4500, priceMax: 5500 },
  { id: "heritage", label: "Heritage Stay", priceMin: 7500, priceMax: 9500 },
  { id: "luxury", label: "Luxury Safari Lodge", priceMin: 10000, priceMax: 14000 },
];
const SAFARIS = [
  { id: "morning", label: "Morning Leopard Safari", price: 4000 },
  { id: "evening", label: "Evening Leopard Safari", price: 4000 },
  { id: "private", label: "Private Jeep Safari", price: 6000 },
];
// Add-ons with a fixed price; the others are quoted by the team.
const EXTRA_PRICES = { pickup: 1500, village: 1000, photography: 2000, trekking: null, bonfire: null, birding: null };
const ADULTS_PER_ROOM = 2;
const SEATS_PER_JEEP = 7;
const MAX_NIGHTS = 14;

const isPaid = (id) => typeof EXTRA_PRICES[id] === "number";

function estimate({ stayId, safariId, guests, nights: wanted, extras = [] }) {
  const stay = STAYS.find((s) => s.id === stayId);
  const safari = SAFARIS.find((s) => s.id === safariId);
  if (!stay) throw new Error("Invalid stay selection");
  if (!safari) throw new Error("Invalid safari selection");

  const nights = Math.min(Math.max(1, wanted || 1), MAX_NIGHTS);
  const adults = Math.max(1, guests?.adults ?? 2);
  const children = Math.max(0, guests?.children ?? 0);
  const rooms = Math.ceil(adults / ADULTS_PER_ROOM);
  const jeeps = Math.ceil((adults + children) / SEATS_PER_JEEP);

  const stayMin = stay.priceMin * rooms * nights;
  const stayMax = stay.priceMax * rooms * nights;
  const safariTotal = safari.price * jeeps;
  const extrasTotal = extras.reduce((sum, id) => sum + (EXTRA_PRICES[id] || 0), 0);
  return {
    min: stayMin + safariTotal + extrasTotal,
    max: stayMax + safariTotal + extrasTotal,
    breakdown: { stay: { min: stayMin, max: stayMax }, safari: safariTotal, extras: extrasTotal },
    nights,
    rooms,
    jeeps,
    guests: { adults, children },
    quotedOnCall: Object.keys(EXTRA_PRICES).filter((id) => extras.includes(id) && !isPaid(id)),
    stayId,
    safariId,
  };
}

// The plan (same nights and guests) whose starting price is closest to the
// budget without going over it, keeping the visitor's own picks where it can.
function findBudgetPlan(input, budget) {
  const picked = input.extras || [];
  const extraSets = picked.some(isPaid) ? [picked, picked.filter((id) => !isPaid(id))] : [picked];
  let best = null;
  for (const stay of STAYS) {
    for (const safari of SAFARIS) {
      for (const extras of extraSets) {
        const e = estimate({ ...input, stayId: stay.id, safariId: safari.id, extras });
        if (e.min > budget) continue;
        const kept = (stay.id === input.stayId) + (safari.id === input.safariId) + (extras.length === picked.length);
        if (!best || e.min > best.e.min || (e.min === best.e.min && kept > best.kept)) best = { e, kept, extras };
      }
    }
  }
  if (!best) return null;

  const label = (list, id) => list.find((x) => x.id === id)?.label;
  const changes = [];
  if (best.e.stayId !== input.stayId) changes.push(`${label(STAYS, best.e.stayId)} instead of ${label(STAYS, input.stayId)}`);
  if (best.e.safariId !== input.safariId) changes.push(`${label(SAFARIS, best.e.safariId)} instead of ${label(SAFARIS, input.safariId)}`);
  if (best.extras.length !== picked.length) changes.push("Paid add-ons left out for now");
  return { ...best.e, extras: best.extras, changes };
}

/** Same answer as POST /api/price-calculator/calculate. */
export function calculateLocally(input) {
  const picks = estimate(input);
  const budget = input.budget || null;
  let status = "none";
  let suggestion = null;
  let cheapest = null;
  if (budget) {
    status = picks.max <= budget ? "within" : picks.min <= budget ? "partial" : "over";
    if (status === "over") {
      suggestion = findBudgetPlan(input, budget);
      if (!suggestion) {
        cheapest = STAYS
          .flatMap((s) => SAFARIS.map((f) => estimate({ ...input, stayId: s.id, safariId: f.id, extras: [] })))
          .sort((a, b) => a.min - b.min)[0];
      }
    }
  }
  return {
    success: true,
    estimate: picks,
    budget: { amount: budget, status },
    suggestion,
    cheapest,
    selected: { budget, total: picks.max, totalMin: picks.min },
    bookingMeta: { stayId: picks.stayId, safariId: picks.safariId, total: picks.max, confidenceScore: null },
  };
}
