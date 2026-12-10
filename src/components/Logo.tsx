import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="font-display flex items-center gap-2 text-xl font-bold text-violet-700">
      <span className="grid h-10 w-10 place-items-center rounded-2xl border-b-4 border-violet-800 bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xl">🎓</span>
      UniMate AI
    </Link>
  );
}
