"use client";

import type { Assessment, Unit } from "@/lib/grades";

export type DueItem = { unit: Unit; a: Assessment };

// All assessments still to hand in that have a due date, soonest first.
export function upcomingItems(units: Unit[]): DueItem[] {
  return units
    .flatMap((u) => u.assessments.filter((a) => a.dueDate && a.mark === null && !a.submitted).map((a) => ({ unit: u, a })))
    .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
}

export function daysUntil(due: string, today: string) {
  return Math.round((Date.parse(due) - Date.parse(today)) / 86400000);
}

export function DueLabel({ due, today }: { due: string; today: string | null }) {
  const date = new Date(due + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
  if (!today) return <span className="text-slate-500">{date}</span>;
  const days = daysUntil(due, today);
  const tone = days < 0 ? "text-red-600 font-semibold" : days <= 3 ? "text-amber-600 font-semibold" : "text-slate-500";
  const rel = days < 0 ? `${-days}d overdue` : days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return (
    <span className={`whitespace-nowrap text-xs ${tone}`}>
      {date} · {rel}
    </span>
  );
}
