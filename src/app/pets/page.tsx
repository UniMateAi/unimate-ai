"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Lock, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EggIcon } from "@/components/EggIcon";
import { useStore } from "@/lib/store";
import {
  eggReady,
  hatch,
  HATCH,
  PET_BOOST,
  PET_SELL,
  RARITIES,
  RARITY_STYLE,
  sellPet,
  species,
  SPECIES,
  type PetSpecies,
} from "@/lib/game";

export default function Pets() {
  return (
    <AppShell page="/pets">
      <PetsView />
    </AppShell>
  );
}

function PetsView() {
  const { data, setGame } = useStore();
  const g = data.game;
  const [tab, setTab] = useState<"mine" | "collection">("mine");
  const [justHatched, setJustHatched] = useState<PetSpecies | null>(null);
  const [now] = useState(() => Date.now());

  function doHatch(id: string) {
    const r = hatch(g, id);
    if (!r) return;
    setJustHatched(r.pet);
    setGame(() => r.game);
  }

  const owned = new Set(g.pets.map((p) => p.speciesId));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
        {(["mine", "collection"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md py-1.5 font-medium ${tab === t ? "bg-white shadow-sm" : "text-slate-500"}`}>
            {t === "mine" ? "My pets & eggs" : "Collection"}
          </button>
        ))}
      </div>

      {justHatched && (
        <div className={`rounded-2xl border-2 p-6 text-center ${RARITY_STYLE[justHatched.rarity].border} ${RARITY_STYLE[justHatched.rarity].bg}`}>
          <p className="text-sm font-medium text-slate-600">Your egg hatched!</p>
          <p className="mt-2 text-6xl">{justHatched.emoji}</p>
          <p className="mt-2 text-xl font-bold">{justHatched.name}</p>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${RARITY_STYLE[justHatched.rarity].badge}`}>
            {RARITY_STYLE[justHatched.rarity].label}
          </span>
          <p className="mt-2 text-xs text-slate-500">{PET_BOOST[justHatched.rarity]}x XP in Practice Mode</p>
          <button onClick={() => setJustHatched(null)} className="mt-3 text-sm font-medium text-emerald-700 hover:underline">
            Nice!
          </button>
        </div>
      )}

      {tab === "mine" ? (
        <>
          <p className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
            <Info size={14} /> Your best pet boosts XP in Practice Mode. Pet powers are off in Exam Mode to keep it fair.
          </p>

          <section>
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Sparkles size={18} className="text-purple-500" /> Your Pets ({g.pets.length})
            </h2>
            {g.pets.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No pets yet. Hatch an egg to get your first one.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {g.pets.map((p) => {
                  const s = species(p.speciesId);
                  return (
                    <div key={p.id} className={`rounded-xl border-2 bg-white p-3 ${RARITY_STYLE[s.rarity].border}`}>
                      <div className={`grid h-24 place-items-center rounded-lg text-5xl ${RARITY_STYLE[s.rarity].bg}`}>{s.emoji}</div>
                      <div className="mt-2 flex items-center justify-between">
                        <p className="font-semibold">{s.name}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${RARITY_STYLE[s.rarity].badge}`}>{RARITY_STYLE[s.rarity].label}</span>
                      </div>
                      <p className="text-xs text-amber-600">⚡ {PET_BOOST[s.rarity]}x XP</p>
                      <button
                        onClick={() => {
                          if (confirm(`Sell ${s.name} for ${PET_SELL[s.rarity]} XP?`)) setGame((x) => sellPet(x, p.id));
                        }}
                        className="mt-2 w-full rounded-md border border-slate-200 py-1 text-xs text-slate-500 hover:bg-slate-50"
                      >
                        Sell for {PET_SELL[s.rarity]} XP
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 font-semibold">Eggs ({g.eggs.length})</h2>
            {g.eggs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No eggs.{" "}
                <Link href="/store" className="font-medium text-emerald-700 hover:underline">
                  Buy one in the Pet Store
                </Link>{" "}
                or earn them from goals and achievements.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {g.eggs.map((e) => {
                  const ready = eggReady(e, now);
                  const need = HATCH[e.rarity];
                  const hoursLeft = Math.max(0, need.hours - (now - e.boughtAt) / 3600_000);
                  return (
                    <div key={e.id} className={`rounded-xl border-2 bg-white p-3 ${RARITY_STYLE[e.rarity].border}`}>
                      <div className={`grid h-24 place-items-center rounded-lg ${RARITY_STYLE[e.rarity].bg}`}>
                        <EggIcon rarity={e.rarity} />
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <p className="font-semibold">{RARITY_STYLE[e.rarity].label} Egg</p>
                      </div>
                      {ready ? (
                        <button onClick={() => doHatch(e.id)} className="mt-2 w-full rounded-md bg-gradient-to-r from-pink-500 to-rose-500 py-1.5 text-xs font-semibold text-white">
                          Hatch! 🐣
                        </button>
                      ) : (
                        <>
                          <div className="mt-2 h-1.5 rounded-full bg-slate-200">
                            <div className="h-1.5 rounded-full bg-pink-500" style={{ width: `${(e.progress / need.correct) * 100}%` }} />
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {e.progress}/{need.correct} correct · or {hoursLeft.toFixed(1)}h
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold">Collection Progress</h1>
                <p className="text-sm text-pink-50">Catch them all by hatching eggs!</p>
              </div>
              <span className="rounded-xl bg-white/20 px-4 py-2 text-2xl font-bold">{Math.round((owned.size / SPECIES.length) * 100)}%</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/30">
              <div className="h-2 rounded-full bg-white" style={{ width: `${(owned.size / SPECIES.length) * 100}%` }} />
            </div>
          </section>
          {RARITIES.map((r) => {
            const list = SPECIES.filter((s) => s.rarity === r);
            return (
              <section key={r}>
                <h2 className="mb-3 font-semibold">
                  {RARITY_STYLE[r].label} Pets{" "}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${RARITY_STYLE[r].badge}`}>
                    {list.filter((s) => owned.has(s.id)).length}/{list.length}
                  </span>
                </h2>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
                  {list.map((s) => {
                    const have = owned.has(s.id);
                    return (
                      <div key={s.id} className={`rounded-xl border bg-white p-3 text-center ${have ? RARITY_STYLE[r].border : "border-slate-100 opacity-60"}`}>
                        <div className="grid h-12 place-items-center text-3xl">{have ? s.emoji : <Lock size={20} className="text-slate-400" />}</div>
                        <p className="mt-1 text-xs font-medium">{have ? s.name : "???"}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
