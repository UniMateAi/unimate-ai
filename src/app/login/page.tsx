"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";

export default function Login() {
  const router = useRouter();
  const { user, data } = useStore();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    if (user) router.replace(data.profile ? "/tracker" : "/onboarding");
  }, [user, data.profile, router]);

  if (!supabase) {
    return (
      <div className="mx-auto max-w-sm px-6 py-10">
        <Logo />
        <p className="mt-10 text-slate-600">Accounts are coming soon. For now your tracker saves on this device.</p>
      </div>
    );
  }
  const client = supabase;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "signup") {
      const { data: res, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/tracker` },
      });
      if (error) setMessage({ tone: "error", text: error.message });
      else if (!res.session) setMessage({ tone: "info", text: "Check your email for a link to confirm your account, then log in." });
    } else {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) setMessage({ tone: "error", text: error.message });
    }
    setBusy(false);
  }

  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-500";

  return (
    <div className="mx-auto w-full max-w-sm px-6 py-10">
      <Logo />
      <h1 className="mt-10 text-2xl font-bold">{mode === "signup" ? "Create your free account" : "Welcome back"}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {mode === "signup" ? "Save your tracker and use it on any device." : "Log in to see your tracker."}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Email</span>
          <input className={input} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Password</span>
          <input
            className={input}
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {mode === "signup" && <span className="text-xs text-slate-500">At least 8 characters</span>}
        </label>
        {message && (
          <p className={`rounded-lg px-3 py-2 text-sm ${message.tone === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
            {message.text}
          </p>
        )}
        <button disabled={busy} className="w-full rounded-lg bg-emerald-600 py-3 font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy ? "One sec…" : mode === "signup" ? "Sign up" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <button
          className="font-medium text-emerald-700 hover:underline"
          onClick={() => {
            setMode(mode === "signup" ? "login" : "signup");
            setMessage(null);
          }}
        >
          {mode === "signup" ? "Log in" : "Sign up"}
        </button>
      </p>
    </div>
  );
}
