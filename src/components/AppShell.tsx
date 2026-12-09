"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ArrowLeft, Flame, GraduationCap, Zap } from "lucide-react";
import { freshen } from "@/lib/game";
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
      {/* Sidebar: icons only, slides out over the page on hover to show names. */}
      <div className="relative w-16 shrink-0">
        <aside className="group fixed left-0 top-0 z-30 flex h-screen w-16 flex-col gap-1 overflow-y-auto overflow-x-hidden border-r border-slate-200 bg-white px-3.5 py-3 transition-[width,box-shadow] duration-200 hover:w-60 hover:shadow-xl focus-within:w-60 focus-within:shadow-xl">
          <Link href="/home" className="mb-2 flex items-center gap-3" title="UniMate AI">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white">
              <GraduationCap size={20} />
            </span>
            <span className="whitespace-nowrap font-semibold text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              UniMate AI
            </span>
          </Link>
          {NAV.map((n) => {
            const active = pathname === n.href;
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-xl pr-2 transition ${active ? "bg-emerald-50" : "hover:bg-slate-50"}`}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${n.tone} ${active ? "ring-2 ring-emerald-400" : ""}`}
                >
                  <Icon size={18} />
                </span>
                <span className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-slate-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  {n.label}
                  {!n.ready && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">Soon</span>}
                </span>
              </Link>
            );
          })}
        </aside>
      </div>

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
          <span className="ml-auto flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700" title="XP you can spend">
            <Zap size={13} /> {data.game.xpBalance.toLocaleString()} XP
          </span>
          <span className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-600" title="Study streak">
            <Flame size={13} /> {freshen(data.game).streak} days
          </span>
          <Link
            href="/profile"
            className=" grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-sm font-semibold text-white"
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
