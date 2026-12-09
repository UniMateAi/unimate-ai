import { Egg } from "lucide-react";
import type { EggType } from "@/lib/game";

const COLOR: Record<EggType, string> = {
  common: "text-slate-500",
  uncommon: "text-green-600",
  rare: "text-blue-600",
  epic: "text-purple-600",
  legendary: "text-amber-500",
};

export function EggIcon({ rarity, size = 40 }: { rarity: EggType; size?: number }) {
  return <Egg size={size} className={COLOR[rarity]} strokeWidth={2.2} />;
}
