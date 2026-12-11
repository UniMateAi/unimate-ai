import Link from "next/link";
import { PRICES } from "@/lib/plan";

// Shown when a free user hits a limit.
export function Paywall({ title, body, onClose }: { title: string; body: string; onClose?: () => void }) {
  return (
    <div className="animate-pop mx-auto max-w-md overflow-hidden rounded-[2rem] border-b-[6px] border-violet-900 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 p-6 text-center text-white">
      <p className="text-6xl">👑</p>
      <h2 className="mt-2 text-2xl font-bold">{title}</h2>
      <p className="mt-1 font-semibold text-white/90">{body}</p>
      <p className="mt-4 text-sm font-bold">
        Premium: unlimited questions, exams and PDF uploads from {PRICES.monthly}/month
      </p>
      <Link href="/premium" className="btn-3d mt-4 inline-block rounded-2xl bg-white px-6 py-3 font-extrabold text-violet-700">
        See Premium
      </Link>
      {onClose && (
        <button onClick={onClose} className="mt-3 block w-full text-sm font-bold text-white/80 hover:text-white">
          Maybe later
        </button>
      )}
    </div>
  );
}
