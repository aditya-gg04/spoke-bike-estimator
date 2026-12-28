import test from "node:test";
import assert from "node:assert/strict";
import baseline from "./baseline.json" with { type: "json" };
import { catalogue, rules } from "../lib/data.ts";
import { estimateWithProjection } from "../lib/projection.ts";
import type { Details } from "../lib/pricing.ts";

test("f39c3df frozen prices, steps and projections for every variant", () => {
  assert.equal(
    new Set(baseline.map((x) => x.input.variantId)).size,
    catalogue.length,
  );
  for (const { input, result } of baseline) {
    const { reference, warnings, currency, ...expected } = result;
    assert.deepEqual(
      catalogue.find((r) => r.variantId === input.variantId),
      reference,
    );
    assert.ok(warnings && currency === "INR");
    assert.deepEqual(
      estimateWithProjection(input as Details, reference.priceInr, 2026, rules),
      expected,
    );
  }
});
