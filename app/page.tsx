import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { valid, cookieName } from "../lib/session";
import { loadCatalogue } from "../lib/db/catalogue";
import Estimator from "./Estimator";

export default async function Page() {
  const session = await cookies();
  if (!valid(session.get(cookieName)?.value)) redirect("/login");
  const data = await loadCatalogue().catch(() => null);
  if (!data)
    return (
      <main>
        <section className="paper">
          <h1>Catalogue unavailable</h1>
          <p role="alert">
            We couldn’t load bike prices. Please try again shortly.
          </p>
          <form action="/" method="get">
            <button>Reload catalogue</button>
          </form>
        </section>
      </main>
    );
  const { catalogue, rules } = data;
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
