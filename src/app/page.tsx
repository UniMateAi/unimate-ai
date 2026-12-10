import Link from "next/link";
import { Logo } from "@/components/Logo";
import { supabase } from "@/lib/supabase";

const features = [
  { emoji: "🎯", title: "Know what you need", body: "Pick HD, D, CR or P and see the exact mark you need on what's left.", tone: "bg-emerald-100" },
  { emoji: "📅", title: "Never miss a deadline", body: "Every due date across every unit, in one place.", tone: "bg-sky-100" },
  { emoji: "⚡", title: "Earn XP for studying", body: "Quizzes, streaks, daily quests and a leaderboard for your uni.", tone: "bg-amber-100" },
  { emoji: "🐉", title: "Hatch pets", body: "Spend XP on eggs. Collect, level up and find the extinct dragon.", tone: "bg-pink-100" },
];

export default function Landing() {
  const start = supabase ? "/login" : "/onboarding";
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex gap-2">
          <Link href={supabase ? "/login" : "/home"} className="rounded-xl px-4 py-2 text-sm font-extrabold text-violet-700 hover:bg-violet-100">
            Log in
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        <section className="grid items-center gap-10 py-12 sm:py-20 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="pill bg-violet-100 text-violet-700">🇦🇺 Free for every degree at every Aussie uni</p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.05] sm:text-6xl">
              Turn uni into a <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-400 bg-clip-text text-transparent">game you win.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg font-semibold text-slate-600">
              Track your marks, weights and due dates. See what you need for the grade you want. Earn XP, keep your streak and hatch pets while you study.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={start} className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-7 py-4 text-lg text-white">
                Start playing free →
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="animate-pop rounded-[2rem] border-b-[6px] border-violet-900 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 p-6 text-white">
              <div className="flex items-center justify-between">
                <span className="font-display text-2xl font-bold">⭐ Level 7</span>
                <span className="pill bg-white/20">🔥 12 days</span>
              </div>
              <div className="mt-3 h-4 overflow-hidden rounded-full bg-black/20">
                <div className="bar-stripes h-full w-2/3 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400" />
              </div>
              <div className="mt-6 text-center">
                <span className="animate-float inline-block text-8xl">🦊</span>
                <p className="font-display mt-1 text-xl font-bold">Foxy · Lv 5</p>
              </div>
            </div>
            <div className="card absolute -bottom-6 -left-6 rotate-[-4deg] px-4 py-3">
              <p className="text-xs font-bold text-slate-500">You need on the final</p>
              <p className="font-display text-3xl font-bold text-emerald-600">68% for a D</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 pb-20 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card p-5">
              <div className={`grid h-14 w-14 place-items-center rounded-2xl text-3xl ${f.tone}`}>{f.emoji}</div>
              <h2 className="mt-3 text-lg font-bold">{f.title}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">{f.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="py-6 text-center text-xs font-semibold text-slate-400">UniMate AI · Made in Sydney by a uni student, for uni students</footer>
    </div>
  );
}
