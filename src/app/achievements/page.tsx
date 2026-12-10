"use client";

import { CheckCircle2, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { ACHIEVEMENTS, claimAchievement, rewardLabel } from "@/lib/achievements";

export default function Achievements() {
  return (
    <AppShell page="/achievements">
      <AchievementsView />
    </AppShell>
  );
}

function AchievementsView() {
  const { data, setGame } = useStore();
  const g = data.game;
  const unlocked = ACHIEVEMENTS.filter((a) => a.progress(g) >= a.target).length;
  const categories = [...new Set(ACHIEVEMENTS.map((a) => a.category))];

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
        <div className="flex-1">
          <h1 className="text-xl font-bold">Your Progress</h1>
          <p className="text-sm text-amber-50">
            {unlocked} of {ACHIEVEMENTS.length} achievements unlocked
          </p>
          <div className="mt-3 h-2 rounded-full bg-white/30">
            <div className="h-2 rounded-full bg-white" style={{ width: `${(unlocked / ACHIEVEMENTS.length) * 100}%` }} />
          </div>
        </div>
        <Trophy size={44} className="ml-6 opacity-90" />
      </section>

      {categories.map((c) => (
        <section key={c}>
          <h2 className="mb-3 font-semibold">{c}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.filter((a) => a.category === c).map((a) => {
              const p = Math.min(a.progress(g), a.target);
              const done = p >= a.target;
              const claimed = g.claimed.includes(a.id);
              return (
                <div key={a.id} className={`rounded-3xl border-2 border-b-[5px] p-4 ${done ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                  <p className="flex items-center gap-1 font-semibold">
                    {a.title} {claimed && <CheckCircle2 size={15} className="text-emerald-600" />}
                  </p>
                  <p className="text-xs text-slate-500">{a.description}</p>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200">
                    <div className="h-1.5 rounded-full bg-slate-800" style={{ width: `${(p / a.target) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {p.toLocaleString()} / {a.target.toLocaleString()}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium capitalize">{rewardLabel(a.reward)}</span>
                    {done && !claimed && (
                      <button onClick={() => setGame((x) => claimAchievement(x, a))} className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                        Claim
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
