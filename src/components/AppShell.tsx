"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { NAV, navItem } from "@/lib/nav";
import { useStore } from "@/lib/store";

// The signed-in layout: icon sidebar on the left, page title bar on top.
export function AppShell({ page, children }: { page: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, loaded } = useStore();
  const item = navItem(page);

  // Not set up yet? Send them through onboarding first.
  useEffect(() => {
    if (loaded && !data.profile) router.replace("/onboarding");
  }, [loaded, data.profile, router]);

  if (!loaded || !data.profile) return null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-slate-200 bg-white py-3">
        <Link href="/home" className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-emerald-500 text-white" title="UniMate AI">
          <GraduationCap size={20} />
        </Link>
        {NAV.map((n) => {
          const active = pathname === n.href;
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              title={n.ready ? n.label : `${n.label} (coming soon)`}
              className={`grid h-9 w-9 place-items-center rounded-xl transition ${n.tone} ${
                active ? "ring-2 ring-emerald-400 ring-offset-1" : "opacity-80 hover:opacity-100"
              }`}
            >
              <Icon size={18} />
            </Link>
          );
        })}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          {page !== "/home" && (
            <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-900" aria-label="Back">
              <ArrowLeft size={18} />
            </button>
          )}
          {page === "/home" ? (
            <span className="font-semibold text-emerald-700">UniMate AI</span>
          ) : (
            <span className="flex items-center gap-2 font-semibold">
              <span className={`grid h-7 w-7 place-items-center rounded-lg ${item.tone}`}>
                <item.icon size={15} />
              </span>
              {item.label}
            </span>
          )}
          <Link
            href="/profile"
            className="ml-auto grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-sm font-semibold text-white"
            title="Profile"
          >
            {data.profile.name.slice(0, 1).toUpperCase() || "?"}
          </Link>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
