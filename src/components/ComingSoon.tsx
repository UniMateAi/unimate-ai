"use client";

import { AppShell } from "@/components/AppShell";
import { navItem } from "@/lib/nav";

export function ComingSoon({ page }: { page: string }) {
  const n = navItem(page);
  return (
    <AppShell page={page}>
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${n.tone}`}>
          <n.icon size={26} />
        </span>
        <h1 className="mt-4 text-xl font-bold">{n.label}</h1>
        <p className="mt-1 text-sm text-slate-600">{n.description}</p>
        <p className="mt-5 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Coming soon</p>
      </div>
    </AppShell>
  );
}
