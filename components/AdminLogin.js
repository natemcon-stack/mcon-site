"use client";
import { useState } from "react";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [state, setState] = useState("idle"); // idle | working | error
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setState("working");
    setError("");
    try {
      const res = await fetch("/api/blog/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError(await res.text());
        setState("error");
        return;
      }
      window.location.reload();
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
      setState("error");
    }
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-14">
      <h1 className="font-display text-3xl font-700">Blog editor</h1>
      <form onSubmit={submit} className="mt-8">
        <label htmlFor="password" className="mb-1.5 block text-sm text-cedar">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-rule bg-paper px-3 py-2.5 text-base focus:border-red"
        />
        {error && <p className="mt-3 text-base text-red">{error}</p>}
        <button
          type="submit"
          disabled={state === "working"}
          className="mt-5 bg-red px-6 py-3 font-display text-lg font-600 text-paper hover:bg-red-dark disabled:opacity-60"
        >
          {state === "working" ? "Checking…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
