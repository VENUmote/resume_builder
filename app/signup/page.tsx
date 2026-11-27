"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import NarsawaLogo from "@/components/NarsawaLogo";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState("/dashboard");

  useEffect(() => {
    const requestedUrl = new URLSearchParams(window.location.search).get("callbackUrl");
    if (!requestedUrl) return;
    const target = new URL(requestedUrl, window.location.origin);
    if (target.origin === window.location.origin) setCallbackUrl(`${target.pathname}${target.search}${target.hash}`);
  }, []);

  async function createAccount(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }
    if (!termsAccepted) {
      setMessage("Accept the terms to create an account.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, termsAccepted })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "Could not create your account.");
        return;
      }

      const result = await signIn("credentials", { email, password, callbackUrl, redirect: false });
      if (result?.error || !result?.url) {
        setMessage("Your account was created, but automatic sign-in failed. Please sign in.");
        return;
      }
      window.location.assign(result.url);
    } catch {
      setMessage("Could not create your account. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="narsawa-auth grid min-h-screen place-items-center px-5 py-10">
    <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-card">
      <Link href="/" className="inline-flex"><NarsawaLogo /></Link>
      <h1 className="mt-8 text-2xl font-bold">Create your account</h1>
      <p className="mt-2 text-sm text-muted">Save your resumes and build a story for every opportunity.</p>
      <form onSubmit={createAccount} className="mt-6 space-y-4">
        <label className="block text-xs font-semibold">Full name<input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /></label>
        <label className="block text-xs font-semibold">Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" placeholder="you@example.com" /></label>
        <label className="block text-xs font-semibold">Password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /><span className="mt-1 block font-normal text-muted">Use at least 12 characters.</span></label>
        <label className="block text-xs font-semibold">Confirm password<input required type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /></label>
        <label className="flex items-start gap-2 text-xs leading-5 text-muted"><input required type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1 accent-green" />I agree to the terms and understand my resume content must remain accurate and truthful.</label>
        <button disabled={busy} className="w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Creating account…" : "Create account"}</button>
      </form>
      {message && <p role="alert" className="mt-4 text-xs leading-5 text-rose-700">{message}</p>}
      <p className="mt-5 text-center text-xs text-muted">Already registered? <Link href={`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-green hover:underline">Sign in</Link></p>
    </section>
  </main>;
}
