"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { NAV, navItem } from "@/lib/nav";
import { useStore } from "@/lib/store";
import { freshen, playerLevel } from "@/lib/game";

// The signed-in layout: icon sidebar on the left (slides out on hover), stats bar on top.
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
  const g = freshen(data.game);
  const lvl = playerLevel(g.xpTotal);

  return (
    <div className="flex min-h-screen">
      <div className="relative w-[4.5rem] shrink-0">
        <aside className="group fixed left-0 top-0 z-30 flex h-screen w-[4.5rem] flex-col gap-1.5 overflow-y-auto overflow-x-hidden border-r-2 border-violet-100 bg-white px-3.5 py-3 transition-[width,box-shadow] duration-200 hover:w-64 hover:shadow-2xl focus-within:w-64 focus-within:shadow-2xl">
          <Link href="/home" className="mb-3 flex items-center gap-3" title="UniMate AI">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border-b-4 border-violet-800 bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white">
              <GraduationCap size={22} />
            </span>
            <span className="font-display whitespace-nowrap text-xl font-bold text-violet-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              UniMate
            </span>
          </Link>
          {NAV.map((n) => {
            const active = pathname === n.href;
            const Icon = n.icon;
            return (
              <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-2xl pr-2 transition ${active ? "bg-violet-50" : "hover:bg-slate-50"}`}>
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl border-2 transition ${n.tone} ${
                    active ? "scale-105 border-b-4 border-current" : "border-transparent hover:scale-110"
                  }`}
                >
                  <Icon size={19} strokeWidth={2.4} />
                </span>
                <span className="whitespace-nowrap text-sm font-extrabold text-slate-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  {n.label}
                </span>
              </Link>
            );
          })}
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b-2 border-violet-100 bg-white/85 px-4 py-2.5 backdrop-blur sm:px-8">
          {page !== "/home" && (
            <button onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Back">
              <ArrowLeft size={18} />
            </button>
          )}
          {page === "/home" ? (
            <span className="font-display hidden text-xl font-bold text-violet-700 sm:inline">UniMate AI</span>
          ) : (
            <span className="font-display flex min-w-0 items-center gap-2 truncate text-lg font-bold">
              <span className={`grid h-8 w-8 place-items-center rounded-xl ${item.tone}`}>
                <item.icon size={16} strokeWidth={2.4} />
              </span>
              <span className="hidden truncate sm:inline">{item.label}</span>
            </span>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
            <span className="pill bg-violet-100 text-violet-700" title={`Level ${lvl.level}: ${lvl.into}/${lvl.need} XP to next level`}>
              ⭐ Lv {lvl.level}
            </span>
            <span className="pill bg-amber-100 text-amber-700" title="XP you can spend">
              ⚡ {g.xpBalance.toLocaleString()}
            </span>
            <span className={`pill ${g.streak > 0 ? "bg-orange-100 text-orange-600" : "bg-slate-100 text-slate-400"}`} title="Study streak">
              🔥 {g.streak}
            </span>
            <Link
              href="/profile"
              className="font-display ml-1 grid h-9 w-9 place-items-center rounded-full border-b-4 border-emerald-700 bg-emerald-500 text-base font-bold text-white"
              title="Profile"
            >
              {data.profile.name.slice(0, 1).toUpperCase() || "?"}
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-3 py-5 sm:px-8 sm:py-6">{children}</main>
      </div>
    </div>
  );
}
