/**
 * priceCalculator.route.js
 * POST /api/price-calculator/calculate
 *
 * Returns a price range for the visitor's picks and, when they gave a budget,
 * whether it fits. If it doesn't, it suggests the real plan closest to their
 * budget, or (if nothing fits) the cheapest plan so the team can talk it through.
 */

const express = require("express");
const router = express.Router();

const { calculatorSchema } = require("./validators/calculator.schema");
const { estimate, findBudgetPlan } = require("./engine");

const data = {
  stays: require("./data/stays.json"),
  safaris: require("./data/safaris.json"),
  extras: require("./data/extras.json"),
  pricingRules: require("./data/pricingRules.json"),
};

router.post("/calculate", (req, res) => {
  const parsed = calculatorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: "Validation failed", details: parsed.error.errors });
  }
  const input = parsed.data;

  try {
    const picks = estimate(input, data);
    const budget = input.budget || null;

    // within  = even the top of the range fits
    // partial = the lower end fits, so the team can likely make it work
    // over    = even the lowest price for these picks is above the budget
    let status = "none";
    let suggestion = null;
    let cheapest = null;
    if (budget) {
      status = picks.max <= budget ? "within" : picks.min <= budget ? "partial" : "over";
      if (status === "over") {
        suggestion = findBudgetPlan(input, data, budget);
        if (!suggestion) {
          cheapest = data.stays
            .flatMap((s) => data.safaris.map((f) => estimate({ ...input, stayId: s.id, safariId: f.id, extras: [] }, data)))
            .sort((a, b) => a.min - b.min)[0];
        }
      }
    }

    return res.json({
      success: true,
      estimate: picks,
      budget: { amount: budget, status },
      suggestion,
      cheapest,
      // Read by POST /api/booking-requests to fill the admin columns.
      selected: { budget, total: picks.max, totalMin: picks.min },
      bookingMeta: { stayId: picks.stayId, safariId: picks.safariId, total: picks.max, confidenceScore: null },
    });
  } catch (error) {
    console.error("Price calculation error:", error.message);
    return res.status(400).json({ success: false, error: error.message || "Unable to calculate price" });
  }
});

module.exports = router;
