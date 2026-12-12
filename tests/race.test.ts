import { describe, expect, it } from "vitest";
import { blank, rank, step, TO_WIN } from "@/lib/race";
import { raceBank } from "@/lib/raceQuestions";

describe("Speed Race rules", () => {
  it("every 2nd wrong answer moves you back a spot", () => {
    let s = step(step(blank, true), true); // spot 2
    s = step(s, false);
    expect(s.pos).toBe(2);
    s = step(s, false);
    expect(s.pos).toBe(1);
    s = step(step(s, false), false);
    expect(s.pos).toBe(0);
    s = step(step(s, false), false);
    expect(s.pos).toBe(0); // never below the start
    expect(s.answered).toBe(8);
  });

  it("ranks by spot, then correct, then fewest wrong", () => {
    const players = ["a", "b", "c"].map((id) => ({ id, name: id, host: false }));
    const order = rank(players, {
      a: { pos: 3, correct: 5, answered: 9, wrong: 4 },
      b: { pos: 3, correct: 5, answered: 7, wrong: 2 },
      c: { pos: 4, correct: 4, answered: 4, wrong: 0 },
    });
    expect(order.map((p) => p.id)).toEqual(["c", "b", "a"]);
    expect(TO_WIN).toBe(10);
  });

  it("the built-in question bank is well formed", () => {
    const bank = raceBank();
    expect(bank.length).toBeGreaterThanOrEqual(60);
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
    }
    expect(new Set(bank.map((q) => q.prompt)).size).toBe(bank.length);
  });
});
