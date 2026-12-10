"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { describeProfile, useStore, type Profile } from "@/lib/store";
import { UNIS } from "@/lib/unis";

export default function ProfilePage() {
  return (
    <AppShell page="/profile">
      <ProfileForm />
    </AppShell>
  );
}

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

function ProfileForm() {
  const { data, setProfile, user, authEnabled, logOut, reset } = useStore();
  const [p, setP] = useState<Profile>(data.profile!);
  const [saved, setSaved] = useState(false);
  const isDouble = p.degrees.length > 1;
  const set = (patch: Partial<Profile>) => {
    setP((x) => ({ ...x, ...patch }));
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 p-5 text-white">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-white/25 text-xl font-bold">{p.name.slice(0, 1).toUpperCase()}</span>
        <div>
          <p className="font-semibold">{p.name}</p>
          <p className="text-xs text-emerald-50">{describeProfile(data.profile!)}</p>
        </div>
      </section>

      <section className="space-y-4 card p-5">
        <h2 className="font-semibold">Edit profile</h2>
        <label className="block space-y-1">
          <span className="text-xs font-semibold">First name</span>
          <input className={input} value={p.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold">University</span>
          <select className={input} value={p.uni} onChange={(e) => set({ uni: e.target.value })}>
            {UNIS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold">{isDouble ? "First degree" : "Degree"}</span>
          <input className={input} value={p.degrees[0] ?? ""} onChange={(e) => set({ degrees: [e.target.value, ...p.degrees.slice(1)] })} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-emerald-600"
            checked={isDouble}
            onChange={(e) => set({ degrees: e.target.checked ? [p.degrees[0] ?? "", ""] : [p.degrees[0] ?? ""] })}
          />
          Double degree
        </label>
        {isDouble && (
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Second degree</span>
            <input className={input} value={p.degrees[1]} onChange={(e) => set({ degrees: [p.degrees[0], e.target.value] })} />
          </label>
        )}
        <label className="block space-y-1">
          <span className="text-xs font-semibold">Year level</span>
          <select className={input} value={p.year} onChange={(e) => set({ year: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
        </label>
        <button
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 py-2.5 text-sm font-semibold text-white"
          onClick={() => {
            setProfile({ ...p, name: p.name.trim(), degrees: p.degrees.map((d) => d.trim()).filter(Boolean) });
            setSaved(true);
          }}
        >
          <Save size={16} /> {saved ? "Saved" : "Save changes"}
        </button>
      </section>

      <section className="card p-5 text-sm">
        <h2 className="mb-2 font-semibold">Account</h2>
        <p className="mb-3 flex items-center justify-between rounded-2xl bg-violet-50 px-3 py-2 font-bold text-violet-700">
          <span>Plan: {data.plan === "premium" ? "Premium 👑" : "Free"}</span>
          {data.plan !== "premium" && (
            <Link href="/premium" className="text-xs underline">
              See Premium
            </Link>
          )}
        </p>
        {user ? (
          <>
            <p className="text-slate-600">Logged in as {user.email}. Your data saves to your account.</p>
            <button className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-red-600" onClick={() => logOut()}>
              <LogOut size={16} /> Log out
            </button>
          </>
        ) : (
          <>
            <p className="text-slate-600">You&apos;re not logged in, so your data is only saved on this device.</p>
            {authEnabled && (
              <Link href="/login" className="mt-3 block rounded-lg bg-emerald-600 py-2.5 text-center font-medium text-white">
                Create an account to save it
              </Link>
            )}
            <button
              className="mt-3 w-full text-xs text-slate-400 hover:text-red-600"
              onClick={() => {
                if (confirm("Clear all your data on this device?")) reset();
              }}
            >
              Clear data on this device
            </button>
          </>
        )}
      </section>
    </div>
  );
}
