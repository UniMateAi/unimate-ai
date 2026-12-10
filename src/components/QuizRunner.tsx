"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, XCircle, Zap } from "lucide-react";
import { useStore } from "@/lib/store";
import { activePowers, POWERS, recordAnswer, type Question } from "@/lib/game";
import { usage } from "@/lib/plan";
import { Paywall } from "@/components/Paywall";

type Mode = "practice" | "exam";

// Runs a quiz. Practice: instant feedback after each question, pet XP boost.
// Exam: no feedback until you submit, timer ends it, no boosts.
export function QuizRunner({
  questions,
  mode,
  minutes,
  onExit,
}: {
  questions: Question[];
  mode: Mode;
  minutes: number | null;
  onExit: () => void;
}) {
  const { data, setGame, isPremium } = useStore();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [revealed, setRevealed] = useState(false); // practice only
  const [xpEarned, setXpEarned] = useState(0);
  const [finished, setFinished] = useState(false);
  // Superpowers of the equipped pet, Practice Mode only.
  const [powers] = useState(() => (mode === "practice" ? activePowers(data.game) : []));
  const [left, setLeft] = useState(minutes ? minutes * 60 + (powers.includes("timeFreeze") ? 120 : 0) : null);
  const [run, setRun] = useState({ streak: 0, correct: 0 });
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]); // options removed by 50/50 on this question
  const [secondUsed, setSecondUsed] = useState(false);
  const [struck, setStruck] = useState<number | null>(null); // wrong pick forgiven by Second Chance
  const [toast, setToast] = useState("");
  const started = useRef(0);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  // Countdown
  useEffect(() => {
    if (left === null || finished) return;
    if (left <= 0) {
      finish();
      return;
    }
    const t = setTimeout(() => setLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, finished]);

  function finish() {
    if (finished) return;
    const seconds = Math.round((Date.now() - started.current) / 1000);
    if (mode === "exam") {
      // Score everything at the end.
      const answers = questions.map((q, k) => (picked[k] === null ? null : picked[k] === q.answer)).filter((x): x is boolean => x !== null);
      setXpEarned(answers.reduce((t, ok) => t + 5 + (ok ? 15 : 0), 0)); // exams have no boosts
      setGame((g) => {
        let next = g;
        for (const ok of answers) next = recordAnswer(next, ok, "exam").game;
        return { ...next, examsTaken: next.examsTaken + 1, studySeconds: next.studySeconds + seconds };
      });
    } else {
      setGame((g) => ({ ...g, studySeconds: g.studySeconds + seconds }));
    }
    setFinished(true);
  }

  function choose(opt: number) {
    if (mode === "practice") {
      if (revealed) return;
      const q = questions[i];
      setPicked((p) => p.map((x, k) => (k === i ? opt : x)));
      setRevealed(true);
      const ok = opt === q.answer;
      if (!ok && powers.includes("secondChance") && !secondUsed) {
        setSecondUsed(true);
        setStruck(opt);
        setPicked((p) => p.map((x, k) => (k === i ? null : x)));
        setRevealed(false);
        setToast("🔁 Second Chance! That one doesn't count. Try again.");
        return;
      }
      const session = { streakBefore: run.streak, correctBefore: run.correct };
      const r = Math.random();
      const res = recordAnswer(data.game, ok, "practice", new Date(), session, () => r);
      setXpEarned((x) => x + res.xp);
      setGame((g) => recordAnswer(g, ok, "practice", new Date(), session, () => r).game);
      setRun((s) => ({ streak: ok ? s.streak + 1 : 0, correct: s.correct + (ok ? 1 : 0) }));
      setToast(res.foundEgg ? "🍀 Lucky Find! You found a Common egg." : "");
    } else {
      setPicked((p) => p.map((x, k) => (k === i ? opt : x)));
    }
  }

  const score = questions.filter((q, k) => picked[k] === q.answer).length;

  if (finished) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className={`rounded-2xl p-6 text-center text-white ${mode === "exam" ? "bg-gradient-to-r from-purple-500 to-violet-600" : "bg-gradient-to-r from-green-500 to-emerald-500"}`}>
          <p className="text-sm opacity-90">{mode === "exam" ? "Exam finished" : "Practice finished"}</p>
          <p className="mt-1 text-4xl font-bold">
            {score} / {questions.length}
          </p>
          <p className="mt-1 text-sm">{Math.round((score / Math.max(1, questions.length)) * 100)}% correct</p>
          <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">
            <Zap size={14} /> +{xpEarned} XP
          </p>
        </div>
        <div className="space-y-2">
          {questions.map((q, k) => {
            const ok = picked[k] === q.answer;
            return (
              <div key={q.id} className="card p-4 text-sm">
                <p className="flex items-start gap-2 font-medium">
                  {ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />}
                  {q.prompt}
                </p>
                <p className="mt-1 pl-6 text-slate-600">
                  Answer: <strong>{q.options[q.answer]}</strong>
                  {picked[k] !== null && !ok && <span className="text-red-600"> (you said {q.options[picked[k]!]})</span>}
                  {picked[k] === null && <span className="text-slate-400"> (not answered)</span>}
                </p>
                {q.explanation && <p className="mt-1 pl-6 text-xs text-slate-500">{q.explanation}</p>}
              </div>
            );
          })}
        </div>
        <button onClick={onExit} className="w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white">
          Done
        </button>
      </div>
    );
  }

  // Free plan: stop practice once today's questions run out.
  if (mode === "practice" && !isPremium && !revealed && usage(data.game).questionsLeft === 0) {
    return (
      <div className="space-y-4">
        <Paywall title="Daily limit reached!" body="You've answered all your free practice questions for today. Nice work!" />
        <button onClick={finish} className="mx-auto block rounded-2xl bg-slate-900 px-6 py-3 text-white">
          See my results
        </button>
      </div>
    );
  }

  const q = questions[i];
  const answeredCount = picked.filter((p) => p !== null).length;
  const last = i === questions.length - 1;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Question {i + 1} of {questions.length}
        </span>
        <span className="flex items-center gap-3">
          {mode === "practice" && (
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Zap size={14} /> +{xpEarned}
            </span>
          )}
          {left !== null && (
            <span className={`flex items-center gap-1 font-mono ${left < 60 ? "text-red-600" : ""}`}>
              <Clock size={14} /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          )}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200">
        <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${((i + 1) / questions.length) * 100}%` }} />
      </div>
      {powers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {powers.map((pw) => (
            <span key={pw} title={POWERS[pw].description} className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700">
              {POWERS[pw].emoji} {POWERS[pw].name}
            </span>
          ))}
          {run.streak >= 3 && powers.includes("hotStreak") && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700">🔥 {run.streak} in a row</span>}
        </div>
      )}

      <div className="card p-6 shadow-sm">
        <p className="text-lg font-semibold">{q.prompt}</p>
        <div className="mt-5 space-y-2">
          {q.options.map((o, k) => {
            if (hidden.includes(k)) return null;
            if (struck === k)
              return (
                <button key={k} disabled className="w-full rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-400 line-through">
                  {o}
                </button>
              );
            const chosen = picked[i] === k;
            let tone = chosen ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-slate-300";
            if (mode === "practice" && revealed) {
              if (k === q.answer) tone = "border-emerald-500 bg-emerald-50";
              else if (chosen) tone = "border-red-400 bg-red-50";
              else tone = "border-slate-200 opacity-60";
            }
            return (
              <button key={k} onClick={() => choose(k)} className={`w-full rounded-xl border-2 px-4 py-3 text-left text-sm transition ${tone}`}>
                {o}
              </button>
            );
          })}
        </div>
        {toast && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">{toast}</p>}
        {mode === "practice" && powers.includes("fiftyFifty") && !fiftyUsed && !revealed && q.options.length > 2 && (
          <button
            onClick={() => {
              const wrong = q.options.map((_, k) => k).filter((k) => k !== q.answer && k !== struck);
              setHidden(wrong.sort(() => Math.random() - 0.5).slice(0, 2));
              setFiftyUsed(true);
            }}
            className="mt-3 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700"
          >
            ✂️ Use 50/50
          </button>
        )}
        {mode === "practice" && revealed && (
          <div className={`mt-4 rounded-lg px-4 py-3 text-sm ${picked[i] === q.answer ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
            <p className="font-semibold">{picked[i] === q.answer ? "Correct! 🎉" : `Not quite. The answer is "${q.options[q.answer]}".`}</p>
            {q.explanation && <p className="mt-1">{q.explanation}</p>}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {mode === "exam" && (
          <button disabled={i === 0} onClick={() => setI(i - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm disabled:opacity-40">
            Back
          </button>
        )}
        {mode === "practice" ? (
          <button
            disabled={!revealed}
            onClick={() => {
              if (last) finish();
              else {
                setI(i + 1);
                setRevealed(false);
                setHidden([]);
                setStruck(null);
                setToast("");
              }
            }}
            className="flex-1 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            {last ? "See results" : "Next question"}
          </button>
        ) : last ? (
          <button
            onClick={() => {
              if (answeredCount < questions.length && !confirm(`You've answered ${answeredCount} of ${questions.length}. Submit anyway?`)) return;
              finish();
            }}
            className="flex-1 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 py-3 text-sm font-semibold text-white"
          >
            Submit exam
          </button>
        ) : (
          <button onClick={() => setI(i + 1)} className="flex-1 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 py-3 text-sm font-semibold text-white">
            Next
          </button>
        )}
      </div>
      <button onClick={() => (confirm("Leave this session? Progress so far is kept.") ? (mode === "exam" ? finish() : onExit()) : null)} className="w-full text-xs text-slate-400 hover:text-slate-700">
        {mode === "exam" ? "End exam now" : "Quit practice"}
      </button>
    </div>
  );
}
