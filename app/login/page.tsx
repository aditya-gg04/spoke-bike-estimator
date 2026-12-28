"use client";
import { useReady } from "../useReady";
import { useState, type FormEvent } from "react";
import Bike from "../Bike";
export default function Login() {
  const ready = useReady();
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const body = JSON.stringify(
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (response.ok) {
        location.replace("/");
        return;
      }
      setError((await response.json()).error.message);
    } catch {
      setError("Could not connect. Please retry.");
    }
    setPending(false);
  }
  return (
    <main className="login">
      <section className="hero">
        <strong className="brand">◈ spoke</strong>
        <h1>
          What’s your
          <br />
          bike worth?
        </h1>
        <p>Delhi used-bike estimates, explained down to the rupee.</p>
        <Bike />
      </section>
      <form method="post" onSubmit={submit}>
        <small>DEALER DEMO</small>
        <h2>Sign in</h2>
        <label>
          Username
          <input
            disabled={!ready || pending}
            autoComplete="username"
            name="username"
            required
          />
        </label>
        <label>
          Password
          <input
            disabled={!ready || pending}
            type="password"
            autoComplete="current-password"
            name="password"
            required
          />
        </label>
        <p role="alert">{error}</p>
        <button disabled={!ready || pending}>
          {!ready ? "Loading…" : pending ? "Signing in…" : "Sign in →"}
        </button>
        <p className="hint">
          Find the demo login in the{" "}
          <a
            href="https://github.com/aditya-gg04/spoke-bike-estimator#readme"
            target="_blank"
            rel="noreferrer"
          >
            README ↗
          </a>
          .
        </p>
      </form>
    </main>
  );
}
