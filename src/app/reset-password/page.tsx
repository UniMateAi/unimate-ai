"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/Logo";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";

// The link in the reset email signs the user in and lands here to pick a new password.
export default function ResetPassword() {
  const router = useRouter();
  const { user } = useStore();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(err.message);
    else router.replace("/home");
  }

  return (
    <div className="min-h-screen px-4 py-5">
      <Logo />
      <div className="mx-auto mt-16 w-full max-w-sm card p-6">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet-100 text-violet-600">
          <KeyRound />
        </div>
        <h1 className="mt-3 text-center text-xl font-bold">Set a new password</h1>
        {!user ? (
          <p className="mt-3 text-center text-sm text-slate-600">Open this page from the link in your reset email. If the link has expired, ask for a new one on the login page.</p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <input
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-500"
              type="password"
              autoComplete="new-password"
              minLength={8}
              placeholder="New password (8+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-500 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
