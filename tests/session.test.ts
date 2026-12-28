import test from "node:test";
import assert from "node:assert/strict";
import { issue, valid } from "../lib/session.ts";
test("session expiry, alteration and missing settings", () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, {
      DEMO_USERNAME: "test",
      DEMO_PASSWORD: "test",
      SESSION_SECRET: "test",
    });
    const token = issue("test");
    assert.ok(valid(token));
    assert.ok(!valid(issue("test", Date.now() - 1)));
    assert.ok(!valid(issue("another")));
    assert.ok(!valid(token + "x"));
    delete process.env.SESSION_SECRET;
    assert.throws(() => valid(token));
  } finally {
    process.env = saved;
  }
});
