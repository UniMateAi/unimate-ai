"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, GraduationCap, BookOpen, Library, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useStore } from "@/lib/store";
import { UNIS } from "@/lib/unis";
import { newId, type Unit } from "@/lib/grades";

type DraftUnit = { code: string; name: string; creditPoints: number };

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500";
const primary =
  "flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 py-3 text-sm font-semibold text-white hover:from-green-600 hover:to-emerald-600 disabled:opacity-50";

export default function Onboarding() {
  const router = useRouter();
  const { data, setProfile, setUnits } = useStore();
  const [step, setStep] = useState(1);
  const [name, setName] = useState(data.profile?.name ?? "");
  const [uni, setUni] = useState(data.profile?.uni ?? "");
  const [degree1, setDegree1] = useState(data.profile?.degrees[0] ?? "");
  const [isDouble, setIsDouble] = useState((data.profile?.degrees.length ?? 0) > 1);
  const [degree2, setDegree2] = useState(data.profile?.degrees[1] ?? "");
  const [year, setYear] = useState(data.profile?.year ?? 1);
  const [units, setDraftUnits] = useState<DraftUnit[]>([{ code: "", name: "", creditPoints: 10 }]);

  function finish() {
    setProfile({
      name: name.trim(),
      uni,
      degrees: [degree1.trim(), ...(isDouble && degree2.trim() ? [degree2.trim()] : [])],
      year,
    });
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
    if (made.length) setUnits((existing) => [...existing, ...made]);
    router.push("/home");
  }

  const updateUnit = (i: number, patch: Partial<DraftUnit>) =>
    setDraftUnits((us) => us.map((u, j) => (j === i ? { ...u, ...patch } : u)));

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-sky-50 to-violet-50 px-4 py-5">
      <Logo />
      <div className="mx-auto mt-6 max-w-sm">
        <div className="flex items-center justify-between">
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${
                n <= step ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
              }`}
            >
              {n}
            </span>
          ))}
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-slate-200">
          <div className="h-1.5 rounded-full bg-emerald-500 transition-all" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-md">
        {step === 1 && (
          <Card icon={<Sparkles />} title="What's your name?" subtitle="Let's personalise your experience">
            <Field label="First name">
              <input className={input} placeholder="Enter your first name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Country">
              <div className={`${input} flex items-center gap-2 bg-slate-50 text-slate-700`}>
                <MapPin size={15} className="text-slate-400" /> Australia <span className="ml-auto text-xs font-semibold">AU</span>
              </div>
            </Field>
            <button className={primary} disabled={!name.trim()} onClick={() => setStep(2)}>
              Continue <ArrowRight size={16} />
            </button>
          </Card>
        )}

        {step === 2 && (
          <Card icon={<GraduationCap />} title="Where do you study?" subtitle="Pick your university">
            <Field label="University">
              <select className={input} value={uni} onChange={(e) => setUni(e.target.value)}>
                <option value="">Select university</option>
                {UNIS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </Field>
            <Nav back={() => setStep(1)} next={() => setStep(3)} disabled={!uni} />
          </Card>
        )}

        {step === 3 && (
          <Card icon={<BookOpen />} title="What are you studying?" subtitle="Doing a double degree? Add both.">
            <Field label={isDouble ? "First degree" : "Degree"}>
              <input className={input} placeholder="e.g. Bachelor of Psychological Science" value={degree1} onChange={(e) => setDegree1(e.target.value)} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={isDouble} onChange={(e) => setIsDouble(e.target.checked)} />
              I&apos;m doing a double degree
            </label>
            {isDouble && (
              <Field label="Second degree">
                <input className={input} placeholder="e.g. Bachelor of Business" value={degree2} onChange={(e) => setDegree2(e.target.value)} />
              </Field>
            )}
            <Field label="Year level">
              <select className={input} value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </Field>
            <Nav back={() => setStep(2)} next={() => setStep(4)} disabled={!degree1.trim() || (isDouble && !degree2.trim())} />
          </Card>
        )}

        {step === 4 && (
          <Card icon={<Library />} title="Add this semester's units" subtitle="You can add assessments, weights and due dates later">
            <div className="grid grid-cols-[1fr_2fr_3.5rem] gap-2 text-xs font-medium text-slate-600">
              <span>Code</span>
              <span>Unit name</span>
              <span title="Credit points">CP</span>
            </div>
            {units.map((u, i) => (
              <div key={i} className="grid grid-cols-[1fr_2fr_3.5rem] gap-2">
                <input className={input} placeholder="PSYC301" value={u.code} onChange={(e) => updateUnit(i, { code: e.target.value })} />
                <input className={input} placeholder="Unit name" value={u.name} onChange={(e) => updateUnit(i, { name: e.target.value })} />
                <input className={input} type="number" min={1} value={u.creditPoints} onChange={(e) => updateUnit(i, { creditPoints: Number(e.target.value) })} />
              </div>
            ))}
            <button
              type="button"
              className="text-sm font-medium text-emerald-700 hover:underline"
              onClick={() => setDraftUnits((us) => [...us, { code: "", name: "", creditPoints: 10 }])}
            >
              + Add another unit
            </button>
            <p className="text-xs text-slate-500">CP is credit points (most units are 10). It&apos;s used for your GPA and WAM.</p>
            <Nav back={() => setStep(3)} next={finish} nextLabel="Finish" />
            <button className="w-full text-center text-xs text-slate-500 hover:underline" onClick={finish}>
              Skip for now
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}

function Card({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl bg-white p-6 shadow-xl shadow-slate-200/60">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">{icon}</div>
      <div className="text-center">
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold">{label}</span>
      {children}
    </label>
  );
}

function Nav({ back, next, disabled, nextLabel = "Continue" }: { back: () => void; next: () => void; disabled?: boolean; nextLabel?: string }) {
  return (
    <div className="flex gap-2">
      <button className="rounded-lg border border-slate-200 px-4 text-sm" onClick={back}>
        Back
      </button>
      <button className={primary} disabled={disabled} onClick={next}>
        {nextLabel} <ArrowRight size={16} />
      </button>
    </div>
  );
}
