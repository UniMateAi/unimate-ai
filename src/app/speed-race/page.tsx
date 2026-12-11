"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Crown, ListChecks, Medal, Play, Timer, Trophy, Users, Zap } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { AppShell } from "@/components/AppShell";
import { setupInput, shuffle, useSourceState } from "@/components/QuizSetup";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { recordAnswer, type Question } from "@/lib/game";
import { raceBank } from "@/lib/raceQuestions";

export default function SpeedRace() {
  const [tab, setTab] = useState<"race" | "board">("race");
  return (
    <AppShell page="/speed-race">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="mx-auto grid max-w-sm grid-cols-2 rounded-2xl bg-white p-1 text-sm font-bold shadow-sm">
          {(["race", "board"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-xl py-2 ${tab === t ? "bg-gradient-to-r from-orange-500 to-red-500 text-white" : "text-slate-500"}`}>
              {t === "race" ? "⚡ Race" : "🏆 Race leaderboard"}
            </button>
          ))}
        </div>
        {tab === "race" ? <Race /> : <RaceBoard />}
      </div>
    </AppShell>
  );
}

const TO_WIN = 10;
const MAX_PLAYERS = 4;
const RACE_SECONDS = 180;
const WRONGS_PER_STEP_BACK = 2;
const WIN_BONUS = 100;
const BOT_WIN_BONUS = 50;
const QUICK_FIRE = "quickfire";

// Bots for solo races. Each second a bot tries a question with chance `speed`, and gets it right with chance `accuracy`.
const BOT_LEVELS = {
  easy: { label: "Easy", speed: 0.3, accuracy: 0.65, names: ["Sleepy Sloth", "Chill Koala", "Lazy Panda"] },
  medium: { label: "Medium", speed: 0.33, accuracy: 0.78, names: ["Quick Quokka", "Brainy Bat", "Swift Fox"] },
  hard: { label: "Hard", speed: 0.36, accuracy: 0.9, names: ["Turbo Owl", "Genius Cheetah", "Mega Falcon"] },
} as const;
type BotLevel = keyof typeof BOT_LEVELS;

type Player = { id: string; name: string; host: boolean };
type Stat = { pos: number; correct: number; answered: number; wrong: number };
type Phase = "menu" | "lobby" | "racing" | "done";
const blank: Stat = { pos: 0, correct: 0, answered: 0, wrong: 0 };

// One answer's effect: right = forward a spot, every 2nd wrong = back a spot.
function step(s: Stat, ok: boolean): Stat {
  if (ok) return { ...s, pos: s.pos + 1, correct: s.correct + 1, answered: s.answered + 1 };
  const wrong = s.wrong + 1;
  return { ...s, wrong, answered: s.answered + 1, pos: wrong % WRONGS_PER_STEP_BACK === 0 ? Math.max(0, s.pos - 1) : s.pos };
}

// Highest spot wins. Ties go to more correct, then fewer wrong.
function rank(players: Player[], stats: Record<string, Stat>) {
  const s = (id: string) => stats[id] ?? blank;
  return [...players].sort((a, b) => s(b.id).pos - s(a.id).pos || s(b.id).correct - s(a.id).correct || s(a.id).wrong - s(b.id).wrong);
}

// Wall-clock time, read only from event handlers.
function clock() {
  return Date.now();
}

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}

function Race() {
  const { data, user, setGame, authEnabled } = useStore();
  const { sources } = useSourceState();
  const ownSets = sources.filter((s) => s.questions.length >= TO_WIN);
  const [pick, setPick] = useState(QUICK_FIRE);
  const [phase, setPhase] = useState<Phase>("menu");
  const [code, setCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [qi, setQi] = useState(0);
  const [flash, setFlash] = useState<"right" | "wrong" | "back" | null>(null);
  const [endsAt, setEndsAt] = useState(0);
  const [left, setLeft] = useState(RACE_SECONDS);
  const [winner, setWinner] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [botLevel, setBotLevel] = useState<BotLevel | null>(null);
  const channel = useRef<RealtimeChannel | null>(null);
  const rewarded = useRef(false);
  const me = user?.id ?? "me";
  const myName = data.profile?.name ?? "You";

  useEffect(() => () => void channel.current?.unsubscribe(), []);

  function chosenQuestions(): Question[] {
    const own = ownSets.find((s) => s.id === pick);
    return shuffle(own ? own.questions : raceBank()).slice(0, 60);
  }

  function begin(qs: Question[], startAt: number) {
    setQuestions(qs);
    setStats({});
    setQi(0);
    setWinner(null);
    setFlash(null);
    rewarded.current = false;
    setEndsAt(startAt + RACE_SECONDS * 1000);
    setLeft(RACE_SECONDS);
    setPhase("racing");
  }

  function finish(id: string | null) {
    setWinner((w) => w ?? id);
    setPhase("done");
  }

  // The 3-minute clock. When it runs out, whoever is furthest ahead wins.
  useEffect(() => {
    if (phase !== "racing") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setPhase("done");
    }, 250);
    return () => clearInterval(t);
  }, [phase, endsAt]);

  // Bots answer on a timer in solo races, with the same rules as you.
  useEffect(() => {
    if (phase !== "racing" || !botLevel) return;
    const lvl = BOT_LEVELS[botLevel];
    const t = setInterval(() => {
      setStats((prev) => {
        const next = { ...prev };
        for (const p of players) {
          if (p.id === me || Math.random() > lvl.speed) continue;
          next[p.id] = step(next[p.id] ?? blank, Math.random() < lvl.accuracy);
          if (next[p.id].pos >= TO_WIN) finish(p.id);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, botLevel, players, me]);

  // Pay out the win bonus once the race ends.
  const ranked = rank(players, stats);
  const champion = winner ?? (ranked[0] && (stats[ranked[0].id]?.pos ?? 0) > 0 ? ranked[0].id : null);
  useEffect(() => {
    if (phase !== "done" || rewarded.current || champion !== me) return;
    rewarded.current = true;
    const bonus = botLevel ? BOT_WIN_BONUS : WIN_BONUS;
    setGame((g) => ({ ...g, racesWon: g.racesWon + 1, xpTotal: g.xpTotal + bonus, xpBalance: g.xpBalance + bonus }));
  }, [phase, champion, me, botLevel, setGame]);

  function startBots(level: BotLevel) {
    channel.current?.unsubscribe();
    channel.current = null;
    setBotLevel(level);
    setIsHost(true);
    setPlayers([{ id: me, name: myName, host: true }, ...BOT_LEVELS[level].names.map((n, i) => ({ id: `bot${i}`, name: `🤖 ${n}`, host: false }))]);
    begin(chosenQuestions(), clock());
  }

  function connect(room: string, host: boolean) {
    if (!supabase) return;
    setError("");
    setBotLevel(null);
    const ch = supabase.channel(`race:${room}`, { config: { presence: { key: me }, broadcast: { self: true } } });
    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<Player>();
      setPlayers(Object.values(state).map((v) => v[0]));
    })
      .on("broadcast", { event: "start" }, ({ payload }) => begin(payload.questions, payload.startAt))
      .on("broadcast", { event: "stat" }, ({ payload }) => {
        setStats((s) => ({ ...s, [payload.id]: payload.stat }));
        if (payload.stat.pos >= TO_WIN) finish(payload.id);
      })
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED") return;
        const count = Object.keys(ch.presenceState()).length;
        if (!host && count >= MAX_PLAYERS) {
          setError("That race is full.");
          ch.unsubscribe();
          setPhase("menu");
          return;
        }
        await ch.track({ id: me, name: myName, host } satisfies Player);
      });
    channel.current = ch;
    setCode(room);
    setIsHost(host);
    setPhase("lobby");
  }

  function leave() {
    channel.current?.unsubscribe();
    channel.current = null;
    setPhase("menu");
    setPlayers([]);
    setBotLevel(null);
  }

  function again() {
    if (botLevel) return startBots(botLevel);
    channel.current?.send({ type: "broadcast", event: "start", payload: { questions: chosenQuestions(), startAt: clock() } });
  }

  function answer(opt: number) {
    if (phase !== "racing" || flash) return;
    const q = questions[qi % questions.length];
    const ok = opt === q.answer;
    setGame((g) => recordAnswer(g, ok, "race").game);
    const before = stats[me] ?? blank;
    const after = step(before, ok);
    setStats((s) => ({ ...s, [me]: after }));
    if (botLevel && after.pos >= TO_WIN) finish(me);
    if (!botLevel) channel.current?.send({ type: "broadcast", event: "stat", payload: { id: me, stat: after } });
    setFlash(ok ? "right" : after.pos < before.pos ? "back" : "wrong");
    setTimeout(
      () => {
        setFlash(null);
        setQi((i) => i + 1);
      },
      ok ? 300 : 900,
    );
  }

  const scoreboard = (
    <div className="space-y-3 card p-4">
      {ranked.map((p, i) => {
        const s = stats[p.id] ?? blank;
        return (
          <div key={p.id}>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="truncate">
                {i + 1}. {p.name} {p.id === me && "(you)"}
              </span>
              <span>
                {s.pos}/{TO_WIN}
              </span>
            </div>
            <div className="mt-1 h-3 rounded-full bg-slate-100">
              <div className={`h-3 rounded-full transition-all ${p.id === me ? "bg-gradient-to-r from-orange-500 to-red-500" : "bg-slate-400"}`} style={{ width: `${(s.pos / TO_WIN) * 100}%` }} />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              ✅ {s.correct} · ❌ {s.wrong} · {s.answered} answered
            </p>
          </div>
        );
      })}
    </div>
  );

  if (phase === "menu") {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl bg-gradient-to-r from-orange-500 to-red-500 p-7 text-center text-white">
          <Zap size={36} className="mx-auto" />
          <h1 className="mt-2 text-3xl font-bold">Speed Race</h1>
          <p className="font-semibold text-orange-50">First to {TO_WIN} correct wins. Every 2 wrong answers moves you back a spot. You&apos;ve got 3 minutes!</p>
        </section>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="space-y-3 card p-4">
          <p className="font-bold">Questions</p>
          <select className={setupInput} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value={QUICK_FIRE}>⚡ Quick Fire: easy general questions</option>
            {ownSets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.questions.length})
              </option>
            ))}
          </select>
          {ownSets.length === 0 && (
            <p className="text-xs text-slate-500">
              Want to race on your own unit?{" "}
              <Link href="/practice" className="font-semibold text-orange-600 underline">
                Make a set with {TO_WIN}+ questions
              </Link>{" "}
              and it shows up here.
            </p>
          )}
        </div>

        <div className="space-y-3 card p-4">
          <p className="font-bold">🤖 Race the bots</p>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(BOT_LEVELS) as BotLevel[]).map((l) => (
              <button key={l} onClick={() => startBots(l)} className="rounded-xl bg-gradient-to-r from-orange-500 to-red-500 py-3 font-bold text-white">
                {BOT_LEVELS[l].label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Win against the bots for +{BOT_WIN_BONUS} bonus XP. Beat real students for +{WIN_BONUS}.
          </p>
        </div>

        {!user ? (
          <div className="card p-4 text-center text-sm text-slate-600">
            <p className="font-bold text-slate-900">Race your friends</p>
            {authEnabled ? (
              <p className="mt-1">
                <Link href="/login" className="font-semibold text-orange-600 underline">
                  Log in
                </Link>{" "}
                to host or join a race with a code.
              </p>
            ) : (
              <p className="mt-1">Racing friends turns on once accounts are switched on.</p>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 card p-4">
              <p className="font-bold">Host a race</p>
              <p className="text-xs text-slate-500">Uses the questions picked above. Share the code with up to 3 friends.</p>
              <button onClick={() => connect(makeCode(), true)} className="flex w-full items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 py-2.5 font-bold text-white">
                <Play size={15} /> Create race
              </button>
            </div>
            <form
              className="space-y-3 card p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim().length === 4) connect(joinCode.trim().toUpperCase(), false);
              }}
            >
              <p className="font-bold">Join a race</p>
              <input className={`${setupInput} text-center font-mono text-lg uppercase tracking-widest`} maxLength={4} placeholder="CODE" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} />
              <button className="w-full rounded-xl bg-slate-900 py-2.5 font-bold text-white">Join</button>
            </form>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <Feature icon={<Trophy className="text-amber-500" />} title="Win XP" body={`+${WIN_BONUS} bonus XP for beating friends`} />
          <Feature icon={<Timer className="text-blue-500" />} title="3 minutes" body="Furthest ahead when time's up wins" />
          <Feature icon={<Users className="text-green-500" />} title={`${MAX_PLAYERS} racers`} body="You plus 3 friends or bots" />
        </div>
      </div>
    );
  }

  if (phase === "lobby") {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-sm text-slate-500">Share this code with your friends</p>
        <p className="font-mono text-5xl font-bold tracking-[0.3em] text-orange-600">{code}</p>
        <div className="card p-4 text-left">
          <p className="mb-2 text-sm font-bold">
            Players ({players.length}/{MAX_PLAYERS})
          </p>
          {players.map((p) => (
            <p key={p.id} className="flex items-center gap-2 py-1 text-sm">
              {p.host && <Crown size={14} className="text-amber-500" />} {p.name} {p.id === me && <span className="text-xs text-slate-400">(you)</span>}
            </p>
          ))}
        </div>
        {isHost ? (
          <button disabled={players.length < 2} onClick={again} className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-red-500 py-3 font-bold text-white disabled:opacity-50">
            {players.length < 2 ? "Waiting for another player…" : "Start race"}
          </button>
        ) : (
          <p className="text-sm text-slate-500">Waiting for the host to start…</p>
        )}
        <button onClick={leave} className="text-xs text-slate-400 hover:text-slate-700">
          Leave
        </button>
      </div>
    );
  }

  if (phase === "done") {
    const winnerName = players.find((p) => p.id === champion)?.name;
    const mine = stats[me] ?? blank;
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="rounded-3xl bg-gradient-to-r from-orange-500 to-red-500 p-8 text-white">
          <Trophy size={40} className="mx-auto" />
          <p className="mt-2 text-3xl font-bold">{champion === me ? "You won! 🎉" : winnerName ? `${winnerName} wins!` : "Time's up!"}</p>
          {champion === me && <p className="font-semibold">+{botLevel ? BOT_WIN_BONUS : WIN_BONUS} bonus XP</p>}
          {!winner && <p className="text-sm text-orange-50">Nobody reached {TO_WIN}, so the furthest ahead wins.</p>}
          <p className="mt-2 text-sm font-semibold">
            You answered {mine.answered}, got {mine.correct} right
          </p>
        </div>
        {scoreboard}
        {isHost && (
          <button onClick={again} className="w-full rounded-xl bg-slate-900 py-3 font-bold text-white">
            Race again
          </button>
        )}
        <button onClick={leave} className="text-xs text-slate-400 hover:text-slate-700">
          Back to menu
        </button>
      </div>
    );
  }

  const q = questions[qi % questions.length];
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
      <div className={`rounded-3xl border-2 border-b-[5px] bg-white p-6 transition ${flash === "right" ? "border-emerald-400" : flash ? "border-red-400" : "border-slate-200"}`}>
        <div className="mb-3 flex items-center justify-between text-sm font-bold">
          <span className={`flex items-center gap-1 rounded-full px-3 py-1 ${left <= 30 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>
            <Timer size={14} /> {mm}:{ss}
          </span>
          <span className="text-slate-500">
            Spot {(stats[me] ?? blank).pos}/{TO_WIN}
          </span>
        </div>
        <p className="text-xl font-bold">{q.prompt}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {q.options.map((o, k) => (
            <button
              key={k}
              onClick={() => answer(k)}
              className={`rounded-2xl border-2 px-4 py-3 text-left font-semibold ${flash && k === q.answer ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-orange-300"}`}
            >
              {o}
            </button>
          ))}
        </div>
        {flash === "wrong" && <p className="mt-3 text-sm font-bold text-red-600">Wrong! One more wrong and you go back a spot.</p>}
        {flash === "back" && <p className="mt-3 text-sm font-bold text-red-600">2 wrong: back a spot! ⬅️</p>}
      </div>
      {scoreboard}
    </div>
  );
}

// ---------- Race leaderboard ----------

type BoardRow = { user_id: string; name: string; uni: string; race_answered: number; race_correct: number; races_won: number };

function RaceBoard() {
  const { data, user, authEnabled } = useStore();
  const [sort, setSort] = useState<"race_answered" | "race_correct">("race_answered");
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [error, setError] = useState("");
  const g = data.game;
  const self: BoardRow = { user_id: user?.id ?? "me", name: data.profile?.name ?? "You", uni: data.profile?.uni ?? "", race_answered: g.raceAnswered, race_correct: g.raceCorrect, races_won: g.racesWon };

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from("public_profiles")
      .select("user_id,name,uni,race_answered,race_correct,races_won")
      .order(sort, { ascending: false })
      .limit(50)
      .then(({ data: d, error: e }) => {
        if (e) setError("Couldn't load the race leaderboard. Has the latest database setup been run?");
        else setRows(d as BoardRow[]);
      });
  }, [sort, user]);

  const shown = user ? rows : [self];

  return (
    <div className="space-y-4">
      <div className="flex justify-center gap-2 text-sm font-bold">
        {([
          ["race_answered", "Most answered", ListChecks],
          ["race_correct", "Most correct", CheckCircle2],
        ] as const).map(([k, label, Icon]) => (
          <button key={k} onClick={() => setSort(k)} className={`flex items-center gap-1 rounded-full px-4 py-2 ${sort === k ? "bg-orange-500 text-white" : "bg-white text-slate-600 shadow-sm"}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>
      <section className="card p-4">
        {!user && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {authEnabled ? (
              <>
                <Link href="/login" className="font-bold underline">
                  Log in
                </Link>{" "}
                to see how you stack up against other racers.
              </>
            ) : (
              "Other racers show up here once accounts are switched on. For now it's just you!"
            )}
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!shown && !error && <p className="text-sm text-slate-500">Loading…</p>}
        <ol className="space-y-2">
          {shown?.map((r, i) => {
            const mine = r.user_id === self.user_id;
            return (
              <li key={r.user_id} className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 ${mine ? "border-orange-300 bg-orange-50" : "border-slate-100"}`}>
                <span className="w-7 text-center font-bold text-slate-500">{i < 3 ? <Medal size={20} className={["text-amber-500", "text-slate-400", "text-orange-700"][i]} /> : i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">
                    {r.name || "Student"} {mine && <span className="rounded-full bg-orange-200 px-2 py-0.5 text-[10px] text-orange-800">You</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{r.uni}</p>
                </div>
                <Num label="Answered" value={r.race_answered} on={sort === "race_answered"} />
                <Num label="Correct" value={r.race_correct} on={sort === "race_correct"} />
                <Num label="Wins" value={r.races_won} />
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Num({ label, value, on }: { label: string; value: number; on?: boolean }) {
  return (
    <div className="w-16 text-center">
      <p className={`font-bold ${on ? "text-orange-600" : "text-slate-700"}`}>{(value ?? 0).toLocaleString()}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="card p-4">
      <div className="mx-auto grid place-items-center">{icon}</div>
      <p className="mt-1 font-bold">{title}</p>
      <p className="text-slate-500">{body}</p>
    </div>
  );
}
