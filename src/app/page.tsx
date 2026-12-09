import Link from "next/link";
import { Logo } from "@/components/Logo";
import { supabase } from "@/lib/supabase";

const features = [
  { icon: "📅", title: "Every due date in one place", body: "Add your assessments once and see what's coming up across all your units." },
  { icon: "⚖️", title: "Weights that add up", body: "Enter each assessment's weight and your marks as they come back." },
  { icon: "🎯", title: "Know what you need", body: "Pick your target grade and see the mark you need on everything that's left." },
  { icon: "📊", title: "GPA and WAM", body: "Your 7-point GPA and weighted average mark, worked out automatically." },
];

export default function Landing() {
  const start = supabase ? "/login" : "/onboarding";
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex gap-2">
          <Link href={supabase ? "/login" : "/home"} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-100">
            Log in
          </Link>
          <Link href={start} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100">
            Get started
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        <section className="py-16 sm:py-24">
          <p className="mb-4 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
            Free for every degree at every Australian uni
          </p>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Know exactly what you need to get the grade you want.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600">
            Track every assessment, its weight and due date. UniMate tells you the mark you need on what&apos;s left to hit a
            HD, D, CR or pass, and keeps your GPA and WAM up to date.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href={start} className="rounded-lg bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-700">
              Get started free
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-2xl">{f.icon}</div>
              <h2 className="mt-3 font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{f.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        UniMate AI · Made in Sydney by a uni student, for uni students
      </footer>
    </div>
  );
}
