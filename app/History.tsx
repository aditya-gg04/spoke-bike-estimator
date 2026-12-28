import { useRef, useState } from "react";
import type { Saved, Summary } from "../lib/db/history";
import Result, { money } from "./Result";

export default function History({ disabled }: { disabled: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [items, setItems] = useState<Summary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<Saved>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [expired, setExpired] = useState(false);

  async function load(path: string) {
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setFailure("");
    try {
      const response = await fetch("/api/estimates" + path, {
        signal: request.signal,
      });
      if (response.status === 401) {
        setExpired(true);
        setItems([]);
        setCursor(null);
        return;
      }
      if (!response.ok) throw Error();
      const data = await response.json();
      if (request.signal.aborted) return;
      if (path.startsWith("/")) {
        setSelected(data);
        dialog.current?.scrollTo(0, 0);
      } else {
        setItems((old) => (path ? [...old, ...data.items] : data.items));
        setCursor(data.nextCursor);
      }
    } catch {
      if (!request.signal.aborted) setFailure(path || "list");
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }
  function open() {
    setItems([]);
    setSelected(undefined);
    setCursor(null);
    setExpired(false);
    dialog.current?.showModal();
    void load("");
  }
  return (
    <>
      <button className="link savedLink" disabled={disabled} onClick={open}>
        History
      </button>
      <dialog
        className="saved"
        ref={dialog}
        aria-labelledby="history-title"
        onClose={() => {
          controller.current?.abort();
          setSelected(undefined);
          setItems([]);
        }}
      >
        <div className="line">
          <h2 id="history-title">Saved estimates</h2>
          <button className="link" onClick={() => dialog.current?.close()}>
            Close ×
          </button>
        </div>
        {expired ? (
          <p role="alert">
            Session expired. <a href="/login">Sign in again</a> to start a new
            history.
          </p>
        ) : selected ? (
          <>
            <button className="link" onClick={() => setSelected(undefined)}>
              ← All estimates
            </button>
            <p>
              Saved {new Date(selected.createdAt).toLocaleString("en-IN")} ·
              Original prices
            </p>
            <Result
              quote={{
                ...selected.result,
                pricingVersion: selected.pricingVersion,
              }}
              draft={{
                ...selected.input,
                registrationYear: String(selected.input.registrationYear),
                owners: String(selected.input.owners),
                kmDriven: String(selected.input.kmDriven),
              }}
            >
              <div className="paper">
                <h3>Saved one-year projection</h3>
                {selected.result.projection.status === "available" ? (
                  <p>
                    Dealer offer {money(selected.result.projection.buyingInr)}{" "}
                    after{" "}
                    {selected.result.projection.annualKm.toLocaleString(
                      "en-IN",
                    )}{" "}
                    more km, assuming unchanged condition, owners, service
                    history and new-bike price.
                  </p>
                ) : (
                  <p>Outside the supported age or distance range.</p>
                )}
              </div>
            </Result>
          </>
        ) : (
          <>
            <p>
              Only this login can see these estimates. Signing in again starts
              an empty history.
            </p>
            {!busy && !failure && !items.length && (
              <p>No estimates saved yet.</p>
            )}
            {items.map((item) => (
              <button
                className="savedRow"
                key={item.id}
                disabled={busy}
                onClick={() => load("/" + item.id)}
              >
                <strong>
                  {item.make} {item.model} · {item.variant}
                </strong>
                <span>{new Date(item.createdAt).toLocaleString("en-IN")}</span>
                <span>
                  Offer {money(item.buyingInr)} · Resale{" "}
                  {money(item.sellingInr)}
                </span>
              </button>
            ))}
            {busy ? (
              <p role="status">Loading estimates…</p>
            ) : failure ? (
              <p role="alert">
                Couldn’t load saved estimates.{" "}
                <button
                  className="link"
                  onClick={() => load(failure === "list" ? "" : failure)}
                >
                  Retry
                </button>
              </p>
            ) : (
              cursor && (
                <button onClick={() => load("?cursor=" + cursor)}>
                  Load more
                </button>
              )
            )}
          </>
        )}
      </dialog>
    </>
  );
}
