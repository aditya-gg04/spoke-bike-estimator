import { catalogue, rules } from "./data.ts";
import type { Details } from "./pricing.ts";

export type Submission = Details & {
  make: string;
  model: string;
  variantId: string;
};
export function objectBody(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const keys = [
  "make",
  "model",
  "variantId",
  "registrationYear",
  "kmDriven",
  "owners",
  "condition",
  "serviceHistory",
  "annualKm",
];
export function validate(body: unknown, year: number) {
  const fields: Record<string, string> = {};
  if (!objectBody(body) || Object.keys(body).some((k) => !keys.includes(k)))
    return {
      ok: false,
      message: "Send only the requested bike fields.",
      fields,
    } as const;
  const reference = catalogue.find(
    (r) =>
      r.make === body.make &&
      r.model === body.model &&
      r.variantId === body.variantId,
  );
  if (!reference)
    fields.variantId = "Select a matching make, model and variant.";
  const bodyRecord = body;
  function integer(key: string, min: number, max: number) {
    const n = bodyRecord[key];
    if (typeof n !== "number" || !Number.isInteger(n) || n < min || n > max)
      fields[key] = `Enter a whole number from ${min} to ${max}.`;
  }
  integer("registrationYear", year - rules.maxAge, year);
  if (
    typeof body.registrationYear === "number" &&
    body.registrationYear < year - rules.maxAge
  )
    fields.registrationYear = `Beyond ${rules.maxAge} years our schedule ends. Please get an individual inspection.`;
  if (Object.hasOwn(body, "annualKm")) integer("annualKm", 0, rules.maxKm);
  integer("owners", 1, rules.maxOwners);
  integer("kmDriven", 0, rules.maxKm);
  for (const key of ["condition", "serviceHistory"] as const) {
    const value = body[key];
    if (typeof value !== "string" || !Object.hasOwn(rules[key], value))
      fields[key] = "Choose an available option.";
  }
  if (body.condition === "excluded")
    fields.condition =
      "Major damage or a non-running bike needs an inspection.";
  if (!reference || Object.keys(fields).length)
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fields,
    } as const;
  return {
    ok: true,
    reference,
    input: body as Submission & { annualKm?: number },
  } as const;
}
