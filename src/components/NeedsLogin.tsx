"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { useStore } from "@/lib/store";

// Wraps features that need other students (leaderboards, groups, races).
export function NeedsLogin({ what, children }: { what: string; children: ReactNode }) {
  const { user, authEnabled } = useStore();
  if (user) return <>{children}</>;
  return (
    <div className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500">
        <Lock size={22} />
      </span>
      <h1 className="mt-3 text-lg font-bold">Log in to use {what}</h1>
      {authEnabled ? (
        <>
          <p className="mt-1 text-sm text-slate-600">{what} connects you with other students, so you need a free account.</p>
          <Link href="/login" className="mt-4 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white">
            Log in or sign up
          </Link>
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-600">Accounts are being switched on soon. Check back shortly!</p>
      )}
    </div>
  );
}
