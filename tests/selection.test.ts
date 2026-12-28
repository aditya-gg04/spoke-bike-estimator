import test from "node:test";
import assert from "node:assert/strict";
import { layout, matches } from "../lib/selection.ts";

test("choice UI changes at the intended boundaries", () => {
  assert.deepEqual([1, 2, 5, 6, 15, 16, 100].map(layout), [
    "confirm",
    "buttons",
    "buttons",
    "search",
    "search",
    "compact",
    "compact",
  ]);
});
const options = ["Super SP125", "SP125 Sport", "SP125", "SP 150"].map(
  (label, i) => ({ label, value: String(i) }),
);
test("search ranks exact, prefix and substring matches without changing IDs", () => {
  for (const query of ["SP125", "sp 125", "Sp-125", " sp.125 "]) {
    assert.deepEqual(
      matches(options, query).map((c) => c.value),
      ["2", "1", "0"],
    );
  }
  assert.equal(matches(options, "missing").length, 0);
  assert.equal(matches(options, "---").length, 0);
  assert.deepEqual(matches(options, ""), options);
});
test("a late match stays discoverable in a large catalogue", () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({
    label: "Model " + i,
    value: String(i),
  }));
  assert.deepEqual(matches(rows, "model-99"), [rows[99]]);
});
