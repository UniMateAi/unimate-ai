"use client";

import Link from "next/link";
import { Award, BookOpen, Info, Target, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EggIcon } from "@/components/EggIcon";
import { useStore } from "@/lib/store";
import { buyEgg, EGG_BLURB, EGG_PRICE, EGG_TYPES, HATCH, ODDS, RARITIES, RARITY_STYLE } from "@/lib/game";

export default function Store() {
  return (
    <AppShell page="/store">
      <StoreView />
    </AppShell>
  );
}

function StoreView() {
  const { data, setGame } = useStore();
  const balance = data.game.xpBalance;

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 p-6 text-white">
        <div>
          <p className="text-sm text-pink-50">Your balance</p>
          <p className="flex items-center gap-1 text-3xl font-bold">
            <Zap size={26} /> {balance.toLocaleString()} XP
          </p>
        </div>
        <span className="text-4xl">💰</span>
      </section>

      <p className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
        <Info size={14} /> Spend XP on eggs. Each egg hatches after a number of correct answers in Practice Mode or a wait, whichever comes first. Rarer eggs take longer.
      </p>

      <section>
        <h2 className="mb-3 font-semibold">Available Eggs</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EGG_TYPES.map((r) => {
            const price = EGG_PRICE[r];
            const short = price - balance;
            return (
              <div key={r} className={`overflow-hidden rounded-3xl border-2 border-b-[5px] bg-white ${RARITY_STYLE[r].border}`}>
                <div className={`grid h-28 place-items-center ${RARITY_STYLE[r].bg}`}>
                  <EggIcon rarity={r} size={52} />
                </div>
                <div className="space-y-2 p-4">
                  <p className="font-display text-lg font-bold">{RARITY_STYLE[r].label} Egg</p>
                  <p className="text-xs text-slate-500">{EGG_BLURB[r]}</p>
                  <p className="text-[11px] text-slate-500">
                    Hatches after {HATCH[r].correct} correct answers or {HATCH[r].hours}h
                  </p>
                  <div className="rounded-lg bg-slate-50 p-2 text-[11px]">
                    <p className="mb-1 font-semibold text-slate-600">Odds</p>
                    {RARITIES.map((pr, k) =>
                      ODDS[r][k] > 0 ? (
                        <div key={pr} className="flex justify-between">
                          <span className={pr === "extinct" ? "font-semibold text-red-600" : "text-slate-600"}>{RARITY_STYLE[pr].label}</span>
                          <span className="font-mono">{ODDS[r][k]}%</span>
                        </div>
                      ) : null,
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-sm font-bold text-amber-600">
                      <Zap size={14} /> {price.toLocaleString()}
                    </span>
                    {short > 0 ? (
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500">Need {short.toLocaleString()} XP</span>
                    ) : (
                      <button
                        onClick={() => setGame((g) => buyEgg(g, r) ?? g)}
                        className="rounded-md bg-gradient-to-r from-purple-500 to-pink-500 px-3 py-1 text-xs font-semibold text-white"
                      >
                        Buy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="mb-3 text-sm font-semibold">How to earn more XP</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Link href="/practice" className="flex items-center gap-2 rounded-lg bg-white p-3 text-sm">
            <BookOpen size={16} className="text-green-600" /> Practice Mode <span className="ml-auto text-xs text-slate-500">+20 per correct</span>
          </Link>
          <Link href="/home" className="flex items-center gap-2 rounded-lg bg-white p-3 text-sm">
            <Target size={16} className="text-purple-600" /> Daily and weekly goals
          </Link>
          <Link href="/achievements" className="flex items-center gap-2 rounded-lg bg-white p-3 text-sm">
            <Award size={16} className="text-amber-600" /> Achievements
          </Link>
        </div>
      </section>
    </div>
  );
}
