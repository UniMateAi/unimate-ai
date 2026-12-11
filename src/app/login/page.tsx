"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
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
    if (!supabase) router.replace(data.profile ? "/home" : "/onboarding");
    else if (user) router.replace(data.profile ? "/home" : "/onboarding");
  }, [user, data.profile, router]);

  if (!supabase) return null;
  const client = supabase;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "signup") {
      const { data: res, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/home` },
      });
      if (error) setMessage({ tone: "error", text: error.message });
      else if (!res.session) setMessage({ tone: "info", text: "Check your email for a link to confirm your account, then log in." });
    } else {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) setMessage({ tone: "error", text: error.message });
    }
    setBusy(false);
  }

  async function forgot() {
    if (!email) return setMessage({ tone: "error", text: "Type your email above first, then tap Forgot password." });
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setMessage(error ? { tone: "error", text: error.message } : { tone: "info", text: "Check your email for a link to set a new password." });
  }

  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-500";

  return (
    <div className="min-h-screen bg-transparent px-4 py-5">
      <Logo />
      <div className="mx-auto mt-16 w-full max-w-sm card p-6">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet-100 text-violet-600">
        <Sparkles />
      </div>
      <h1 className="mt-3 text-center text-xl font-bold">{mode === "signup" ? "Create your free account" : "Welcome back!"}</h1>
      <p className="text-center text-xs text-slate-500">
        {mode === "signup" ? "Start tracking your grades and due dates" : "Continue your learning journey"}
      </p>
      <div className="mt-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setMessage(null);
            }}
            className={`rounded-md py-1.5 font-medium ${mode === m ? "bg-white shadow-sm" : "text-slate-500"}`}
          >
            {m === "login" ? "Log In" : "Sign Up"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Email</span>
          <input className={input} type="email" placeholder="you@university.edu.au" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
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
        {mode === "login" && (
          <button type="button" onClick={forgot} className="-mt-2 text-xs font-semibold text-violet-600 hover:underline">
            Forgot password?
          </button>
        )}
        {message && (
          <p className={`rounded-lg px-3 py-2 text-sm ${message.tone === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
            {message.text}
          </p>
        )}
        <button disabled={busy} className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-500 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "One sec…" : mode === "signup" ? "Sign up" : "Log in"}
        </button>
      </form>

      </div>
    </div>
  );
}
