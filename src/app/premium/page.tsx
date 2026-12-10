"use client";

import { Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { FREE_LIMITS, PRICES, usage } from "@/lib/plan";

export default function Premium() {
  return (
    <AppShell page="/premium">
      <PremiumView />
    </AppShell>
  );
}

const ROWS: [string, string, string][] = [
  ["Grades, weights and due dates", "Unlimited", "Unlimited"],
  ["Practice questions", `${FREE_LIMITS.questionsPerDay} a day`, "Unlimited"],
  ["Exam Mode", `${FREE_LIMITS.examsPerWeek} a week`, "Unlimited"],
  ["AI questions from your notes", `${FREE_LIMITS.uploadsPerMonth} uploads a month`, "Unlimited"],
  ["Pets, XP, streaks and quests", "✓", "✓"],
  ["Leaderboards, groups and Speed Race", "✓", "✓"],
];

function PremiumView() {
  const { data, isPremium } = useStore();
  const u = usage(data.game);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-[2rem] border-b-[6px] border-violet-900 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 p-8 text-center text-white">
        <p className="text-6xl">👑</p>
        <h1 className="mt-2 text-4xl font-bold">UniMate Premium</h1>
        <p className="mt-1 font-semibold text-white/90">Unlimited questions, exams and AI study sets from your own notes.</p>
        {isPremium && <p className="pill mt-3 bg-white text-violet-700">You&apos;re Premium! 🎉</p>}
      </section>

      {!isPremium && (
        <section className="card p-5">
          <h2 className="text-lg font-bold">Your free plan</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <Left n={u.questionsLeft} of={FREE_LIMITS.questionsPerDay} label="questions left today" />
            <Left n={u.examsLeft} of={FREE_LIMITS.examsPerWeek} label="exams left this week" />
            <Left n={u.uploadsLeft} of={FREE_LIMITS.uploadsPerMonth} label="AI uploads left this month" />
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left">
              <th className="p-4" />
              <th className="font-display p-4 text-base">Free</th>
              <th className="font-display p-4 text-base text-violet-700">Premium 👑</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([f, free, prem]) => (
              <tr key={f} className="border-t border-slate-100">
                <td className="p-4 font-bold">{f}</td>
                <td className="p-4 text-slate-600">{free}</td>
                <td className="p-4 font-bold text-violet-700">{prem}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <PriceCard title="Monthly" price={PRICES.monthly} per="/month" note="Cancel any time" />
        <PriceCard title="Yearly" price={PRICES.yearly} per="/year" note="Best value: save 50%" highlight />
      </section>
      <p className="text-center text-sm font-semibold text-slate-500">Payments are being set up. Premium will be available very soon!</p>
    </div>
  );
}

function Left({ n, of, label }: { n: number; of: number; label: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className={`font-display text-3xl font-bold ${n === 0 ? "text-red-500" : "text-violet-600"}`}>
        {n}
        <span className="text-base text-slate-400">/{of}</span>
      </p>
      <p className="text-xs font-bold text-slate-500">{label}</p>
    </div>
  );
}

function PriceCard({ title, price, per, note, highlight }: { title: string; price: string; per: string; note: string; highlight?: boolean }) {
  return (
    <div className={`card p-6 text-center ${highlight ? "border-violet-400" : ""}`}>
      {highlight && <span className="pill bg-violet-600 text-white">Most popular</span>}
      <p className="font-display mt-2 text-lg font-bold">{title}</p>
      <p className="font-display text-4xl font-bold text-violet-700">
        {price}
        <span className="text-base text-slate-400">{per}</span>
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-500">{note}</p>
      <ul className="mt-3 space-y-1 text-left text-sm font-semibold">
        {["Unlimited practice questions", "Unlimited exams", "Unlimited AI study sets"].map((x) => (
          <li key={x} className="flex items-center gap-2">
            <Check size={15} className="text-emerald-500" /> {x}
          </li>
        ))}
      </ul>
      <button disabled className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 py-3 text-white opacity-60">
        Coming soon
      </button>
    </div>
  );
}
