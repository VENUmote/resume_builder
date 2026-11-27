"use client";

import { useState } from "react";
import Link from "next/link";
import NarsawaLogo from "@/components/NarsawaLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestReset(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Could not request a password reset.");
      else setMessage(data.message);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="narsawa-auth grid min-h-screen place-items-center px-5">
    <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-card">
      <Link href="/" className="inline-flex"><NarsawaLogo /></Link>
      <h1 className="mt-8 text-2xl font-bold">Reset your password</h1>
      <p className="mt-2 text-sm leading-6 text-muted">We’ll email a one-time reset link if an account matches that address.</p>
      <form onSubmit={requestReset} className="mt-6">
        <label className="block text-xs font-semibold">Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" placeholder="you@example.com" /></label>
        <button disabled={busy} className="mt-4 w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Send reset link"}</button>
      </form>
      {message && <p role="status" className="mt-4 text-xs leading-5 text-green">{message}</p>}
      {error && <p role="alert" className="mt-4 text-xs leading-5 text-rose-700">{error}</p>}
      <Link href="/signin" className="mt-6 inline-block text-xs font-semibold text-muted hover:text-green">← Back to sign in</Link>
    </section>
  </main>;
}
