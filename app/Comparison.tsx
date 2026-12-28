import { type Quote, money, signed } from "./Result";
export type Snapshot = { quote: Quote; answers: Record<string, string> };
type Props = {
  pin: Snapshot;
  quote?: Quote;
  answers: Snapshot["answers"];
  pending: boolean;
  onRemove: () => void;
};
export default function Comparison({
  pin,
  quote,
  answers,
  pending,
  onRemove,
}: Props) {
  return (
    <section className="paper comparison">
      <small>PINNED ESTIMATE</small>
      <h3>
        {pin.quote.reference.make} {pin.quote.reference.model} ·{" "}
        {pin.quote.reference.variant}
      </h3>
      {(["buyingInr", "sellingInr"] as const).map((key) => (
        <div className="line" key={key}>
          <span>{key === "buyingInr" ? "Dealer buys" : "Dealer sells"}</span>
          <b>{money(pin.quote[key])}</b>
          {quote && <strong>{signed(quote[key] - pin.quote[key])}</strong>}
        </div>
      ))}
      {quote ? (
        <>
          <p>Change from the pinned price to your new price</p>
          {Object.entries(answers).map(
            ([key, value]) =>
              value !== pin.answers[key] && (
                <p key={key}>
                  <b>{key}</b> · {pin.answers[key]} → {value}
                </p>
              ),
          )}
        </>
      ) : (
        <p>
          Edit any answer, then compare estimates. This pin clears when you
          leave the page.
        </p>
      )}
      <button
        type="button"
        className="link"
        disabled={pending}
        onClick={onRemove}
      >
        Remove pin
      </button>
    </section>
  );
}
