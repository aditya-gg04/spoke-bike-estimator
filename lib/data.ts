import catalogue from "../data/catalogue.json" with { type: "json" };
import rules from "../data/pricing.json" with { type: "json" };

import { checkData } from "./contracts.ts";
export * from "./contracts.ts";
checkData(catalogue, rules);
export { catalogue, rules };
