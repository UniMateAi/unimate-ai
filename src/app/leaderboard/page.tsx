"use client";

import { useEffect, useState } from "react";
import { BookOpen, Building2, Crown, Globe, Medal } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { freshen, weekKey } from "@/lib/game";

export default function Leaderboard() {
  return (
    <AppShell page="/leaderboard">
      <Board />
    </AppShell>
  );
}

type Row = { user_id: string; name: string; uni: string; degrees: string[]; xp_total: number; week_xp: number; week_key: string; correct: number; answered: number; study_seconds: number };

function Board() {
  const { data, user, authEnabled } = useStore();
  const [scope, setScope] = useState<"uni" | "degree" | "global">("uni");
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const profile = data.profile!;
  const g = freshen(data.game);

  useEffect(() => {
    if (!supabase || !user) return;
    let q = supabase.from("public_profiles").select("user_id,name,uni,degrees,xp_total,week_xp,week_key,correct,answered,study_seconds").limit(50);
    if (scope === "uni") q = q.eq("uni", profile.uni);
    if (scope === "degree" && profile.degrees.length) q = q.overlaps("degrees", profile.degrees);
    q = period === "week" ? q.eq("week_key", weekKey(new Date())).order("week_xp", { ascending: false }) : q.order("xp_total", { ascending: false });
    q.then(({ data: d, error: e }) => {
      if (e) setError("Couldn't load the leaderboard. Has the database been set up?");
      else setRows(d as Row[]);
    });
  }, [scope, period, profile.uni, profile.degrees, user]);

  // Without an account you only see yourself.
  const selfRow: Row = { user_id: "me", name: profile.name, uni: profile.uni, degrees: profile.degrees, xp_total: g.xpTotal, week_xp: g.weekXp, week_key: g.weekKey, correct: g.correct, answered: g.answered, study_seconds: g.studySeconds };
  const shown = user ? rows : [selfRow];
  const myId = user?.id ?? "me";
  const myRank = shown ? shown.findIndex((r) => r.user_id === myId) + 1 : 0;
  const score = (r: Row) => (period === "week" ? r.week_xp : r.xp_total);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 p-5 text-white">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white/25 text-lg font-bold">{profile.name.slice(0, 1).toUpperCase()}</span>
        <div className="flex-1">
          <p className="font-semibold">{profile.name}</p>
          <p className="text-xs text-emerald-50">{profile.uni}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">#{myRank || "–"}</p>
          <p className="text-xs text-emerald-50">{period === "week" ? "Weekly" : "All-time"} rank</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">{(period === "week" ? g.weekXp : g.xpTotal).toLocaleString()}</p>
          <p className="text-xs text-emerald-50">{period === "week" ? "This week" : "Total"} XP</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg bg-white p-1 text-xs shadow-sm">
          {([
            ["uni", "By University", Building2],
            ["degree", "By Degree", BookOpen],
            ["global", "Global", Globe],
          ] as const).map(([k, label, Icon]) => (
            <button key={k} onClick={() => setScope(k)} className={`flex items-center gap-1 rounded-md px-3 py-1.5 ${scope === k ? "bg-slate-100 font-semibold" : "text-slate-500"}`}>
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 text-xs">
          {(["week", "all"] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={`rounded-md px-3 py-1.5 font-medium ${period === p ? "bg-amber-500 text-white" : "bg-white text-slate-600 shadow-sm"}`}>
              {p === "week" ? "Weekly" : "All Time"}
            </button>
          ))}
        </div>
      </div>

      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <Crown size={18} className="text-amber-500" /> Top students
        </h2>
        {!user && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {authEnabled ? (
              <>
                <Link href="/login" className="font-bold underline">
                  Log in
                </Link>{" "}
                to see how you rank against other students.
              </>
            ) : (
              "Other students show up here once accounts are switched on. For now it's just you!"
            )}
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!shown && !error && <p className="text-sm text-slate-500">Loading…</p>}
        {shown && shown.length === 0 && <p className="text-sm text-slate-500">Nobody here yet. Answer some questions to be first!</p>}
        <ol className="space-y-2">
          {shown?.map((r, i) => {
            const me = r.user_id === myId;
            return (
              <li key={r.user_id} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${me ? "border-emerald-300 bg-emerald-50" : "border-slate-100"}`}>
                <span className="w-7 text-center font-bold text-slate-500">
                  {i < 3 ? <Medal size={20} className={["text-amber-500", "text-slate-400", "text-orange-700"][i]} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    {r.name || "Student"} {me && <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] text-emerald-800">You</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{r.uni}</p>
                </div>
                <Mini label="XP" value={score(r)} tone="text-amber-600" />
                <Mini label="Correct" value={r.correct} tone="text-emerald-600" />
                <Mini label="Minutes" value={Math.round(r.study_seconds / 60)} tone="text-purple-600" />
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Mini({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="hidden w-16 text-center sm:block">
      <p className={`text-sm font-bold ${tone}`}>{value.toLocaleString()}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}
