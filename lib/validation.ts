import type { Reference, Rules } from "./contracts.ts";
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
// Check structure without relying on the current year's bounds or active rules.
// Replays must still work after a pricing version or catalogue change.
export function structure(body: unknown) {
  const fields: Record<string, string> = {};
  if (!objectBody(body) || Object.keys(body).some((k) => !keys.includes(k)))
    return {
      ok: false,
      message: "Send only the requested bike fields.",
      fields,
    } as const;
  for (const key of keys) {
    if (key === "annualKm" && !Object.hasOwn(body, key)) continue;
    const value = body[key];
    if (["registrationYear", "owners", "kmDriven", "annualKm"].includes(key)) {
      if (!Number.isSafeInteger(value)) fields[key] = "Enter a whole number.";
    } else if (
      typeof value !== "string" ||
      !value.trim() ||
      value.includes("\0")
    ) {
      fields[key] = "Choose an available option.";
    }
  }
  if (Object.keys(fields).length)
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fields,
    } as const;
  return { ok: true, body } as const;
}
export function validate(
  value: unknown,
  year: number,
  catalogue: Reference[],
  rules: Rules,
) {
  const shape = structure(value);
  if (!shape.ok) return shape;
  const { body } = shape;
  const fields: Record<string, string> = {};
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
