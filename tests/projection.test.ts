import assert from "node:assert/strict";
import test from "node:test";
import { catalogue, rules } from "../lib/data.ts";
import { estimate } from "../lib/pricing.ts";
import { estimateWithProjection } from "../lib/projection.ts";
const input = Object.freeze({
  registrationYear: 2026,
  kmDriven: 0,
  owners: 1,
  condition: "average",
  serviceHistory: "partial",
});
const project = (
  changes: { registrationYear?: number; kmDriven?: number },
  annualKm?: number,
) =>
  estimateWithProjection({ ...input, ...changes }, 80950, 2026, rules, annualKm)
    .projection;
test("default uses configured annual km and keeps today's worked offer", () => {
  const p = project({});
  assert.deepEqual(p, {
    status: "available",
    annualKm: 8000,
    futureKm: 8000,
    buyingInr: 62655,
    differenceInr: -2914,
    ageImpactInr: -2914,
    ridingImpactInr: 0,
  });
  assert.equal(
    estimateWithProjection(input, 80950, 2026, { ...rules, kmPerYear: 5000 })
      .projection.annualKm,
    5000,
  );
});
test("age 14 projects to 15, age 15 has no future quote", () => {
  assert.equal(project({ registrationYear: 2012 }).status, "available");
  assert.deepEqual(project({ registrationYear: 2011 }, 0), {
    status: "age",
    annualKm: 0,
  });
});
test("projection honours odometer boundaries and permits zero driving", () => {
  assert.equal(project({ kmDriven: 300000 }, 0).status, "available");
  assert.deepEqual(project({ kmDriven: 300000 }, 1), {
    status: "distance",
    annualKm: 1,
  });
  assert.equal(project({ kmDriven: 292000 }).status, "available");
});
test("changes reconcile and today's full quote is unchanged for every variant", () => {
  const bike = { ...input, registrationYear: 2022, kmDriven: 42000, owners: 2 };
  for (const { priceInr } of catalogue) {
    for (const annualKm of [0, 8000, 20000]) {
      const { projection: p, ...today } = estimateWithProjection(
        bike,
        priceInr,
        2026,
        rules,
        annualKm,
      );
      assert.deepEqual(today, estimate(bike, priceInr, 2026, rules));
      assert.ok(p.status === "available");
      assert.equal(p.futureKm, bike.kmDriven + annualKm);
      assert.equal(
        p.buyingInr,
        estimate({ ...bike, kmDriven: p.futureKm }, priceInr, 2027, rules)
          .buyingInr,
      );
      assert.equal(p.ageImpactInr + p.ridingImpactInr, p.differenceInr);
      assert.equal(today.buyingInr + p.differenceInr, p.buyingInr);
      if (!annualKm) assert.equal(p.ridingImpactInr, 0);
      else assert.ok(p.ridingImpactInr < 0);
    }
  }
});
