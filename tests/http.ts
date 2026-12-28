import { catalogue } from "../lib/data.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
const base = process.env.TEST_URL ?? "http://localhost:3000";
const login = {
  username: process.env.DEMO_USERNAME,
  password: process.env.DEMO_PASSWORD,
};
const bike = {
  make: "Honda",
  model: "Activa",
  variantId: "activa-base",
  kmDriven: 0,
  owners: 1,
  registrationYear: new Date().getUTCFullYear(),
  condition: "average",
  serviceHistory: "partial",
};
let cookie = "";
async function send(
  path: string,
  status: number,
  body: unknown,
  code = "",
  headers: Record<string, string> = {},
  method = "POST",
) {
  const r = await fetch(base + "/api/" + path, {
    method,
    headers: {
      "content-type": "application/json",
      origin: base,
      cookie,
      ...headers,
    },
    body:
      method === "POST"
        ? typeof body === "string"
          ? body
          : JSON.stringify(body)
        : undefined,
  });
  assert.equal(r.status, status, path + " " + code + " got " + r.status);
  if (code) {
    const { error } = await r.json();
    assert.equal(error.code, code);
    assert.ok(error.message);
    assert.equal(typeof error.fields, "object");
  }
  return r;
}
test("HTTP contract", async () => {
  await send("estimate", 401, bike, "UNAUTHENTICATED");
  await send("session", 403, login, "ORIGIN_REJECTED", {
    origin: "https://example.org",
  });
  await send(
    "session",
    401,
    { ...login, password: "invalid" },
    "UNAUTHENTICATED",
  );
  await send("session", 422, {}, "INVALID_INPUT");
  const auth = await send("session", 200, login);
  const header = auth.headers.get("set-cookie")!;
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=lax/i);
  cookie = header.split(";")[0];
  await send("estimate", 405, null, "METHOD_NOT_ALLOWED", {}, "GET");
  await send("estimate", 400, "{", "MALFORMED_JSON");
  await send("estimate", 415, bike, "UNSUPPORTED_MEDIA_TYPE", {
    "content-type": "text/plain",
  });
  await send("estimate", 422, { ...bike, priceInr: 1 }, "INVALID_INPUT");
  const quote = await (await send("estimate", 200, bike)).json();
  assert.equal(quote.sellingInr, 72855);
  assert.equal(quote.buyingInr, 65569);
  assert.equal(quote.warnings.length, 2);
  for (const { make, model, variantId, priceInr, sourceUrl } of catalogue) {
    const response = await send("estimate", 200, {
      ...bike,
      make,
      model,
      variantId,
    });
    const result = await response.json();
    assert.equal(result.reference.variantId, variantId);
    assert.equal(result.reference.sourceUrl, sourceUrl);
    assert.equal(result.reference.priceInr, priceInr);
    assert.ok(result.buyingInr > 0 && result.buyingInr < result.sellingInr);
  }
  const { projection, ...today } = quote;
  assert.equal(projection.buyingInr, 62655);
  const edited = await (
    await send("estimate", 200, { ...bike, annualKm: 20000 })
  ).json();
  const { projection: later, ...same } = edited;
  assert.deepEqual(same, today);
  assert.ok(later.buyingInr < projection.buyingInr);
  const oldest = await (
    await send("estimate", 200, {
      ...bike,
      registrationYear: bike.registrationYear - 15,
    })
  ).json();
  assert.equal(oldest.projection.status, "age");
  assert.ok(!("buyingInr" in oldest.projection));
  for (const annualKm of [null, "8000", -1, 0.5, 300001]) {
    await send("estimate", 422, { ...bike, annualKm }, "INVALID_INPUT");
  }
  const logout = await send("session", 204, null, "", {}, "DELETE");
  assert.match(logout.headers.get("set-cookie")!, /Max-Age=0/i);
  cookie += "x";
  await send("estimate", 401, bike, "UNAUTHENTICATED");
});

test("authenticated history and idempotent writes", async () => {
  cookie = "";
  const get = (path: string, status = 200, code = "") =>
    send(path, status, null, code, {}, "GET");
  await get("estimates", 401, "UNAUTHENTICATED");
  async function signIn() {
    cookie = (await send("session", 200, login)).headers
      .get("set-cookie")!
      .split(";")[0];
  }
  await signIn();
  await send("estimates", 422, bike, "INVALID_INPUT");
  await send("estimate", 200, bike);
  assert.deepEqual(await (await get("estimates")).json(), {
    items: [],
    nextCursor: null,
  });
  const key = { "Idempotency-Key": crypto.randomUUID() };
  const created = await (await send("estimates", 201, bike, "", key)).json();
  const replay = await (
    await send(
      "estimates",
      200,
      Object.fromEntries(Object.entries(bike).reverse()),
      "",
      key,
    )
  ).json();
  assert.deepEqual(replay, created);
  await send(
    "estimates",
    409,
    { ...bike, annualKm: 8000 },
    "IDEMPOTENCY_CONFLICT",
    key,
  );
  await send("estimates", 201, bike, "", {
    "Idempotency-Key": crypto.randomUUID(),
  });
  const first = await (await get("estimates?limit=1")).json();
  assert.equal(first.items.length, 1);
  const last = await (await get("estimates?cursor=" + first.nextCursor)).json();
  assert.equal(last.items.length, 1);
  assert.notEqual(last.items[0].id, first.items[0].id);
  assert.equal(last.nextCursor, null);
  for (const query of ["limit=51", "limit=0", "cursor=bad", "limit=2&limit=1"])
    await get("estimates?" + query, 422, "INVALID_INPUT");
  const path = "estimates/" + created.id;
  assert.deepEqual(await (await get(path)).json(), created);
  await signIn();
  await get(path, 404, "ESTIMATE_NOT_FOUND");
  await send("estimates", 201, bike, "", key);
});
