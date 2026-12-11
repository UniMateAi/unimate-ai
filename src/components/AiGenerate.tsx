"use client";

import { useState } from "react";
import { FileUp, Loader2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { freshen, type Question } from "@/lib/game";
import { newId } from "@/lib/grades";
import { FREE_LIMITS, usage } from "@/lib/plan";
import { Paywall } from "./Paywall";

// Upload a PDF (or paste notes) and get AI-written questions added to the set.
export function AiGenerate({ onQuestions }: { onQuestions: (qs: Question[]) => void }) {
  const { data, setGame, isPremium } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [count, setCount] = useState(10);
  const [kind, setKind] = useState<"mc" | "tf" | "mix">("mc");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [paywall, setPaywall] = useState(false);
  const left = usage(freshen(data.game)).uploadsLeft;

  async function generate() {
    setMsg(null);
    if (!isPremium && left === 0) return setPaywall(true);
    if (!file && notes.trim().length < 100) return setMsg({ ok: false, text: "Pick a PDF or paste at least a paragraph of notes." });
    setBusy(true);
    try {
      const body = new FormData();
      if (file) body.append("file", file);
      else body.append("notes", notes);
      body.append("count", String(count));
      body.append("kind", kind);
      const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined;
      const res = await fetch("/api/generate", { method: "POST", body, headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const json = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok || json.error) return setMsg({ ok: false, text: json.error ?? "Something went wrong. Try again." });
      const qs: Question[] = json.questions.map((q: Omit<Question, "id">) => ({ ...q, id: newId() }));
      onQuestions(qs);
      setGame((g) => {
        const f = freshen(g);
        return { ...f, weekUploads: f.weekUploads + 1 };
      });
      setFile(null);
      setNotes("");
      setMsg({ ok: true, text: `Added ${qs.length} questions. Check them below and delete any you don't like.` });
    } finally {
      setBusy(false);
    }
  }

  if (paywall)
    return <Paywall title="You've used this week's uploads" body={`Free plans get ${FREE_LIMITS.uploadsPerWeek} AI uploads a week. They reset every Monday.`} onClose={() => setPaywall(false)} />;

  const chip = (on: boolean) => `rounded-full px-3 py-1 text-xs font-bold ${on ? "bg-violet-600 text-white" : "bg-white text-violet-700"}`;

  return (
    <div className="space-y-3 rounded-2xl border-2 border-violet-200 bg-violet-50 p-4 text-sm">
      <div className="flex items-center gap-2">
        <Sparkles size={18} className="text-violet-600" />
        <p className="flex-1 font-bold text-violet-900">Make questions from your notes with AI</p>
        <span className="rounded-full bg-violet-200 px-2 py-0.5 text-[11px] font-bold text-violet-800">
          {isPremium ? "Unlimited" : `${left} of ${FREE_LIMITS.uploadsPerWeek} left this week`}
        </span>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-violet-300 bg-white px-4 py-3 hover:border-violet-500">
        <FileUp size={20} className="text-violet-600" />
        <span className="flex-1 truncate text-violet-900">{file ? file.name : "Choose a PDF (lecture slides, readings, notes). Max 4 MB."}</span>
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      {!file && (
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="…or paste your notes here"
          className="w-full rounded-xl border-2 border-violet-200 bg-white px-3 py-2 outline-none focus:border-violet-500"
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        {([5, 10, 20] as const).map((n) => (
          <button key={n} type="button" className={chip(count === n)} onClick={() => setCount(n)}>
            {n} questions
          </button>
        ))}
        <span className="mx-1 text-violet-300">|</span>
        {(["mc", "tf", "mix"] as const).map((k) => (
          <button key={k} type="button" className={chip(kind === k)} onClick={() => setKind(k)}>
            {k === "mc" ? "Multiple choice" : k === "tf" ? "True / false" : "Mix"}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={generate}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 py-2.5 font-bold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        {busy ? "Writing your questions…" : "Generate questions"}
      </button>
      {msg && <p className={`text-xs font-semibold ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
