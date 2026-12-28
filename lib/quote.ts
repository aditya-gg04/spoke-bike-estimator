import type { Reference, Rules } from "./contracts.ts";
import type { Submission } from "./validation.ts";
import { estimateWithProjection } from "./projection.ts";
export function calculate(
  input: Submission & { annualKm?: number },
  reference: Reference,
  year: number,
  rules: Rules,
) {
  const quote = estimateWithProjection(
    input,
    reference.priceInr,
    year,
    rules,
    input.annualKm,
  );
  const warnings: string[] = [];
  if (reference.basis === "launch")
    warnings.push(
      "Historical launch price. Current showroom prices may differ.",
    );
  if (reference.basis === "assumed") warnings.push("Assumed reference price.");
  if (reference.proxyFor)
    warnings.push(
      "Replacement for " + reference.proxyFor + ". " + reference.proxyReason,
    );
  if (reference.note) warnings.push(reference.note);
  if (!input.kmDriven) warnings.push("Please confirm the odometer reading.");
  if (
    input.kmDriven >=
    quote.expectedKm + rules.maxDistanceDiscount * rules.kmPerPoint
  )
    warnings.push(
      "The mileage deduction has reached its limit. Confirm the odometer reading and have the bike inspected.",
    );
  return {
    ...quote,
    currency: "INR",
    reference,
    warnings,
  };
}
