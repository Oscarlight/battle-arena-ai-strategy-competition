import { motion, AnimatePresence } from "framer-motion";
import { TurnResult, GameEvent } from "@/lib/gameEngine";
import { useEffect, useState, useMemo } from "react";

interface ArenaGridProps {
  currentTurn: TurnResult | null;
  gridSize?: number;
  events?: GameEvent[];
  isFinished?: boolean;
  maxWidth?: number; // optional max width constraint for responsive sizing
}

const BOT_CYAN_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663394418596/XchcJVhrtX5S2S4j9a3Mhj/bot-cyan-kVvVwwbwYHh9Vb94GcpgNf.webp";
const BOT_AMBER_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663394418596/XchcJVhrtX5S2S4j9a3Mhj/bot-amber-YzL8xBaRGwgbNHNqzTCqpJ.webp";

function generateParticles(count: number, color: string) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    angle: (360 / count) * i + Math.random() * 30,
    distance: 25 + Math.random() * 50,
    size: 3 + Math.random() * 6,
    color,
    delay: Math.random() * 0.1,
  }));
}

function generateKOParticles(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    angle: (360 / count) * i + Math.random() * 20,
    distance: 40 + Math.random() * 80,
    size: 4 + Math.random() * 8,
    color: i % 3 === 0 ? "oklch(0.95 0.2 60)" : i % 3 === 1 ? "oklch(0.8 0.3 25)" : "white",
    delay: Math.random() * 0.15,
  }));
}

export default function ArenaGrid({
  currentTurn,
  gridSize = 12,
  events = [],
  isFinished = false,
  maxWidth,
}: ArenaGridProps) {
  // Responsive: if maxWidth is provided, constrain cell size to fit
  const defaultCellSize = Math.min(50, Math.floor(560 / gridSize));
  const cellSize = maxWidth
    ? Math.min(defaultCellSize, Math.floor((maxWidth - 20) / (gridSize + 1)))
    : defaultCellSize;
  const arenaSize = cellSize * gridSize;
  const padding = Math.ceil(cellSize * 0.5); // inner padding so bots never touch the border
  const totalSize = arenaSize + padding * 2;
  const [shaking, setShaking] = useState(false);
  const [showKO, setShowKO] = useState(false);

  // Parse V5 events for visual effects
  const hasEvent = (type: string, bot?: "A" | "B") =>
    events.some(e => e.type === type && (bot === undefined || e.bot === bot));

  const attackA = hasEvent("attack", "A") || hasEvent("special", "A");
  const attackB = hasEvent("attack", "B") || hasEvent("special", "B");
  const blockA = hasEvent("block", "A");
  const blockB = hasEvent("block", "B");
  const grabA = hasEvent("grab", "A");
  const grabB = hasEvent("grab", "B");
  const whiffA = hasEvent("whiff", "A");
  const whiffB = hasEvent("whiff", "B");
  const chipA = hasEvent("chip", "A"); // A dealt chip to B
  const chipB = hasEvent("chip", "B"); // B dealt chip to A
  const dashA = hasEvent("dash", "A");
  const dashB = hasEvent("dash", "B");
  const specialA = hasEvent("special", "A");
  const specialB = hasEvent("special", "B");
  const stuffA = hasEvent("stuff", "A"); // A got stuffed
  const stuffB = hasEvent("stuff", "B"); // B got stuffed
  const techEvent = hasEvent("tech");
  const koEvent = hasEvent("ko");
  const escalation = hasEvent("escalation");
  const bleed = hasEvent("bleed");

  const damageA = events.find(e => e.type === "damage" && e.bot === "A");
  const damageB = events.find(e => e.type === "damage" && e.bot === "B");
  const recoveryHitA = events.find(e => e.type === "recovery_hit" && e.bot === "A");
  const recoveryHitB = events.find(e => e.type === "recovery_hit" && e.bot === "B");

  // Screen shake on heavy hits, grabs, specials
  useEffect(() => {
    const hasHeavy = events.some(e =>
      (e.type === "attack" || e.type === "grab" || e.type === "special") && (e.value ?? 0) >= 5
    );
    if (hasHeavy || koEvent || escalation) {
      setShaking(true);
      const timer = setTimeout(() => setShaking(false), 350);
      return () => clearTimeout(timer);
    }
  }, [events]);

  // KO explosion
  useEffect(() => {
    if (isFinished && currentTurn && (currentTurn.botA.hp <= 0 || currentTurn.botB.hp <= 0)) {
      setShowKO(true);
    } else {
      setShowKO(false);
    }
  }, [isFinished, currentTurn]);

  // Damage particles
  const particlesA = useMemo(() => {
    if (damageA || grabB || chipB) return generateParticles(8, "oklch(0.75 0.18 70)");
    return [];
  }, [events]);

  const particlesB = useMemo(() => {
    if (damageB || grabA || chipA) return generateParticles(8, "oklch(0.78 0.18 200)");
    return [];
  }, [events]);

  const koParticles = useMemo(() => {
    if (showKO) return generateKOParticles(20);
    return [];
  }, [showKO]);

  if (!currentTurn) {
    return (
      <div
        className="relative rounded-lg"
        style={{
          width: totalSize,
          height: totalSize,
          background: "oklch(0.08 0.02 270)",
          border: "2px solid oklch(0.3 0.08 200 / 0.6)",
          boxShadow: "inset 0 0 30px oklch(0.15 0.05 270 / 0.5), 0 0 15px oklch(0.3 0.08 200 / 0.3)",
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/40 font-display text-sm tracking-widest">
          AWAITING FIGHTERS
        </div>
      </div>
    );
  }

  const posA = currentTurn.botA.position;
  const posB = currentTurn.botB.position;

  // Determine if bots got hit (for damage flash)
  const botAHit = events.some(e =>
    (e.type === "attack" || e.type === "grab" || e.type === "special" || e.type === "chip") && e.bot === "B"
  );
  const botBHit = events.some(e =>
    (e.type === "attack" || e.type === "grab" || e.type === "special" || e.type === "chip") && e.bot === "A"
  );

  return (
    <motion.div
      className="relative rounded-lg"
      style={{
        width: totalSize,
        height: totalSize,
        background: "oklch(0.08 0.02 270)",
        border: "2px solid oklch(0.3 0.08 200 / 0.6)",
        boxShadow: "inset 0 0 30px oklch(0.15 0.05 270 / 0.5), 0 0 15px oklch(0.3 0.08 200 / 0.3)",
        padding: padding,
      }}
      animate={shaking ? { x: [0, -4, 5, -3, 4, -2, 0], y: [0, 2, -3, 2, -1, 0, 0] } : {}}
      transition={{ duration: 0.35 }}
    >
      {/* Grid area container — positions all game elements relative to the play area */}
      <div className="relative" style={{ width: arenaSize, height: arenaSize }}>

      {/* Grid lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
        {Array.from({ length: gridSize + 1 }, (_, i) => (
          <g key={i}>
            <line x1={i * cellSize} y1={0} x2={i * cellSize} y2={arenaSize} stroke="oklch(0.45 0.1 200)" strokeWidth="0.5" />
            <line x1={0} y1={i * cellSize} x2={arenaSize} y2={i * cellSize} stroke="oklch(0.45 0.1 200)" strokeWidth="0.5" />
          </g>
        ))}
      </svg>

      {/* Arena boundary corners — decorative corner markers */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400/60" />
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-cyan-400/60" />
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-cyan-400/60" />
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-cyan-400/60" />

      {/* Escalation/Bleed overlay */}
      {(escalation || bleed) && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-40"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.3, 0] }}
          transition={{ duration: 0.8 }}
          style={{ background: bleed ? "oklch(0.4 0.3 25 / 0.3)" : "oklch(0.6 0.2 60 / 0.2)" }}
        />
      )}

      {/* Stamina bars below bots */}
      <div
        className="absolute z-20 flex gap-0.5"
        style={{ left: posA.x * cellSize + 4, top: posA.y * cellSize + cellSize - 6 }}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="w-[5px] h-[3px] rounded-sm"
            style={{
              background: i < currentTurn.botA.stamina ? "oklch(0.78 0.18 200)" : "oklch(0.3 0.02 270)",
            }}
          />
        ))}
      </div>
      <div
        className="absolute z-20 flex gap-0.5"
        style={{ left: posB.x * cellSize + 4, top: posB.y * cellSize + cellSize - 6 }}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="w-[5px] h-[3px] rounded-sm"
            style={{
              background: i < currentTurn.botB.stamina ? "oklch(0.75 0.18 70)" : "oklch(0.3 0.02 270)",
            }}
          />
        ))}
      </div>

      {/* === BOT A === */}
      <motion.div
        className="absolute z-30 flex items-center justify-center"
        style={{ width: cellSize, height: cellSize }}
        animate={{
          left: posA.x * cellSize,
          top: posA.y * cellSize,
          scale: attackA || grabA ? 1.2 : whiffA || stuffA ? 0.85 : dashA ? 1.1 : 1,
          rotate: attackA ? 8 : grabA ? -12 : whiffA ? 15 : 0,
        }}
        transition={{ type: "spring", stiffness: 450, damping: 22, mass: 0.5 }}
      >
        {/* Block shield */}
        {blockA && (
          <motion.div
            className="absolute inset-[-10px] rounded-full"
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: 1.4, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            style={{
              border: "3px solid oklch(0.78 0.18 200)",
              boxShadow: "0 0 25px oklch(0.78 0.18 200 / 0.8), inset 0 0 15px oklch(0.78 0.18 200 / 0.2)",
              background: "oklch(0.78 0.18 200 / 0.08)",
            }}
          />
        )}

        {/* Grab effect */}
        {grabA && !stuffA && (
          <motion.div
            className="absolute inset-[-12px] rounded-full"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1.6, opacity: [1, 0] }}
            transition={{ duration: 0.4 }}
            style={{ border: "3px solid oklch(0.85 0.25 145)", boxShadow: "0 0 20px oklch(0.85 0.25 145 / 0.6)" }}
          />
        )}

        {/* Whiff/Stuff stumble */}
        {(whiffA || stuffA) && (
          <motion.div
            className="absolute -top-5 left-1/2 -translate-x-1/2 font-bold text-xs z-30"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6 }}
            style={{ color: "oklch(0.6 0.15 25)", textShadow: "0 0 6px oklch(0.6 0.15 25)" }}
          >
            {stuffA ? "STUFFED!" : "WHIFF!"}
          </motion.div>
        )}

        {/* Recovery indicator */}
        {currentTurn.botA.isRecovering && (
          <motion.div
            className="absolute inset-[-6px] rounded-full"
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 0.6, repeat: Infinity }}
            style={{ border: "2px dashed oklch(0.6 0.3 25 / 0.7)" }}
          />
        )}

        {/* Damage flash */}
        {botAHit && (
          <motion.div
            className="absolute inset-[-5px] rounded-full"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 0.4, 0.8, 0] }}
            transition={{ duration: 0.4 }}
            style={{ background: "oklch(0.6 0.3 25 / 0.5)", boxShadow: "0 0 15px oklch(0.6 0.3 25 / 0.5)" }}
          />
        )}

        {/* Dash trail */}
        {dashA && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0.6, x: 0 }}
            animate={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <img src={BOT_CYAN_URL} alt="" className="w-[70%] h-[70%] object-contain opacity-40" />
          </motion.div>
        )}

        {/* Bot sprite */}
        <img
          src={BOT_CYAN_URL}
          alt="Bot A"
          className="w-[80%] h-[80%] object-contain relative z-10"
          style={{
            filter: `drop-shadow(0 0 ${attackA || grabA ? '14px' : specialA ? '18px' : '5px'} oklch(0.78 0.18 200 / ${attackA || grabA ? '1' : '0.5'}))`,
          }}
        />

        {/* Name label */}
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] font-bold whitespace-nowrap z-20"
          style={{ color: "oklch(0.78 0.18 200)", textShadow: "0 0 4px oklch(0.78 0.18 200 / 0.5)" }}
        >
          {currentTurn.botA.name}
        </div>
      </motion.div>

      {/* === BOT B === */}
      <motion.div
        className="absolute z-30 flex items-center justify-center"
        style={{ width: cellSize, height: cellSize }}
        animate={{
          left: posB.x * cellSize,
          top: posB.y * cellSize,
          scale: attackB || grabB ? 1.2 : whiffB || stuffB ? 0.85 : dashB ? 1.1 : 1,
          rotate: attackB ? -8 : grabB ? 12 : whiffB ? -15 : 0,
        }}
        transition={{ type: "spring", stiffness: 450, damping: 22, mass: 0.5 }}
      >
        {/* Block shield */}
        {blockB && (
          <motion.div
            className="absolute inset-[-10px] rounded-full"
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: 1.4, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            style={{
              border: "3px solid oklch(0.75 0.18 70)",
              boxShadow: "0 0 25px oklch(0.75 0.18 70 / 0.8), inset 0 0 15px oklch(0.75 0.18 70 / 0.2)",
              background: "oklch(0.75 0.18 70 / 0.08)",
            }}
          />
        )}

        {/* Grab effect */}
        {grabB && !stuffB && (
          <motion.div
            className="absolute inset-[-12px] rounded-full"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1.6, opacity: [1, 0] }}
            transition={{ duration: 0.4 }}
            style={{ border: "3px solid oklch(0.85 0.25 145)", boxShadow: "0 0 20px oklch(0.85 0.25 145 / 0.6)" }}
          />
        )}

        {/* Whiff/Stuff stumble */}
        {(whiffB || stuffB) && (
          <motion.div
            className="absolute -top-5 left-1/2 -translate-x-1/2 font-bold text-xs z-30"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6 }}
            style={{ color: "oklch(0.6 0.15 25)", textShadow: "0 0 6px oklch(0.6 0.15 25)" }}
          >
            {stuffB ? "STUFFED!" : "WHIFF!"}
          </motion.div>
        )}

        {/* Recovery indicator */}
        {currentTurn.botB.isRecovering && (
          <motion.div
            className="absolute inset-[-6px] rounded-full"
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 0.6, repeat: Infinity }}
            style={{ border: "2px dashed oklch(0.6 0.3 25 / 0.7)" }}
          />
        )}

        {/* Damage flash */}
        {botBHit && (
          <motion.div
            className="absolute inset-[-5px] rounded-full"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 0.4, 0.8, 0] }}
            transition={{ duration: 0.4 }}
            style={{ background: "oklch(0.6 0.3 25 / 0.5)", boxShadow: "0 0 15px oklch(0.6 0.3 25 / 0.5)" }}
          />
        )}

        {/* Dash trail */}
        {dashB && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0.6, x: 0 }}
            animate={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
          >
            <img src={BOT_AMBER_URL} alt="" className="w-[70%] h-[70%] object-contain opacity-40" />
          </motion.div>
        )}

        {/* Bot sprite */}
        <img
          src={BOT_AMBER_URL}
          alt="Bot B"
          className="w-[80%] h-[80%] object-contain relative z-10"
          style={{
            filter: `drop-shadow(0 0 ${attackB || grabB ? '14px' : specialB ? '18px' : '5px'} oklch(0.75 0.18 70 / ${attackB || grabB ? '1' : '0.5'}))`,
          }}
        />

        {/* Name label */}
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] font-bold whitespace-nowrap z-20"
          style={{ color: "oklch(0.75 0.18 70)", textShadow: "0 0 4px oklch(0.75 0.18 70 / 0.5)" }}
        >
          {currentTurn.botB.name}
        </div>
      </motion.div>

      {/* === COMBAT EFFECTS LAYER === */}
      <AnimatePresence>
        {/* Attack beam: A hits B */}
        {(attackA || specialA) && currentTurn && !blockB && (
          <motion.svg
            key={`beam-a-${currentTurn.turn}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.line
              x1={posA.x * cellSize + cellSize / 2}
              y1={posA.y * cellSize + cellSize / 2}
              x2={posB.x * cellSize + cellSize / 2}
              y2={posB.y * cellSize + cellSize / 2}
              stroke={specialA ? "oklch(0.9 0.25 280)" : "oklch(0.78 0.18 200)"}
              strokeWidth={specialA ? "4" : "3"}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{ filter: `drop-shadow(0 0 8px ${specialA ? "oklch(0.9 0.25 280)" : "oklch(0.78 0.18 200)"})` }}
            />
          </motion.svg>
        )}

        {/* Attack beam: B hits A */}
        {(attackB || specialB) && currentTurn && !blockA && (
          <motion.svg
            key={`beam-b-${currentTurn.turn}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.line
              x1={posB.x * cellSize + cellSize / 2}
              y1={posB.y * cellSize + cellSize / 2}
              x2={posA.x * cellSize + cellSize / 2}
              y2={posA.y * cellSize + cellSize / 2}
              stroke={specialB ? "oklch(0.9 0.25 280)" : "oklch(0.75 0.18 70)"}
              strokeWidth={specialB ? "4" : "3"}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{ filter: `drop-shadow(0 0 8px ${specialB ? "oklch(0.9 0.25 280)" : "oklch(0.75 0.18 70)"})` }}
            />
          </motion.svg>
        )}

        {/* Grab line */}
        {grabA && !stuffA && currentTurn && (
          <motion.svg
            key={`grab-a-${currentTurn.turn}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.line
              x1={posA.x * cellSize + cellSize / 2}
              y1={posA.y * cellSize + cellSize / 2}
              x2={posB.x * cellSize + cellSize / 2}
              y2={posB.y * cellSize + cellSize / 2}
              stroke="oklch(0.85 0.25 145)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="6 4"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.2 }}
              style={{ filter: "drop-shadow(0 0 6px oklch(0.85 0.25 145))" }}
            />
          </motion.svg>
        )}

        {grabB && !stuffB && currentTurn && (
          <motion.svg
            key={`grab-b-${currentTurn.turn}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.line
              x1={posB.x * cellSize + cellSize / 2}
              y1={posB.y * cellSize + cellSize / 2}
              x2={posA.x * cellSize + cellSize / 2}
              y2={posA.y * cellSize + cellSize / 2}
              stroke="oklch(0.85 0.25 145)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="6 4"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.2 }}
              style={{ filter: "drop-shadow(0 0 6px oklch(0.85 0.25 145))" }}
            />
          </motion.svg>
        )}

        {/* Tech clash (both grab) */}
        {techEvent && currentTurn && (
          <motion.div
            key={`tech-${currentTurn.turn}`}
            className="absolute z-30 font-display font-black text-lg pointer-events-none"
            style={{
              left: (posA.x + posB.x) / 2 * cellSize + cellSize / 2 - 20,
              top: (posA.y + posB.y) / 2 * cellSize + cellSize / 2 - 12,
              color: "oklch(0.95 0.15 60)",
              textShadow: "0 0 12px oklch(0.95 0.15 60), 0 0 24px oklch(0.95 0.15 60 / 0.5)",
            }}
            initial={{ opacity: 1, scale: 2 }}
            animate={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.6 }}
          >
            TECH!
          </motion.div>
        )}

        {/* Damage particles on Bot A */}
        {particlesA.length > 0 && currentTurn && (
          <div key={`pA-${currentTurn.turn}`}>
            {particlesA.map((p) => (
              <motion.div
                key={`pa-${p.id}-${currentTurn.turn}`}
                className="absolute rounded-full pointer-events-none z-25"
                style={{
                  width: p.size,
                  height: p.size,
                  background: p.color,
                  boxShadow: `0 0 ${p.size}px ${p.color}`,
                  left: posA.x * cellSize + cellSize / 2,
                  top: posA.y * cellSize + cellSize / 2,
                }}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{
                  opacity: 0,
                  x: Math.cos(p.angle * Math.PI / 180) * p.distance,
                  y: Math.sin(p.angle * Math.PI / 180) * p.distance,
                  scale: 0.3,
                }}
                transition={{ duration: 0.5, delay: p.delay }}
              />
            ))}
          </div>
        )}

        {/* Damage particles on Bot B */}
        {particlesB.length > 0 && currentTurn && (
          <div key={`pB-${currentTurn.turn}`}>
            {particlesB.map((p) => (
              <motion.div
                key={`pb-${p.id}-${currentTurn.turn}`}
                className="absolute rounded-full pointer-events-none z-25"
                style={{
                  width: p.size,
                  height: p.size,
                  background: p.color,
                  boxShadow: `0 0 ${p.size}px ${p.color}`,
                  left: posB.x * cellSize + cellSize / 2,
                  top: posB.y * cellSize + cellSize / 2,
                }}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{
                  opacity: 0,
                  x: Math.cos(p.angle * Math.PI / 180) * p.distance,
                  y: Math.sin(p.angle * Math.PI / 180) * p.distance,
                  scale: 0.3,
                }}
                transition={{ duration: 0.5, delay: p.delay }}
              />
            ))}
          </div>
        )}

        {/* Floating damage numbers */}
        {events.filter(e => (e.type === "attack" || e.type === "grab" || e.type === "special" || e.type === "chip") && e.value).map((e, i) => {
          const targetPos = e.bot === "A" ? posB : posA;
          const isHeavy = (e.value ?? 0) >= 5;
          return (
            <motion.div
              key={`dmg-${e.bot}-${currentTurn?.turn}-${i}`}
              className="absolute pointer-events-none z-30 font-display font-black"
              style={{
                left: targetPos.x * cellSize + cellSize / 2 - 8 + (i * 12),
                top: targetPos.y * cellSize - 4,
                fontSize: isHeavy ? "18px" : "14px",
                color: e.type === "grab" ? "oklch(0.85 0.25 145)" : e.type === "chip" ? "oklch(0.6 0.1 270)" : "oklch(0.95 0.2 60)",
                textShadow: `0 0 8px ${e.type === "grab" ? "oklch(0.85 0.25 145)" : "oklch(0.95 0.2 60)"}`,
              }}
              initial={{ opacity: 1, y: 0, scale: isHeavy ? 1.5 : 1.2 }}
              animate={{ opacity: 0, y: -30, scale: 0.6 }}
              transition={{ duration: 0.8, delay: i * 0.08 }}
            >
              -{e.value}
            </motion.div>
          );
        })}

        {/* KO explosion */}
        {showKO && currentTurn && (
          <>
            <motion.div
              key="ko-flash"
              className="absolute inset-0 z-40 pointer-events-none"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              style={{ background: "white" }}
            />
            <motion.div
              key="ko-text"
              className="absolute z-50 font-display font-black text-4xl pointer-events-none"
              style={{
                left: "50%",
                top: "50%",
                transform: "translate(-50%, -50%)",
                color: "oklch(0.95 0.2 60)",
                textShadow: "0 0 20px oklch(0.95 0.2 60), 0 0 40px oklch(0.8 0.3 25), 0 0 60px oklch(0.8 0.3 25 / 0.5)",
              }}
              initial={{ scale: 3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }}
            >
              K.O.!
            </motion.div>
            {koParticles.map((p) => (
              <motion.div
                key={`ko-p-${p.id}`}
                className="absolute rounded-full pointer-events-none z-45"
                style={{
                  width: p.size,
                  height: p.size,
                  background: p.color,
                  boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
                  left: arenaSize / 2,
                  top: arenaSize / 2,
                }}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{
                  opacity: 0,
                  x: Math.cos(p.angle * Math.PI / 180) * p.distance,
                  y: Math.sin(p.angle * Math.PI / 180) * p.distance,
                  scale: 0,
                }}
                transition={{ duration: 0.8, delay: p.delay }}
              />
            ))}
          </>
        )}
      </AnimatePresence>
      </div>{/* end grid area container */}
    </motion.div>
  );
}
