import { describe, expect, it } from "vitest";
import {
  activePet, addEgg, buyEgg, buyLevel, claimGoal, EGG_TYPES, equip, freshen, goals, hatch, MAX_LEVEL, merge,
  newGame, recordAnswer, sellPet, species, type Game,
} from "@/lib/game";
import { claimAchievement, ACHIEVEMENTS } from "@/lib/achievements";
import { usage } from "@/lib/plan";

// Thousands of random actions per simulated student, checking nothing ever breaks.
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function check(g: Game) {
  expect(g.xpBalance).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(g.xpTotal)).toBe(true);
  expect(g.correct).toBeLessThanOrEqual(g.answered);
  expect(g.raceCorrect).toBeLessThanOrEqual(g.raceAnswered);
  expect(new Set(g.pets.map((p) => p.id)).size).toBe(g.pets.length);
  for (const p of g.pets) {
    expect(p.level).toBeGreaterThanOrEqual(1);
    expect(p.level).toBeLessThanOrEqual(MAX_LEVEL);
    expect(species(p.speciesId)).toBeTruthy();
  }
  if (g.activePetId) expect(g.pets.some((p) => p.id === g.activePetId)).toBe(true);
  const u = usage(g);
  expect(u.questionsLeft).toBeGreaterThanOrEqual(0);
  expect(JSON.parse(JSON.stringify(g))).toEqual(g);
}

describe("stress: random play", () => {
  it("50 students x 4,000 random actions keep the game valid", () => {
    for (let student = 1; student <= 50; student++) {
      const rand = seeded(student * 7919);
      let g = newGame();
      let now = new Date("2026-12-01T09:00:00").getTime();
      let streak = 0;
      for (let i = 0; i < 4000; i++) {
        now += Math.floor(rand() * 20 * 60_000); // up to 20 minutes pass between actions
        const t = new Date(now);
        const pick = rand();
        if (pick < 0.55) {
          const ok = rand() < 0.75;
          const mode = rand() < 0.8 ? "practice" : rand() < 0.5 ? "exam" : "race";
          g = recordAnswer(g, ok, mode, t, { streakBefore: streak, correctBefore: streak }, rand).game;
          streak = ok ? streak + 1 : 0;
        } else if (pick < 0.62) {
          g = buyEgg(g, EGG_TYPES[Math.floor(rand() * 5)], now) ?? g;
        } else if (pick < 0.7 && g.eggs.length) {
          g = hatch(g, g.eggs[Math.floor(rand() * g.eggs.length)].id, now, rand)?.game ?? g;
        } else if (pick < 0.75 && g.pets.length) {
          g = buyLevel(g, g.pets[Math.floor(rand() * g.pets.length)].id) ?? g;
        } else if (pick < 0.8 && g.pets.length > 1) {
          const a = g.pets[Math.floor(rand() * g.pets.length)];
          const b = g.pets[Math.floor(rand() * g.pets.length)];
          g = merge(g, a.id, b.id) ?? g;
        } else if (pick < 0.84 && g.pets.length) {
          g = sellPet(g, g.pets[Math.floor(rand() * g.pets.length)].id);
        } else if (pick < 0.88 && g.pets.length) {
          g = equip(g, g.pets[Math.floor(rand() * g.pets.length)].id);
        } else if (pick < 0.92) {
          for (const goal of goals(g, t)) g = claimGoal(freshen(g, t), goal);
        } else if (pick < 0.95) {
          for (const a of ACHIEVEMENTS) g = claimAchievement(g, a);
        } else if (pick < 0.97) {
          g = { ...g, duplicateMode: (["keep", "sell", "merge"] as const)[Math.floor(rand() * 3)] };
        } else {
          g = addEgg(g, "common", now);
        }
        if (i % 100 === 0) check(g);
      }
      check(g);
      expect(activePet(g) === null || g.pets.length > 0).toBe(true);
    }
  });
});
