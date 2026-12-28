import assert from "node:assert/strict";
import test from "node:test";
import baseline from "./baseline.json" with { type: "json" };
import { transaction } from "../lib/db/pool.ts";
import { load, evaluate } from "../lib/db/catalogue.ts";
import { rules, catalogue } from "../lib/data.ts";
import { save, history, detail, pagination } from "../lib/db/history.ts";
import { database } from "../lib/db/pool.ts";
import { Client } from "pg";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { before, after } from "node:test";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw Error("Use a disposable direct TEST_DATABASE_URL");
const admin = new Client({ connectionString: url });
const schema = "test_" + crypto.randomUUID().replaceAll("-", "");
const isolated = new URL(url);
isolated.searchParams.set("options", "-csearch_path=" + schema);
const folder = mkdtempSync(tmpdir() + "/spoke-");
function run(...args: string[]) {
  execFileSync(process.execPath, [resolve("scripts/admin.ts"), ...args], {
    cwd: folder,
    env: { ...process.env, DATABASE_URL_UNPOOLED: isolated.href },
    stdio: "pipe",
  });
}
before(async () => {
  process.env.DATABASE_URL = isolated.href;
  await admin.connect();
  await admin.query("CREATE SCHEMA " + schema);
  mkdirSync(folder + "/db/migrations", { recursive: true });
  const file = "db/migrations/001_initial.sql";
  copyFileSync(file, folder + "/" + file);
  run("migrate");
  run("migrate");
  writeFileSync(folder + "/" + file, "SELECT 1");
  assert.throws(() => run("migrate"));
  copyFileSync(file, folder + "/" + file);
  writeFileSync(
    folder + "/db/migrations/002_bad.sql",
    "CREATE TABLE partial(id int); SELECT 1/0;",
  );
  assert.throws(() => run("migrate"));
  const { rows } = await database().query(
    "SELECT to_regclass('partial') AS partial,count(*) FROM schema_migrations",
  );
  assert.deepEqual(rows, [{ partial: null, count: "1" }]);
  await database().query(
    "ALTER TABLE pricing_configs ADD CONSTRAINT simulate_bad_seed CHECK (false)",
  );
  assert.throws(() => run("seed"));
  assert.equal(
    (await database().query("SELECT count(*) FROM catalogue")).rows[0].count,
    "0",
  );
  await database().query(
    "ALTER TABLE pricing_configs DROP CONSTRAINT simulate_bad_seed",
  );
  run("seed");
  run("seed");
});
after(async () => {
  await database().end();
  await admin.query("DROP SCHEMA " + schema + " CASCADE");
  await admin.end();
  rmSync(folder, { recursive: true, force: true });
});

test("Postgres seed and complete f39c3df response parity", async () => {
  await transaction(async (client) => {
    const data = await load(client);
    assert.deepEqual(data.rules, rules);
    assert.equal(data.catalogue.length, catalogue.length);
    for (const { input, result } of baseline) {
      const quote = await evaluate(client, input, 2026);
      assert.ok(quote.ok);
      assert.deepEqual(quote.result, result);
    }
  });
});

const { input } = baseline[0];
test("concurrent saves, conflicts, rule promotion and historical replay", async () => {
  const scope = crypto.randomUUID(),
    key = crypto.randomUUID();
  const submit = () => save(scope, key, input, 2026);
  const responses = await Promise.all(Array.from({ length: 8 }, submit));
  assert.equal(responses.filter((r) => r.status === 201).length, 1);
  const first = responses.find((r) => r.status === 201)!;
  assert.ok(
    responses.every((r) => "saved" in r && r.saved?.id === first.saved.id),
  );
  const otherKey = crypto.randomUUID();
  const race = await Promise.all([
    save(scope, otherKey, input, 2026),
    save(scope, otherKey, { ...input, owners: 2 }, 2026),
  ]);
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await save(scope, crypto.randomUUID(), {}, 2026)).status, 422);
  assert.equal(
    (await database().query("SELECT count(*) FROM estimates")).rows[0].count,
    "2",
  );
  const path = folder + "/config.json";
  writeFileSync(path, JSON.stringify({ ...rules, annualDiscount: 100 }));
  assert.throws(() => run("publish", "invalid", path));
  writeFileSync(path, JSON.stringify({ ...rules, dealerDiscount: 12 }));
  run("publish", "new", path);
  run("seed");
  const changed = await transaction((c) => evaluate(c, input, 2026));
  assert.ok(changed.ok);
  assert.notEqual(changed.result.buyingInr, first.saved.result.buyingInr);
  assert.notDeepEqual(changed.result.projection, first.saved.result.projection);
  await database().query(
    "UPDATE catalogue SET active=false WHERE variant_id=$1",
    [input.variantId],
  );
  const replay = await save(scope, key, input, 2027);
  assert.ok(replay.status === 200);
  assert.deepEqual(replay.saved, first.saved);
  assert.deepEqual(
    await transaction((c) => detail(c, scope, first.saved.id)),
    first.saved,
  );
  await database().query("UPDATE catalogue SET active=true");
  run("activate", "f39c3df");
  assert.deepEqual((await transaction(load)).rules, rules);
});
test("stable pages, tied timestamps, isolation and cleanup", async () => {
  const scope = crypto.randomUUID(),
    other = crypto.randomUUID();
  for (let i = 0; i < 3; i++)
    await save(scope, crypto.randomUUID(), input, 2026);
  await database().query(
    "UPDATE estimates SET created_at=now()-interval '2 hours' WHERE scope=$1",
    [scope],
  );
  const first = await transaction((c) => history(c, scope, { limit: 2 }));
  assert.ok(first.nextCursor);
  await save(scope, crypto.randomUUID(), input, 2026);
  const page = pagination(
    new URLSearchParams({ cursor: first.nextCursor, limit: "2" }),
  )!;
  const last = await transaction((c) => history(c, scope, page));
  assert.equal(last.nextCursor, null);
  assert.equal(
    new Set([...first.items, ...last.items].map((r) => r.id)).size,
    3,
  );
  assert.equal(
    (await transaction((c) => history(c, other, page))).items.length,
    0,
  );
  assert.equal(
    await transaction((c) => detail(c, other, last.items[0].id)),
    undefined,
  );
  run("cleanup");
  assert.equal(
    (await transaction((c) => history(c, scope, { limit: 10 }))).items.length,
    1,
  );
});
test("timeout rolls back and pool recovers", async () => {
  await assert.rejects(
    transaction(async (c) => {
      await c.query("SET LOCAL statement_timeout='10ms'");
      await c.query("SELECT pg_sleep(1)");
    }),
    { code: "57014" },
  );
  assert.equal((await transaction(load)).version, "f39c3df");
  assert.equal(database().totalCount, database().idleCount);
});

test("history index supports scoped descending reads at scale", async () => {
  await transaction(async (client) => {
    await client.query(`INSERT INTO estimates(scope,request_key,variant_id,version,input,result)
 SELECT gen_random_uuid(),gen_random_uuid(),variant_id,version,input,result
 FROM (SELECT * FROM estimates LIMIT 1) sample CROSS JOIN generate_series(1,5000)`);
    await client.query("ANALYZE estimates");
    const plan = await client.query(
      "EXPLAIN SELECT id FROM estimates WHERE scope=$1 ORDER BY created_at DESC,id DESC LIMIT 11",
      [crypto.randomUUID()],
    );
    assert.match(JSON.stringify(plan.rows), /history_page/);
  });
});
