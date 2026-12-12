"use client";

// Keeps the student's data in the browser (localStorage), and when they're
// logged in, also saves it to their Supabase account so it follows them
// between devices.

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import type { Unit } from "./grades";
import { freshen, newGame, weekKey, type Game, type QuestionSet } from "./game";
import type { Plan } from "./plan";
import { supabase } from "./supabase";

export type Profile = {
  name: string;
  uni: string;
  degrees: string[]; // one, or two for a double degree
  year: number; // year level, 1-5
};

// Older saves had a single "degree" string.
function migrate(raw: Partial<AppData>): AppData {
  const game = { ...newGame(), ...(raw.game ?? {}) };
  game.pets = game.pets.map((p) => ({ ...p, level: p.level ?? 1, petXp: p.petXp ?? 0 }));
  const d: AppData = { ...empty(), ...raw, game };
  const p = d.profile as (Profile & { degree?: string }) | null;
  if (p && !Array.isArray(p.degrees)) {
    d.profile = { name: p.name, uni: p.uni, degrees: p.degree ? [p.degree] : [], year: p.year ?? 1 };
  }
  return d;
}

export function describeProfile(p: Profile) {
  return [p.uni, `Year ${p.year}`, p.degrees.join(" / ")].filter(Boolean).join(" • ");
}

export type AppData = {
  profile: Profile | null;
  units: Unit[];
  game: Game;
  sets: QuestionSet[];
  plan: Plan; // set by the payment system once it's connected
};

const KEY = "unimate-data-v1";
const empty = (): AppData => ({ profile: null, units: [], game: newGame(), sets: [], plan: "free" });

type Store = {
  data: AppData;
  loaded: boolean;
  user: User | null;
  authEnabled: boolean;
  setProfile: (p: Profile) => void;
  setUnits: (fn: (units: Unit[]) => Unit[]) => void;
  setGame: (fn: (g: Game) => Game) => void;
  setSets: (fn: (sets: QuestionSet[]) => QuestionSet[]) => void;
  isPremium: boolean;
  subscription: Subscription | null;
  refreshSubscription: () => void;
  reset: () => void;
  logOut: () => Promise<void>;
};

// Premium status, written only by the server when Stripe confirms a payment.
export type Subscription = { status: string; interval: string | null; current_period_end: string | null; cancel_at_period_end: boolean };
const ACTIVE = ["active", "trialing", "past_due"];

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(empty);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const syncedFor = useRef<string | null>(null); // which user's cloud data we've loaded
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [subTick, setSubTick] = useState(0);

  // 1. Load what's saved on this device.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved data once on mount
      if (raw) setData(migrate(JSON.parse(raw)));
    } catch {
      // ignore broken saved data
    }
    setLoaded(true);
  }, []);

  // 2. Keep track of who's logged in.
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // 3. When someone logs in, pull their saved data. If their account is
  //    empty (first login), keep what's on this device and upload it.
  useEffect(() => {
    if (!supabase || !user || !loaded || syncedFor.current === user.id) return;
    const client = supabase;
    client
      .from("user_data")
      .select("data")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data: row, error }) => {
        if (error) {
          console.error("Couldn't load your saved data", error);
          return;
        }
        const cloud = row?.data as AppData | undefined;
        if (cloud && cloud.profile) setData(migrate(cloud));
        syncedFor.current = user.id;
      });
  }, [user, loaded]);

  // 3b. Look up Premium for the logged-in user.
  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from("subscriptions")
      .select("status,interval,current_period_end,cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data: row }) => setSubscription((row as Subscription | null) ?? null));
  }, [user, subTick]);

  // 4. Save every change: to this device straight away, and to the account
  //    a moment later (so typing doesn't send a request per keystroke).
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(KEY, JSON.stringify(data));
    if (!supabase || !user || syncedFor.current !== user.id) return;
    const client = supabase;
    const t = setTimeout(() => {
      client
        .from("user_data")
        .upsert({ user_id: user.id, data, updated_at: new Date().toISOString() })
        .then(({ error }) => error && console.error("Couldn't save to your account", error));
      // The public bits (name, uni, XP) for leaderboards and groups.
      if (data.profile) {
        const g = freshen(data.game);
        client
          .from("public_profiles")
          .upsert({
            user_id: user.id,
            name: data.profile.name,
            uni: data.profile.uni,
            degrees: data.profile.degrees,
            year: data.profile.year,
            xp_total: g.xpTotal,
            week_key: g.weekKey || weekKey(new Date()),
            week_xp: g.weekXp,
            correct: g.correct,
            answered: g.answered,
            study_seconds: g.studySeconds,
            race_answered: g.raceAnswered,
            race_correct: g.raceCorrect,
            races_won: g.racesWon,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => error && console.error("Couldn't update leaderboard profile", error));
      }
    }, 800);
    return () => clearTimeout(t);
  }, [data, loaded, user]);

  const store: Store = {
    data,
    loaded,
    user,
    authEnabled: supabase !== null,
    setProfile: (profile) => setData((d) => ({ ...d, profile })),
    setUnits: (fn) => setData((d) => ({ ...d, units: fn(d.units) })),
    setGame: (fn) => setData((d) => ({ ...d, game: fn(d.game) })),
    setSets: (fn) => setData((d) => ({ ...d, sets: fn(d.sets) })),
    isPremium: !!user && !!subscription && ACTIVE.includes(subscription.status),
    subscription: user ? subscription : null,
    refreshSubscription: () => setSubTick((n) => n + 1),
    reset: () => setData(empty()),
    logOut: async () => {
      await supabase?.auth.signOut();
      syncedFor.current = null;
      setSubscription(null);
      localStorage.removeItem(KEY);
      setData(empty());
    },
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
