"use client";

import { useState } from "react";
import { GRADES, gradeFor, newId, summariseUnit, targetMin, type Assessment, type GradeKey, type Unit } from "@/lib/grades";

const TARGETS: GradeKey[] = ["HD", "D", "CR", "P"];

export function UnitCard({
  unit,
  onChange,
  onDelete,
}: {
  unit: Unit;
  onChange: (u: Unit) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(unit.assessments.length === 0);
  const s = summariseUnit(unit);

  function updateAssessment(id: string, patch: Partial<Assessment>) {
    onChange({ ...unit, assessments: unit.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <button className="flex w-full items-center justify-between gap-4 p-5 text-left" onClick={() => setOpen((o) => !o)}>
        <div>
          <p className="text-xs font-semibold tracking-wide text-emerald-700">{unit.code || "UNIT"}</p>
          <h3 className="font-semibold">{unit.name || "Untitled unit"}</h3>
          <p className="mt-1 text-sm text-slate-600">
            <Headline unit={unit} />
          </p>
        </div>
        <div className="text-right">
          {s.currentAverage !== null && (
            <>
              <p className="text-2xl font-bold">{s.currentAverage.toFixed(0)}%</p>
              <p className="text-xs text-slate-500">average so far</p>
            </>
          )}
          <span className="text-slate-400">{open ? "▲" : "▼"}</span>
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">Target grade:</span>
            {TARGETS.map((t) => (
              <button
                key={t}
                onClick={() => onChange({ ...unit, targetGrade: t })}
                className={`rounded-full px-3 py-1 ${unit.targetGrade === t ? "bg-emerald-600 text-white" : "bg-slate-100 hover:bg-slate-200"}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">Assessment</th>
                  <th className="pb-2 font-medium">Weight %</th>
                  <th className="pb-2 font-medium">Due</th>
                  <th className="pb-2 font-medium">Mark %</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {unit.assessments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-1 pr-2">
                      <input className="cell w-full min-w-32" value={a.name} placeholder="e.g. Essay" onChange={(e) => updateAssessment(a.id, { name: e.target.value })} />
                    </td>
                    <td className="py-1 pr-2">
                      <input className="cell w-20" type="number" min={0} max={100} value={a.weight} onChange={(e) => updateAssessment(a.id, { weight: Number(e.target.value) })} />
                    </td>
                    <td className="py-1 pr-2">
                      <input className="cell" type="date" value={a.dueDate} onChange={(e) => updateAssessment(a.id, { dueDate: e.target.value })} />
                    </td>
                    <td className="py-1 pr-2">
                      <input
                        className="cell w-20"
                        type="number"
                        min={0}
                        max={100}
                        placeholder="—"
                        value={a.mark ?? ""}
                        onChange={(e) => updateAssessment(a.id, { mark: e.target.value === "" ? null : Number(e.target.value) })}
                      />
                    </td>
                    <td className="py-1">
                      <button
                        className="text-slate-400 hover:text-red-600"
                        title="Remove"
                        onClick={() => onChange({ ...unit, assessments: unit.assessments.filter((x) => x.id !== a.id) })}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            className="mt-2 text-sm font-medium text-emerald-700 hover:underline"
            onClick={() =>
              onChange({
                ...unit,
                assessments: [...unit.assessments, { id: newId(), name: "", weight: 0, dueDate: "", mark: null }],
              })
            }
          >
            + Add assessment
          </button>

          {s.totalWeight !== 100 && unit.assessments.length > 0 && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Your weights add up to {s.totalWeight}%. Check your unit outline so they add up to 100%.
            </p>
          )}

          {s.remainingWeight > 0 && s.totalWeight > 0 && unit.finalMark === null && <NeededTable unit={unit} />}

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            <label className="flex items-center gap-2">
              <span className="text-slate-600">Final mark (once released):</span>
              <input
                className="cell w-20"
                type="number"
                min={0}
                max={100}
                placeholder="—"
                value={unit.finalMark ?? ""}
                onChange={(e) => onChange({ ...unit, finalMark: e.target.value === "" ? null : Number(e.target.value) })}
              />
            </label>
            <button
              className="text-slate-400 hover:text-red-600"
              onClick={() => {
                if (confirm(`Delete ${unit.code || "this unit"}?`)) onDelete();
              }}
            >
              Delete unit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Headline({ unit }: { unit: Unit }) {
  const s = summariseUnit(unit);
  const target = unit.targetGrade;
  if (unit.finalMark !== null) return <>Finished: {unit.finalMark}% ({gradeFor(unit.finalMark).key})</>;
  switch (s.status) {
    case "no-data":
      return <>Add your assessments to get started</>;
    case "done":
      return <>All marked: {s.earned.toFixed(1)}% ({gradeFor(s.earned).key})</>;
    case "secured":
      return <>🎉 You&apos;ve already locked in a {target}</>;
    case "out-of-reach":
      return <>A {target} is out of reach. Try a lower target.</>;
    default:
      return (
        <>
          You need <strong>{s.needed!.toFixed(0)}%</strong> on the remaining {s.remainingWeight}% to get a {target}
          {s.status === "on-track" ? " ✅ on track" : ""}
        </>
      );
  }
}

function NeededTable({ unit }: { unit: Unit }) {
  const s = summariseUnit(unit);
  return (
    <div className="mt-5">
      <p className="mb-2 text-sm font-medium">What you need on the remaining {s.remainingWeight}%:</p>
      <div className="grid grid-cols-4 gap-2">
        {GRADES.filter((g) => g.key !== "F").map((g) => {
          const needed = ((targetMin(g.key as GradeKey) - s.earned) / s.remainingWeight) * 100;
          const label = needed <= 0 ? "Locked in" : needed > 100 ? "Out of reach" : `${needed.toFixed(0)}%`;
          const tone = needed <= 0 ? "bg-emerald-50 text-emerald-800" : needed > 100 ? "bg-slate-100 text-slate-400" : "bg-slate-50";
          return (
            <div key={g.key} className={`rounded-lg p-3 text-center ${tone}`}>
              <p className="text-xs font-semibold">{g.key}</p>
              <p className="text-lg font-bold">{label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
