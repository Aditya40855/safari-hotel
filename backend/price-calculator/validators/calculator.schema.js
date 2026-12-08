/**
 * validators/calculator.schema.js
 * Strict validation for the public price calculator API.
 */

const { z } = require("zod");

const guestsSchema = z
  .object({
    adults: z.number().int().min(1, "At least 1 adult is required").max(50),
    children: z.number().int().min(0, "Children cannot be negative").max(50),
  })
  .strict();

const calculatorSchema = z
  .object({
    budget: z.number().positive("Budget must be a positive number").max(10000000).optional(),
    stayId: z.string().min(1, "stayId is required"),
    safariId: z.string().min(1, "safariId is required"),
    nights: z.number().int().min(1).max(14).default(1),
    guests: guestsSchema.default({ adults: 2, children: 0 }),
    extras: z.array(z.string()).max(20).default([]),
  })
  .strict();

module.exports = { calculatorSchema };
