import type { Rules } from "./data.ts";
import { estimate, type Details } from "./pricing.ts";

export function estimateWithProjection(
  input: Details,
  priceInr: number,
  year: number,
  rules: Rules,
  annualKm = rules.kmPerYear,
) {
  const today = estimate(input, priceInr, year, rules);
  const futureKm = input.kmDriven + annualKm;
  if (today.age + 1 > rules.maxAge)
    return { ...today, projection: { status: "age" as const, annualKm } };
  if (futureKm > rules.maxKm)
    return { ...today, projection: { status: "distance" as const, annualKm } };

  // Hold the odometer fixed first so both effects include the engine's rounding.
  const noRiding = estimate(input, priceInr, year + 1, rules);
  const future =
    annualKm === 0
      ? noRiding
      : estimate({ ...input, kmDriven: futureKm }, priceInr, year + 1, rules);
  return {
    ...today,
    projection: {
      status: "available" as const,
      annualKm,
      futureKm,
      buyingInr: future.buyingInr,
      differenceInr: future.buyingInr - today.buyingInr,
      ageImpactInr: noRiding.buyingInr - today.buyingInr,
      ridingImpactInr: future.buyingInr - noRiding.buyingInr,
    },
  };
}
