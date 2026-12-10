"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DueLabel, daysUntil, upcomingItems } from "@/components/DueList";
import { describeProfile, useStore } from "@/lib/store";
import { overall } from "@/lib/grades";
import { activePet, claimGoal, freshen, goals, petBoost, playerLevel, RARITY_STYLE, species } from "@/lib/game";
import { useToday } from "@/lib/useToday";

export default function Home() {
  return (
    <AppShell page="/home">
      <Dashboard />
    </AppShell>
  );
}

const PLAY = [
  { href: "/practice", emoji: "📚", title: "Practice", body: "Quick quizzes, big XP", tone: "from-emerald-400 to-green-500", edge: "border-green-700" },
  { href: "/speed-race", emoji: "⚡", title: "Speed Race", body: "Race your mates", tone: "from-orange-400 to-red-500", edge: "border-red-700" },
  { href: "/exam", emoji: "🎯", title: "Exam Mode", body: "Timed and serious", tone: "from-violet-500 to-purple-600", edge: "border-purple-800" },
  { href: "/pets", emoji: "🥚", title: "Pets", body: "Hatch and level up", tone: "from-pink-400 to-rose-500", edge: "border-rose-700" },
  { href: "/store", emoji: "🛍️", title: "Pet Store", body: "Spend your XP", tone: "from-teal-400 to-cyan-500", edge: "border-cyan-700" },
  { href: "/leaderboard", emoji: "🏆", title: "Leaderboard", body: "Top the ladder", tone: "from-amber-400 to-orange-500", edge: "border-orange-700" },
];

const TOOLS = [
  { href: "/grades", emoji: "⚖️", title: "Grades & Weights" },
  { href: "/due-dates", emoji: "📅", title: "Due Dates" },
  { href: "/achievements", emoji: "🏅", title: "Achievements" },
  { href: "/groups", emoji: "👯", title: "Study Groups" },
];

function Dashboard() {
  const { data, setGame } = useStore();
  const today = useToday();
  const profile = data.profile!;
  const g = freshen(data.game);
  const lvl = playerLevel(g.xpTotal);
  const pet = activePet(g);
  const petInfo = pet ? species(pet.speciesId) : null;
  const { gpa } = overall(data.units);
  const upcoming = upcomingItems(data.units);
  const goalList = today ? goals(data.game) : [];
  const readyEggs = g.eggs.length;

  return (
    <div className="space-y-7">
      {/* Hero */}
      <section className="animate-pop relative overflow-hidden rounded-[2rem] border-b-[6px] border-violet-900 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 p-6 text-white sm:p-8">
        <span className="pointer-events-none absolute -right-6 -top-6 text-[9rem] opacity-10">⭐</span>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="pill bg-white/20 text-left text-white">{describeProfile(profile)}</p>
            <h1 className="mt-3 text-3xl font-bold sm:text-5xl">G&apos;day, {profile.name}! 👋</h1>
            <p className="mt-1 font-semibold text-white/90">
              {g.streak > 0 ? `You're on a ${g.streak}-day streak. Keep it alive! 🔥` : "Answer a question today to start a streak! 🔥"}
            </p>
            <div className="mt-5 max-w-md">
              <div className="mb-1 flex items-end justify-between">
                <span className="font-display text-2xl font-bold">⭐ Level {lvl.level}</span>
                <span className="text-sm font-bold text-white/90">
                  {lvl.into} / {lvl.need} XP
                </span>
              </div>
              <div className="h-5 overflow-hidden rounded-full border-2 border-white/40 bg-black/20">
                <div className="bar-stripes h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-400" style={{ width: `${Math.max(4, (lvl.into / lvl.need) * 100)}%` }} />
              </div>
            </div>
          </div>
          <Link href="/pets" className="group flex flex-col items-center rounded-3xl bg-white/15 px-6 py-4 text-center backdrop-blur transition hover:bg-white/25">
            <span className="animate-float text-7xl drop-shadow-lg">{petInfo ? petInfo.emoji : "🥚"}</span>
            {pet && petInfo ? (
              <>
                <span className="font-display mt-2 text-lg font-bold">{petInfo.name}</span>
                <span className="text-xs font-bold text-white/85">
                  Lv {pet.level} · {petBoost(pet)}x XP
                </span>
                <span className={`pill mt-1 ${RARITY_STYLE[petInfo.rarity].badge}`}>{RARITY_STYLE[petInfo.rarity].label}</span>
              </>
            ) : (
              <>
                <span className="font-display mt-2 text-lg font-bold">No pet yet</span>
                <span className="text-xs font-bold text-white/85">{readyEggs ? "Hatch your egg!" : "Earn XP to buy an egg"}</span>
              </>
            )}
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <BigStat emoji="🔥" value={String(g.streak)} label="day streak" tone="text-orange-500" />
        <BigStat emoji="⚡" value={g.xpTotal.toLocaleString()} label="total XP" tone="text-amber-500" />
        <BigStat emoji="🥚" value={String(g.eggs.length)} label={g.eggs.length === 1 ? "egg waiting" : "eggs waiting"} tone="text-pink-500" />
        <BigStat emoji="🎓" value={gpa === null ? "—" : gpa.toFixed(2)} label="GPA (out of 7)" tone="text-violet-600" />
      </section>

      {/* Quests */}
      <section>
        <h2 className="mb-3 text-2xl font-bold">🎯 Today&apos;s quests</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {goalList.map((gl) => {
            const done = gl.current >= gl.target;
            const pct = Math.min(100, (gl.current / gl.target) * 100);
            return (
              <div key={gl.id} className={`card p-5 ${done && !gl.claimed ? "border-amber-300 bg-amber-50" : ""}`}>
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-bold">
                    {gl.id === "daily" ? "☀️ Earn 300 XP today" : "🗓️ Earn 2,000 XP this week"}
                  </p>
                  <span className={`pill ${RARITY_STYLE[gl.reward].badge}`}>🥚 {RARITY_STYLE[gl.reward].label}</span>
                </div>
                <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${done ? "bg-gradient-to-r from-amber-300 to-orange-400" : "bg-gradient-to-r from-emerald-400 to-green-500"}`}
                    style={{ width: `${Math.max(pct, 3)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm font-bold text-slate-500">
                  <span>
                    {Math.min(gl.current, gl.target).toLocaleString()} / {gl.target.toLocaleString()} XP
                  </span>
                  {gl.claimed ? (
                    <span className="text-emerald-600">Claimed ✓</span>
                  ) : done ? (
                    <button onClick={() => setGame((x) => claimGoal(x, gl))} className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-1.5 text-sm text-white">
                      Claim egg! 🎁
                    </button>
                  ) : (
                    <span>{gl.id === "daily" ? "Resets at midnight" : "Resets Monday"}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Play */}
      <section>
        <h2 className="mb-3 text-2xl font-bold">🎮 Let&apos;s play</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {PLAY.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className={`group relative overflow-hidden rounded-3xl border-b-[6px] ${p.edge} bg-gradient-to-br ${p.tone} p-5 text-white transition hover:-translate-y-0.5`}
            >
              <span className="block text-4xl transition group-hover:scale-110 group-hover:-rotate-6">{p.emoji}</span>
              <span className="font-display mt-2 block text-xl font-bold">{p.title}</span>
              <span className="block text-sm font-semibold text-white/90">{p.body}</span>
              <span className="pointer-events-none absolute -bottom-4 -right-2 text-7xl opacity-15">{p.emoji}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Deadlines + tools */}
      <section className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl font-bold">⏰ Coming up</h2>
            <Link href="/due-dates" className="text-sm font-extrabold text-violet-600 hover:underline">
              See all →
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="card p-6 text-center">
              <p className="text-4xl">🏖️</p>
              <p className="mt-2 font-bold text-slate-600">Nothing due. Living the dream!</p>
              <Link href="/due-dates" className="mt-2 inline-block text-sm font-extrabold text-violet-600 hover:underline">
                Add a due date
              </Link>
            </div>
          ) : (
            <ul className="space-y-2">
              {upcoming.slice(0, 5).map(({ unit, a }) => {
                const d = today ? daysUntil(a.dueDate, today) : 99;
                const tone = d < 0 ? "border-red-300 bg-red-50" : d <= 3 ? "border-amber-300 bg-amber-50" : "";
                return (
                  <li key={a.id} className={`card flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 ${tone}`}>
                    <span className="text-2xl">{d < 0 ? "🚨" : d <= 3 ? "⏳" : "📌"}</span>
                    <span className="min-w-0 flex-1 basis-40 truncate">
                      <span className="pill mr-1 bg-violet-100 text-violet-700">{unit.code || "UNIT"}</span>
                      <span className="font-bold">{a.name || "Assessment"}</span>
                      {a.weight > 0 && <span className="text-sm text-slate-400"> · {a.weight}%</span>}
                    </span>
                    <DueLabel due={a.dueDate} today={today} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <h2 className="mb-3 text-2xl font-bold">🧰 Study tools</h2>
          <div className="grid grid-cols-2 gap-3">
            {TOOLS.map((t) => (
              <Link key={t.href} href={t.href} className="card flex flex-col items-center gap-1 p-4 text-center transition hover:-translate-y-0.5 hover:border-violet-300">
                <span className="text-3xl">{t.emoji}</span>
                <span className="text-sm font-extrabold">{t.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <p className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
        <ShieldCheck size={14} /> UniMate is for learning. No answers for graded assessments.
      </p>
    </div>
  );
}

function BigStat({ emoji, value, label, tone }: { emoji: string; value: string; label: string; tone: string }) {
  return (
    <div className="card flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-center sm:gap-3">
      <span className="text-3xl sm:text-4xl">{emoji}</span>
      <div className="min-w-0">
        <p className={`font-display text-3xl font-bold leading-none ${tone}`}>{value}</p>
        <p className="mt-1 truncate text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
      </div>
    </div>
  );
}
