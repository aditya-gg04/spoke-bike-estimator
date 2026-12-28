import type catalogue from "../data/catalogue.json";
import type rules from "../data/pricing.json";

export type Rules = typeof rules;
export type Reference = Omit<
  (typeof catalogue)[number],
  "sourceUrl" | "proxyFor" | "proxyReason"
> & {
  sourceUrl: string | null;
  proxyFor: string | null;
  proxyReason: string | null;
};

const domains: Record<string, string> = {
  Honda: "honda2wheelersindia.com",
  Bajaj: "bajajauto.com",
  Hero: "heromotocorp.com",
  TVS: "tvsmotor.com",
  Suzuki: "suzukimotorcycle.co.in",
  Yamaha: "yamaha-motor-india.com",
  "Royal Enfield": "royalenfield.com",
};

export function checkData(rows: Reference[], config: Rules) {
  const ids = new Set<string>(),
    selections = new Set<string>();
  if (!rows.length) throw Error("Empty catalogue");
  for (const row of rows) {
    const {
      variantId,
      make,
      model,
      variant,
      priceInr,
      sourceUrl,
      basis,
      checkedOn,
      proxyFor,
      proxyReason,
    } = row;
    const selection = JSON.stringify([make, model, variant, proxyFor]);
    if (ids.has(variantId) || selections.has(selection))
      throw Error("Duplicate selection");
    ids.add(variantId);
    selections.add(selection);
    const source = sourceUrl ? new URL(sourceUrl) : null;
    if (
      ![make, model, variant, variantId].every(
        (v) => typeof v === "string" && v.trim(),
      ) ||
      !Number.isSafeInteger(priceInr) ||
      priceInr <= 0 ||
      !["product", "launch", "assumed"].includes(basis) ||
      (!(basis === "assumed" && sourceUrl === null) &&
        (!source ||
          !Object.hasOwn(domains, make) ||
          source.protocol !== "https:" ||
          !("." + source.hostname).endsWith("." + domains[make]))) ||
      new Date(checkedOn).toISOString().slice(0, 10) !== checkedOn ||
      !(
        (proxyFor === null && proxyReason === null) ||
        (proxyFor?.trim() && proxyReason?.trim())
      )
    )
      throw Error("Invalid reference: " + variantId);
  }
  checkRules(config);
}
export function checkRules(config: Rules) {
  const {
    maxAge,
    maxOwners,
    maxKm,
    firstDiscount,
    annualDiscount,
    kmPerYear,
    kmPerPoint,
    maxDistanceDiscount,
    ownerRates,
    condition,
    serviceHistory,
    dealerDiscount,
    rangePercent,
  } = config;
  const positive = [
    maxAge,
    maxOwners,
    maxKm,
    firstDiscount,
    annualDiscount,
    kmPerYear,
    kmPerPoint,
    maxDistanceDiscount,
    dealerDiscount,
    rangePercent,
  ];
  const rates = [
    ...ownerRates,
    condition.good,
    condition.average,
    condition.worn,
    serviceHistory.documented,
    serviceHistory.partial,
    serviceHistory.unknown,
  ];
  if (
    !Array.isArray(ownerRates) ||
    Object.keys(condition).length !== 3 ||
    Object.keys(serviceHistory).length !== 3 ||
    kmPerYear > maxKm ||
    !positive.every((n) => Number.isSafeInteger(n) && n > 0) ||
    !rates.every((n) => Number.isInteger(n) && Math.abs(n) < 100) ||
    condition.average !== 0 ||
    condition.good < 0 ||
    condition.worn > 0 ||
    serviceHistory.partial !== 0 ||
    serviceHistory.documented < 0 ||
    serviceHistory.unknown > 0 ||
    (100 - firstDiscount) *
      (100 + condition.good) *
      (100 + serviceHistory.documented) >
      100 ** 3 ||
    firstDiscount + annualDiscount * maxAge >= 100 ||
    Math.max(maxDistanceDiscount, dealerDiscount, rangePercent) >= 100 ||
    !ownerRates.length ||
    ownerRates.length > maxOwners ||
    ownerRates[0] !== 0 ||
    ownerRates.some((v, i) => i && v > ownerRates[i - 1]) ||
    config.rounding !== "half-up"
  )
    throw Error("Invalid pricing rules");
}
