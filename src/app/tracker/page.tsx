"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { UnitCard } from "@/components/UnitCard";
import { useStore } from "@/lib/store";
import { newId, overall, type Unit } from "@/lib/grades";

export default function Tracker() {
  const { data, loaded, setUnits, reset, user, authEnabled, logOut } = useStore();
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the date is only known in the browser
    setToday(new Date().toISOString().slice(0, 10));
  }, []);

  if (!loaded) return null;

  if (!data.profile) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <Logo />
        <h1 className="mt-10 text-2xl font-bold">Let&apos;s set up your tracker</h1>
        <Link href="/onboarding" className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-3 font-medium text-white">
          Get started
        </Link>
      </div>
    );
  }

  const { gpa, wam, unitsCounted } = overall(data.units);

  const updateUnit = (u: Unit) => setUnits((us) => us.map((x) => (x.id === u.id ? u : x)));
  const deleteUnit = (id: string) => setUnits((us) => us.filter((x) => x.id !== id));
  const addUnit = () =>
    setUnits((us) => [
      ...us,
      { id: newId(), code: "", name: "", creditPoints: 10, targetGrade: "D", assessments: [], finalMark: null },
    ]);

  const upcoming = data.units
    .flatMap((u) => u.assessments.filter((a) => a.mark === null && a.dueDate).map((a) => ({ unit: u, a })))
    .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-4 text-sm">
          {authEnabled && !user && (
            <Link href="/login" className="rounded-lg bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-700">
              Save to an account
            </Link>
          )}
          {user && (
            <button className="text-slate-500 hover:text-slate-900" onClick={() => logOut()}>
              Log out
            </button>
          )}
          {!user && (
            <button
              className="text-xs text-slate-400 hover:text-red-600"
              onClick={() => {
                if (confirm("Clear all your data on this device?")) reset();
              }}
            >
              Reset
            </button>
          )}
        </div>
      </header>

      <h1 className="mt-8 text-2xl font-bold">G&apos;day {data.profile.name} 👋</h1>
      <p className="text-sm text-slate-600">
        {data.profile.degree} · {data.profile.uni}
      </p>

      <section className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="GPA (out of 7)" value={gpa === null ? "—" : gpa.toFixed(2)} />
        <Stat label="WAM" value={wam === null ? "—" : wam.toFixed(1)} />
        <Stat label="Units" value={String(data.units.length)} />
      </section>
      {unitsCounted === 0 && (
        <p className="mt-2 text-xs text-slate-500">GPA and WAM appear once a unit is fully marked or has a final mark.</p>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">📅 Coming up</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">No due dates yet. Add assessments to your units below.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {upcoming.slice(0, 8).map(({ unit, a }) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>
                  <span className="font-semibold text-emerald-700">{unit.code}</span> {a.name || "Assessment"}{" "}
                  <span className="text-slate-400">({a.weight}%)</span>
                </span>
                <DueLabel due={a.dueDate} today={today} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-semibold">📚 Your units</h2>
        {data.units.map((u) => (
          <UnitCard key={u.id} unit={u} onChange={updateUnit} onDelete={() => deleteUnit(u.id)} />
        ))}
        <button onClick={addUnit} className="w-full rounded-xl border-2 border-dashed border-slate-300 py-4 text-sm font-medium text-slate-600 hover:border-emerald-500 hover:text-emerald-700">
          + Add a unit
        </button>
      </section>

      <p className="mt-10 text-center text-xs text-slate-400">
        {user ? `Saved to your account (${user.email}).` : "Your data is saved on this device."} Grades use the common scale (HD 85+, D 75+, CR 65+, P 50+). Check your uni&apos;s rules for exact GPA and WAM.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}

function DueLabel({ due, today }: { due: string; today: string | null }) {
  const date = new Date(due + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
  if (!today) return <span className="text-slate-500">{date}</span>;
  const days = Math.round((Date.parse(due) - Date.parse(today)) / 86400000);
  const tone = days < 0 ? "text-red-600" : days <= 3 ? "text-amber-600 font-semibold" : "text-slate-500";
  const rel = days < 0 ? `${-days}d overdue` : days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return (
    <span className={tone}>
      {date} · {rel}
    </span>
  );
}
