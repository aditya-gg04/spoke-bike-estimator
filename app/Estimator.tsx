"use client";
import { useRef, useState, type FormEvent } from "react";
import { useReady } from "./useReady";
import {
  answered,
  empty,
  payload,
  questions,
  update,
  type Field,
  type Settings,
} from "../lib/questions";
import Result from "./Result";
import GuidedChat from "./GuidedChat";
import QuickForm from "./QuickForm";
import Projection from "./Projection";
import History from "./History";
import Bike from "./Bike";

import type { Saved } from "../lib/db/history";
import Comparison, { type Side, Pinned, toDraft } from "./Comparison";
export default function Estimator(settings: Settings) {
  const retryKey = useRef<string | null>(null);
  const ready = useReady();
  const [guided, setGuided] = useState(true);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState<Field>();
  const [pending, setPending] = useState(false);
  const [expired, setExpired] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [current, setCurrent] = useState<Saved>();
  const quote = current && {
    ...current.result,
    pricingVersion: current.pricingVersion,
  };
  const [activeSide, setActiveSide] = useState<Side>("B");
  const [pin, setPin] = useState<Saved>();
  const pair: [Saved, Saved] | undefined =
    pin && current
      ? activeSide === "B"
        ? [pin, current]
        : [current, pin]
      : undefined;
  const result = useRef<HTMLElement>(null);
  const panel = useRef<HTMLFormElement>(null);
  const list = questions(settings, draft);
  const missing = list.find((q) => !answered(q, draft[q.key]));
  const active = list.find((q) => q.key === editing) ?? missing;

  const excluded = draft.condition === "excluded";

  function clear() {
    setCurrent(undefined);
    setMessage("");
    setErrors({});
    setExpired(false);
  }
  function change(key: Field, value: string) {
    clear();
    if (guided) setEditing(key);
    retryKey.current = null;
    setDraft(update(draft, key, value));
  }
  function focusQuestion() {
    requestAnimationFrame(() => {
      const next = document.getElementById("question");
      if (!next?.contains(document.activeElement))
        next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "nearest" });
    });
  }
  function edit(key?: Field) {
    clear();
    setEditing(key);
    focusQuestion();
  }
  function returnToForm() {
    clear();
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  function compareFromHistory(a: Saved, b: Saved) {
    clear();
    retryKey.current = null;
    setEditing(undefined);
    setPin(a);
    setActiveSide("B");
    setDraft(toDraft(b));
    setCurrent(b);
    window.scrollTo(0, 0);
  }
  function reset() {
    clear();
    retryKey.current = null;
    setDraft(empty);
    setEditing(undefined);
    setPin(undefined);
    window.scrollTo(0, 0);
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
      retryKey.current ??= crypto.randomUUID();
      const response = await fetch("/api/estimates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": retryKey.current,
        },
        body: JSON.stringify(payload(draft)),
      });
      const value = await response.json();
      if (!response.ok) {
        setExpired(response.status === 401);
        setErrors(value.error.fields);
        setMessage(
          response.status >= 500
            ? "We couldn’t confirm your saved estimate. Retry with the same details."
            : value.error.message,
        );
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
        retryKey.current = null;
        setCurrent(value);
        requestAnimationFrame(() => {
          result.current?.focus({ preventScroll: true });
          window.scrollTo(0, 0);
        });
      }
    } catch {
      setMessage(
        "We couldn’t confirm your saved estimate. Retry with the same details.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <header>
        <strong className="brand">◈ spoke</strong>
        <History onCompare={compareFromHistory} disabled={!ready || pending} />
        <button disabled={!ready || pending} className="link" onClick={logout}>
          Sign out ↗
        </button>
      </header>
      <main className="valuation">
        {quote && message && <p role="alert">{message}</p>}
        {quote ? (
          <aside ref={result} tabIndex={-1} aria-label="Your estimate">
            {pair ? (
              <Comparison
                pair={pair}
                onReset={reset}
                onEdit={(side, replace) => {
                  setPin(pair[side === "A" ? 1 : 0]);
                  setActiveSide(side);
                  setDraft(
                    replace ? empty : toDraft(pair[side === "A" ? 0 : 1]),
                  );
                  setEditing(undefined);
                  returnToForm();
                }}
                onKeep={(saved) => {
                  setCurrent(saved);
                  setDraft(toDraft(saved));
                  setPin(undefined);
                  window.scrollTo(0, 0);
                }}
              />
            ) : (
              <Result quote={quote} draft={draft}>
                <Projection
                  quote={quote}
                  draft={draft}
                  maxKm={settings.maxKm}
                  maxAge={settings.maxAge}
                />

                <div className="actions">
                  <button className="link" onClick={returnToForm}>
                    ← Edit details
                  </button>
                  {!pin && (
                    <button
                      onClick={() => {
                        setPin(current);
                        setActiveSide("B");
                        returnToForm();
                      }}
                    >
                      Pin & compare another estimate
                    </button>
                  )}
                  <button className="link" onClick={reset}>
                    Start over
                  </button>
                </div>
              </Result>
            )}
          </aside>
        ) : (
          <>
            <section className="hero intro">
              <div>
                <small>DELHI · TWO-WHEELERS</small>
                <h1>Used bike estimator</h1>
                <p>Find your dealer offer and resale range.</p>
              </div>
              <Bike />
            </section>
            <form
              className="paper entry"
              onSubmit={submit}
              ref={panel}
              tabIndex={-1}
            >
              {pin && (
                <Pinned
                  saved={pin}
                  side={activeSide === "B" ? "A" : "B"}
                  disabled={pending}
                  remove={() => setPin(undefined)}
                  replace={() => {
                    setDraft(empty);
                    setEditing(undefined);
                    retryKey.current = null;
                    clear();
                  }}
                />
              )}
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
                {!ready ? (
                  <p role="status">Loading bike details…</p>
                ) : guided ? (
                  <GuidedChat
                    list={list}
                    draft={draft}
                    active={active}
                    edit={edit}
                    change={change}
                    errors={errors}
                  />
                ) : (
                  <QuickForm
                    list={list}
                    draft={draft}
                    change={change}
                    errors={errors}
                  />
                )}
                {(!guided || !active) && (
                  <p className="saveNote">
                    Estimates are saved for this login only.
                  </p>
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
          </>
        )}
      </main>
    </>
  );
}
