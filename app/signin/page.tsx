"use client";

import { useEffect, useState } from "react";
import { getProviders, signIn, type ClientSafeProvider } from "next-auth/react";
import Link from "next/link";
import NarsawaLogo from "@/components/NarsawaLogo";

export default function SignInPage() {
  const [providers, setProviders] = useState<Record<string, ClientSafeProvider> | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState("/dashboard");

  useEffect(() => {
    getProviders().then(setProviders);
    const requestedUrl = new URLSearchParams(window.location.search).get("callbackUrl");
    if (requestedUrl) {
      const target = new URL(requestedUrl, window.location.origin);
      if (target.origin === window.location.origin) setCallbackUrl(`${target.pathname}${target.search}${target.hash}`);
    }
  }, []);
  const emailEnabled = Boolean(providers?.email);
  const passwordEnabled = Boolean(providers?.credentials);

  async function signInWithPassword(event: React.FormEvent) {
    event.preventDefault();
    if (!passwordEnabled) return;
    setBusy(true); setMessage("");
    try {
      const result = await signIn("credentials", { email, password, callbackUrl, redirect: false });
      if (result?.error) setMessage("Email or password is incorrect.");
      else if (result?.url) window.location.assign(result.url);
      else setMessage("Could not sign in. Please try again.");
    } catch { setMessage("Could not sign in. Please try again."); }
    finally { setBusy(false); }
  }

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    if (!emailEnabled) return;
    setBusy(true); setMessage("");
    try {
      await signIn("email", { email, callbackUrl, redirect: false });
      setMessage("If this address is eligible, a sign-in link has been sent.");
    } catch { setMessage("Could not request a sign-in link. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="narsawa-auth grid min-h-screen place-items-center px-5">
    <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-card">
      <Link href="/" className="inline-flex"><NarsawaLogo /></Link>
      <h1 className="mt-8 text-2xl font-bold">Welcome back</h1>
      <p className="mt-2 text-sm text-muted">Sign in to save and revisit your tailored resumes.</p>
      {providers?.google && <button onClick={() => signIn("google", { callbackUrl })} className="mt-6 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold hover:border-green">Continue with Google</button>}
      {passwordEnabled && <form onSubmit={signInWithPassword} className="mt-6 space-y-3">
        <label className="block text-xs font-semibold">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" placeholder="you@example.com" /></label>
        <label className="block text-xs font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm font-normal outline-none focus:border-green" /></label>
        <div className="flex justify-end"><Link href="/forgot-password" className="text-xs font-semibold text-green hover:underline">Forgot password?</Link></div>
        <button disabled={busy} className="w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>}
      {emailEnabled && <form onSubmit={sendLink} className="mt-4">
        {!passwordEnabled && <label className="text-xs font-semibold">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-3 text-sm outline-none focus:border-green" placeholder="you@example.com" /></label>}
        <button disabled={busy} className="mt-3 w-full rounded-xl bg-green px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Email me a sign-in link"}</button>
      </form>}
      <p className="mt-5 text-center text-xs text-muted">New to NARSAWA? <Link href={`/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-green hover:underline">Create an account</Link></p>
      {providers && !providers.google && !emailEnabled && !passwordEnabled && <p className="mt-6 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Sign-in is not configured. Add Google OAuth and/or Resend settings to your environment file.</p>}
      {message && <p role="status" className="mt-4 text-xs text-green">{message}</p>}
      <Link href="/" className="mt-6 inline-block text-xs font-semibold text-muted hover:text-green">← Back to resume builder</Link>
    </section>
  </main>;
}
