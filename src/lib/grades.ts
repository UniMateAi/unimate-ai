// Grade maths for Australian universities.
// Marks are percentages (0-100). Weights are percentages of the unit total.

export type Assessment = {
  id: string;
  name: string;
  weight: number; // % of the unit, e.g. 30
  dueDate: string; // ISO date "2026-03-14", or "" if unknown
  mark: number | null; // % achieved, null if not marked yet
  submitted?: boolean; // ticked off on the Due Dates page
};

export type Unit = {
  id: string;
  code: string; // e.g. PSYC301
  name: string;
  creditPoints: number; // e.g. 10
  targetGrade: GradeKey;
  assessments: Assessment[];
  finalMark: number | null; // set once the unit is finished (overrides calculation)
};

export type GradeKey = "HD" | "D" | "CR" | "P";

// The common Australian scale. Most unis use these cut-offs.
export const GRADES: { key: GradeKey | "F"; label: string; min: number; gpa: number }[] = [
  { key: "HD", label: "High Distinction", min: 85, gpa: 7 },
  { key: "D", label: "Distinction", min: 75, gpa: 6 },
  { key: "CR", label: "Credit", min: 65, gpa: 5 },
  { key: "P", label: "Pass", min: 50, gpa: 4 },
  { key: "F", label: "Fail", min: 0, gpa: 0 },
];

export function gradeFor(mark: number) {
  return GRADES.find((g) => mark >= g.min) ?? GRADES[GRADES.length - 1];
}

export function targetMin(key: GradeKey) {
  return GRADES.find((g) => g.key === key)!.min;
}

export type UnitSummary = {
  totalWeight: number; // should be 100
  markedWeight: number;
  remainingWeight: number;
  earned: number; // points of the unit already locked in (out of 100)
  currentAverage: number | null; // average on marked work so far
  projected: number | null; // final mark if you keep your current average
  needed: number | null; // average % needed on remaining work to hit target
  status: "done" | "on-track" | "possible" | "out-of-reach" | "secured" | "no-data";
};

export function summariseUnit(unit: Unit): UnitSummary {
  const totalWeight = sum(unit.assessments.map((a) => a.weight));
  const marked = unit.assessments.filter((a) => a.mark !== null);
  const markedWeight = sum(marked.map((a) => a.weight));
  // If the listed weights don't reach 100%, treat the gap as work still to come.
  const remainingWeight = Math.max(0, Math.max(100, totalWeight) - markedWeight);
  const earned = sum(marked.map((a) => ((a.mark ?? 0) * a.weight) / 100));
  const currentAverage = markedWeight > 0 ? (earned / markedWeight) * 100 : null;
  const projected =
    currentAverage === null ? null : earned + (currentAverage * remainingWeight) / 100;

  const target = targetMin(unit.targetGrade);
  let needed: number | null = null;
  let status: UnitSummary["status"] = "no-data";

  if (unit.finalMark !== null) {
    status = "done";
  } else if (totalWeight === 0 && markedWeight === 0) {
    status = "no-data";
  } else if (remainingWeight === 0) {
    status = "done";
  } else {
    needed = ((target - earned) / remainingWeight) * 100;
    if (needed <= 0) status = "secured";
    else if (needed > 100) status = "out-of-reach";
    else if (currentAverage !== null && currentAverage >= needed) status = "on-track";
    else status = "possible";
  }

  return { totalWeight, markedWeight, remainingWeight, earned, currentAverage, projected, needed, status };
}

// The mark to use for GPA/WAM: a final mark if entered, otherwise the
// marks earned so far when all assessments are marked. Unfinished units are skipped.
export function completedMark(unit: Unit): number | null {
  if (unit.finalMark !== null) return unit.finalMark;
  const s = summariseUnit(unit);
  if (s.totalWeight > 0 && s.remainingWeight === 0) return s.earned;
  return null;
}

export function overall(units: Unit[]) {
  const done = units
    .map((u) => ({ u, mark: completedMark(u) }))
    .filter((x): x is { u: Unit; mark: number } => x.mark !== null);
  const credits = sum(done.map((x) => x.u.creditPoints));
  if (credits === 0) return { gpa: null, wam: null, unitsCounted: 0 };
  const gpa = sum(done.map((x) => gradeFor(x.mark).gpa * x.u.creditPoints)) / credits;
  const wam = sum(done.map((x) => x.mark * x.u.creditPoints)) / credits;
  return { gpa, wam, unitsCounted: done.length };
}

function sum(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0);
}

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}
