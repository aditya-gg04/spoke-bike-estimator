import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { valid, cookieName } from "../lib/session";
import { catalogue, rules } from "../lib/data";
import Estimator from "./Estimator";

export default async function Page() {
  const session = await cookies();
  if (!valid(session.get(cookieName)?.value)) redirect("/login");
  const options = catalogue.map(
    ({ make, model, variant, variantId, proxyFor }) => ({
      make,
      model,
      variant,
      variantId,
      proxyFor,
    }),
  );
  return (
    <Estimator
      options={options}
      year={new Date().getUTCFullYear()}
      maxAge={rules.maxAge}
      maxKm={rules.maxKm}
      maxOwners={rules.maxOwners}
    />
  );
}
