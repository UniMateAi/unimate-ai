import { describe, expect, it } from "vitest";
import { gradeFor, overall, summariseUnit, type Unit } from "@/lib/grades";

const unit = (assessments: [number, number | null][], target: Unit["targetGrade"] = "D", finalMark: number | null = null): Unit => ({
  id: "u",
  code: "PSYC101",
  name: "Intro",
  creditPoints: 10,
  targetGrade: target,
  finalMark,
  assessments: assessments.map(([weight, mark], i) => ({ id: String(i), name: `A${i}`, weight, dueDate: "", mark })),
});

describe("grades", () => {
  it("maps marks to grades at the cut-offs", () => {
    expect(gradeFor(85).key).toBe("HD");
    expect(gradeFor(84.9).key).toBe("D");
    expect(gradeFor(75).key).toBe("D");
    expect(gradeFor(65).key).toBe("CR");
    expect(gradeFor(50).key).toBe("P");
    expect(gradeFor(49.9).key).toBe("F");
  });

  it("works out the mark needed on the rest of the unit", () => {
    // 40% done at 80, target D (75): need (75 - 32) / 60 = 71.67%
    const s = summariseUnit(unit([[40, 80], [60, null]]));
    expect(s.earned).toBeCloseTo(32);
    expect(s.needed).toBeCloseTo(71.67, 1);
    expect(s.status).toBe("on-track");
  });

  it("flags out of reach and secured", () => {
    expect(summariseUnit(unit([[60, 20], [40, null]], "HD")).status).toBe("out-of-reach");
    expect(summariseUnit(unit([[80, 100], [20, null]], "P")).status).toBe("secured");
  });

  it("treats missing weight (under 100%) as work still to come", () => {
    const s = summariseUnit(unit([[30, 70]]));
    expect(s.remainingWeight).toBe(70);
    expect(s.status).not.toBe("out-of-reach");
  });

  it("handles a unit with nothing entered", () => {
    expect(summariseUnit(unit([])).status).toBe("no-data");
  });

  it("calculates GPA and WAM from finished units only", () => {
    const res = overall([unit([], "D", 90), unit([], "D", 60), unit([[50, null], [50, null]])]);
    expect(res.unitsCounted).toBe(2);
    expect(res.wam).toBe(75);
    expect(res.gpa).toBe(5.5); // HD 7 and P 4
  });
});
