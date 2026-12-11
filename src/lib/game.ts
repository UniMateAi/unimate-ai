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

// Egg types you can buy or earn.
export type EggType = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const EGG_TYPES: EggType[] = ["common", "uncommon", "rare", "epic", "legendary"];
// Pet rarities. "extinct" can only come out of an egg by luck.
export type Rarity = EggType | "extinct";
export const RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary", "extinct"];

export const RARITY_STYLE: Record<Rarity, { label: string; badge: string; bg: string; border: string }> = {
  common: { label: "Common", badge: "bg-slate-100 text-slate-600", bg: "bg-slate-100", border: "border-slate-200" },
  uncommon: { label: "Uncommon", badge: "bg-green-100 text-green-700", bg: "bg-green-50", border: "border-green-200" },
  rare: { label: "Rare", badge: "bg-blue-100 text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  epic: { label: "Epic", badge: "bg-purple-100 text-purple-700", bg: "bg-purple-50", border: "border-purple-200" },
  legendary: { label: "Legendary", badge: "bg-amber-100 text-amber-700", bg: "bg-amber-50", border: "border-amber-300" },
  extinct: { label: "Extinct", badge: "bg-gradient-to-r from-red-600 to-slate-900 text-white", bg: "bg-gradient-to-br from-red-100 to-slate-200", border: "border-red-500" },
};

export const EGG_PRICE: Record<EggType, number> = { common: 500, uncommon: 1500, rare: 3500, epic: 7500, legendary: 15000 };
export const EGG_BLURB: Record<EggType, string> = {
  common: "The most affordable egg, with a chance at any rarity",
  uncommon: "Better odds for higher rarity pets",
  rare: "Higher chances for rare and epic pets",
  epic: "Great odds for epic and legendary pets",
  legendary: "Best odds for legendary pets, and a 1% shot at an extinct one",
};
// XP boost a pet gives in Practice Mode (never in Exam Mode).
export const PET_BOOST: Record<Rarity, number> = { common: 1.05, uncommon: 1.15, rare: 1.25, epic: 1.4, legendary: 1.6, extinct: 2 };
// XP you get back when you sell a pet.
export const PET_SELL: Record<Rarity, number> = { common: 100, uncommon: 300, rare: 800, epic: 2000, legendary: 5000, extinct: 20000 };

// To hatch an egg: this many correct practice answers, or this many hours,
// whichever comes first. Rarer eggs take longer.
export const HATCH: Record<EggType, { correct: number; hours: number }> = {
  common: { correct: 20, hours: 1 },
  uncommon: { correct: 35, hours: 2 },
  rare: { correct: 50, hours: 4 },
  epic: { correct: 75, hours: 8 },
  legendary: { correct: 100, hours: 12 },
};

export type PetSpecies = { id: string; name: string; emoji: string; rarity: Rarity };

const P = (rarity: Rarity, list: [string, string][]): PetSpecies[] =>
  list.map(([emoji, name]) => ({ id: `${rarity}-${name.toLowerCase()}`, name, emoji, rarity }));

export const SPECIES: PetSpecies[] = [
  ...P("common", [["🐶", "Biscuit"], ["🐱", "Mochi"], ["🐭", "Squeak"], ["🐹", "Nibbles"], ["🐰", "Hops"], ["🐸", "Ribbit"], ["🐔", "Clucky"], ["🐧", "Waddles"], ["🐤", "Peep"], ["🐌", "Shelly"], ["🐞", "Dotty"], ["🐟", "Bubbles"], ["🐢", "Tank"], ["🐑", "Woolly"], ["🐷", "Truffle"]]),
  ...P("uncommon", [["🦊", "Foxy"], ["🐨", "Sleepy"], ["🐬", "Flipper"], ["🐳", "Blubber"], ["🦘", "Joey"], ["🐼", "Bamboo"], ["🦉", "Hoot"], ["🦔", "Spike"], ["🦦", "Otto"], ["🐙", "Inky"]]),
  ...P("rare", [["🦬", "Mighty"], ["🦩", "Flamingo"], ["🐺", "Howl"], ["🦜", "Polly"], ["🦭", "Sealy"], ["🦈", "Chomp"], ["🐆", "Dash"]]),
  ...P("epic", [["🪿", "Honker"], ["🦄", "Sparkle"], ["🦖", "Rex"], ["🦅", "Soar"], ["🐲", "Ember"]]),
  ...P("legendary", [["🐯", "Royal"], ["🦚", "Majesty"], ["🦁", "Leo"]]),
  ...P("extinct", [["🐉", "Drakon"]]),
];

// Chance (%) of each pet rarity for each egg type, in RARITIES order:
// common, uncommon, rare, epic, legendary, extinct. Each row adds to 100.
export const ODDS: Record<EggType, number[]> = {
  common: [70, 22, 6, 1.75, 0.15, 0.1],
  uncommon: [35, 45, 15, 4.5, 0.5, 0],
  rare: [10, 30, 45, 13, 2, 0],
  epic: [0, 10, 35, 47, 8, 0],
  legendary: [0, 0, 15, 44, 40, 1],
};

export type Egg = { id: string; rarity: EggType; progress: number; boughtAt: number };
export type Pet = { id: string; speciesId: string; hatchedAt: number; level: number; petXp: number };

// ---------- Pet levels ----------
export const MAX_LEVEL = 10;
export const MAX_XP_PER_QUESTION = 100;
export const BOOST_PER_LEVEL = 0.02; // +0.02x XP boost per level above 1
// Correct practice answers (with the pet equipped) to go from level L to L+1.
export const petXpToLevel = (level: number) => level * 10;
// XP cost to level up from level L, scaled by rarity.
const LEVEL_COST_MULT: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 3, epic: 5, legendary: 8, extinct: 12 };
export const levelCost = (rarity: Rarity, level: number) => 100 * level * LEVEL_COST_MULT[rarity];

export type DuplicateMode = "keep" | "sell" | "merge";

export function rollPet(egg: EggType, rand = Math.random): PetSpecies {
  const r = rand() * 100;
  let acc = 0;
  // Fallback for rounding: the highest tier this egg can give.
  let rarity: Rarity = RARITIES[ODDS[egg].findLastIndex((x) => x > 0)];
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

const RENAMED: Record<string, string> = { "legendary-drakon": "extinct-drakon" }; // Drakon became Extinct

// ---------- Superpowers (Practice Mode only, never in Exams) ----------

export type PowerId = "secondChance" | "luckyFind" | "hotStreak" | "timeFreeze" | "fastHatch" | "fiftyFifty" | "doubleStart";

export const POWERS: Record<PowerId, { name: string; emoji: string; description: string }> = {
  secondChance: { name: "Second Chance", emoji: "🔁", description: "Your first wrong answer each session doesn't count. Try again." },
  luckyFind: { name: "Lucky Find", emoji: "🍀", description: "5% chance to find a Common egg with each correct answer." },
  hotStreak: { name: "Hot Streak", emoji: "🔥", description: "+5 bonus XP per correct answer once you're 3 in a row." },
  timeFreeze: { name: "Time Freeze", emoji: "⏸️", description: "+2 extra minutes on timed practice." },
  fastHatch: { name: "Fast Hatch", emoji: "🐣", description: "Correct answers count double towards hatching eggs." },
  fiftyFifty: { name: "50/50", emoji: "✂️", description: "Once per session, remove two wrong options." },
  doubleStart: { name: "Double Start", emoji: "⚡", description: "Your first 5 correct answers each session give double XP." },
};

const LEGENDARY_POWERS: PowerId[] = ["fiftyFifty", "doubleStart", "fastHatch"];
export const SPECIES_POWERS: Record<string, PowerId[]> = {
  "epic-honker": ["secondChance"],
  "epic-sparkle": ["luckyFind"],
  "epic-rex": ["hotStreak"],
  "epic-soar": ["timeFreeze"],
  "epic-ember": ["fastHatch"],
  "legendary-royal": LEGENDARY_POWERS,
  "legendary-majesty": LEGENDARY_POWERS,
  "legendary-leo": LEGENDARY_POWERS,
  "extinct-drakon": ["fiftyFifty", "secondChance", "hotStreak", "fastHatch", "luckyFind"],
};

export function speciesPowers(speciesId: string): PowerId[] {
  return SPECIES_POWERS[species(speciesId).id] ?? [];
}

export function activePowers(g: Game): PowerId[] {
  const p = activePet(g);
  return p ? speciesPowers(p.speciesId) : [];
}

export function species(id: string) {
  return SPECIES.find((s) => s.id === (RENAMED[id] ?? id)) ?? SPECIES[0];
}

export function eggReady(egg: Egg, now: number) {
  const h = HATCH[egg.rarity];
  return egg.progress >= h.correct || now - egg.boughtAt >= h.hours * 3600_000;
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
  raceAnswered: number; // Speed Race questions answered (race leaderboard)
  raceCorrect: number; // Speed Race questions answered correctly
  dayAnswered: number; // practice questions answered today (free limit)
  weekExams: number; // exams started this week (free limit)
  weekUploads: number; // AI uploads (PDFs/notes) this week (free limit)
  eggs: Egg[];
  pets: Pet[];
  claimed: string[]; // achievement ids
  activePetId: string | null; // the equipped pet whose boost applies
  duplicateMode: DuplicateMode; // what happens when you hatch a pet you already have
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
  raceAnswered: 0,
  raceCorrect: 0,
  dayAnswered: 0,
  weekExams: 0,
  weekUploads: 0,
  eggs: [],
  pets: [],
  claimed: [],
  goalsClaimed: [],
  activePetId: null,
  duplicateMode: "keep",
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
  if (g.dayKey !== dk) next = { ...next, dayKey: dk, dayXp: 0, dayAnswered: 0 };
  if (g.weekKey !== wk) next = { ...next, weekKey: wk, weekXp: 0, weekExams: 0, weekUploads: 0 };
  // Streak breaks if you missed a whole day.
  if (next.lastStudyDay) {
    const gap = Math.round((Date.parse(dk) - Date.parse(next.lastStudyDay)) / 86400000);
    if (gap > 1 && next.streak !== 0) next = { ...next, streak: 0 };
  }
  return next;
}

export function petBoost(p: Pet) {
  return Math.round((PET_BOOST[species(p.speciesId).rarity] + BOOST_PER_LEVEL * ((p.level ?? 1) - 1)) * 100) / 100;
}

// The equipped pet, or your strongest one if none is equipped.
export function activePet(g: Game): Pet | null {
  const chosen = g.pets.find((p) => p.id === g.activePetId);
  if (chosen) return chosen;
  let top: Pet | null = null;
  for (const p of g.pets) if (!top || petBoost(p) > petBoost(top)) top = p;
  return top;
}

export function activeBoost(g: Game) {
  const p = activePet(g);
  return p ? petBoost(p) : 1;
}

function addLevels(p: Pet, n: number): Pet {
  return { ...p, level: Math.min(MAX_LEVEL, p.level + n), petXp: p.level + n >= MAX_LEVEL ? 0 : p.petXp };
}

// Give the equipped pet pet-XP for a correct answer, levelling up as it fills.
function trainActive(g: Game): Game {
  const a = activePet(g);
  if (!a || a.level >= MAX_LEVEL) return g;
  let p = { ...a, petXp: a.petXp + 1 };
  if (p.petXp >= petXpToLevel(p.level)) p = { ...p, level: p.level + 1, petXp: 0 };
  return { ...g, pets: g.pets.map((x) => (x.id === p.id ? p : x)) };
}

export function equip(g: Game, petId: string): Game {
  return { ...g, activePetId: petId };
}

export function buyLevel(g: Game, petId: string): Game | null {
  const p = g.pets.find((x) => x.id === petId);
  if (!p || p.level >= MAX_LEVEL) return null;
  const cost = levelCost(species(p.speciesId).rarity, p.level);
  if (g.xpBalance < cost) return null;
  return { ...g, xpBalance: g.xpBalance - cost, pets: g.pets.map((x) => (x.id === petId ? addLevels(x, 1) : x)) };
}

// Merge another copy of the same pet into this one: +1 level per copy.
export function merge(g: Game, petId: string, dupId: string): Game | null {
  const p = g.pets.find((x) => x.id === petId);
  const d = g.pets.find((x) => x.id === dupId);
  if (!p || !d || p.id === d.id || species(p.speciesId).id !== species(d.speciesId).id || p.level >= MAX_LEVEL) return null;
  return {
    ...g,
    activePetId: g.activePetId === d.id ? p.id : g.activePetId,
    pets: g.pets.filter((x) => x.id !== d.id).map((x) => (x.id === p.id ? addLevels(x, d.level) : x)),
  };
}

// Record one answered question. Practice gets the pet boost; exams don't.
// Session info used by superpowers in Practice Mode.
export type Session = { streakBefore: number; correctBefore: number };

export function recordAnswer(
  g0: Game,
  correct: boolean,
  mode: "practice" | "exam" | "race",
  now = new Date(),
  session?: Session,
  rand = Math.random,
): { game: Game; xp: number; foundEgg: boolean } {
  const g = freshen(g0, now);
  const base = 5 + (correct ? 15 : 0);
  const powers = mode === "practice" ? activePowers(g) : [];
  let xp = base;
  if (mode === "practice" && correct) {
    // The pet boost compounds with each correct answer in a row:
    // 1.6x pet: 20 -> 32 -> 51 -> 82 -> 100 (cap). A wrong answer resets it.
    const inARow = (session?.streakBefore ?? 0) + 1;
    xp = Math.round(base * Math.pow(activeBoost(g), inARow));
    if (session && powers.includes("doubleStart") && session.correctBefore < 5) xp *= 2;
    if (session && powers.includes("hotStreak") && session.streakBefore >= 2) xp += 5; // this answer makes 3+ in a row
    xp = Math.min(MAX_XP_PER_QUESTION, xp);
  }
  const hatchStep = powers.includes("fastHatch") ? 2 : 1;
  const foundEgg = correct && powers.includes("luckyFind") && rand() < 0.05;
  const dk = dayKey(now);
  let streak = g.streak;
  if (g.lastStudyDay !== dk) {
    const gap = g.lastStudyDay ? Math.round((Date.parse(dk) - Date.parse(g.lastStudyDay)) / 86400000) : 99;
    streak = gap === 1 ? streak + 1 : 1;
  }
  const grown = correct && mode === "practice" ? g.eggs.map((e) => ({ ...e, progress: Math.min(HATCH[e.rarity].correct, e.progress + hatchStep) })) : g.eggs;
  const eggs = foundEgg ? [...grown, { id: newId(), rarity: "common" as const, progress: 0, boughtAt: now.getTime() }] : grown;
  const trained = correct && mode === "practice" ? trainActive(g) : g;
  return {
    xp,
    foundEgg,
    game: {
      ...trained,
      xpTotal: g.xpTotal + xp,
      xpBalance: g.xpBalance + xp,
      dayXp: g.dayXp + xp,
      weekXp: g.weekXp + xp,
      answered: g.answered + 1,
      dayAnswered: g.dayAnswered + (mode === "practice" ? 1 : 0),
      correct: g.correct + (correct ? 1 : 0),
      raceAnswered: g.raceAnswered + (mode === "race" ? 1 : 0),
      raceCorrect: g.raceCorrect + (mode === "race" && correct ? 1 : 0),
      streak,
      lastStudyDay: dk,
      eggs,
    },
  };
}

export function addEgg(g: Game, rarity: EggType, now = Date.now()): Game {
  return { ...g, eggs: [...g.eggs, { id: newId(), rarity, progress: 0, boughtAt: now }] };
}

export function buyEgg(g: Game, rarity: EggType, now = Date.now()): Game | null {
  if (g.xpBalance < EGG_PRICE[rarity]) return null;
  return addEgg({ ...g, xpBalance: g.xpBalance - EGG_PRICE[rarity] }, rarity, now);
}

export type HatchResult = { game: Game; pet: PetSpecies; outcome: "new" | "kept" | "sold" | "merged"; xp?: number };

export function hatch(g: Game, eggId: string, now = Date.now(), rand = Math.random): HatchResult | null {
  const egg = g.eggs.find((e) => e.id === eggId);
  if (!egg || !eggReady(egg, now)) return null;
  const pet = rollPet(egg.rarity, rand);
  const base: Game = { ...g, petsHatched: g.petsHatched + 1, eggs: g.eggs.filter((e) => e.id !== eggId) };
  const owned = g.pets.filter((p) => species(p.speciesId).id === pet.id);
  const fresh: Pet = { id: newId(), speciesId: pet.id, hatchedAt: now, level: 1, petXp: 0 };

  if (owned.length > 0 && g.duplicateMode === "merge") {
    const target = owned.filter((p) => p.level < MAX_LEVEL).sort((a, b) => b.level - a.level)[0];
    if (target) return { pet, outcome: "merged", game: { ...base, pets: base.pets.map((p) => (p.id === target.id ? addLevels(p, 1) : p)) } };
  }
  if (owned.length > 0 && (g.duplicateMode === "sell" || g.duplicateMode === "merge")) {
    const xp = PET_SELL[pet.rarity];
    return { pet, outcome: "sold", xp, game: { ...base, xpBalance: base.xpBalance + xp, petsSold: base.petsSold + 1 } };
  }
  return { pet, outcome: owned.length ? "kept" : "new", game: { ...base, pets: [...base.pets, fresh] } };
}

export function sellPet(g: Game, petId: string): Game {
  const p = g.pets.find((x) => x.id === petId);
  if (!p) return g;
  const xp = PET_SELL[species(p.speciesId).rarity];
  return {
    ...g,
    activePetId: g.activePetId === petId ? null : g.activePetId,
    pets: g.pets.filter((x) => x.id !== petId),
    xpBalance: g.xpBalance + xp,
    petsSold: g.petsSold + 1,
  };
}

// ---------- Goals ----------

export type GoalStatus = { id: string; label: string; current: number; target: number; reward: EggType; claimKey: string; claimed: boolean };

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

// Player level from lifetime XP: every level needs 100 more XP than the last
// (level 1 -> 2 needs 300, 2 -> 3 needs 400, ...).
export function playerLevel(xpTotal: number) {
  let level = 1;
  let need = 300;
  let left = xpTotal;
  while (left >= need) {
    left -= need;
    level += 1;
    need += 100;
  }
  return { level, into: left, need };
}
