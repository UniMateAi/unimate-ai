"use client";

import { useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { newId } from "@/lib/grades";
import type { Question, QuestionSet } from "@/lib/game";

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

export function SetEditor({ set, unitLabel, onChange, onDelete, onClose }: { set: QuestionSet; unitLabel: string; onChange: (s: QuestionSet) => void; onDelete: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Question>(blank("mc"));
  const [kind, setKind] = useState<"mc" | "tf">("mc");

  function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    const options = draft.options.map((o) => o.trim());
    if (!draft.prompt.trim() || options.some((o) => !o)) return;
    onChange({ ...set, questions: [...set.questions, { ...draft, id: newId(), prompt: draft.prompt.trim(), options, explanation: draft.explanation.trim() }] });
    setDraft(blank(kind));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-900">
          ← All sets
        </button>
        <span className="ml-auto text-xs text-slate-500">{unitLabel}</span>
      </div>
      <input className={`${input} text-lg font-semibold`} value={set.title} onChange={(e) => onChange({ ...set, title: e.target.value })} placeholder="Set title, e.g. Week 3: Memory" />

      <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm">
        <Sparkles size={18} className="text-violet-600" />
        <div className="flex-1">
          <p className="font-medium text-violet-900">Generate questions from your notes</p>
          <p className="text-xs text-violet-700">Upload lecture slides and get a full set of questions, cue cards or a practice exam. Premium feature, coming soon.</p>
        </div>
        <span className="rounded-full bg-violet-200 px-2 py-0.5 text-[10px] font-semibold text-violet-800">PREMIUM</span>
      </div>

      <ol className="space-y-2">
        {set.questions.map((q, n) => (
          <li key={q.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <div className="flex gap-2">
              <span className="font-semibold text-slate-400">{n + 1}.</span>
              <div className="flex-1">
                <p className="font-medium">{q.prompt}</p>
                <ul className="mt-1 space-y-0.5">
                  {q.options.map((o, k) => (
                    <li key={k} className={k === q.answer ? "font-medium text-emerald-700" : "text-slate-500"}>
                      {k === q.answer ? "✓" : "·"} {o}
                    </li>
                  ))}
                </ul>
                {q.explanation && <p className="mt-1 text-xs text-slate-500">{q.explanation}</p>}
              </div>
              <button className="self-start text-slate-300 hover:text-red-600" onClick={() => onChange({ ...set, questions: set.questions.filter((x) => x.id !== q.id) })}>
                <Trash2 size={15} />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <form onSubmit={addQuestion} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Add a question</p>
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
            {(["mc", "tf"] as const).map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => {
                  setKind(k);
                  setDraft(blank(k, draft.prompt));
                }}
                className={`rounded-md px-3 py-1 ${kind === k ? "bg-white font-medium shadow-sm" : "text-slate-500"}`}
              >
                {k === "mc" ? "Multiple choice" : "True / false"}
              </button>
            ))}
          </div>
        </div>
        <textarea className={input} rows={2} placeholder="Question" value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} />
        <p className="text-xs text-slate-500">Tick the correct answer.</p>
        {draft.options.map((o, k) => (
          <div key={k} className="flex items-center gap-2">
            <input type="radio" name="answer" className="h-4 w-4 accent-emerald-600" checked={draft.answer === k} onChange={() => setDraft({ ...draft, answer: k })} />
            {kind === "tf" ? (
              <span className="text-sm">{o}</span>
            ) : (
              <input className={input} placeholder={`Option ${k + 1}`} value={o} onChange={(e) => setDraft({ ...draft, options: draft.options.map((x, j) => (j === k ? e.target.value : x)) })} />
            )}
          </div>
        ))}
        <input className={input} placeholder="Explanation (optional, shown after answering)" value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
        <button className="flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white hover:bg-emerald-700">
          <Plus size={16} /> Add question
        </button>
      </form>

      <button
        className="w-full text-xs text-slate-400 hover:text-red-600"
        onClick={() => {
          if (confirm("Delete this question set?")) onDelete();
        }}
      >
        Delete set
      </button>
    </div>
  );
}

function blank(kind: "mc" | "tf", prompt = ""): Question {
  return { id: "", prompt, options: kind === "tf" ? ["True", "False"] : ["", "", "", ""], answer: 0, explanation: "" };
}
