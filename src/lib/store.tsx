"use client";

// Saves everything in the browser (localStorage) for now.
// When we add Supabase logins, this is the one file that changes.

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Unit } from "./grades";

export type Profile = {
  name: string;
  uni: string;
  degree: string;
};

export type AppData = {
  profile: Profile | null;
  units: Unit[];
};

const KEY = "unimate-data-v1";
const empty: AppData = { profile: null, units: [] };

type Store = {
  data: AppData;
  loaded: boolean;
  setProfile: (p: Profile) => void;
  setUnits: (fn: (units: Unit[]) => Unit[]) => void;
  reset: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(empty);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved data once on mount
      if (raw) setData(JSON.parse(raw));
    } catch {
      // ignore broken saved data
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(data));
  }, [data, loaded]);

  const store: Store = {
    data,
    loaded,
    setProfile: (profile) => setData((d) => ({ ...d, profile })),
    setUnits: (fn) => setData((d) => ({ ...d, units: fn(d.units) })),
    reset: () => setData(empty),
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
