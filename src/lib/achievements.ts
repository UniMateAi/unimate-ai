import { addEgg, SPECIES, type Game, type EggType } from "./game";

export type Reward = { xp: number } | { egg: EggType };

export type Achievement = {
  id: string;
  category: string;
  title: string;
  description: string;
  target: number;
  progress: (g: Game) => number;
  reward: Reward;
};

const tiers = (
  category: string,
  key: string,
  progress: (g: Game) => number,
  verb: (n: number) => string,
  list: [string, number, Reward][],
): Achievement[] =>
  list.map(([title, target, reward]) => ({ id: `${key}-${target}`, category, title, description: verb(target), target, progress, reward }));

export const ACHIEVEMENTS: Achievement[] = [
  ...tiers("Questions Answered", "correct", (g) => g.correct, (n) => (n === 1 ? "Answer your first question correctly" : `Answer ${n.toLocaleString()} questions correctly`), [
    ["First Answer", 1, { xp: 25 }],
    ["Getting Started", 10, { xp: 100 }],
    ["Knowledge Seeker", 50, { xp: 1000 }],
    ["Quiz Master", 100, { xp: 2000 }],
    ["Answer Champion", 250, { egg: "rare" }],
    ["Knowledge Expert", 500, { egg: "epic" }],
    ["Quiz Legend", 1000, { egg: "legendary" }],
  ]),
  ...tiers("Pet Hatching", "hatch", (g) => g.petsHatched, (n) => (n === 1 ? "Hatch your first pet" : `Hatch ${n} eggs`), [
    ["First Pet", 1, { xp: 250 }],
    ["Pet Enthusiast", 5, { egg: "common" }],
    ["Egg Cracker", 10, { egg: "uncommon" }],
    ["Hatching Pro", 25, { egg: "rare" }],
    ["Master Breeder", 50, { egg: "epic" }],
    ["Hatch Legend", 100, { egg: "legendary" }],
  ]),
  ...tiers("Pet Selling", "sell", (g) => g.petsSold, (n) => (n === 1 ? "Sell your first pet" : `Sell ${n} pets`), [
    ["First Sale", 1, { xp: 100 }],
    ["Pet Trader", 5, { xp: 300 }],
    ["Business Minded", 10, { egg: "common" }],
    ["Merchant", 25, { egg: "uncommon" }],
    ["Pet Dealer", 50, { egg: "rare" }],
  ]),
  ...tiers("Pet Collection", "collect", (g) => new Set(g.pets.map((p) => p.speciesId)).size, (n) => `Own ${n} different pets at once`, [
    ["Collector", 5, { xp: 500 }],
    ["Curator", 10, { egg: "uncommon" }],
    ["Zookeeper", 20, { egg: "epic" }],
    ["Gotta Catch Them All", SPECIES.length, { egg: "legendary" }],
  ]),
  ...tiers("Study Streaks", "streak", (g) => g.streak, (n) => `Study ${n} days in a row`, [
    ["On a Roll", 3, { xp: 150 }],
    ["Week Warrior", 7, { egg: "uncommon" }],
    ["Fortnight Focus", 14, { egg: "rare" }],
    ["Unstoppable", 30, { egg: "epic" }],
  ]),
  ...tiers("Exams", "exam", (g) => g.examsTaken, (n) => (n === 1 ? "Finish your first practice exam" : `Finish ${n} practice exams`), [
    ["Exam Ready", 1, { xp: 200 }],
    ["Exam Regular", 5, { egg: "uncommon" }],
    ["Exam Veteran", 20, { egg: "rare" }],
  ]),
];

export function claimAchievement(g: Game, a: Achievement): Game {
  if (g.claimed.includes(a.id) || a.progress(g) < a.target) return g;
  const next = { ...g, claimed: [...g.claimed, a.id] };
  return "xp" in a.reward
    ? { ...next, xpTotal: next.xpTotal + a.reward.xp, xpBalance: next.xpBalance + a.reward.xp }
    : addEgg(next, a.reward.egg);
}

export function rewardLabel(r: Reward) {
  return "xp" in r ? `+${r.xp.toLocaleString()} XP` : `${r.egg} egg`;
}
