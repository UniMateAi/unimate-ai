"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { useStore } from "@/lib/store";
import { UNIS } from "@/lib/unis";
import { newId, type Unit } from "@/lib/grades";

type DraftUnit = { code: string; name: string; creditPoints: number };

export default function Onboarding() {
  const router = useRouter();
  const { setProfile, setUnits } = useStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [uni, setUni] = useState("");
  const [degree, setDegree] = useState("");
  const [units, setDraftUnits] = useState<DraftUnit[]>([{ code: "", name: "", creditPoints: 10 }]);

  function finish() {
    setProfile({ name: name.trim(), uni, degree: degree.trim() });
    const made: Unit[] = units
      .filter((u) => u.code.trim() || u.name.trim())
      .map((u) => ({
        id: newId(),
        code: u.code.trim().toUpperCase(),
        name: u.name.trim(),
        creditPoints: u.creditPoints || 10,
        targetGrade: "D",
        assessments: [],
        finalMark: null,
      }));
    setUnits((existing) => [...existing, ...made]);
    router.push("/tracker");
  }

  function updateUnit(i: number, patch: Partial<DraftUnit>) {
    setDraftUnits((us) => us.map((u, j) => (j === i ? { ...u, ...patch } : u)));
  }

  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-500";

  return (
    <div className="mx-auto w-full max-w-lg px-6 py-8">
      <Logo />
      <p className="mt-8 text-sm text-slate-500">Step {step} of 2</p>

      {step === 1 && (
        <form
          className="mt-2 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setStep(2);
          }}
        >
          <h1 className="text-2xl font-bold">Tell us about you</h1>
          <label className="block">
            <span className="text-sm font-medium">First name</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="block">
            <span className="text-sm font-medium">University</span>
            <select className={input} value={uni} onChange={(e) => setUni(e.target.value)} required>
              <option value="">Choose your uni</option>
              {UNIS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium">Degree</span>
            <input className={input} placeholder="e.g. Bachelor of Psychological Science" value={degree} onChange={(e) => setDegree(e.target.value)} required />
          </label>
          <button className="w-full rounded-lg bg-emerald-600 py-3 font-medium text-white hover:bg-emerald-700">Next</button>
        </form>
      )}

      {step === 2 && (
        <div className="mt-2 space-y-5">
          <h1 className="text-2xl font-bold">Add this semester&apos;s units</h1>
          <p className="text-sm text-slate-600">You can add assessments and due dates for each unit on the next screen.</p>
          {units.map((u, i) => (
            <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2">
              <input className={input} placeholder="Code" value={u.code} onChange={(e) => updateUnit(i, { code: e.target.value })} />
              <input className={input} placeholder="Unit name" value={u.name} onChange={(e) => updateUnit(i, { name: e.target.value })} />
              <input
                className={`${input} w-20`}
                type="number"
                min={1}
                title="Credit points"
                value={u.creditPoints}
                onChange={(e) => updateUnit(i, { creditPoints: Number(e.target.value) })}
              />
            </div>
          ))}
          <p className="text-xs text-slate-500">The last box is credit points (most units are 10). It&apos;s used for your GPA and WAM.</p>
          <button
            type="button"
            className="text-sm font-medium text-emerald-700 hover:underline"
            onClick={() => setDraftUnits((us) => [...us, { code: "", name: "", creditPoints: 10 }])}
          >
            + Add another unit
          </button>
          <div className="flex gap-3">
            <button type="button" className="rounded-lg border border-slate-300 bg-white px-5 py-3" onClick={() => setStep(1)}>
              Back
            </button>
            <button type="button" className="flex-1 rounded-lg bg-emerald-600 py-3 font-medium text-white hover:bg-emerald-700" onClick={finish}>
              Go to my tracker
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
