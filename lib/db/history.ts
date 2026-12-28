import type { PoolClient } from "pg";

import { evaluate } from "./catalogue.ts";
import { transaction } from "./pool.ts";
import { structure, type Submission } from "../validation.ts";
import type { calculate } from "../quote.ts";

export type Saved = {
  id: string;
  createdAt: string;
  pricingVersion: string;
  input: Submission & { annualKm?: number };
  result: ReturnType<typeof calculate>;
};
export type Summary = Pick<Saved, "id" | "createdAt"> &
  Pick<Saved["result"]["reference"], "make" | "model" | "variant"> &
  Pick<Saved["result"], "buyingInr" | "sellingInr">;
export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const createdAt = `to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "createdAt"`;
const columns = `id,${createdAt},version AS "pricingVersion",input,result`;

export function save(scope: string, key: string, body: unknown, year: number) {
  const shape = structure(body);
  if (!shape.ok) return { status: 422, ...shape } as const;
  const submitted = shape.body;
  return transaction(async (client) => {
    async function existing() {
      const { rows } = await client.query<Saved>(
        `SELECT ${columns} FROM estimates WHERE scope=$1 AND request_key=$2`,
        [scope, key],
      );
      if (!rows.length) return;
      const entries = Object.entries(rows[0].input);
      return entries.length === Object.keys(submitted).length &&
        entries.every(([key, value]) => submitted[key] === value)
        ? ({ status: 200, saved: rows[0] } as const)
        : ({ status: 409 } as const);
    }
    const prior = await existing();
    if (prior) return prior;
    const quote = await evaluate(client, body, year);
    if (!quote.ok) return { status: 422, ...quote } as const;
    const { input, pricingVersion, result } = quote;
    const { rows } = await client.query<Saved>(
      `INSERT INTO estimates(scope,request_key,variant_id,version,input,result)
 VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(scope,request_key) DO NOTHING RETURNING ${columns}`,
      [scope, key, input.variantId, pricingVersion, input, result],
    );
    if (rows.length) return { status: 201, saved: rows[0] } as const;
    // Read committed sees a concurrent winner on the next statement.
    const winner = await existing();
    if (!winner) throw Error("Missing committed estimate");
    return winner;
  });
}
export async function detail(client: PoolClient, scope: string, id: string) {
  return (
    await client.query<Saved>(
      `SELECT ${columns} FROM estimates WHERE scope=$1 AND id=$2`,
      [scope, id],
    )
  ).rows[0];
}
export function pagination(params: URLSearchParams) {
  const limit = params.get("limit") ?? "10";
  if (
    !/^[1-9]\d?$/.test(limit) ||
    Number(limit) > 50 ||
    [...params.keys()].some(
      (k) => !["cursor", "limit"].includes(k) || params.getAll(k).length > 1,
    )
  )
    return;
  const token = params.get("cursor");
  if (token === null) return { limit: Number(limit) };
  // ISO UTC with milliseconds, a separator and UUID encode to 82 characters.
  if (!/^[\w-]{82}$/.test(token)) return;
  const [date, id] = Buffer.from(token, "base64url").toString().split("|");
  if (
    !uuid.test(id) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString() !== date
  )
    return;
  return { limit: Number(limit), date, id };
}
export async function history(
  client: PoolClient,
  scope: string,
  page: NonNullable<ReturnType<typeof pagination>>,
) {
  const { date, id, limit } = page;
  const { rows } = await client.query<Summary>(
    `SELECT id,${createdAt},
 result->'reference'->>'make' AS make,result->'reference'->>'model' AS model,
 result->'reference'->>'variant' AS variant,(result->>'buyingInr')::int AS "buyingInr",
 (result->>'sellingInr')::int AS "sellingInr"
 FROM estimates WHERE scope=$1 ${date ? "AND (created_at,id)<($3,$4)" : ""}
 ORDER BY created_at DESC,id DESC LIMIT $2`,
    date ? [scope, limit + 1, date, id] : [scope, limit + 1],
  );
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const nextCursor =
    last && rows.length > limit
      ? Buffer.from(last.createdAt + "|" + last.id).toString("base64url")
      : null;
  return { items, nextCursor };
}
