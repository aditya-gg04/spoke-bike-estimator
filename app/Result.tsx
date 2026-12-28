import type { estimate } from "../lib/pricing";
import type { Reference } from "../lib/data";
export type Quote = ReturnType<typeof estimate> & {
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
export default function Result({ quote: q }: { quote: Quote }) {
  const r = q.reference;
  return (
    <>
      <section className="hero">
        <small>DEALER SELLS FOR</small>
        <h2>{money(q.sellingInr)}</h2>
        <p>
          Resale range · {money(q.range.lowInr)} – {money(q.range.highInr)}
        </p>
        <hr />
        <small>DEALER BUYS FOR</small>
        <h3>{money(q.buyingInr)}</h3>
      </section>
      <section className="paper">
        <h3>
          {r.make} {r.model} · {r.variant}
        </h3>
        <p>
          Delhi ex-showroom · {r.basis} · checked {r.checkedOn}{" "}
          {r.sourceUrl && (
            <a href={r.sourceUrl} target="_blank" rel="noreferrer">
              Source ↗
            </a>
          )}
        </p>
        {q.warnings.map((w) => (
          <p className="warning" key={w}>
            {w}
          </p>
        ))}
        <div className="line">
          <b>Reference price</b>
          <b>{money(r.priceInr)}</b>
        </div>
        {q.steps.map((s) => (
          <div className="step" key={s.factor}>
            <div className="line">
              <b>
                {labels[s.factor]} ({s.ratePercent}%)
              </b>
              <b>{signed(s.impactInr)}</b>
            </div>
            <p>{s.reason}</p>
            <div className="line">
              <span>Subtotal</span>
              {money(s.subtotalInr)}
            </div>
          </div>
        ))}
        <div className="step">
          <div className="line">
            <b>Dealer sells</b>
            <b>{money(q.sellingInr)}</b>
          </div>
          <div className="line">
            <span>Overhead, risk & margin</span>
            {signed(q.dealerAdjustmentInr)}
          </div>
          <div className="line">
            <b>Dealer buys</b>
            <b>{money(q.buyingInr)}</b>
          </div>
        </div>
        <p>
          Illustrative negotiation range. These assumed rules do not predict a
          guaranteed offer.
        </p>
      </section>
    </>
  );
}
