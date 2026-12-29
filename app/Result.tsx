import type { Draft } from "../lib/questions";
import type { estimateWithProjection } from "../lib/projection";
import type { Reference } from "../lib/data";
export type Quote = ReturnType<typeof estimateWithProjection> & {
  pricingVersion: string;
  reference: Reference;
  warnings: string[];
};
export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
export const signed = (value: number) => (value > 0 ? "+" : "") + money(value);
const labels = {
  age: "Age",
  distance: "Distance",
  owners: "Owners",
  condition: "Condition",
  serviceHistory: "Service history",
};
export default function Result({
  quote: q,
  draft,
  children,
}: {
  quote: Quote;
  draft: Draft;
  children: React.ReactNode;
}) {
  const r = q.reference;
  return (
    <article className="report">
      <section className="hero prices">
        <small>YOUR ESTIMATE · DELHI</small>
        <h1>
          {r.make} {r.model} · {r.variant}
        </h1>
        <p className="vehicle">
          {draft.registrationYear} ·{" "}
          {Number(draft.kmDriven).toLocaleString("en-IN")} km ·{" "}
          {Number(draft.owners)}{" "}
          {Number(draft.owners) === 1 ? "owner" : "owners"} · {draft.condition}{" "}
          condition · {draft.serviceHistory} service history
        </p>
        <div className="totals">
          <div>
            <span>Dealer buys from you</span>
            <strong>{money(q.buyingInr)}</strong>
          </div>
          <div>
            <span>Dealer sells for</span>
            <strong>{money(q.sellingInr)}</strong>
          </div>
        </div>
        <p>
          Resale range · {money(q.range.lowInr)} – {money(q.range.highInr)}
        </p>
      </section>
      <section className="breakdown">
        <p>
          <b>{money(r.priceInr)}</b> · Delhi ex-showroom ·{" "}
          {r.basis === "launch"
            ? "Historical launch price"
            : r.basis === "assumed"
              ? "Assumed reference"
              : r.variant === "Base"
                ? "Manufacturer starting price"
                : "Manufacturer listing"}{" "}
          · <span className="checked">checked {r.checkedOn}</span>{" "}
          {r.sourceUrl && (
            <a href={r.sourceUrl} target="_blank" rel="noreferrer">
              Official source ↗
            </a>
          )}
        </p>
        {q.warnings.map((w) => (
          <p className="warning" key={w}>
            {w}
          </p>
        ))}
        {q.rangeCapped && (
          <p className="warning">
            The top of the resale range is limited to the new-bike reference
            price.
          </p>
        )}
        <h2>Price breakdown</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Factor</th>
              <th scope="col">Change</th>
              <th scope="col">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Reference price</th>
              <td>—</td>
              <td>{money(r.priceInr)}</td>
            </tr>
            {q.steps.map((s) => (
              <tr key={s.factor}>
                <th scope="row">
                  {labels[s.factor]} ({s.ratePercent}%)<span>{s.reason}</span>
                </th>
                <td>{signed(s.impactInr)}</td>
                <td>{money(s.subtotalInr)}</td>
              </tr>
            ))}
            <tr className="total">
              <th scope="row" colSpan={2}>
                Dealer sells
              </th>
              <td>{money(q.sellingInr)}</td>
            </tr>
            <tr>
              <th scope="row">
                Dealer costs and margin ({q.dealerDiscountPercent}%)
              </th>
              <td>{signed(q.dealerAdjustmentInr)}</td>
              <td>{money(q.buyingInr)}</td>
            </tr>
            <tr className="total">
              <th scope="row" colSpan={2}>
                Dealer buys
              </th>
              <td>{money(q.buyingInr)}</td>
            </tr>
          </tbody>
        </table>
        <p>
          <strong>Estimated using {q.valuationYear} pricing guidelines.</strong>
          <br />
          This estimate is indicative. Actual dealer offers may vary based on
          inspection and local market conditions.
        </p>
      </section>
      {children}
    </article>
  );
}
