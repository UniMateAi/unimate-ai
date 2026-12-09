"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import type { Question } from "@/lib/game";

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500";

export type QuizConfig = { questions: Question[]; minutes: number | null };

// Pick which questions to use. Shared by Practice and Exam Mode.
export function useQuestionSources() {
  const { data } = useStore();
  const sources = [
    ...data.units
      .map((u) => ({
        id: `unit:${u.id}`,
        label: `All of ${u.code || u.name}`,
        questions: data.sets.filter((s) => s.unitId === u.id).flatMap((s) => s.questions),
      }))
      .filter((s) => s.questions.length > 0),
    ...data.sets
      .filter((s) => s.questions.length > 0)
      .map((s) => {
        const u = data.units.find((x) => x.id === s.unitId);
        return { id: `set:${s.id}`, label: `${u?.code ?? ""} · ${s.title || "Untitled set"}`, questions: s.questions };
      }),
  ];
  return sources;
}

export function shuffle<T>(xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function SourcePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const sources = useQuestionSources();
  return (
    <select className={input} value={value} onChange={(e) => onChange(e.target.value)}>
      {sources.map((s) => (
        <option key={s.id} value={s.id}>
          {s.label} ({s.questions.length})
        </option>
      ))}
    </select>
  );
}

export function NoQuestions() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
      You don&apos;t have any questions yet.{" "}
      <Link href="/practice" className="font-medium text-emerald-700 hover:underline">
        Make a question set
      </Link>{" "}
      for one of your units first.
    </div>
  );
}

export function useSourceState() {
  const sources = useQuestionSources();
  const [sourceId, setSourceId] = useState("");
  const source = sources.find((s) => s.id === sourceId) ?? sources[0];
  return { sources, source, sourceId: source?.id ?? "", setSourceId };
}

export { input as setupInput };
