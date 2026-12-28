import type { Rules } from "./data.ts";

export type Details = {
  registrationYear: number;
  kmDriven: number;
  owners: number;
  condition: keyof Rules["condition"];
  serviceHistory: keyof Rules["serviceHistory"];
};
type Step = {
  factor: "age" | "distance" | "owners" | "condition" | "serviceHistory";
  ratePercent: number;
  impactInr: number;
  subtotalInr: number;
  reason: string;
};

// Round the magnitude before applying the sign so negative ties round away from zero.
function adjustment(amount: number, points: number, scale = 1) {
  if (!points) return 0;
  const divisor = 100 * scale;
  const rounded = Math.floor(
    (amount * Math.abs(points) + divisor / 2) / divisor,
  );
  return rounded === 0 ? 0 : Math.sign(points) * rounded;
}

export function estimate(
  input: Details,
  priceInr: number,
  valuationYear: number,
  rules: Rules,
) {
  const age = valuationYear - input.registrationYear;
  const expectedKm = rules.kmPerYear * Math.max(1, age);
  const excess = Math.max(0, input.kmDriven - expectedKm);
  const limit = rules.maxDistanceDiscount * rules.kmPerPoint;
  const steps: Step[] = [];
  let subtotalInr = priceInr;
  function apply(
    factor: Step["factor"],
    points: number,
    reason: string,
    scale = 1,
  ) {
    const impactInr = adjustment(subtotalInr, points, scale);
    subtotalInr += impactInr;
    steps.push({
      factor,
      ratePercent: points / scale || 0,
      impactInr,
      subtotalInr,
      reason,
    });
  }
  apply(
    "age",
    -rules.firstDiscount - age * rules.annualDiscount,
    `Initial ${rules.firstDiscount}% plus ${age} years × ${rules.annualDiscount}%`,
  );
  apply(
    "distance",
    -Math.min(limit, excess),
    `${excess} km over the ${expectedKm} km allowance · 1% per ${rules.kmPerPoint} km, capped at ${rules.maxDistanceDiscount}%`,
    rules.kmPerPoint,
  );
  apply(
    "owners",
    rules.ownerRates[Math.min(input.owners, rules.ownerRates.length) - 1],
    `${input.owners} registered · transfers can complicate provenance`,
  );
  apply(
    "condition",
    rules.condition[input.condition],
    `${input.condition} · reflects preparation costs`,
  );
  apply(
    "serviceHistory",
    rules.serviceHistory[input.serviceHistory],
    `${input.serviceHistory} · records reduce uncertainty`,
  );
  const sellingInr = subtotalInr;
  const dealerAdjustmentInr = adjustment(sellingInr, -rules.dealerDiscount);
  const width = adjustment(sellingInr, rules.rangePercent);
  return {
    valuationYear,
    age,
    expectedKm,
    steps,
    sellingInr,
    dealerAdjustmentInr,
    buyingInr: sellingInr + dealerAdjustmentInr,
    range: { lowInr: sellingInr - width, highInr: sellingInr + width },
  };
}
