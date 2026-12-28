"use client";
import { useRef, useState, type FormEvent } from "react";
import { useReady } from "./useReady";
import {
  answered,
  answerText,
  empty,
  payload,
  questions,
  update,
  type Field,
  type Settings,
  type Question,
} from "../lib/questions";
import Result, { type Quote } from "./Result";
import Bike from "./Bike";

import Comparison, { type Snapshot } from "./Comparison";
const inspection =
  "A non-running or seriously damaged bike needs an in-person inspection. We can’t reliably estimate it here.";

export default function Estimator(settings: Settings) {
  const ready = useReady();
  const [guided, setGuided] = useState(true);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState<Field>();
  const [pending, setPending] = useState(false);
  const [expired, setExpired] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState<Quote>();
  const [pin, setPin] = useState<Snapshot>();
  const result = useRef<HTMLElement>(null);
  const panel = useRef<HTMLFormElement>(null);
  const list = questions(settings, draft);
  const missing = list.find((q) => !answered(q, draft[q.key]));
  const active = list.find((q) => q.key === editing) ?? missing;
  const history = list.filter((q) => q !== active && answered(q, draft[q.key]));
  const answers = Object.fromEntries(
    list.map((q) => [q.label, answerText(q, draft[q.key])]),
  );
  const excluded = draft.condition === "excluded";

  function clear() {
    setQuote(undefined);
    setMessage("");
    setErrors({});
    setExpired(false);
  }
  function change(key: Field, value: string) {
    clear();
    if (guided) setEditing(key);
    setDraft(update(draft, key, value));
  }
  function focusQuestion() {
    requestAnimationFrame(() => {
      const next = document.getElementById("question");
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "nearest" });
    });
  }
  function edit(key?: Field) {
    clear();
    setEditing(key);
    focusQuestion();
  }
  function reset() {
    clear();
    setDraft(empty);
    setEditing(undefined);
    setPin(undefined);
    panel.current?.scrollIntoView({ block: "start" });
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
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !ready) return;
    if (guided && active) {
      if (answered(active, draft[active.key])) edit();
      return;
    }
    if (missing || excluded) return;
    clear();
    setPending(true);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload(draft)),
      });
      const value = await response.json();
      if (!response.ok) {
        setExpired(response.status === 401);
        setErrors(value.error.fields);
        setMessage(value.error.message);
        const invalid = list.find((q) => value.error.fields[q.key]);
        if (invalid) {
          if (guided) {
            setEditing(invalid.key);
            focusQuestion();
          } else
            requestAnimationFrame(() =>
              panel.current
                ?.querySelector<HTMLElement>('[name="' + invalid.key + '"]')
                ?.focus(),
            );
        }
      } else {
        setQuote(value);
        requestAnimationFrame(() => {
          result.current?.focus({ preventScroll: true });
          result.current?.scrollIntoView({ block: "start" });
        });
      }
    } catch {
      setMessage("Could not get a price. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }
  function control(q: Question) {
    const value = draft[q.key];
    return (
      <div key={q.key}>
        {guided && "choices" in q ? (
          <div className="chips">
            {q.choices.map((c) => (
              <button
                type="button"
                key={c.value}
                aria-pressed={value === c.value}
                onClick={() => {
                  change(q.key, c.value);
                  if (c.value !== "excluded") setEditing(undefined);
                  focusQuestion();
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        ) : (
          <label>
            {q.label}
            {"choices" in q ? (
              <select
                name={q.key}
                required
                disabled={!q.choices.length}
                value={value}
                onChange={(e) => change(q.key, e.target.value)}
              >
                <option value="">Select {q.label.toLowerCase()}</option>
                {q.choices.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                required
                type="text"
                inputMode="numeric"
                pattern="[0-9]+"
                name={q.key}
                value={value}
                onChange={(e) => change(q.key, e.target.value)}
              />
            )}
          </label>
        )}
        {q.hint && <p>{q.hint}</p>}
        {q.key === "condition" && excluded && <p role="alert">{inspection}</p>}
        {errors[q.key] && <p role="alert">{errors[q.key]}</p>}
        {"min" in q && value && !answered(q, value) && (
          <p role="alert">
            Use whole numbers from {q.min} to {q.max}.
          </p>
        )}
      </div>
    );
  }
  return (
    <>
      <header>
        <strong className="brand">◈ spoke</strong>
        <button disabled={!ready || pending} className="link" onClick={logout}>
          Sign out ↗
        </button>
      </header>
      <main>
        <small>DELHI · TWO-WHEELERS</small>
        <h1>Used bike estimator</h1>
        <div className="grid">
          <form className="paper" onSubmit={submit} ref={panel}>
            <fieldset disabled={!ready || pending}>
              <legend className="sr">Bike details</legend>
              <div className="modes">
                {[true, false].map((mode) => (
                  <button
                    key={String(mode)}
                    type="button"
                    aria-pressed={guided === mode}
                    onClick={() => {
                      setGuided(mode);
                      setEditing(undefined);
                    }}
                  >
                    {mode ? "Guided chat" : "Quick form"}
                  </button>
                ))}
              </div>
              {guided ? (
                <>
                  <div className="line">
                    <small>SPOKE GUIDE</small>
                    <span>
                      {history.length} / {list.length} answered
                    </span>
                  </div>
                  <progress
                    aria-label="Answers completed"
                    max={list.length}
                    value={history.length}
                  />
                  {history.length > 0 && (
                    <div className="history">
                      {history.map((q) => (
                        <button
                          type="button"
                          key={q.key}
                          aria-label={"Edit " + q.label}
                          onClick={() => edit(q.key)}
                        >
                          <span>{q.label}</span>
                          <b>{answerText(q, draft[q.key])}</b>
                          <span>Edit</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div
                    className="prompt"
                    id="question"
                    key={active?.key ?? "review"}
                    tabIndex={-1}
                    aria-live="polite"
                  >
                    <div className="bubble">
                      {active?.prompt ??
                        (quote
                          ? "Your estimate is ready. Edit any answer to try another scenario."
                          : "That’s everything. Check your answers above, then get your estimate.")}
                    </div>
                    {active && control(active)}
                  </div>
                </>
              ) : (
                list.map(control)
              )}
              <div role="alert">
                {message}{" "}
                {expired && (
                  <a href="/login" target="_blank" rel="noreferrer">
                    Sign in in a new tab, then retry
                  </a>
                )}
              </div>
              {guided && active ? (
                "min" in active && (
                  <button
                    type="submit"
                    disabled={!answered(active, draft[active.key])}
                  >
                    Continue →
                  </button>
                )
              ) : (
                <button type="submit" disabled={!!missing}>
                  {!ready
                    ? "Loading…"
                    : pending
                      ? "Calculating…"
                      : pin
                        ? "Compare estimates →"
                        : "Get estimate →"}
                </button>
              )}
              {(draft.make || pin) && (
                <button className="link" type="button" onClick={reset}>
                  Start over
                </button>
              )}
            </fieldset>
          </form>
          <aside ref={result} tabIndex={-1} aria-live="polite">
            {pin && (
              <Comparison
                pin={pin}
                quote={quote}
                answers={answers}
                pending={pending}
                onRemove={() => setPin(undefined)}
              />
            )}
            {quote ? (
              <>
                {!pin && (
                  <button
                    className="pin"
                    onClick={() => {
                      setPin({ quote, answers });
                      setQuote(undefined);
                      panel.current?.scrollIntoView({ block: "start" });
                    }}
                  >
                    Pin & compare another estimate
                  </button>
                )}
                <Result quote={quote} />
              </>
            ) : (
              !pin && (
                <section className="hero empty">
                  <small>YOUR ESTIMATE</small>
                  <Bike />
                  <h2>{pending ? "Calculating…" : "Ready when you are"}</h2>
                  <p>
                    See what a dealer might pay, the resale range and how each
                    detail changes the price.
                  </p>
                </section>
              )
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
