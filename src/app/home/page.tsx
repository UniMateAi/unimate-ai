"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Flame, ShieldCheck, Star, Target, Zap } from "lucide-react";
import { EggIcon } from "@/components/EggIcon";
import { claimGoal, freshen, goals, RARITY_STYLE } from "@/lib/game";
import { AppShell } from "@/components/AppShell";
import { Stat } from "@/components/Stat";
import { DueLabel, daysUntil, upcomingItems } from "@/components/DueList";
import { describeProfile, useStore } from "@/lib/store";
import { overall } from "@/lib/grades";
import { NAV } from "@/lib/nav";
import { useToday } from "@/lib/useToday";

export default function Home() {
  return (
    <AppShell page="/home">
      <Dashboard />
    </AppShell>
  );
}

function Dashboard() {
  const { data, setGame } = useStore();
  const today = useToday();
  const profile = data.profile!;
  const { gpa } = overall(data.units);
  const game = freshen(data.game);
  const goalList = today ? goals(data.game) : [];
  const upcoming = upcomingItems(data.units);
  const thisWeek = today ? upcoming.filter((x) => daysUntil(x.a.dueDate, today) <= 7).length : 0;

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 p-6 text-white shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {profile.name}! 👋</h1>
          <p className="mt-1 text-sm text-emerald-50">{describeProfile(profile)}</p>
        </div>
        <span className="hidden items-center gap-1 rounded-xl bg-white/20 px-3 py-2 font-bold sm:flex">
          <Zap size={18} /> {game.xpTotal.toLocaleString()}
        </span>
      </section>

      <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm">
        <ShieldCheck size={18} className="text-blue-600" />
        <div>
          <p className="font-medium text-blue-900">Academic integrity</p>
          <p className="text-xs text-blue-700">UniMate AI is for learning. No answers for graded assessments.</p>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Zap} label="Total XP" value={game.xpTotal.toLocaleString()} tone="bg-amber-50 text-amber-600" />
        <Stat icon={Flame} label="Day streak" value={`${game.streak}`} sub="days" tone="bg-orange-50 text-orange-600" />
        <Stat icon={CalendarDays} label="Due in the next 7 days" value={String(thisWeek)} tone="bg-sky-50 text-sky-600" />
        <Stat icon={Star} label="GPA (out of 7)" value={gpa === null ? "—" : gpa.toFixed(2)} tone="bg-violet-50 text-violet-600" />
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <Target size={18} className="text-emerald-600" /> Your goals
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {goalList.map((gl) => {
            const done = gl.current >= gl.target;
            return (
              <div key={gl.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{gl.label}</p>
                  <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${RARITY_STYLE[gl.reward].badge}`}>
                    <EggIcon rarity={gl.reward} size={12} /> {RARITY_STYLE[gl.reward].label} egg
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {Math.min(gl.current, gl.target).toLocaleString()} / {gl.target.toLocaleString()} XP
                </p>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, (gl.current / gl.target) * 100)}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> Resets {gl.id === "daily" ? "at midnight" : "on Monday"}
                  </span>
                  {gl.claimed ? (
                    <span className="font-medium text-emerald-600">Claimed ✓</span>
                  ) : done ? (
                    <button onClick={() => setGame((g) => claimGoal(g, gl))} className="rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white">
                      Claim egg
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold">
            <CalendarDays size={18} className="text-sky-600" /> Coming up
          </h2>
          <Link href="/due-dates" className="text-sm font-medium text-emerald-700 hover:underline">
            All due dates
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            Nothing due yet.{" "}
            <Link href="/due-dates" className="font-medium text-emerald-700 hover:underline">
              Add your first due date
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {upcoming.slice(0, 5).map(({ unit, a }) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-semibold text-emerald-700">{unit.code}</span> {a.name || "Assessment"}
                  {a.weight > 0 && <span className="text-slate-400"> ({a.weight}%)</span>}
                </span>
                <DueLabel due={a.dueDate} today={today} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NAV.filter((n) => n.href !== "/home").map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`group flex items-center gap-3 rounded-xl bg-gradient-to-r ${n.gradient} p-4 text-white shadow-sm transition hover:shadow-md`}
            >
              <n.icon size={22} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  {n.label}
                  {!n.ready && <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-medium">Soon</span>}
                </p>
                <p className="truncate text-xs text-white/85">{n.description}</p>
              </div>
              <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
