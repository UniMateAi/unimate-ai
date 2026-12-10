import type { EggType } from "@/lib/game";

const GLOW: Record<EggType, string> = {
  common: "drop-shadow-[0_0_6px_rgba(100,116,139,0.6)] saturate-[0.35] brightness-110",
  uncommon: "drop-shadow-[0_0_8px_rgba(34,197,94,0.8)] hue-rotate-[60deg]",
  rare: "drop-shadow-[0_0_8px_rgba(59,130,246,0.9)] hue-rotate-[180deg]",
  epic: "drop-shadow-[0_0_10px_rgba(168,85,247,0.9)] hue-rotate-[230deg]",
  legendary: "drop-shadow-[0_0_12px_rgba(245,158,11,1)] saturate-150",
};

// An egg emoji tinted and glowing by rarity.
export function EggIcon({ rarity, size = 40 }: { rarity: EggType; size?: number }) {
  return (
    <span className={`inline-block leading-none ${GLOW[rarity]}`} style={{ fontSize: size }} aria-hidden>
      🥚
    </span>
  );
}
