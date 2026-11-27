"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import NarsawaLogo from "@/components/NarsawaLogo";

export default function ResetPasswordPage() {
  const params = useParams<{ token: string }>();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function resetPassword(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: params.token, password })
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Could not reset your password.");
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
      <h1 className="mt-8 text-2xl font-bold">Choose a new password</h1>
      <p className="mt-2 text-sm text-muted">Your new password must be at least 12 characters.</p>
      <form onSubmit={resetPassword} className="mt-6 space-y-4">
        <label className="block text-xs font-semibold">New password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /></label>
        <label className="block text-xs font-semibold">Confirm new password<input required type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /></label>
        <button disabled={busy} className="w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Updating…" : "Update password"}</button>
      </form>
      {message && <div role="status" className="mt-4 text-xs leading-5 text-green">{message} <Link href="/signin" className="font-semibold underline">Sign in</Link></div>}
      {error && <p role="alert" className="mt-4 text-xs leading-5 text-rose-700">{error}</p>}
    </section>
  </main>;
}
