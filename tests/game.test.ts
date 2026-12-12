import { describe, expect, it } from "vitest";
import {
  addEgg, buyEgg, buyLevel, claimGoal, EGG_TYPES, freshen, goals, hatch, HATCH, MAX_LEVEL, merge, newGame,
  ODDS, playerLevel, recordAnswer, rollPet, sellPet, species, type Game,
} from "@/lib/game";
import { FREE_LIMITS, usage } from "@/lib/plan";

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const withPet = (speciesId: string, level = 1): Game => ({ ...newGame(), pets: [{ id: "p", speciesId, hatchedAt: 0, level, petXp: 0 }], activePetId: "p" });

describe("XP", () => {
  it("compounds the pet boost per correct answer in a row and caps at 100", () => {
    const g = withPet("legendary-leo");
    const xps = [0, 1, 2, 3, 4].map((streakBefore) => recordAnswer(g, true, "practice", new Date(), { streakBefore, correctBefore: 99 }).xp);
    expect(xps).toEqual([32, 51, 82, 100, 100]);
  });

  it("gives 5 XP for a wrong answer and no pet boost in exams", () => {
    const g = withPet("legendary-leo");
    expect(recordAnswer(g, false, "practice").xp).toBe(5);
    expect(recordAnswer(g, true, "exam").xp).toBe(20);
  });

  it("counts race answers separately for the race leaderboard", () => {
    let g = newGame();
    g = recordAnswer(g, true, "race").game;
    g = recordAnswer(g, false, "race").game;
    g = recordAnswer(g, true, "practice").game;
    expect([g.raceAnswered, g.raceCorrect, g.answered]).toEqual([2, 1, 3]);
  });

  it("levels the player up at 300, then 400", () => {
    expect(playerLevel(299).level).toBe(1);
    expect(playerLevel(300).level).toBe(2);
    expect(playerLevel(700).level).toBe(3);
  });
});

describe("eggs and pets", () => {
  it("every egg's odds add up to 100%", () => {
    for (const e of EGG_TYPES) expect(ODDS[e].reduce((a, b) => a + b, 0)).toBeCloseTo(100, 5);
  });

  it("only common (0.1%) and legendary (1%) eggs can hatch Drakon", () => {
    for (const e of EGG_TYPES) expect(ODDS[e][5] > 0).toBe(e === "common" || e === "legendary");
    expect(ODDS.common[5]).toBe(0.1);
    expect(ODDS.legendary[5]).toBe(1);
  });

  it("rolls roughly match the odds (100k legendary eggs)", () => {
    const rand = seeded(42);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 100_000; i++) {
      const r = species(rollPet("legendary", rand).id).rarity;
      counts[r] = (counts[r] ?? 0) + 1;
    }
    expect(counts.extinct / 1000).toBeGreaterThan(0.7);
    expect(counts.extinct / 1000).toBeLessThan(1.3);
    expect(counts.legendary / 1000).toBeGreaterThan(38);
    expect(counts.legendary / 1000).toBeLessThan(42);
  });

  it("rarer eggs take longer to hatch", () => {
    for (let i = 1; i < EGG_TYPES.length; i++) {
      expect(HATCH[EGG_TYPES[i]].correct).toBeGreaterThan(HATCH[EGG_TYPES[i - 1]].correct);
      expect(HATCH[EGG_TYPES[i]].hours).toBeGreaterThan(HATCH[EGG_TYPES[i - 1]].hours);
    }
  });

  it("can't buy an egg without enough XP", () => {
    expect(buyEgg(newGame(), "common")).toBeNull();
    expect(buyEgg({ ...newGame(), xpBalance: 500 }, "common")?.xpBalance).toBe(0);
  });

  it("auto-sells or auto-merges duplicates", () => {
    const egg = (mode: Game["duplicateMode"]) => {
      const g = addEgg({ ...withPet("common-mochi"), duplicateMode: mode, pets: [] }, "common", 0);
      return { ...g, eggs: [{ ...g.eggs[0], progress: 999 }] };
    };
    // Find a roll that gives a pet, then own it already.
    const g0 = egg("sell");
    const first = hatch(g0, g0.eggs[0].id, 0, () => 0.01)!;
    const owned = first.game.pets[0];
    const again = (mode: Game["duplicateMode"]) => {
      const g = { ...egg(mode), pets: [owned] };
      return hatch(g, g.eggs[0].id, 0, () => 0.01)!;
    };
    expect(again("sell").outcome).toBe("sold");
    expect(again("merge").outcome).toBe("merged");
    expect(again("merge").game.pets[0].level).toBe(2);
    expect(again("keep").game.pets.length).toBe(2);
  });

  it("merges and buys levels up to the max only", () => {
    const g: Game = { ...newGame(), xpBalance: 1e9, pets: [{ id: "a", speciesId: "common-mochi", hatchedAt: 0, level: MAX_LEVEL - 1, petXp: 0 }, { id: "b", speciesId: "common-mochi", hatchedAt: 0, level: 5, petXp: 0 }] };
    const m = merge(g, "a", "b")!;
    expect(m.pets).toHaveLength(1);
    expect(m.pets[0].level).toBe(MAX_LEVEL);
    expect(buyLevel(m, "a")).toBeNull();
  });

  it("selling unequips the pet", () => {
    const g = sellPet(withPet("legendary-leo"), "p");
    expect(g.pets).toHaveLength(0);
    expect(g.activePetId).toBeNull();
    expect(g.xpBalance).toBe(5000);
  });
});

describe("goals and free limits", () => {
  it("daily goal pays out a common egg once", () => {
    const g = { ...freshen(newGame()), dayXp: 300 };
    const daily = goals(g).find((x) => x.id === "daily")!;
    const claimed = claimGoal(g, daily);
    expect(claimed.eggs).toHaveLength(1);
    expect(claimGoal(claimed, goals(claimed).find((x) => x.id === "daily")!).eggs).toHaveLength(1);
  });

  it("counts down free limits and resets them each day / week", () => {
    const now = new Date();
    const g = { ...freshen(newGame(), now), dayAnswered: 50, weekExams: 1, weekUploads: 3 };
    expect(usage(g)).toMatchObject({ questionsLeft: 0, examsLeft: 0, uploadsLeft: 0 });
    const nextWeek = freshen(g, new Date(now.getTime() + 8 * 864e5));
    expect(nextWeek.dayAnswered).toBe(0);
    expect(nextWeek.weekUploads).toBe(0);
    expect(FREE_LIMITS).toEqual({ questionsPerDay: 50, examsPerWeek: 1, uploadsPerWeek: 3 });
  });
});
