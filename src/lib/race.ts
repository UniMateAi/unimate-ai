// Speed Race rules, kept separate so they can be tested.
export const TO_WIN = 10;
export const WRONGS_PER_STEP_BACK = 2;

export type Player = { id: string; name: string; host: boolean };
export type Stat = { pos: number; correct: number; answered: number; wrong: number };
export const blank: Stat = { pos: 0, correct: 0, answered: 0, wrong: 0 };

// One answer's effect: right = forward a spot, every 2nd wrong = back a spot.
export function step(s: Stat, ok: boolean): Stat {
  if (ok) return { ...s, pos: s.pos + 1, correct: s.correct + 1, answered: s.answered + 1 };
  const wrong = s.wrong + 1;
  return { ...s, wrong, answered: s.answered + 1, pos: wrong % WRONGS_PER_STEP_BACK === 0 ? Math.max(0, s.pos - 1) : s.pos };
}

// Highest spot wins. Ties go to more correct, then fewer wrong.
export function rank(players: Player[], stats: Record<string, Stat>) {
  const s = (id: string) => stats[id] ?? blank;
  return [...players].sort((a, b) => s(b.id).pos - s(a.id).pos || s(b.id).correct - s(a.id).correct || s(a.id).wrong - s(b.id).wrong);
}

