"use client";
import { useReady } from "./useReady";
import { useState, useRef, type FormEvent } from "react";
import Result, { type Quote } from "./Result";
import Bike from "./Bike";
import type { Reference } from "../lib/data";

type Option = Pick<
  Reference,
  "make" | "model" | "variant" | "variantId" | "proxyFor"
>;
type Props = {
  options: Option[];
  year: number;
  maxAge: number;
  maxKm: number;
  maxOwners: number;
};
const unique = (items: string[]) => [...new Set(items)];
export default function Estimator({
  options,
  year,
  maxAge,
  maxKm,
  maxOwners,
}: Props) {
  const ready = useReady();
  const [make, setMake] = useState(""),
    [model, setModel] = useState("");
  const [pending, setPending] = useState(false),
    [expired, setExpired] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState<Quote>();
  const result = useRef<HTMLElement>(null);
  const models = options.filter((o) => o.make === make);
  const variants = models.filter((o) => o.model === model);
  function clear() {
    setQuote(undefined);
    setErrors({});
    setMessage("");
  }
  async function logout() {
    try {
      const res = await fetch("/api/session", { method: "DELETE" });
      if (res.ok) {
        location.replace("/login");
        return;
      }
    } catch {}
    setMessage("Could not sign out. Please retry.");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const body = {
      ...Object.fromEntries(data),
      registrationYear: Number(data.get("registrationYear")),
      owners: Number(data.get("owners")),
      kmDriven: Number(data.get("kmDriven")),
    };
    clear();
    setPending(true);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const value = await response.json();
      if (!response.ok) {
        setExpired(response.status === 401);
        setErrors(value.error.fields);
        setMessage(value.error.message);
        const field = form.elements.namedItem(
          Object.keys(value.error.fields)[0],
        );
        if (field instanceof HTMLElement)
          requestAnimationFrame(() => field.focus());
      } else {
        setQuote(value);
        requestAnimationFrame(() => result.current?.focus());
      }
    } catch {
      setMessage("Could not get a price. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }
  function error(name: string) {
    return errors[name] && <span className="error">{errors[name]}</span>;
  }
  return (
    <>
      <header>
        <strong className="brand">◈ spoke</strong>
        <button disabled={!ready} className="link" onClick={logout}>
          Sign out ↗
        </button>
      </header>
      <main>
        <small>DELHI · TWO-WHEELERS</small>
        <h1>Used bike estimator</h1>
        <div className="grid">
          <form className="paper" onSubmit={submit} onChange={clear}>
            <fieldset disabled={!ready || pending}>
              <legend>Bike details</legend>
              <div className="pair">
                <label>
                  Make
                  <select
                    required
                    name="make"
                    value={make}
                    onChange={(e) => {
                      setMake(e.target.value);
                      setModel("");
                    }}
                  >
                    <option value="">Select make</option>
                    {unique(options.map((o) => o.make)).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Model
                  <select
                    required
                    name="model"
                    value={model}
                    disabled={!make}
                    onChange={(e) => setModel(e.target.value)}
                  >
                    <option value="">Select model</option>
                    {unique(models.map((o) => o.model)).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Variant
                <select
                  key={make + model}
                  required
                  name="variantId"
                  disabled={!model}
                >
                  <option value="">Select variant</option>
                  {variants.map((v) => (
                    <option key={v.variantId} value={v.variantId}>
                      {v.proxyFor ? v.proxyFor + " via " : ""}
                      {v.variant}
                    </option>
                  ))}
                </select>
                {error("variantId")}
              </label>
              <p>
                Choose the closest current equivalent. Registration year affects
                age only. Historical availability is not checked.
              </p>
              <div className="pair">
                <label>
                  Registration year
                  <input
                    name="registrationYear"
                    required
                    type="number"
                    inputMode="numeric"
                    min={year - maxAge}
                    max={year}
                    placeholder={String(year - 4)}
                  />
                  {error("registrationYear")}
                </label>
                <label>
                  Distance (km)
                  <input
                    name="kmDriven"
                    required
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={maxKm}
                    placeholder="32000"
                  />
                  {error("kmDriven")}
                </label>
              </div>
              <p>
                Beyond {maxAge} years the model ends. Older bikes need
                individual inspection.
              </p>
              <label>
                Owners including current owner
                <input
                  name="owners"
                  required
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={maxOwners}
                  placeholder="1"
                />
                {error("owners")}
              </label>
              <label>
                Condition
                <select name="condition" required defaultValue="">
                  <option value="">Select condition</option>
                  <option value="good">Good · minor marks only</option>
                  <option value="average">Average · ordinary scuffs</option>
                  <option value="worn">Worn · visible wear, running</option>
                  <option value="excluded">Major damage or not running</option>
                </select>
                {error("condition")}
              </label>
              <label>
                Service history
                <select name="serviceHistory" required defaultValue="">
                  <option value="">Select records</option>
                  <option value="documented">
                    Documented · consistent records
                  </option>
                  <option value="partial">Partial · some gaps</option>
                  <option value="unknown">Unknown · no records</option>
                </select>
                {error("serviceHistory")}
              </label>
            </fieldset>
            <div role="alert">
              {message}{" "}
              {expired && (
                <a href="/login" target="_blank" rel="noreferrer">
                  Sign in in a new tab, then retry
                </a>
              )}
            </div>
            <button disabled={!ready || pending}>
              {!ready
                ? "Loading…"
                : pending
                  ? "Calculating…"
                  : "Get estimate →"}
            </button>
          </form>
          <aside ref={result} tabIndex={-1} aria-live="polite">
            {quote ? (
              <Result quote={quote} />
            ) : (
              <section className="hero empty">
                <small>YOUR ESTIMATE</small>
                <Bike />
                <h2>{pending ? "Calculating…" : "Ready when you are"}</h2>
                <p>
                  See what a dealer might pay, the resale range and how each
                  detail changes the price.
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
