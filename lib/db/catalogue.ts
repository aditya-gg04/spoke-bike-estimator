import type { PoolClient } from "pg";
import {
  checkRules,
  checkData,
  type Rules,
  type Reference,
} from "../contracts.ts";
import { objectBody, validate } from "../validation.ts";
import { calculate } from "../quote.ts";
import { transaction } from "./pool.ts";

// One statement gives rules and references the same database snapshot.
export async function load(client: PoolClient, variantId?: string) {
  const {
    rows: [row],
  } = await client.query<{
    version: string;
    rules: Rules;
    catalogue: Reference[];
  }>(
    `
 SELECT version,rules,
 (SELECT jsonb_agg(reference ORDER BY reference->>'make',reference->>'model',variant_id)
 FROM catalogue WHERE active ${variantId === undefined ? "" : "AND variant_id=$1"}) AS catalogue
 FROM pricing_state JOIN pricing_configs USING(version)`,
    variantId === undefined ? [] : [variantId],
  );
  if (!row) throw Error("Missing active pricing");
  if (!row.catalogue && variantId !== undefined) {
    checkRules(row.rules);
    return { ...row, catalogue: [] as Reference[] };
  }
  checkData(row.catalogue, row.rules);
  return row;
}
export const loadCatalogue = () => transaction(load);

export async function evaluate(
  client: PoolClient,
  body: unknown,
  year: number,
) {
  const { catalogue, rules, version } = await load(
    client,
    objectBody(body) &&
      typeof body.variantId === "string" &&
      !body.variantId.includes("\0")
      ? body.variantId
      : "",
  );
  const checked = validate(body, year, catalogue, rules);
  if (!checked.ok) return checked;
  const { input, reference } = checked;
  return {
    ok: true,
    input,
    pricingVersion: version,
    result: calculate(input, reference, year, rules),
  } as const;
}
