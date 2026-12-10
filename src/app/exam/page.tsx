"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, ShieldCheck, Target } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { QuizRunner } from "@/components/QuizRunner";
import { useStore } from "@/lib/store";
import { freshen } from "@/lib/game";
import { FREE_LIMITS, usage } from "@/lib/plan";
import { Paywall } from "@/components/Paywall";
import { Field, NoQuestions, SourcePicker, setupInput, shuffle, useSourceState, type QuizConfig } from "@/components/QuizSetup";

export default function Exam() {
  return (
    <AppShell page="/exam">
      <ExamView />
    </AppShell>
  );
}

function ExamView() {
  const { sources, source, sourceId, setSourceId } = useSourceState();
  const [minutes, setMinutes] = useState(60);
  const [count, setCount] = useState(40);
  const [running, setRunning] = useState<QuizConfig | null>(null);
  const { data, isPremium, setGame } = useStore();
  const examsLeft = usage(data.game).examsLeft;

  if (running) return <QuizRunner questions={running.questions} minutes={running.minutes} mode="exam" onExit={() => setRunning(null)} />;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm">
        <ShieldCheck size={18} className="mt-0.5 text-purple-600" />
        <div>
          <p className="font-medium text-purple-900">Integrity Mode enabled</p>
          <p className="text-xs text-purple-700">No pet powers • No XP boosts • Answers shown at the end</p>
        </div>
      </div>
      {!isPremium && examsLeft === 0 ? (
        <Paywall title="Exam used for this week" body={`Free accounts get ${FREE_LIMITS.examsPerWeek} practice exam a week. It resets on Monday.`} />
      ) : sources.length === 0 ? (
        <NoQuestions />
      ) : (
        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-xl shadow-slate-200/60">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-purple-100 text-purple-600">
            <Target />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold">Exam Practice</h1>
            <p className="text-xs text-slate-500">Configure your exam simulation</p>
          </div>
          <Field label="Questions from">
            <SourcePicker value={sourceId} onChange={setSourceId} />
          </Field>
          <Field label="Duration">
            <select className={setupInput} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[15, 30, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </Field>
          <Field label="Number of questions">
            <select className={setupInput} value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[10, 20, 40, 60].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
          </Field>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p className="mb-1 flex items-center gap-1 font-semibold">
              <AlertTriangle size={13} /> Exam Mode rules
            </p>
            <p>• Pet powers are disabled</p>
            <p>• No XP boosts apply</p>
            <p>• The exam submits itself when time runs out</p>
            <p>• Base XP: +5 per attempt, +15 more if correct</p>
          </div>
          <button
            onClick={() => {
              setGame((g) => {
                const f = freshen(g);
                return { ...f, weekExams: f.weekExams + 1 };
              });
              setRunning({ questions: shuffle(source!.questions).slice(0, count), minutes });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 py-3 text-sm font-semibold text-white"
          >
            Start Exam Mode <ArrowRight size={16} />
          </button>
          {!isPremium && (
            <p className="text-center text-xs font-bold text-slate-500">
              Free plan: {examsLeft} of {FREE_LIMITS.examsPerWeek} exam left this week
            </p>
          )}
        </div>
      )}
    </div>
  );
}
