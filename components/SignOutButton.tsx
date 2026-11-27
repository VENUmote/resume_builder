"use client";

import { signOut } from "next-auth/react";

export default function SignOutButton() {
  return <button
    type="button"
    onClick={() => signOut({ callbackUrl: "/" })}
    className="text-xs font-semibold text-slate-400 transition hover:text-white"
  >
    Sign out
  </button>;
}
