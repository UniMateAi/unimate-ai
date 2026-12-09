"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DueLabel, daysUntil, type DueItem } from "@/components/DueList";
import { useStore } from "@/lib/store";
import { newId, type Assessment } from "@/lib/grades";
import { useToday } from "@/lib/useToday";

export default function DueDates() {
  return (
    <AppShell page="/due-dates">
      <DueDatesView />
    </AppShell>
  );
}

const input = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

function DueDatesView() {
  const { data, setUnits } = useStore();
  const today = useToday();
  const [unitId, setUnitId] = useState("");
  const [name, setName] = useState("");
  const [due, setDue] = useState("");
  const [weight, setWeight] = useState("");
  const [showDone, setShowDone] = useState(false);

  const update = (uid: string, aid: string, patch: Partial<Assessment>) =>
    setUnits((us) => us.map((u) => (u.id !== uid ? u : { ...u, assessments: u.assessments.map((a) => (a.id === aid ? { ...a, ...patch } : a)) })));
  const remove = (uid: string, aid: string) =>
    setUnits((us) => us.map((u) => (u.id !== uid ? u : { ...u, assessments: u.assessments.filter((a) => a.id !== aid) })));

  function add(e: React.FormEvent) {
    e.preventDefault();
    const target = unitId || data.units[0]?.id;
    if (!target) return;
    const a: Assessment = { id: newId(), name: name.trim(), weight: Number(weight) || 0, dueDate: due, mark: null };
    setUnits((us) => us.map((u) => (u.id === target ? { ...u, assessments: [...u.assessments, a] } : u)));
    setName("");
    setDue("");
    setWeight("");
  }

  if (data.units.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
        Add your units first on the{" "}
        <Link href="/grades" className="font-medium text-emerald-700 hover:underline">
          Grades &amp; Weights
        </Link>{" "}
        page, then come back to add due dates.
      </div>
    );
  }

  const all: DueItem[] = data.units.flatMap((u) => u.assessments.map((a) => ({ unit: u, a })));
  const isDone = (x: DueItem) => x.a.submitted || x.a.mark !== null;
  const open = all.filter((x) => !isDone(x));
  const dated = open.filter((x) => x.a.dueDate).sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
  const undated = open.filter((x) => !x.a.dueDate);
  const done = all.filter(isDone);

  const groups: { title: string; items: DueItem[] }[] = today
    ? [
        { title: "Overdue", items: dated.filter((x) => daysUntil(x.a.dueDate, today) < 0) },
        { title: "Next 7 days", items: dated.filter((x) => { const d = daysUntil(x.a.dueDate, today); return d >= 0 && d <= 7; }) },
        { title: "Later", items: dated.filter((x) => daysUntil(x.a.dueDate, today) > 7) },
        { title: "No due date yet", items: undated },
      ]
    : [];

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-3 text-sm font-semibold">Add a due date</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_2fr_auto_6rem_auto]">
          <select className={input} value={unitId || data.units[0].id} onChange={(e) => setUnitId(e.target.value)}>
            {data.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code || u.name || "Unit"}
              </option>
            ))}
          </select>
          <input className={input} placeholder="Assessment, e.g. Lab report" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className={input} type="date" value={due} onChange={(e) => setDue(e.target.value)} required />
          <input className={input} type="number" min={0} max={100} placeholder="Weight %" value={weight} onChange={(e) => setWeight(e.target.value)} />
          <button className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <Plus size={16} /> Add
          </button>
        </div>
      </form>

      {groups.map(
        (g) =>
          g.items.length > 0 && (
            <section key={g.title}>
              <h2 className={`mb-2 text-sm font-semibold ${g.title === "Overdue" ? "text-red-600" : ""}`}>
                {g.title} <span className="font-normal text-slate-400">({g.items.length})</span>
              </h2>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {g.items.map(({ unit, a }) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-emerald-600"
                      title="Mark as submitted"
                      checked={false}
                      onChange={() => update(unit.id, a.id, { submitted: true })}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-emerald-700">{unit.code || unit.name}</span> {a.name || "Assessment"}
                      {a.weight > 0 && <span className="text-slate-400"> ({a.weight}%)</span>}
                    </span>
                    {a.dueDate && <DueLabel due={a.dueDate} today={today} />}
                    <input className="cell text-xs" type="date" value={a.dueDate} onChange={(e) => update(unit.id, a.id, { dueDate: e.target.value })} />
                    <button className="text-slate-300 hover:text-red-600" title="Delete" onClick={() => remove(unit.id, a.id)}>
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}

      {open.length === 0 && <p className="text-center text-sm text-slate-500">Nothing to hand in. Nice work! 🎉</p>}

      {done.length > 0 && (
        <section>
          <button className="text-sm font-medium text-slate-500 hover:text-slate-900" onClick={() => setShowDone((s) => !s)}>
            {showDone ? "Hide" : "Show"} submitted ({done.length})
          </button>
          {showDone && (
            <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {done.map(({ unit, a }) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm text-slate-500">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-emerald-600"
                    title={a.mark !== null ? "Marked" : "Undo"}
                    checked
                    disabled={a.mark !== null}
                    onChange={() => update(unit.id, a.id, { submitted: false })}
                  />
                  <span className="flex-1 line-through">
                    {unit.code} {a.name}
                  </span>
                  {a.mark !== null && <span className="text-xs">Mark: {a.mark}%</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <p className="text-center text-xs text-slate-400">
        Add marks for these on the{" "}
        <Link href="/grades" className="underline">
          Grades &amp; Weights
        </Link>{" "}
        page.
      </p>
    </div>
  );
}
