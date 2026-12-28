import { validate as validateInput } from "../lib/validation.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { catalogue, rules } from "../lib/data.ts";
const validate = (body: unknown, year: number) =>
  validateInput(body, year, catalogue, rules);
const valid = {
  make: "Honda",
  model: "Activa",
  variantId: "activa-base",
  registrationYear: 2026,
  kmDriven: 0,
  owners: 1,
  condition: "average",
  serviceHistory: "unknown",
};
test("inclusive bounds and year rollover", () => {
  assert.ok(validate(valid, 2026).ok);
  const oldest = {
    ...valid,
    registrationYear: 2011,
    kmDriven: 300000,
    owners: 10,
  };
  assert.ok(validate(oldest, 2026).ok);
  assert.equal(validate(oldest, 2027).ok, false);
});
test("reject invalid values and all missing fields", () => {
  for (const value of [
    null,
    [],
    true,
    "",
    ...Object.keys(valid).map((k) =>
      Object.fromEntries(Object.entries(valid).filter(([name]) => name !== k)),
    ),
  ])
    assert.equal(validate(value, 2026).ok, false);
  for (const patch of [
    { make: "Bajaj" },
    { model: "SP125" },
    { variantId: "none" },
    { registrationYear: 2027 },
    { registrationYear: 2010 },
    { owners: 0 },
    { owners: 11 },
    { kmDriven: -1 },
    { kmDriven: 300001 },
    { kmDriven: 0.1 },
    { owners: "1" },
    { price: 99 },
    { condition: "excluded" },
    { condition: "constructor" },
    { serviceHistory: null },
  ])
    assert.equal(
      validate({ ...valid, ...patch }, 2026).ok,
      false,
      JSON.stringify(patch),
    );
});
