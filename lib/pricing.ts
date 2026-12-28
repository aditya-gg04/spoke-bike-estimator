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
  const km = (value: number) => value.toLocaleString("en-IN") + " km";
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
    age === 0
      ? "Registered this year. The initial used-bike deduction applies."
      : `Initial ${rules.firstDiscount}% plus ${rules.annualDiscount} percentage points per year for ${age} ${age === 1 ? "year" : "years"}.`,
  );
  apply(
    "distance",
    -Math.min(limit, excess),
    excess === 0
      ? `Within the ${km(expectedKm)} allowance.`
      : excess >= limit
        ? `Maximum wear deduction reached at ${km(expectedKm + limit)}. Higher readings receive the same deduction.`
        : `${km(excess)} above the ${km(expectedKm)} allowance. Deduct 1% per ${km(rules.kmPerPoint)} of excess use.`,
    rules.kmPerPoint,
  );
  apply(
    "owners",
    rules.ownerRates[Math.min(input.owners, rules.ownerRates.length) - 1],
    input.owners === 1
      ? "First owner. No transfer deduction."
      : `${input.owners} owners. More transfers make the bike’s history harder to verify.`,
  );
  apply(
    "condition",
    rules.condition[input.condition],
    {
      good: "Only minor marks. Less preparation is expected.",
      average: "Ordinary wear. No adjustment.",
      worn: "Visible wear may require repairs before resale.",
    }[input.condition],
  );
  apply(
    "serviceHistory",
    rules.serviceHistory[input.serviceHistory],
    {
      documented: "Consistent records help verify maintenance.",
      partial: "Some records are available. No adjustment.",
      unknown: "Maintenance history cannot be verified.",
    }[input.serviceHistory],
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
    dealerDiscountPercent: rules.dealerDiscount,
    rangeCapped: sellingInr + width > priceInr,
    range: {
      lowInr: sellingInr - width,
      highInr: Math.min(priceInr, sellingInr + width),
    },
  };
}
