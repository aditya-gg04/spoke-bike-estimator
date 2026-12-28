import test from "node:test";
import assert from "node:assert/strict";
import { catalogue, rules, checkData } from "../lib/data.ts";
import { estimate, type Details } from "../lib/pricing.ts";

test("reject broken catalogue and config", () => {
  const row = catalogue[0];
  for (const bad of [
    { priceInr: 0 },
    { sourceUrl: null },
    { proxyFor: "Older trim" },
    { checkedOn: "bad" },
  ])
    assert.throws(() => checkData([{ ...row, ...bad }], rules));
  assert.throws(() => checkData([row, row], rules));
  for (const bad of [
    { maxOwners: 1 },
    { annualDiscount: 7 },
    { kmPerPoint: 0 },
    { ownerRates: [0, 3] },
  ])
    assert.throws(() => checkData(catalogue, { ...rules, ...bad }));
});

const fixtures = [
  [
    80950,
    2026,
    0,
    1,
    "average",
    "partial",
    [-8095, 0, 0, 0, 0],
    72855,
    65569,
    69212,
    76498,
  ],
  [
    91771,
    2022,
    42000,
    2,
    "average",
    "partial",
    [-23860, -3396, -2581, 0, 0],
    61934,
    55741,
    58837,
    65031,
  ],
  [
    74930,
    2021,
    40000,
    1,
    "good",
    "documented",
    [-22479, 0, 0, 2623, 1101],
    56175,
    50557,
    53366,
    58984,
  ],
  [
    72428,
    2011,
    300000,
    10,
    "worn",
    "unknown",
    [-50700, -3259, -1478, -1699, -459],
    14833,
    13350,
    14091,
    15575,
  ],
  [
    108772,
    2024,
    17000,
    1,
    "average",
    "partial",
    [-19579, -446, 0, 0, 0],
    88747,
    79872,
    84310,
    93184,
  ],
] as const;
for (const [
  price,
  registrationYear,
  kmDriven,
  owners,
  condition,
  serviceHistory,
  impacts,
  sale,
  buy,
  lowInr,
  highInr,
] of fixtures) {
  test("Worked example INR " + price, () => {
    const input = Object.freeze({
      registrationYear,
      kmDriven,
      owners,
      condition,
      serviceHistory,
    });
    const result = estimate(input, price, 2026, rules);
    assert.deepEqual(result, estimate(input, price, 2026, rules));
    let total: number = price;
    assert.deepEqual(
      result.steps.map((s) => s.impactInr),
      impacts,
    );
    for (const step of result.steps)
      assert.equal(step.subtotalInr, (total += step.impactInr));
    assert.equal(total, sale);
    assert.equal(result.sellingInr, sale);
    assert.equal(sale + result.dealerAdjustmentInr, buy);
    assert.equal(result.buyingInr, buy);
    assert.deepEqual(result.range, { lowInr, highInr });
  });
}
test("distance and owner thresholds", () => {
  const base: Details = {
    registrationYear: 2025,
    kmDriven: 0,
    owners: 1,
    condition: "average",
    serviceHistory: "partial",
  };
  const quote = (kmDriven: number, owners = 1) =>
    estimate({ ...base, kmDriven, owners }, 100000, 2026, rules);
  let previous = Infinity;
  for (const km of [0, 7999, 8000, 8001, 37999, 38000, 38001, 300000]) {
    const r = quote(km);
    assert.ok(
      r.sellingInr <= previous && r.sellingInr > r.buyingInr && r.buyingInr > 0,
    );
    assert.ok(
      r.range.lowInr <= r.sellingInr && r.range.highInr >= r.sellingInr,
    );
    previous = r.sellingInr;
  }
  assert.deepEqual(
    [8000, 8001, 37999, 38000, 38001].map((k) => quote(k).steps[1].ratePercent),
    [0, -0.0005, -14.9995, -15, -15],
  );
  assert.deepEqual(
    [1, 2, 3, 4, 10].map((o) => quote(0, o).steps[2].ratePercent),
    [0, -4, -8, -8, -8],
  );
});
