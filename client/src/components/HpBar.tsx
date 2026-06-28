import { motion } from "framer-motion";

interface HpBarProps {
  hp: number;
  maxHp: number;
  side: "left" | "right";
  name: string;
  color: "cyan" | "amber";
}

export default function HpBar({ hp, maxHp, side, name, color }: HpBarProps) {
  const percentage = (hp / maxHp) * 100;
  const isLow = percentage <= 30;
  const isCritical = percentage <= 10;

  const barColor = isCritical
    ? "oklch(0.6 0.25 25)"
    : isLow
    ? "oklch(0.7 0.2 50)"
    : color === "cyan"
    ? "oklch(0.78 0.18 200)"
    : "oklch(0.75 0.18 70)";

  const glowColor = color === "cyan"
    ? "oklch(0.78 0.18 200 / 0.5)"
    : "oklch(0.75 0.18 70 / 0.5)";

  return (
    <div className={`flex flex-col gap-1 ${side === "right" ? "items-end" : "items-start"} min-w-0`}>
      <div className="flex items-center gap-1 md:gap-2 min-w-0">
        {side === "left" && (
          <span
            className="font-display text-xs md:text-sm font-bold tracking-wider uppercase truncate max-w-[80px] md:max-w-none"
            style={{ color: color === "cyan" ? "oklch(0.78 0.18 200)" : "oklch(0.75 0.18 70)" }}
          >
            {name}
          </span>
        )}
        <span className="font-mono text-[10px] md:text-xs text-muted-foreground shrink-0">
          {hp}/{maxHp}
        </span>
        {side === "right" && (
          <span
            className="font-display text-xs md:text-sm font-bold tracking-wider uppercase truncate max-w-[80px] md:max-w-none"
            style={{ color: color === "cyan" ? "oklch(0.78 0.18 200)" : "oklch(0.75 0.18 70)" }}
          >
            {name}
          </span>
        )}
      </div>
      <div
        className="w-28 md:w-48 h-3 md:h-4 rounded-sm overflow-hidden border"
        style={{
          background: "oklch(0.15 0.02 270)",
          borderColor: `${barColor}40`,
        }}
      >
        <motion.div
          className="h-full rounded-sm"
          animate={{ width: `${percentage}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          style={{
            background: barColor,
            boxShadow: `0 0 10px ${glowColor}`,
          }}
        />
      </div>
    </div>
  );
}
