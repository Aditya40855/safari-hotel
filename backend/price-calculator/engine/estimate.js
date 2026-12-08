/**
 * estimate.js
 * -----------
 * Price estimate for a Jawai trip. Every number it returns is a real price
 * from data/*.json, so what a visitor sees is what the team can quote.
 *
 * - Stays are priced per room per night, as a range (priceMin–priceMax).
 *   One room per `adultsPerRoom` adults; children share and cost nothing.
 * - Safaris are priced per jeep; one jeep per `seatsPerJeep` people
 *   (adults and children both take a seat). One safari per trip.
 * - Extras are flat per booking. Extras with price null are quoted by the team.
 */

function counts(guests, rules) {
  const adults = Math.max(1, guests.adults);
  const children = Math.max(0, guests.children);
  return {
    adults,
    children,
    rooms: Math.ceil(adults / (rules.adultsPerRoom || 2)),
    jeeps: Math.ceil((adults + children) / (rules.seatsPerJeep || 7)),
  };
}

function priceFor({ stay, safari, extras, nights, rooms, jeeps }) {
  const stayMin = stay.priceMin * rooms * nights;
  const stayMax = stay.priceMax * rooms * nights;
  const safariTotal = safari.price * jeeps;
  const extrasTotal = extras.reduce((sum, e) => sum + (typeof e.price === "number" ? e.price : 0), 0);
  return {
    min: stayMin + safariTotal + extrasTotal,
    max: stayMax + safariTotal + extrasTotal,
    breakdown: {
      stay: { min: stayMin, max: stayMax },
      safari: safariTotal,
      extras: extrasTotal,
    },
  };
}

function estimate(input, data) {
  const stay = data.stays.find((s) => s.id === input.stayId);
  const safari = data.safaris.find((s) => s.id === input.safariId);
  if (!stay) throw new Error("Invalid stay selection");
  if (!safari) throw new Error("Invalid safari selection");

  const rules = data.pricingRules || {};
  const nights = Math.min(Math.max(1, input.nights || 1), rules.maxNights || 14);
  const c = counts(input.guests || { adults: 2, children: 0 }, rules);
  const extras = data.extras.filter((e) => (input.extras || []).includes(e.id));

  const price = priceFor({ stay, safari, extras, nights, rooms: c.rooms, jeeps: c.jeeps });

  return {
    ...price,
    nights,
    rooms: c.rooms,
    jeeps: c.jeeps,
    guests: { adults: c.adults, children: c.children },
    quotedOnCall: extras.filter((e) => typeof e.price !== "number").map((e) => e.id),
    stayId: stay.id,
    safariId: safari.id,
  };
}

/**
 * When the picks cost more than the budget: the real plan (same nights and
 * guests) whose starting price is closest to the budget without going over.
 * Prefers keeping the visitor's own picks where it can.
 * Returns null when nothing fits; the caller then shows the cheapest plan.
 */
function findBudgetPlan(input, data, budget) {
  const paid = (input.extras || []).filter((id) => {
    const e = data.extras.find((x) => x.id === id);
    return e && typeof e.price === "number";
  });
  const extraSets = paid.length ? [input.extras, (input.extras || []).filter((id) => !paid.includes(id))] : [input.extras || []];

  let best = null;
  for (const stay of data.stays) {
    for (const safari of data.safaris) {
      for (const extras of extraSets) {
        const e = estimate({ ...input, stayId: stay.id, safariId: safari.id, extras }, data);
        if (e.min > budget) continue;
        const kept =
          (stay.id === input.stayId ? 1 : 0) +
          (safari.id === input.safariId ? 1 : 0) +
          (extras.length === (input.extras || []).length ? 1 : 0);
        // Closest to the budget first, then the one that keeps more of their picks.
        if (!best || e.min > best.e.min || (e.min === best.e.min && kept > best.kept)) {
          best = { e, kept, extras };
        }
      }
    }
  }
  if (!best) return null;

  const stayName = (id) => data.stays.find((s) => s.id === id)?.label;
  const safariName = (id) => data.safaris.find((s) => s.id === id)?.label;
  const changes = [];
  if (best.e.stayId !== input.stayId) changes.push(`${stayName(best.e.stayId)} instead of ${stayName(input.stayId)}`);
  if (best.e.safariId !== input.safariId) changes.push(`${safariName(best.e.safariId)} instead of ${safariName(input.safariId)}`);
  if (best.extras.length !== (input.extras || []).length) changes.push("Paid add-ons left out for now");

  return { ...best.e, extras: best.extras, changes };
}

module.exports = { estimate, findBudgetPlan };
