"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Lock, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EggIcon } from "@/components/EggIcon";
import { useStore } from "@/lib/store";
import {
  activePet,
  buyLevel,
  equip,
  levelCost,
  MAX_LEVEL,
  merge,
  petBoost,
  petXpToLevel,
  POWERS,
  speciesPowers,
  type DuplicateMode,
  type HatchResult,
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
  const [hatched, setHatched] = useState<HatchResult | null>(null);
  const justHatched = hatched?.pet ?? null;
  const [now] = useState(() => Date.now());

  function doHatch(id: string) {
    const r = hatch(g, id);
    if (!r) return;
    setHatched(r);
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
          {hatched?.outcome === "sold" && <p className="mt-1 text-sm font-medium text-amber-700">Duplicate auto-sold for {hatched.xp} XP</p>}
          {hatched?.outcome === "merged" && <p className="mt-1 text-sm font-medium text-emerald-700">Duplicate merged: your {justHatched.name} levelled up!</p>}
          {hatched?.outcome === "kept" && <p className="mt-1 text-sm text-slate-600">You already had one. Merge them to level up.</p>}
          <button onClick={() => setHatched(null)} className="mt-3 text-sm font-medium text-emerald-700 hover:underline">
            Nice!
          </button>
        </div>
      )}

      {tab === "mine" ? (
        <>
          <p className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
            <Info size={14} /> Your best pet boosts XP in Practice Mode. Pet powers are off in Exam Mode to keep it fair.
          </p>

          <div className="flex flex-wrap items-center gap-2 card px-4 py-3 text-sm">
            <span className="font-medium">When I hatch a duplicate:</span>
            {([
              ["keep", "Keep it"],
              ["sell", "Auto-sell"],
              ["merge", "Auto-merge (+1 level)"],
            ] as [DuplicateMode, string][]).map(([m, label]) => (
              <button
                key={m}
                onClick={() => setGame((x) => ({ ...x, duplicateMode: m }))}
                className={`rounded-full px-3 py-1 text-xs ${g.duplicateMode === m ? "bg-emerald-600 text-white" : "bg-slate-100 hover:bg-slate-200"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <section>
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Sparkles size={18} className="text-purple-500" /> Your Pets ({g.pets.length})
            </h2>
            {g.pets.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No pets yet. Hatch an egg to get your first one.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.pets.map((p) => (
                  <PetCard key={p.id} id={p.id} />
                ))}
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
                    <div key={e.id} className={`rounded-3xl border-2 border-b-[5px] bg-white p-3 ${RARITY_STYLE[e.rarity].border}`}>
                      <div className={`grid h-24 place-items-center rounded-lg ${RARITY_STYLE[e.rarity].bg}`}>
                        <EggIcon rarity={e.rarity} />
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <p className="font-display text-lg font-bold">{RARITY_STYLE[e.rarity].label} Egg</p>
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
                        {speciesPowers(s.id).length > 0 && (
                          <p className="mt-0.5 text-[10px] text-violet-600" title={speciesPowers(s.id).map((pw) => POWERS[pw].name).join(", ")}>
                            {speciesPowers(s.id).map((pw) => POWERS[pw].emoji).join(" ")}
                          </p>
                        )}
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

function PetCard({ id }: { id: string }) {
  const { data, setGame } = useStore();
  const g = data.game;
  const p = g.pets.find((x) => x.id === id)!;
  const s = species(p.speciesId);
  const active = activePet(g)?.id === p.id;
  const dupes = g.pets.filter((x) => x.id !== p.id && species(x.speciesId).id === s.id);
  const maxed = p.level >= MAX_LEVEL;
  const cost = levelCost(s.rarity, p.level);
  const powers = speciesPowers(s.id);

  return (
    <div className={`rounded-3xl border-2 border-b-[5px] bg-white p-3 ${active ? "border-emerald-400 ring-2 ring-emerald-100" : RARITY_STYLE[s.rarity].border}`}>
      <div className={`relative grid h-24 place-items-center rounded-lg text-5xl ${RARITY_STYLE[s.rarity].bg}`}>
        {s.emoji}
        {active && <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">Equipped</span>}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <p className="font-display text-lg font-bold">{s.name}</p>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${RARITY_STYLE[s.rarity].badge}`}>{RARITY_STYLE[s.rarity].label}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="font-semibold">Level {p.level}{maxed && " (max)"}</span>
        <span className="text-amber-600">⚡ {petBoost(p)}x XP</span>
      </div>
      {!maxed && (
        <>
          <div className="mt-1 h-1.5 rounded-full bg-slate-200">
            <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${(p.petXp / petXpToLevel(p.level)) * 100}%` }} />
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {p.petXp}/{petXpToLevel(p.level)} correct answers while equipped
          </p>
        </>
      )}
      {powers.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {powers.map((pw) => (
            <p key={pw} className="text-[11px] text-violet-700" title={POWERS[pw].description}>
              {POWERS[pw].emoji} <span className="font-semibold">{POWERS[pw].name}</span>: {POWERS[pw].description}
            </p>
          ))}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
        {!active && (
          <button onClick={() => setGame((x) => equip(x, p.id))} className="col-span-2 rounded-md bg-emerald-600 py-1.5 font-semibold text-white">
            Equip
          </button>
        )}
        {!maxed && (
          <button
            disabled={g.xpBalance < cost}
            onClick={() => setGame((x) => buyLevel(x, p.id) ?? x)}
            className="rounded-md border border-amber-200 bg-amber-50 py-1.5 font-medium text-amber-800 disabled:opacity-40"
            title={g.xpBalance < cost ? `You need ${cost - g.xpBalance} more XP` : ""}
          >
            Level up · {cost.toLocaleString()} XP
          </button>
        )}
        {!maxed && dupes.length > 0 && (
          <button onClick={() => setGame((x) => merge(x, p.id, dupes[0].id) ?? x)} className="rounded-md border border-violet-200 bg-violet-50 py-1.5 font-medium text-violet-800">
            Merge duplicate ({dupes.length})
          </button>
        )}
        <button
          onClick={() => {
            if (confirm(`Sell ${s.name} for ${PET_SELL[s.rarity]} XP?`)) setGame((x) => sellPet(x, p.id));
          }}
          className="rounded-md border border-slate-200 py-1.5 text-slate-500 hover:bg-slate-50"
        >
          Sell · {PET_SELL[s.rarity].toLocaleString()} XP
        </button>
      </div>
    </div>
  );
}
