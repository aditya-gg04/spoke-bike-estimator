import { Client } from "pg";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { catalogue, rules, checkData } from "../lib/data.ts";
import { lifetime } from "../lib/session.ts";

const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const directory = "db/migrations";

async function migrate(db: Client) {
  await db.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations(filename text PRIMARY KEY, checksum text NOT NULL)",
  );
  const files = (await readdir(directory))
    .filter((f) => /^\d+_.*\.sql$/.test(f))
    .sort();
  const applied = await db.query(
    "SELECT * FROM schema_migrations ORDER BY filename",
  );
  for (const [i, row] of applied.rows.entries()) {
    if (
      files[i] !== row.filename ||
      digest(await readFile(directory + "/" + row.filename, "utf8")) !==
        row.checksum
    )
      throw Error("Migration history changed");
  }
  for (const file of files.slice(applied.rows.length)) {
    const sql = await readFile(directory + "/" + file, "utf8");
    await db.query("BEGIN");
    await db.query(sql);
    await db.query("INSERT INTO schema_migrations VALUES ($1,$2)", [
      file,
      digest(sql),
    ]);
    await db.query("COMMIT");
  }
}
async function activate(db: Client, version: string, config?: typeof rules) {
  const rows = await db.query("SELECT reference FROM catalogue WHERE active");
  const candidate =
    config ??
    (
      await db.query("SELECT rules FROM pricing_configs WHERE version=$1", [
        version,
      ])
    ).rows[0]?.rules;
  if (!candidate) throw Error("Unknown version");
  checkData(
    rows.rows.map((r) => r.reference),
    candidate,
  );
  if (config)
    await db.query(
      "INSERT INTO pricing_configs(version,rules) VALUES ($1,$2)",
      [version, config],
    );
  await db.query(
    "INSERT INTO pricing_state(version) VALUES ($1) ON CONFLICT(singleton) DO UPDATE SET version=excluded.version",
    [version],
  );
}
async function seed(db: Client) {
  const hash = digest(JSON.stringify([catalogue, rules]));
  const previous = await db.query(
    "SELECT digest FROM seeds WHERE name='baseline'",
  );
  if (previous.rows.length) {
    if (previous.rows[0].digest !== hash)
      throw Error("Seed changed. Publish a reviewed update separately.");
    return;
  }
  if (
    (
      await db.query(
        "SELECT 1 FROM catalogue UNION ALL SELECT 1 FROM pricing_configs LIMIT 1",
      )
    ).rowCount
  )
    throw Error("Expected empty initial tables");
  await db.query(
    "INSERT INTO catalogue SELECT item->>'variantId',item FROM jsonb_array_elements($1) item",
    [JSON.stringify(catalogue)],
  );
  await activate(db, "f39c3df", rules);
  await db.query("INSERT INTO seeds VALUES ('baseline',$1)", [hash]);
}

const [command, version, path] = process.argv.slice(2);
const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw Error("Set DATABASE_URL_UNPOOLED");
const db = new Client({ connectionString, connectionTimeoutMillis: 10000 });
try {
  await db.connect();
  await db.query("SELECT pg_advisory_lock(hashtext('spoke-admin'))");
  if (command === "migrate") await migrate(db);
  else {
    await db.query("BEGIN");
    if (command === "seed") await seed(db);
    else if (command === "publish" && version && path)
      await activate(db, version, JSON.parse(await readFile(path, "utf8")));
    else if (command === "activate" && version) await activate(db, version);
    else if (command === "cleanup")
      await db.query(
        "DELETE FROM estimates WHERE created_at < now()-make_interval(secs=>$1)",
        [lifetime],
      );
    else
      throw Error(
        "Expected migrate, seed, publish VERSION FILE, activate VERSION or cleanup",
      );
    await db.query("COMMIT");
  }
  console.log(command, "complete");
} catch (error) {
  await db.query("ROLLBACK").catch(() => {});
  console.error(
    "Database command failed",
    error instanceof Error && error.constructor === Error && !("code" in error)
      ? error.message
      : "Check connection, migration history and data constraints.",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
