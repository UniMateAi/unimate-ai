"use client";

import { Library, Star, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Stat } from "@/components/Stat";
import { UnitCard } from "@/components/UnitCard";
import { useStore } from "@/lib/store";
import { newId, overall, type Unit } from "@/lib/grades";

export default function Grades() {
  return (
    <AppShell page="/grades">
      <GradesView />
    </AppShell>
  );
}

function GradesView() {
  const { data, setUnits } = useStore();
  const { gpa, wam, unitsCounted } = overall(data.units);

  const updateUnit = (u: Unit) => setUnits((us) => us.map((x) => (x.id === u.id ? u : x)));
  const deleteUnit = (id: string) => setUnits((us) => us.filter((x) => x.id !== id));
  const addUnit = () =>
    setUnits((us) => [...us, { id: newId(), code: "", name: "", creditPoints: 10, targetGrade: "D", assessments: [], finalMark: null }]);

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Add each unit&apos;s assessments and weights from your unit outline. Enter marks as they come back, pick a target grade, and
        see exactly what you need on the rest.
      </p>

      <section className="grid grid-cols-3 gap-3">
        <Stat icon={Star} label="GPA (out of 7)" value={gpa === null ? "—" : gpa.toFixed(2)} tone="bg-amber-50 text-amber-600" />
        <Stat icon={TrendingUp} label="WAM" value={wam === null ? "—" : wam.toFixed(1)} tone="bg-violet-50 text-violet-600" />
        <Stat icon={Library} label="Units counted" value={String(unitsCounted)} tone="bg-emerald-50 text-emerald-600" />
      </section>
      {unitsCounted === 0 && <p className="-mt-3 text-xs text-slate-500">GPA and WAM appear once a unit is fully marked or has a final mark.</p>}

      <section className="space-y-3">
        {data.units.map((u) => (
          <UnitCard key={u.id} unit={u} onChange={updateUnit} onDelete={() => deleteUnit(u.id)} />
        ))}
        <button
          onClick={addUnit}
          className="w-full rounded-xl border-2 border-dashed border-slate-300 py-4 text-sm font-medium text-slate-600 hover:border-emerald-500 hover:text-emerald-700"
        >
          + Add a unit
        </button>
      </section>

      <p className="text-center text-xs text-slate-400">
        Uses the common scale (HD 85+, D 75+, CR 65+, P 50+, GPA HD = 7). Check your uni&apos;s rules for exact GPA and WAM.
      </p>
    </div>
  );
}
