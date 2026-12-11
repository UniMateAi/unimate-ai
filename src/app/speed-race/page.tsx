"use client";

import { useEffect, useRef, useState } from "react";
import { Crown, Play, Timer, Trophy, Users, Zap } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { AppShell } from "@/components/AppShell";
import Link from "next/link";
import { SourcePicker, setupInput, shuffle, useSourceState } from "@/components/QuizSetup";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { recordAnswer, type Question } from "@/lib/game";

export default function SpeedRace() {
  return (
    <AppShell page="/speed-race">
      <Race />
    </AppShell>
  );
}

const TO_WIN = 10;
const MAX_PLAYERS = 4;
const WIN_BONUS = 100;
const BOT_WIN_BONUS = 50;

// Bots for solo races. rate = chance per second of getting another one right.
const BOT_LEVELS = {
  easy: { label: "Easy", rate: 0.14, names: ["Sleepy Sloth", "Chill Koala", "Lazy Panda"] },
  medium: { label: "Medium", rate: 0.2, names: ["Quick Quokka", "Brainy Bat", "Swift Fox"] },
  hard: { label: "Hard", rate: 0.28, names: ["Turbo Owl", "Genius Cheetah", "Mega Falcon"] },
} as const;
type BotLevel = keyof typeof BOT_LEVELS;

type Player = { id: string; name: string; host: boolean };
type Phase = "menu" | "lobby" | "racing" | "done";

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}

function Race() {
  const { data, user, setGame, authEnabled } = useStore();
  const { sources, source, sourceId, setSourceId } = useSourceState();
  const [phase, setPhase] = useState<Phase>("menu");
  const [code, setCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [qi, setQi] = useState(0);
  const [flash, setFlash] = useState<"right" | "wrong" | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [botLevel, setBotLevel] = useState<BotLevel | null>(null);
  const channel = useRef<RealtimeChannel | null>(null);
  const me = user?.id ?? "me";
  const myName = data.profile!.name;

  useEffect(() => () => void channel.current?.unsubscribe(), []);

  // Bots answer on a timer while a solo race is running.
  useEffect(() => {
    if (phase !== "racing" || !botLevel) return;
    const t = setInterval(() => {
      setScores((s) => {
        const next = { ...s };
        for (const p of players) {
          if (p.id === me || Math.random() > BOT_LEVELS[botLevel].rate) continue;
          next[p.id] = (next[p.id] ?? 0) + 1;
          if (next[p.id] >= TO_WIN) {
            setWinner((w) => w ?? p.id);
            setPhase("done");
          }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, botLevel, players, me]);

  function startBots(level: BotLevel) {
    if (!source) return;
    setBotLevel(level);
    setPlayers([{ id: me, name: myName, host: true }, ...BOT_LEVELS[level].names.map((n, i) => ({ id: `bot${i}`, name: `🤖 ${n}`, host: false }))]);
    setQuestions(shuffle(source.questions).slice(0, 40));
    setScores({});
    setQi(0);
    setWinner(null);
    setIsHost(true);
    setPhase("racing");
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
      .on("broadcast", { event: "start" }, ({ payload }) => {
        setQuestions(payload.questions);
        setScores({});
        setQi(0);
        setWinner(null);
        setPhase("racing");
      })
      .on("broadcast", { event: "score" }, ({ payload }) => setScores((s) => ({ ...s, [payload.id]: payload.correct })))
      .on("broadcast", { event: "finish" }, ({ payload }) => {
        setWinner((w) => w ?? payload.id);
        setPhase("done");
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

  function start() {
    if (botLevel) return startBots(botLevel);
    if (!source) return;
    channel.current?.send({ type: "broadcast", event: "start", payload: { questions: shuffle(source.questions).slice(0, 40) } });
  }

  function answer(opt: number) {
    if (phase !== "racing" || flash) return;
    const q = questions[qi % questions.length];
    const ok = opt === q.answer;
    setGame((g) => recordAnswer(g, ok, "race").game);
    setFlash(ok ? "right" : "wrong");
    const mine = (scores[me] ?? 0) + (ok ? 1 : 0);
    if (botLevel) {
      if (ok) setScores((s) => ({ ...s, [me]: mine }));
      if (ok && mine >= TO_WIN && !winner) {
        setWinner(me);
        setPhase("done");
        setGame((g) => ({ ...g, racesWon: g.racesWon + 1, xpTotal: g.xpTotal + BOT_WIN_BONUS, xpBalance: g.xpBalance + BOT_WIN_BONUS }));
      }
    } else {
      if (ok) channel.current?.send({ type: "broadcast", event: "score", payload: { id: me, correct: mine } });
      if (ok && mine >= TO_WIN) {
        channel.current?.send({ type: "broadcast", event: "finish", payload: { id: me } });
        setGame((g) => ({ ...g, racesWon: g.racesWon + 1, xpTotal: g.xpTotal + WIN_BONUS, xpBalance: g.xpBalance + WIN_BONUS }));
      }
    }
    // A wrong answer costs you a short pause.
    setTimeout(() => {
      setFlash(null);
      setQi((i) => i + 1);
    }, ok ? 400 : 1500);
  }

  if (phase === "menu") {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 p-8 text-center text-white">
          <Zap size={36} className="mx-auto" />
          <h1 className="mt-2 text-2xl font-bold">Speed Race</h1>
          <p className="text-sm text-orange-50">Race up to 3 other students in a multiple choice race. First to {TO_WIN} correct answers wins! 🏆</p>
        </section>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="space-y-3 card p-4">
          <p className="font-semibold">🤖 Race the bots</p>
          {sources.filter((s) => s.questions.length >= TO_WIN).length === 0 ? (
            <p className="text-xs text-slate-500">
              You need a question set with at least {TO_WIN} questions.{" "}
              <Link href="/practice" className="font-semibold text-orange-600 underline">
                Make one on the Practice page
              </Link>
              .
            </p>
          ) : (
            <>
              <SourcePicker value={sourceId} onChange={setSourceId} />
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(BOT_LEVELS) as BotLevel[]).map((l) => (
                  <button
                    key={l}
                    disabled={!source || source.questions.length < TO_WIN}
                    onClick={() => startBots(l)}
                    className="rounded-lg bg-gradient-to-r from-orange-500 to-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {BOT_LEVELS[l].label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">Win against the bots for +{BOT_WIN_BONUS} bonus XP. Beat real students for +{WIN_BONUS}.</p>
            </>
          )}
        </div>
        {!user ? (
          <div className="card p-4 text-center text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Race your friends</p>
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
            <p className="font-semibold">Host a race</p>
            {sources.filter((s) => s.questions.length >= TO_WIN).length === 0 ? (
              <p className="text-xs text-slate-500">You need a question set with at least {TO_WIN} questions. Make one on the Practice page.</p>
            ) : (
              <>
                <SourcePicker value={sourceId} onChange={setSourceId} />
                <button
                  disabled={!source || source.questions.length < TO_WIN}
                  onClick={() => connect(makeCode(), true)}
                  className="flex w-full items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Play size={15} /> Create race
                </button>
                {source && source.questions.length < TO_WIN && <p className="text-xs text-slate-500">Pick a set with at least {TO_WIN} questions.</p>}
              </>
            )}
          </div>
          <form
            className="space-y-3 card p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim().length === 4) connect(joinCode.trim().toUpperCase(), false);
            }}
          >
            <p className="font-semibold">Join a race</p>
            <input className={`${setupInput} text-center font-mono text-lg uppercase tracking-widest`} maxLength={4} placeholder="CODE" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} />
            <button className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white">Join</button>
          </form>
        </div>
        )}
        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <Feature icon={<Trophy className="text-amber-500" />} title="Win XP" body={`+${WIN_BONUS} bonus XP for the winner`} />
          <Feature icon={<Timer className="text-blue-500" />} title="Fast paced" body="Quick 2 to 3 minute races" />
          <Feature icon={<Users className="text-green-500" />} title={`${MAX_PLAYERS} players`} body="Race your friends with a code" />
        </div>
      </div>
    );
  }

  const ranked = [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));

  if (phase === "lobby") {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-sm text-slate-500">Share this code with your friends</p>
        <p className="font-mono text-5xl font-bold tracking-[0.3em] text-orange-600">{code}</p>
        <div className="card p-4 text-left">
          <p className="mb-2 text-sm font-semibold">
            Players ({players.length}/{MAX_PLAYERS})
          </p>
          {players.map((p) => (
            <p key={p.id} className="flex items-center gap-2 py-1 text-sm">
              {p.host && <Crown size={14} className="text-amber-500" />} {p.name} {p.id === me && <span className="text-xs text-slate-400">(you)</span>}
            </p>
          ))}
        </div>
        {isHost ? (
          <button
            disabled={players.length < 2}
            onClick={start}
            className="w-full rounded-lg bg-gradient-to-r from-orange-500 to-red-500 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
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

  const scoreboard = (
    <div className="space-y-2 card p-4">
      {ranked.map((p) => (
        <div key={p.id}>
          <div className="flex justify-between text-xs">
            <span className="font-medium">
              {p.name} {p.id === me && "(you)"}
            </span>
            <span>
              {scores[p.id] ?? 0}/{TO_WIN}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className={`h-2 rounded-full ${p.id === me ? "bg-orange-500" : "bg-slate-400"}`} style={{ width: `${((scores[p.id] ?? 0) / TO_WIN) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );

  if (phase === "done") {
    const winnerName = players.find((p) => p.id === winner)?.name ?? "Someone";
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 p-8 text-white">
          <Trophy size={40} className="mx-auto" />
          <p className="mt-2 text-2xl font-bold">{winner === me ? "You won! 🎉" : `${winnerName} wins!`}</p>
          {winner === me && <p className="text-sm">+{botLevel ? BOT_WIN_BONUS : WIN_BONUS} bonus XP</p>}
        </div>
        {scoreboard}
        {isHost && (
          <button onClick={start} className="w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white">
            Race again
          </button>
        )}
        <button onClick={leave} className="text-xs text-slate-400 hover:text-slate-700">
          Leave
        </button>
      </div>
    );
  }

  const q = questions[qi % questions.length];
  return (
    <div className="mx-auto grid max-w-3xl gap-4 md:grid-cols-[2fr_1fr]">
      <div className={`rounded-2xl border-2 bg-white p-6 transition ${flash === "right" ? "border-emerald-400" : flash === "wrong" ? "border-red-400" : "border-slate-200"}`}>
        <p className="text-lg font-semibold">{q.prompt}</p>
        <div className="mt-4 space-y-2">
          {q.options.map((o, k) => (
            <button
              key={k}
              onClick={() => answer(k)}
              className={`w-full rounded-xl border-2 px-4 py-3 text-left text-sm ${flash && k === q.answer ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-orange-300"}`}
            >
              {o}
            </button>
          ))}
        </div>
        {flash === "wrong" && <p className="mt-3 text-sm font-medium text-red-600">Wrong! Short penalty…</p>}
      </div>
      {scoreboard}
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="card p-4">
      <div className="mx-auto grid place-items-center">{icon}</div>
      <p className="mt-1 font-semibold">{title}</p>
      <p className="text-slate-500">{body}</p>
    </div>
  );
}
