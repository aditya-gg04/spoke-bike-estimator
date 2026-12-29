import { useState } from "react";
import type { Saved } from "../lib/db/history";
import { money, signed } from "./Result";

export function toDraft({ input }: Saved) {
  return {
    ...input,
    registrationYear: String(input.registrationYear),
    kmDriven: String(input.kmDriven),
    owners: String(input.owners),
  };
}
export type Side = "A" | "B";
type Props = {
  pair: [Saved, Saved];
  onEdit: (side: Side, replace: boolean) => void;
  onKeep: (saved: Saved) => void;
  onReset: () => void;
};
const km = (n: number) => n.toLocaleString("en-IN") + " km";
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const labels = {
  age: "Age",
  distance: "Mileage",
  owners: "Ownership",
  condition: "Condition",
  serviceHistory: "Service history",
};

export function Pinned({
  saved,
  side,
  disabled,
  remove,
  replace,
}: {
  saved: Saved;
  side: Side;
  disabled: boolean;
  remove: () => void;
  replace: () => void;
}) {
  const r = saved.result.reference;
  return (
    <section className="pinBar">
      <small>{side} · Pinned</small>
      <div className="line">
        <b>
          {r.make} {r.model} · {r.variant}
        </b>
        <strong>{money(saved.result.buyingInr)}</strong>
      </div>
      <p>
        Change the answers below to compare, or start with a different bike.
      </p>
      <button type="button" disabled={disabled} onClick={replace}>
        Choose another bike
      </button>
      <button
        type="button"
        className="link"
        disabled={disabled}
        onClick={remove}
      >
        Remove pin
      </button>
    </section>
  );
}

export default function Comparison({ pair, onEdit, onKeep, onReset }: Props) {
  const [only, setOnly] = useState(false);
  const [a, b] = pair.map((s) => s.result);
  const offer = b.buyingInr - a.buyingInr;
  const resale = b.sellingInr - a.sellingInr;
  function row(label: string, get: (s: Saved) => string, total = false) {
    const [left, right] = pair.map(get);
    const changed = left !== right;
    if (only && !changed) return null;
    return (
      <div
        className={
          "compareRow" +
          (changed ? " changed" : "") +
          (total ? " compareTotal" : "")
        }
        key={label}
      >
        <dt>
          {label}
          {changed && (
            <span aria-label="Different" title="Different">
              {" "}
              ◆
            </span>
          )}
        </dt>
        <dd>
          <span className="sr">A </span>
          {left}
        </dd>
        <dd>
          <span className="sr">B </span>
          {right}
        </dd>
      </div>
    );
  }
  const details = [
    row("Registration", (s) => String(s.input.registrationYear)),
    row("Distance", (s) => km(s.input.kmDriven)),
    row("Owners", (s) => String(s.input.owners)),
    row("Condition", (s) => title(s.input.condition)),
    row("Service history", (s) => title(s.input.serviceHistory)),
    row(
      "Resale range",
      ({ result: q }) => money(q.range.lowInr) + " – " + money(q.range.highInr),
    ),
  ];
  const pricing = [
    row("New-bike price", (s) => money(s.result.reference.priceInr)),
    ...a.steps.map(({ factor }, i) =>
      row(labels[factor], (s) => signed(s.result.steps[i].impactInr)),
    ),
    row("Dealer resale", (s) => money(s.result.sellingInr), true),
    row("Dealer allowance", (s) => signed(s.result.dealerAdjustmentInr)),
    row("Dealer offer", (s) => money(s.result.buyingInr), true),
  ];
  const projection = [
    row("Extra distance", (s) => km(s.result.projection.annualKm)),
    row("Offer in one year", (s) => {
      const p = s.result.projection;
      return p.status === "available"
        ? money(p.buyingInr)
        : p.status === "age"
          ? "Above age limit"
          : "Above distance limit";
    }),
    row("Change in offer", (s) =>
      s.result.projection.status === "available"
        ? signed(s.result.projection.differenceInr)
        : "—",
    ),
  ];
  return (
    <section className="compare">
      <div className="line compareHeading">
        <h1>Compare estimates</h1>
        <button className="link" onClick={onReset}>
          Start over
        </button>
      </div>
      <div className="comparePanel">
        <div className="comparePair">
          {pair.map(({ result: q, input }, i) => {
            const side = i === 0 ? "A" : "B",
              r = q.reference;
            return (
              <section key={side} aria-label={"Estimate " + side}>
                <span className="sideMark">{side}</span>
                <h2>
                  {r.make} {r.model}
                </h2>
                <p>
                  {r.variant} · {input.registrationYear}
                </p>
                <span>Dealer offer</span>
                <strong>{money(q.buyingInr)}</strong>
                <div>
                  Resale <b>{money(q.sellingInr)}</b>
                </div>
                <div className="compareActions">
                  <button
                    onClick={() => onEdit(side, false)}
                    aria-label={"Edit " + side}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onEdit(side, true)}
                    aria-label={"Replace " + side}
                  >
                    Replace
                  </button>
                  <button
                    onClick={() => onKeep(pair[1 - i])}
                    aria-label={"Remove " + side}
                  >
                    Remove
                  </button>
                </div>
              </section>
            );
          })}
        </div>
        <div className="compareDelta" role="status">
          <b>
            {offer === 0
              ? "Same dealer offer"
              : `B’s offer is ${money(Math.abs(offer))} ${offer > 0 ? "higher" : "lower"}`}
          </b>
          <span>
            Resale difference (B − A) <strong>{signed(resale)}</strong>
          </span>
        </div>
        <div className="compareBody">
          {(a.valuationYear !== b.valuationYear ||
            pair[0].pricingVersion !== pair[1].pricingVersion) && (
            <p className="warning">
              These estimates use different years or pricing rules. See price
              sources and notes.
            </p>
          )}
          <div className="line">
            <h3>Bike details</h3>
            <label>
              <input
                type="checkbox"
                checked={only}
                onChange={(e) => setOnly(e.target.checked)}
              />
              Differences only
            </label>
          </div>
          <dl>
            {details.some(Boolean) ? (
              details
            ) : (
              <p>Same details and resale range.</p>
            )}
          </dl>
          <details open>
            <summary>Price breakdown</summary>
            <dl>
              {pricing.some(Boolean) ? pricing : <p>Same price adjustments.</p>}
            </dl>
          </details>
          <details open>
            <summary>One-year projection</summary>
            <dl>
              {projection.some(Boolean) ? projection : <p>Same projection.</p>}
            </dl>
            <p>
              Assumes unchanged condition, owners, service history and new-bike
              prices.
            </p>
          </details>
          <details>
            <summary>Price sources and notes</summary>
            <dl>
              {row("Valuation year", (s) => String(s.result.valuationYear))}
              {row("Pricing version", (s) => s.pricingVersion)}
            </dl>
            {pair.map(
              ({ result: { reference: r, warnings, rangeCapped } }, i) => (
                <div key={i}>
                  <b>
                    {i === 0 ? "A" : "B"} · {r.make} {r.model}
                  </b>
                  <p>
                    Delhi ex-showroom ·{" "}
                    {r.basis === "launch"
                      ? "Historical launch"
                      : title(r.basis)}{" "}
                    · Checked {r.checkedOn}{" "}
                    {r.sourceUrl && (
                      <a href={r.sourceUrl} target="_blank" rel="noreferrer">
                        Official source ↗
                      </a>
                    )}
                  </p>
                  {warnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                  {rangeCapped && (
                    <p>Resale range capped at the reference price.</p>
                  )}
                </div>
              ),
            )}
          </details>
        </div>
      </div>
    </section>
  );
}
