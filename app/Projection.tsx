import { useState, type FormEvent } from "react";
import { payload, type Draft } from "../lib/questions";
import { money, signed, type Quote } from "./Result";

type Props = { quote: Quote; draft: Draft; maxKm: number; maxAge: number };
const km = (value: number) => value.toLocaleString("en-IN") + " km";

export default function Projection({ quote, draft, maxKm, maxAge }: Props) {
  const [projection, setProjection] = useState(quote.projection);
  const [distance, setDistance] = useState(String(projection.annualKm));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const limit = maxKm - Number(draft.kmDriven);
  const valid = /^\d+$/.test(distance) && Number(distance) <= limit;
  const current = valid && Number(distance) === projection.annualKm;

  async function refresh(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || pending || current) return;
    setPending(true);
    setError("");
    setExpired(false);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload(draft), annualKm: Number(distance) }),
      });
      const data = await response.json();
      if (!response.ok) {
        setExpired(response.status === 401);
        setError(data.error.fields.annualKm ?? data.error.message);
        return;
      }
      if (
        data.valuationYear !== quote.valuationYear ||
        data.reference.priceInr !== quote.reference.priceInr ||
        data.buyingInr !== quote.buyingInr
      ) {
        setError(
          "The reference estimate changed. Edit details and get a new estimate first.",
        );
        return;
      }
      setProjection(data.projection);
    } catch {
      setError(
        "Could not update the projection. Check your connection and retry.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="projection" aria-labelledby="projection-title">
      <h2 id="projection-title">Sell now or wait?</h2>
      {projection.status === "age" ? (
        <p>
          Next year this bike would be {quote.age + 1} years old. Projections
          stop at age {maxAge}. Today’s offer still applies.
        </p>
      ) : (
        <>
          <p>
            One-year projection assuming unchanged condition, owners, service
            history and new-bike prices. Actual offers may vary.
          </p>
          <form onSubmit={refresh}>
            <label>
              Expected km over the next year
              <input
                inputMode="numeric"
                name="annualKm"
                value={distance}
                disabled={pending}
                aria-invalid={!valid}
                aria-describedby="projection-help"
                onChange={(event) => {
                  setDistance(event.target.value);
                  setError("");
                  setExpired(false);
                }}
              />
            </label>
            <button disabled={!valid || pending || current}>
              {pending ? "Updating…" : "Update projection"}
            </button>
          </form>
          <p id="projection-help">
            {!valid
              ? `Enter a whole number from 0 to ${limit.toLocaleString("en-IN")}. The odometer can’t exceed ${km(maxKm)}.`
              : !current
                ? "Update to see the new projection."
                : null}
          </p>
          {error && (
            <p role="alert">
              {error}{" "}
              {expired && (
                <a href="/login" target="_blank" rel="noreferrer">
                  Sign in, then retry
                </a>
              )}
            </p>
          )}
          <div aria-live="polite">
            {current && projection.status === "available" && (
              <>
                <dl>
                  <div>
                    <dt>Dealer offer today</dt>
                    <dd>{money(quote.buyingInr)}</dd>
                  </div>
                  <div>
                    <dt>In one year</dt>
                    <dd>{money(projection.buyingInr)}</dd>
                  </div>
                  <div>
                    <dt>Change if you wait</dt>
                    <dd>{signed(projection.differenceInr)}</dd>
                  </div>
                </dl>
                <p>
                  At age {quote.age + 1}, the odometer would read{" "}
                  {km(projection.futureKm)}.
                </p>
                <div className="line">
                  <span>Another year at today’s mileage</span>
                  <b>{signed(projection.ageImpactInr)}</b>
                </div>
                <div className="line">
                  <span>Riding another {km(projection.annualKm)}</span>
                  <b>{signed(projection.ridingImpactInr)}</b>
                </div>
                <p>
                  Age also changes the mileage allowance. Extra riding only
                  reduces the offer when it increases the excess-distance
                  penalty.
                </p>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
