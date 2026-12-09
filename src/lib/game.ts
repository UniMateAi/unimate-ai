// XP, streaks, goals, eggs and pets. All pure functions on plain data,
// so they're easy to test and save.

import { newId } from "./grades";

// ---------- Questions ----------

export type Question = {
  id: string;
  prompt: string;
  options: string[]; // 2 to 4 options. True/false is ["True", "False"].
  answer: number; // index of the correct option
  explanation: string;
};

export type QuestionSet = {
  id: string;
  unitId: string;
  title: string;
  questions: Question[];
  sharedId?: string; // set when copied from, or shared to, the community library
};

// ---------- Eggs and pets ----------

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export const RARITY_STYLE: Record<Rarity, { label: string; badge: string; bg: string; border: string }> = {
  common: { label: "Common", badge: "bg-slate-100 text-slate-600", bg: "bg-slate-100", border: "border-slate-200" },
  uncommon: { label: "Uncommon", badge: "bg-green-100 text-green-700", bg: "bg-green-50", border: "border-green-200" },
  rare: { label: "Rare", badge: "bg-blue-100 text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  epic: { label: "Epic", badge: "bg-purple-100 text-purple-700", bg: "bg-purple-50", border: "border-purple-200" },
  legendary: { label: "Legendary", badge: "bg-amber-100 text-amber-700", bg: "bg-amber-50", border: "border-amber-300" },
};

export const EGG_PRICE: Record<Rarity, number> = { common: 500, uncommon: 1500, rare: 3500, epic: 7500, legendary: 15000 };
export const EGG_BLURB: Record<Rarity, string> = {
  common: "The most affordable egg, with a chance at any rarity",
  uncommon: "Better odds for higher rarity pets",
  rare: "Higher chances for rare and epic pets",
  epic: "Great odds for epic and legendary pets",
  legendary: "Best odds for legendary pets",
};
// XP boost a pet gives in Practice Mode (never in Exam Mode).
export const PET_BOOST: Record<Rarity, number> = { common: 1.05, uncommon: 1.15, rare: 1.25, epic: 1.4, legendary: 1.6 };
// XP you get back when you sell a pet.
export const PET_SELL: Record<Rarity, number> = { common: 100, uncommon: 300, rare: 800, epic: 2000, legendary: 5000 };

export const HATCH_CORRECT = 50; // correct practice answers to hatch an egg
export const HATCH_HOURS = 3; // or this many hours, whichever is first

export type PetSpecies = { id: string; name: string; emoji: string; rarity: Rarity };

const P = (rarity: Rarity, list: [string, string][]): PetSpecies[] =>
  list.map(([emoji, name]) => ({ id: `${rarity}-${name.toLowerCase()}`, name, emoji, rarity }));

export const SPECIES: PetSpecies[] = [
  ...P("common", [["🐶", "Biscuit"], ["🐱", "Mochi"], ["🐭", "Squeak"], ["🐹", "Nibbles"], ["🐰", "Hops"], ["🐸", "Ribbit"], ["🐔", "Clucky"], ["🐧", "Waddles"], ["🐤", "Peep"], ["🐌", "Shelly"], ["🐞", "Dotty"], ["🐟", "Bubbles"], ["🐢", "Tank"], ["🐑", "Woolly"], ["🐷", "Truffle"]]),
  ...P("uncommon", [["🦊", "Foxy"], ["🐨", "Sleepy"], ["🐬", "Flipper"], ["🐳", "Blubber"], ["🦘", "Joey"], ["🐼", "Bamboo"], ["🦉", "Hoot"], ["🦔", "Spike"], ["🦦", "Otto"], ["🐙", "Inky"]]),
  ...P("rare", [["🦬", "Mighty"], ["🦩", "Flamingo"], ["🐺", "Howl"], ["🦜", "Polly"], ["🦭", "Sealy"], ["🦈", "Chomp"], ["🐆", "Dash"]]),
  ...P("epic", [["🪿", "Honker"], ["🦄", "Sparkle"], ["🦖", "Rex"], ["🦅", "Soar"], ["🐲", "Ember"]]),
  ...P("legendary", [["🐯", "Royal"], ["🐉", "Drakon"], ["🦁", "Leo"]]),
];

// Chance of each pet rarity for each egg type (adds to 1).
const ODDS: Record<Rarity, number[]> = {
  common: [0.7, 0.22, 0.06, 0.018, 0.002],
  uncommon: [0.35, 0.45, 0.15, 0.045, 0.005],
  rare: [0.1, 0.3, 0.45, 0.13, 0.02],
  epic: [0, 0.1, 0.35, 0.47, 0.08],
  legendary: [0, 0, 0.15, 0.45, 0.4],
};

export type Egg = { id: string; rarity: Rarity; progress: number; boughtAt: number };
export type Pet = { id: string; speciesId: string; hatchedAt: number };

export function rollPet(egg: Rarity, rand = Math.random): PetSpecies {
  const r = rand();
  let acc = 0;
  let rarity: Rarity = "common";
  for (let i = 0; i < RARITIES.length; i++) {
    acc += ODDS[egg][i];
    if (r < acc) {
      rarity = RARITIES[i];
      break;
    }
  }
  const pool = SPECIES.filter((s) => s.rarity === rarity);
  return pool[Math.floor(rand() * pool.length)];
}

export function species(id: string) {
  return SPECIES.find((s) => s.id === id)!;
}

export function eggReady(egg: Egg, now: number) {
  return egg.progress >= HATCH_CORRECT || now - egg.boughtAt >= HATCH_HOURS * 3600_000;
}

// ---------- Player state ----------

export type Game = {
  xpTotal: number; // all XP ever earned (leaderboards)
  xpBalance: number; // XP you can spend in the store
  streak: number;
  lastStudyDay: string; // "YYYY-MM-DD"
  dayKey: string;
  dayXp: number;
  weekKey: string;
  weekXp: number;
  answered: number;
  correct: number;
  examsTaken: number;
  studySeconds: number;
  petsSold: number;
  petsHatched: number;
  racesWon: number;
  eggs: Egg[];
  pets: Pet[];
  claimed: string[]; // achievement ids
  goalsClaimed: string[]; // e.g. "day:2026-12-09", "week:2026-W50"
};

export const newGame = (): Game => ({
  xpTotal: 0,
  xpBalance: 0,
  streak: 0,
  lastStudyDay: "",
  dayKey: "",
  dayXp: 0,
  weekKey: "",
  weekXp: 0,
  answered: 0,
  correct: 0,
  examsTaken: 0,
  studySeconds: 0,
  petsSold: 0,
  petsHatched: 0,
  racesWon: 0,
  eggs: [],
  pets: [],
  claimed: [],
  goalsClaimed: [],
});

export const DAILY_GOAL = 300;
export const WEEKLY_GOAL = 2000;

export function dayKey(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Monday-start week key, e.g. "2026-12-07".
export function weekKey(d: Date) {
  const local = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (local.getDay() + 6) % 7; // Mon = 0
  local.setDate(local.getDate() - dow);
  return dayKey(local);
}

// Roll daily/weekly counters over when the day or week changes.
export function freshen(g: Game, now = new Date()): Game {
  const dk = dayKey(now);
  const wk = weekKey(now);
  let next = g;
  if (g.dayKey !== dk) next = { ...next, dayKey: dk, dayXp: 0 };
  if (g.weekKey !== wk) next = { ...next, weekKey: wk, weekXp: 0 };
  // Streak breaks if you missed a whole day.
  if (next.lastStudyDay) {
    const gap = Math.round((Date.parse(dk) - Date.parse(next.lastStudyDay)) / 86400000);
    if (gap > 1 && next.streak !== 0) next = { ...next, streak: 0 };
  }
  return next;
}

export function bestPetBoost(g: Game) {
  return g.pets.reduce((best, p) => Math.max(best, PET_BOOST[species(p.speciesId).rarity]), 1);
}

export function bestPet(g: Game) {
  let top: Pet | null = null;
  for (const p of g.pets) if (!top || PET_BOOST[species(p.speciesId).rarity] > PET_BOOST[species(top.speciesId).rarity]) top = p;
  return top;
}

// Record one answered question. Practice gets the pet boost; exams don't.
export function recordAnswer(g0: Game, correct: boolean, mode: "practice" | "exam" | "race", now = new Date()): { game: Game; xp: number } {
  const g = freshen(g0, now);
  const base = 5 + (correct ? 15 : 0);
  const xp = Math.round(mode === "practice" ? base * bestPetBoost(g) : base);
  const dk = dayKey(now);
  let streak = g.streak;
  if (g.lastStudyDay !== dk) {
    const gap = g.lastStudyDay ? Math.round((Date.parse(dk) - Date.parse(g.lastStudyDay)) / 86400000) : 99;
    streak = gap === 1 ? streak + 1 : 1;
  }
  const eggs = correct && mode === "practice" ? g.eggs.map((e) => ({ ...e, progress: Math.min(HATCH_CORRECT, e.progress + 1) })) : g.eggs;
  return {
    xp,
    game: {
      ...g,
      xpTotal: g.xpTotal + xp,
      xpBalance: g.xpBalance + xp,
      dayXp: g.dayXp + xp,
      weekXp: g.weekXp + xp,
      answered: g.answered + 1,
      correct: g.correct + (correct ? 1 : 0),
      streak,
      lastStudyDay: dk,
      eggs,
    },
  };
}

export function addEgg(g: Game, rarity: Rarity, now = Date.now()): Game {
  return { ...g, eggs: [...g.eggs, { id: newId(), rarity, progress: 0, boughtAt: now }] };
}

export function buyEgg(g: Game, rarity: Rarity, now = Date.now()): Game | null {
  if (g.xpBalance < EGG_PRICE[rarity]) return null;
  return addEgg({ ...g, xpBalance: g.xpBalance - EGG_PRICE[rarity] }, rarity, now);
}

export function hatch(g: Game, eggId: string, now = Date.now(), rand = Math.random): { game: Game; pet: PetSpecies } | null {
  const egg = g.eggs.find((e) => e.id === eggId);
  if (!egg || !eggReady(egg, now)) return null;
  const pet = rollPet(egg.rarity, rand);
  return {
    pet,
    game: { ...g, petsHatched: g.petsHatched + 1, eggs: g.eggs.filter((e) => e.id !== eggId), pets: [...g.pets, { id: newId(), speciesId: pet.id, hatchedAt: now }] },
  };
}

export function sellPet(g: Game, petId: string): Game {
  const p = g.pets.find((x) => x.id === petId);
  if (!p) return g;
  const xp = PET_SELL[species(p.speciesId).rarity];
  return { ...g, pets: g.pets.filter((x) => x.id !== petId), xpBalance: g.xpBalance + xp, petsSold: g.petsSold + 1 };
}

// ---------- Goals ----------

export type GoalStatus = { id: string; label: string; current: number; target: number; reward: Rarity; claimKey: string; claimed: boolean };

export function goals(g0: Game, now = new Date()): GoalStatus[] {
  const g = freshen(g0, now);
  const day = `day:${g.dayKey}`;
  const week = `week:${g.weekKey}`;
  return [
    { id: "daily", label: "Daily Goal", current: g.dayXp, target: DAILY_GOAL, reward: "common", claimKey: day, claimed: g.goalsClaimed.includes(day) },
    { id: "weekly", label: "Weekly Goal", current: g.weekXp, target: WEEKLY_GOAL, reward: "rare", claimKey: week, claimed: g.goalsClaimed.includes(week) },
  ];
}

export function claimGoal(g: Game, goal: GoalStatus): Game {
  if (goal.claimed || goal.current < goal.target) return g;
  // keep the list short: only the last ~20 claims matter
  return addEgg({ ...g, goalsClaimed: [...g.goalsClaimed.slice(-20), goal.claimKey] }, goal.reward);
}
