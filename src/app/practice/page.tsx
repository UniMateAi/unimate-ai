"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Plus, ShieldCheck, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { QuizRunner } from "@/components/QuizRunner";
import { SetEditor } from "@/components/SetEditor";
import { Field, NoQuestions, SourcePicker, setupInput, shuffle, useSourceState, type QuizConfig } from "@/components/QuizSetup";
import { useStore } from "@/lib/store";
import { newId } from "@/lib/grades";
import { activePet, petBoost, species } from "@/lib/game";
import { FREE_LIMITS, usage } from "@/lib/plan";
import { Paywall } from "@/components/Paywall";

export default function Practice() {
  return (
    <AppShell page="/practice">
      <PracticeView />
    </AppShell>
  );
}

function PracticeView() {
  const { data } = useStore();
  const [tab, setTab] = useState<"practice" | "sets">(data.sets.some((s) => s.questions.length) ? "practice" : "sets");
  const [running, setRunning] = useState<QuizConfig | null>(null);

  if (running) return <QuizRunner questions={running.questions} minutes={running.minutes} mode="practice" onExit={() => setRunning(null)} />;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
        <ShieldCheck size={14} /> Learning only. No help with graded assessments.
      </div>
      <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
        {(["practice", "sets"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md py-1.5 font-medium ${tab === t ? "bg-white shadow-sm" : "text-slate-500"}`}>
            {t === "practice" ? "Practice" : "My question sets"}
          </button>
        ))}
      </div>
      {tab === "practice" ? <Setup onStart={setRunning} /> : <Sets />}
    </div>
  );
}

function Setup({ onStart }: { onStart: (c: QuizConfig) => void }) {
  const { data, isPremium } = useStore();
  const { sources, source, sourceId, setSourceId } = useSourceState();
  const left = usage(data.game).questionsLeft;
  const [count, setCount] = useState(10);
  const [timer, setTimer] = useState(false);
  const [minutes, setMinutes] = useState(10);
  const pet = activePet(data.game);

  if (sources.length === 0) return <NoQuestions />;
  if (!isPremium && left === 0)
    return <Paywall title="That's your 50 for today! 🎉" body="You've used all your free practice questions for today. Come back tomorrow, or go unlimited." />;

  return (
    <div className="space-y-4 rounded-2xl bg-white p-6 shadow-xl shadow-slate-200/60">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
        <BookOpen />
      </div>
      <div className="text-center">
        <h1 className="text-xl font-bold">Practice Session</h1>
        <p className="text-xs text-slate-500">Configure your practice session</p>
      </div>
      <Field label="Questions from">
        <SourcePicker value={sourceId} onChange={setSourceId} />
      </Field>
      <Field label="Number of questions">
        <select className={setupInput} value={count} onChange={(e) => setCount(Number(e.target.value))}>
          {[5, 10, 20, 40].map((n) => (
            <option key={n} value={n}>
              {n} questions
            </option>
          ))}
        </select>
      </Field>
      <div className="rounded-lg bg-slate-50 p-3">
        <label className="flex items-center justify-between text-sm">
          <span className="font-medium">Timer</span>
          <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={timer} onChange={(e) => setTimer(e.target.checked)} />
        </label>
        {timer && (
          <select className={`${setupInput} mt-2`} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {[5, 10, 20, 30].map((m) => (
              <option key={m} value={m}>
                {m} minutes
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <p className="mb-1 flex items-center gap-1 font-semibold">
          <Zap size={13} /> XP rules
        </p>
        <p>• Correct answer: 20 XP. Wrong answer: 5 XP</p>
        <p>• No penalty for wrong answers</p>
        <p>• Correct answers help your eggs hatch</p>
        {pet && (
          <p>
            • {species(pet.speciesId).emoji} {species(pet.speciesId).name} (Lv {pet.level}) multiplies your XP by {petBoost(pet)}x for every correct answer in a row (max 100 XP per question)
          </p>
        )}
      </div>
      <button
        onClick={() => onStart({ questions: shuffle(source!.questions).slice(0, count), minutes: timer ? minutes : null })}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 py-3 text-sm font-semibold text-white"
      >
        Start Practice <ArrowRight size={16} />
      </button>
      {!isPremium && (
        <p className="text-center text-xs font-bold text-slate-500">
          Free plan: {left} of {FREE_LIMITS.questionsPerDay} practice questions left today
        </p>
      )}
      {source && source.questions.length < count && (
        <p className="text-center text-xs text-slate-500">This source only has {source.questions.length} questions, so you&apos;ll get all of them.</p>
      )}
    </div>
  );
}

function Sets() {
  const { data, setSets } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [unitId, setUnitId] = useState("");

  if (data.units.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
        Add your units on the{" "}
        <Link href="/grades" className="font-medium text-emerald-700 hover:underline">
          Grades &amp; Weights
        </Link>{" "}
        page first, then make question sets for them here.
      </div>
    );
  }

  const set = data.sets.find((s) => s.id === editing);
  if (set) {
    const u = data.units.find((x) => x.id === set.unitId);
    return (
      <SetEditor
        set={set}
        unitLabel={u ? `${u.code} ${u.name}` : ""}
        onChange={(s) => setSets((all) => all.map((x) => (x.id === s.id ? s : x)))}
        onDelete={() => {
          setSets((all) => all.filter((x) => x.id !== set.id));
          setEditing(null);
        }}
        onClose={() => setEditing(null)}
      />
    );
  }

  function create() {
    const id = newId();
    setSets((all) => [...all, { id, unitId: unitId || data.units[0].id, title: "", questions: [] }]);
    setEditing(id);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <select className={setupInput} value={unitId || data.units[0].id} onChange={(e) => setUnitId(e.target.value)}>
          {data.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.code || u.name}
            </option>
          ))}
        </select>
        <button onClick={create} className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
          <Plus size={16} /> New set
        </button>
      </div>
      {data.units.map((u) => {
        const sets = data.sets.filter((s) => s.unitId === u.id);
        if (sets.length === 0) return null;
        return (
          <section key={u.id}>
            <h2 className="mb-2 text-sm font-semibold text-emerald-700">
              {u.code} <span className="font-normal text-slate-500">{u.name}</span>
            </h2>
            <ul className="divide-y divide-slate-100 card">
              {sets.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setEditing(s.id)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-slate-50">
                    <span className="font-medium">{s.title || "Untitled set"}</span>
                    <span className="text-xs text-slate-500">{s.questions.length} questions</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {data.sets.length === 0 && <p className="text-center text-sm text-slate-500">No question sets yet. Pick a unit and make your first one.</p>}
    </div>
  );
}
