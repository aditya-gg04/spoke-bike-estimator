import test from "node:test";
import assert from "node:assert/strict";
import { catalogue, rules } from "../lib/data.ts";
import {
  answered,
  empty,
  questions,
  update,
  payload,
} from "../lib/questions.ts";
import { validate } from "../lib/validation.ts";
const settings = { options: catalogue, year: 2026, ...rules };
const draft = {
  ...empty,
  make: "Honda",
  model: "Activa",
  variantId: "activa-base",
  registrationYear: "2026",
  kmDriven: "0",
  owners: "1",
  condition: "average",
  serviceHistory: "partial",
};
test("changing bike clears only dependent answers", () => {
  assert.deepEqual(update(draft, "make", "Honda"), draft);
  assert.deepEqual(update(draft, "make", "Bajaj"), {
    ...draft,
    make: "Bajaj",
    model: "",
    variantId: "",
  });
  assert.equal(update(draft, "model", "SP125").variantId, "");
});
test("every listed variant completes the same validated request", () => {
  for (const { make, model, variantId } of catalogue) {
    const d = { ...draft, make, model, variantId };
    assert.ok(questions(settings, d).every((q) => answered(q, d[q.key])));
    assert.ok(validate(payload(d), 2026, catalogue, rules).ok);
  }
});
test("guided answers distinguish zero from blank and reject unsupported values", () => {
  for (const q of questions(settings, draft)) {
    assert.ok(!answered(q, ""));
    if ("min" in q) {
      for (const n of [q.min, q.max]) assert.ok(answered(q, String(n)));
      for (const n of [q.min - 1, q.max + 1, 1.5])
        assert.ok(!answered(q, String(n)));
    } else assert.ok(!answered(q, "excluded"));
  }
});

test("switching makes invalidates both the old model and variant", () => {
  for (const row of catalogue) {
    const d = {
      ...draft,
      make: row.make,
      model: row.model,
      variantId: row.variantId,
    };
    const next = update(d, "make", row.make === "Hero" ? "TVS" : "Hero");
    assert.equal(next.model, "");
    assert.equal(next.variantId, "");
    assert.ok(!validate(payload(next), 2026, catalogue, rules).ok);
    assert.ok(
      !validate({ ...payload(d), make: next.make }, 2026, catalogue, rules).ok,
    );
  }
});
