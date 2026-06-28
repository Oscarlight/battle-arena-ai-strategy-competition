import { useState, useEffect, useCallback, useRef } from "react";
import { useIsMobile } from "@/hooks/useMobile";
import { Button } from "@/components/ui/button";
import { Swords, Play, Pause, SkipForward, RotateCcw, Zap, ChevronRight, ChevronLeft, Trophy, Shield, Users, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ArenaGrid from "@/components/ArenaGrid";
import HpBar from "@/components/HpBar";
import ActionLog from "@/components/ActionLog";
import StrategyLoader from "@/components/StrategyLoader";
import {
  runBattle,
  parseStrategy,
  BattleResult,
  TurnResult,
  StrategyFn,
  GameEvent,
  GAME_RULES,
} from "@/lib/gameEngine";
import { loadStrategies, StrategyEntry } from "@/lib/strategyLoader";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Link } from "wouter";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663394418596/XchcJVhrtX5S2S4j9a3Mhj/arena-logo-QX47kVb4cp3bfC3mEuA35J.webp";

type GamePhase = "setup" | "battle" | "result";

export default function Home() {
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [strategies, setStrategies] = useState<StrategyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [strategyCodeA, setStrategyCodeA] = useState<string>("");
  const [strategyCodeB, setStrategyCodeB] = useState<string>("");
  const [fileNameA, setFileNameA] = useState<string>("");
  const [fileNameB, setFileNameB] = useState<string>("");
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(500); // ms per turn
  const [currentEvents, setCurrentEvents] = useState<GameEvent[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentTurn: TurnResult | null =
    battleResult?.turns[currentTurnIndex] ?? null;

  // Load strategies from public folders on mount
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadStrategies().then((loaded) => {
      if (!cancelled) {
        setStrategies(loaded);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const exampleStrategies = strategies.filter((s) => s.source === "example");
  const studentStrategies = strategies.filter((s) => s.source === "student");

  // Auto-play logic
  useEffect(() => {
    if (isPlaying && battleResult) {
      intervalRef.current = setInterval(() => {
        setCurrentTurnIndex((prev) => {
          if (prev >= battleResult.turns.length - 1) {
            setIsPlaying(false);
            setPhase("result");
            return prev;
          }
          return prev + 1;
        });
      }, speed);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, speed, battleResult]);

  // Update events when turn changes
  useEffect(() => {
    if (!battleResult || currentTurnIndex === 0) {
      setCurrentEvents([]);
      return;
    }
    const turn = battleResult.turns[currentTurnIndex];
    if (!turn) return;
    setCurrentEvents(turn.events);
    // Clear events after animation time
    const timer = setTimeout(() => setCurrentEvents([]), speed * 0.8);
    return () => clearTimeout(timer);
  }, [currentTurnIndex, battleResult, speed]);

  const handleLoadA = useCallback((code: string, fileName: string) => {
    setStrategyCodeA(code);
    setFileNameA(fileName);
    toast.success(`Bot A loaded: ${fileName}`);
  }, []);

  const handleLoadB = useCallback((code: string, fileName: string) => {
    setStrategyCodeB(code);
    setFileNameB(fileName);
    toast.success(`Bot B loaded: ${fileName}`);
  }, []);

  const handleBattle = useCallback(() => {
    if (!strategyCodeA || !strategyCodeB) {
      toast.error("Load both strategy files first!");
      return;
    }

    try {
      const { fn: fnA, name: nameA } = parseStrategy(strategyCodeA);
      const { fn: fnB, name: nameB } = parseStrategy(strategyCodeB);
      const result = runBattle(fnA, fnB, nameA, nameB);
      setBattleResult(result);
      setCurrentTurnIndex(0);
      setPhase("battle");
      setIsPlaying(true);
    } catch (e) {
      toast.error(`Strategy error: ${(e as Error).message}`);
    }
  }, [strategyCodeA, strategyCodeB]);

  const handleReset = useCallback(() => {
    setPhase("setup");
    setBattleResult(null);
    setCurrentTurnIndex(0);
    setIsPlaying(false);
    setCurrentEvents([]);
  }, []);

  const handleSelectStrategy = useCallback(
    (side: "A" | "B", entry: StrategyEntry) => {
      if (!entry.code) return;
      if (side === "A") {
        setStrategyCodeA(entry.code);
        setFileNameA(entry.name);
      } else {
        setStrategyCodeB(entry.code);
        setFileNameB(entry.name);
      }
      toast.success(`Bot ${side} loaded: ${entry.name}`);
    },
    []
  );

  const stepForward = useCallback(() => {
    if (battleResult && currentTurnIndex < battleResult.turns.length - 1) {
      setCurrentTurnIndex((prev) => prev + 1);
    }
  }, [battleResult, currentTurnIndex]);

  const stepBackward = useCallback(() => {
    if (currentTurnIndex > 0) {
      setCurrentTurnIndex((prev) => prev - 1);
    }
  }, [currentTurnIndex]);

  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ background: "oklch(0.08 0.02 270)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-3 md:px-6 py-3 border-b border-border/30">
        <div className="flex items-center gap-2 md:gap-3">
          <img src={LOGO_URL} alt="Battle Arena" className="w-8 h-8 md:w-10 md:h-10" />
          <h1 className="font-display text-base md:text-xl font-bold tracking-wider text-foreground">
            BATTLE <span className="text-cyan text-glow-cyan">ARENA</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          <Link href="/tournament">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-amber text-xs md:text-sm px-2 md:px-3">
              <Trophy className="w-4 h-4 md:mr-1" /><span className="hidden md:inline"> Tournament</span>
            </Button>
          </Link>
          {phase !== "setup" && (
            <span className="font-mono text-[10px] md:text-xs text-muted-foreground hidden md:inline">
              Turn {currentTurnIndex}/{battleResult ? battleResult.turns.length - 1 : 0}
            </span>
          )}
          {phase !== "setup" && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="border-border/50 text-muted-foreground hover:text-foreground text-xs px-2 md:px-3"
            >
              <RotateCcw className="w-4 h-4" /><span className="hidden md:inline ml-1">New Battle</span>
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 md:p-4 gap-3 md:gap-4">
        <AnimatePresence mode="wait">
          {phase === "setup" && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center gap-6 w-full max-w-4xl"
            >
              {/* Title area */}
              <div className="text-center space-y-2">
                <h2 className="font-display text-3xl font-bold tracking-wide">
                  Load Your <span className="text-cyan text-glow-cyan">Strategies</span>
                </h2>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">
                  Select strategies from the library or drop your own .js files to battle.
                </p>
                <p className="text-muted-foreground/60 text-xs max-w-lg mx-auto">
                  HP: {GAME_RULES.MAX_HP} | Light: {GAME_RULES.LIGHT_DAMAGE} (range {GAME_RULES.LIGHT_RANGE}) | Heavy: {GAME_RULES.HEAVY_DAMAGE} (range {GAME_RULES.HEAVY_RANGE}, causes recovery!) | Grab: {GAME_RULES.GRAB_DAMAGE} (beats block!)
                  | Special: {GAME_RULES.SPECIAL_DAMAGE} (range {GAME_RULES.SPECIAL_RANGE}, cost {GAME_RULES.SPECIAL_COST}) | Chip: {GAME_RULES.CHIP_DAMAGE}-{GAME_RULES.HEAVY_CHIP} | Recovery: +{GAME_RULES.RECOVERY_PENALTY} dmg taken
                  | ⚠️ Must attack AND move every {GAME_RULES.ACTIVITY_WINDOW} turns or lose {GAME_RULES.ACTIVITY_PENALTY} HP!
                </p>
              </div>

              {/* Strategy loaders (file drop) */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 items-center w-full">
                <div className="space-y-3">
                  <StrategyLoader
                    side="A"
                    onLoad={handleLoadA}
                    loaded={!!strategyCodeA}
                    fileName={fileNameA}
                    color="cyan"
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <Zap className="w-8 h-8 text-foreground/30" />
                  <span className="font-display text-xs text-muted-foreground tracking-widest">VS</span>
                </div>

                <div className="space-y-3">
                  <StrategyLoader
                    side="B"
                    onLoad={handleLoadB}
                    loaded={!!strategyCodeB}
                    fileName={fileNameB}
                    color="amber"
                  />
                </div>
              </div>

              {/* Strategy Library */}
              {loading ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading strategies...
                </div>
              ) : (
                <div className="w-full space-y-4">
                  {/* Example Strategies - Cyan */}
                  {exampleStrategies.length > 0 && (
                    <div className="rounded-lg border border-cyan/20 p-4 space-y-3" style={{ background: "oklch(0.1 0.02 200 / 0.3)" }}>
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-cyan" />
                        <span className="font-display text-sm tracking-wider text-cyan">Example Strategies</span>
                        <span className="text-xs text-muted-foreground">({exampleStrategies.length})</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {exampleStrategies.map((entry) => (
                          <div key={entry.id} className="flex gap-1">
                            <button
                              onClick={() => handleSelectStrategy("A", entry)}
                              className="flex-1 px-2 py-1.5 rounded-l-md text-[10px] font-medium border border-cyan/30 bg-cyan/5 text-cyan/80 hover:bg-cyan/15 hover:text-cyan transition-all truncate"
                              title={`Load ${entry.name} as Bot A`}
                            >
                              A: {entry.name}
                            </button>
                            <button
                              onClick={() => handleSelectStrategy("B", entry)}
                              className="flex-1 px-2 py-1.5 rounded-r-md text-[10px] font-medium border border-cyan/30 border-l-0 bg-cyan/5 text-cyan/80 hover:bg-cyan/15 hover:text-cyan transition-all truncate"
                              title={`Load ${entry.name} as Bot B`}
                            >
                              B: {entry.name}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Student Strategies - Amber */}
                  {studentStrategies.length > 0 && (
                    <div className="rounded-lg border border-amber/20 p-4 space-y-3" style={{ background: "oklch(0.1 0.02 70 / 0.3)" }}>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-amber" />
                        <span className="font-display text-sm tracking-wider text-amber">Student Strategies</span>
                        <span className="text-xs text-muted-foreground">({studentStrategies.length})</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {studentStrategies.map((entry) => (
                          <div key={entry.id} className="flex gap-1">
                            <button
                              onClick={() => handleSelectStrategy("A", entry)}
                              className="flex-1 px-2 py-1.5 rounded-l-md text-[10px] font-medium border border-amber/30 bg-amber/5 text-amber/80 hover:bg-amber/15 hover:text-amber transition-all truncate"
                              title={`Load ${entry.name} as Bot A`}
                            >
                              A: {entry.name}
                            </button>
                            <button
                              onClick={() => handleSelectStrategy("B", entry)}
                              className="flex-1 px-2 py-1.5 rounded-r-md text-[10px] font-medium border border-amber/30 border-l-0 bg-amber/5 text-amber/80 hover:bg-amber/15 hover:text-amber transition-all truncate"
                              title={`Load ${entry.name} as Bot B`}
                            >
                              B: {entry.name}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Battle button */}
              <Button
                size="lg"
                onClick={handleBattle}
                disabled={!strategyCodeA || !strategyCodeB}
                className="font-display text-lg tracking-wider px-12 py-6 bg-primary hover:bg-primary/90 text-primary-foreground glow-cyan disabled:opacity-30 disabled:glow-none transition-all duration-200 active:scale-95"
              >
                <Swords className="w-5 h-5 mr-2" />
                BATTLE!
              </Button>
            </motion.div>
          )}

          {(phase === "battle" || phase === "result") && battleResult && (
            <motion.div
              key="battle"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-4 w-full max-w-5xl"
            >
              {/* HP Bars */}
              <div className="flex items-center justify-between w-full max-w-[650px] px-2">
                <HpBar
                  hp={currentTurn?.botA.hp ?? GAME_RULES.MAX_HP}
                  maxHp={GAME_RULES.MAX_HP}
                  side="left"
                  name={battleResult.turns[0]?.botA.name || "Bot A"}
                  color="cyan"
                />
                <div className="font-display text-sm text-muted-foreground tracking-widest">
                  VS
                </div>
                <HpBar
                  hp={currentTurn?.botB.hp ?? GAME_RULES.MAX_HP}
                  maxHp={GAME_RULES.MAX_HP}
                  side="right"
                  name={battleResult.turns[0]?.botB.name || "Bot B"}
                  color="amber"
                />
              </div>

              {/* Arena + Log */}
              <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-center md:items-start w-full justify-center">
                <ArenaGrid
                  currentTurn={currentTurn}
                  gridSize={GAME_RULES.GRID_SIZE}
                  events={currentEvents}
                  isFinished={phase === "result"}
                  maxWidth={isMobile ? Math.min(window.innerWidth - 24, 360) : undefined}
                />
                {!isMobile && (
                  <div className="w-64 shrink-0">
                    <div className="font-display text-xs text-muted-foreground tracking-wider mb-2 uppercase">
                      Battle Log
                    </div>
                    <ActionLog turns={battleResult.turns} currentTurnIndex={currentTurnIndex} />
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={stepBackward}
                  disabled={currentTurnIndex <= 0}
                  className="border-border/50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="border-border/50 w-20"
                >
                  {isPlaying ? (
                    <><Pause className="w-4 h-4 mr-1" /> Pause</>
                  ) : (
                    <><Play className="w-4 h-4 mr-1" /> Play</>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={stepForward}
                  disabled={currentTurnIndex >= battleResult.turns.length - 1}
                  className="border-border/50"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-2 ml-2 md:ml-4">
                  <span className="text-xs text-muted-foreground hidden md:inline">Speed:</span>
                  <Slider
                    value={[speed]}
                    onValueChange={([v]) => setSpeed(v)}
                    min={100}
                    max={1000}
                    step={50}
                    className="w-16 md:w-24"
                  />
                  <span className="text-xs text-muted-foreground font-mono w-12">
                    {speed}ms
                  </span>
                </div>
              </div>

              {/* Result banner */}
              <AnimatePresence>
                {phase === "result" && (
                  <motion.div
                    initial={{ opacity: 0, y: 30, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.2 }}
                    className="mt-6 text-center relative"
                  >
                    {/* Background glow */}
                    <motion.div
                      className="absolute inset-0 -inset-x-8 -inset-y-4 rounded-lg"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{
                        background: battleResult.winner === "A"
                          ? "radial-gradient(ellipse, oklch(0.78 0.18 200 / 0.15), transparent 70%)"
                          : battleResult.winner === "B"
                          ? "radial-gradient(ellipse, oklch(0.75 0.18 70 / 0.15), transparent 70%)"
                          : "radial-gradient(ellipse, oklch(0.5 0.05 270 / 0.1), transparent 70%)",
                      }}
                    />
                    <motion.div
                      className="font-display text-3xl font-black tracking-wider relative"
                      animate={{ scale: [1, 1.03, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    >
                      {battleResult.winner === "draw" ? (
                        <span className="text-muted-foreground">DRAW</span>
                      ) : battleResult.winner === "A" ? (
                        <span style={{ color: "oklch(0.78 0.18 200)", textShadow: "0 0 20px oklch(0.78 0.18 200), 0 0 40px oklch(0.78 0.18 200 / 0.5)" }}>
                          {battleResult.turns[0]?.botA.name || "Bot A"} WINS!
                        </span>
                      ) : (
                        <span style={{ color: "oklch(0.75 0.18 70)", textShadow: "0 0 20px oklch(0.75 0.18 70), 0 0 40px oklch(0.75 0.18 70 / 0.5)" }}>
                          {battleResult.turns[0]?.botB.name || "Bot B"} WINS!
                        </span>
                      )}
                    </motion.div>
                    <motion.p
                      className="text-sm text-muted-foreground mt-2 relative"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                    >
                      {battleResult.totalTurns} turns — Final HP: {battleResult.finalHpA} vs {battleResult.finalHpB}
                    </motion.p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
