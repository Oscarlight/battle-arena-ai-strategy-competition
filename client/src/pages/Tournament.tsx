import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/useMobile";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Swords, Upload, Play, Pause, ChevronLeft, ChevronRight, RotateCcw, Crown, Shield, Users, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";
import { loadStrategies, StrategyEntry } from "@/lib/strategyLoader";
import { parseStrategy, runBattle, BattleResult, TurnResult, GameEvent, GAME_RULES } from "@/lib/gameEngine";
import { createLiveBracket, advanceWinner, LiveBracket, BracketMatch, BracketRound, FINAL_HP_MULTIPLIER, TournamentEntry } from "@/lib/tournamentEngine";
import ArenaGrid from "@/components/ArenaGrid";
import HpBar from "@/components/HpBar";
import ActionLog from "@/components/ActionLog";
import { Slider } from "@/components/ui/slider";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663394418596/XchcJVhrtX5S2S4j9a3Mhj/arena-logo-QX47kVb4cp3bfC3mEuA35J.webp";

type TournamentPhase = "setup" | "bracket" | "fighting" | "champion";

export default function Tournament() {
  const isMobile = useIsMobile();
  const [phase, setPhase] = useState<TournamentPhase>("setup");
  const [strategies, setStrategies] = useState<StrategyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploadedStrategies, setUploadedStrategies] = useState<Array<{ name: string; code: string }>>([]);
  const [bracket, setBracket] = useState<LiveBracket | null>(null);

  // Live match state
  const [activeMatch, setActiveMatch] = useState<BracketMatch | null>(null);
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const [currentEvents, setCurrentEvents] = useState<GameEvent[]>([]);
  const [matchFinished, setMatchFinished] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentTurn: TurnResult | null = battleResult?.turns[currentTurnIndex] ?? null;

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

  // Auto-play for live match
  useEffect(() => {
    if (isPlaying && battleResult) {
      intervalRef.current = setInterval(() => {
        setCurrentTurnIndex((prev) => {
          if (prev >= battleResult.turns.length - 1) {
            setIsPlaying(false);
            setMatchFinished(true);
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
    const timer = setTimeout(() => setCurrentEvents([]), speed * 0.8);
    return () => clearTimeout(timer);
  }, [currentTurnIndex, battleResult, speed]);

  const toggleStrategy = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllExamples = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      exampleStrategies.forEach((s) => next.add(s.id));
      return next;
    });
  }, [exampleStrategies]);

  const selectAllStudents = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      studentStrategies.forEach((s) => next.add(s.id));
      return next;
    });
  }, [studentStrategies]);

  const clearAll = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const code = ev.target?.result as string;
        try {
          parseStrategy(code);
          setUploadedStrategies((prev) => {
            if (prev.some((s) => s.name === file.name)) {
              toast.info(`${file.name} already loaded, replacing...`);
              return prev.map((s) => s.name === file.name ? { name: file.name, code } : s);
            }
            return [...prev, { name: file.name, code }];
          });
          toast.success(`Strategy loaded: ${file.name}`);
        } catch (err) {
          toast.error(`Invalid strategy: ${(err as Error).message}`);
        }
      };
      reader.readAsText(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const removeUploaded = useCallback((name: string) => {
    setUploadedStrategies((prev) => prev.filter((s) => s.name !== name));
  }, []);

  const totalEntries = selectedIds.size + uploadedStrategies.length;

  // Create bracket (no simulation)
  const handleStartTournament = useCallback(() => {
    if (totalEntries < 2) {
      toast.error("Need at least 2 strategies!");
      return;
    }

    const entries: TournamentEntry[] = [];
    // Add selected folder-based strategies
    strategies.forEach((s) => {
      if (selectedIds.has(s.id) && s.code) {
        const { fn, name } = parseStrategy(s.code);
        entries.push({ name, code: s.code, fn, isExample: s.source === "example" });
      }
    });
    // Add uploaded strategies
    for (const s of uploadedStrategies) {
      const { fn, name } = parseStrategy(s.code);
      entries.push({ name, code: s.code, fn, isExample: false });
    }

    try {
      const liveBracket = createLiveBracket(entries);
      setBracket(liveBracket);
      setPhase("bracket");
      toast.success(`Bracket created! ${entries.length} fighters, let the tournament begin!`);
    } catch (err) {
      toast.error(`Tournament error: ${(err as Error).message}`);
    }
  }, [strategies, selectedIds, uploadedStrategies, totalEntries]);

  // Start a live match
  const handleFight = useCallback((match: BracketMatch) => {
    if (!match.entryA || !match.entryB || match.status !== "ready") return;

    // Run the battle (instant computation, but we'll play it back live)
    const result = runBattle(
      match.entryA.fn,
      match.entryB.fn,
      match.entryA.name,
      match.entryB.name,
      match.hpMultiplier
    );

    setActiveMatch(match);
    setBattleResult(result);
    setCurrentTurnIndex(0);
    setIsPlaying(true);
    setMatchFinished(false);
    setCurrentEvents([]);
    setPhase("fighting");
  }, []);

  // After match finishes, advance winner in bracket
  const handleAdvanceWinner = useCallback(() => {
    if (!bracket || !activeMatch || !battleResult) return;

    const updatedBracket = advanceWinner(bracket, activeMatch.id, battleResult);
    setBracket(updatedBracket);

    // Check if we have a champion
    if (updatedBracket.champion) {
      setPhase("champion");
    } else {
      setPhase("bracket");
    }

    setActiveMatch(null);
    setBattleResult(null);
    setCurrentTurnIndex(0);
    setIsPlaying(false);
    setMatchFinished(false);
    setCurrentEvents([]);
  }, [bracket, activeMatch, battleResult]);

  const handleReset = useCallback(() => {
    setPhase("setup");
    setBracket(null);
    setActiveMatch(null);
    setBattleResult(null);
    setCurrentTurnIndex(0);
    setIsPlaying(false);
    setMatchFinished(false);
    setCurrentEvents([]);
  }, []);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ background: "oklch(0.08 0.02 270)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-3 md:px-6 py-3 border-b border-border/30">
        <div className="flex items-center gap-2 md:gap-3">
          <img src={LOGO_URL} alt="Battle Arena" className="w-8 h-8 md:w-10 md:h-10" />
          <h1 className="font-display text-base md:text-xl font-bold tracking-wider text-foreground">
            <span className="hidden md:inline">BATTLE </span><span className="text-cyan text-glow-cyan">ARENA</span>
            <span className="text-amber ml-1 md:ml-2 text-xs md:text-sm font-normal tracking-normal">Tournament</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground text-xs md:text-sm px-2 md:px-3">
              <Swords className="w-4 h-4 md:mr-1" /><span className="hidden md:inline"> Quick Battle</span>
            </Button>
          </Link>
          {phase !== "setup" && (
            <Button variant="outline" size="sm" onClick={phase === "fighting" ? handleAdvanceWinner : handleReset} className="border-border/50 text-muted-foreground hover:text-foreground text-xs px-2 md:px-3">
              {phase === "fighting" ? (
                <><ChevronLeft className="w-4 h-4" /><span className="hidden md:inline ml-1">Back to Bracket</span></>
              ) : (
                <><RotateCcw className="w-4 h-4" /><span className="hidden md:inline ml-1">New Tournament</span></>
              )}
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start p-2 md:p-4 gap-4 overflow-y-auto">
        <AnimatePresence mode="wait">
          {/* === SETUP PHASE === */}
          {phase === "setup" && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center gap-6 w-full max-w-4xl"
            >
              <div className="text-center space-y-2">
                <h2 className="font-display text-3xl font-bold tracking-wide">
                  <Trophy className="inline w-8 h-8 text-amber mr-2 -mt-1" />
                  Elimination <span className="text-amber">Tournament</span>
                </h2>
                <p className="text-muted-foreground text-sm max-w-lg mx-auto">
                  World Cup-style single elimination. Each match plays LIVE — click "Fight!" to start.
                  Winners advance. Grand Final uses 5x HP for an epic showdown!
                </p>
              </div>

              {loading ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading strategies...
                </div>
              ) : (
                <>
                  {/* Example Strategies - Cyan */}
                  {exampleStrategies.length > 0 && (
                    <div className="w-full rounded-lg border border-cyan/30 p-4 space-y-3" style={{ background: "oklch(0.1 0.02 200 / 0.3)" }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-cyan" />
                          <span className="font-display text-sm tracking-wider text-cyan">Example Strategies</span>
                          <span className="text-xs text-muted-foreground">({exampleStrategies.filter((s) => selectedIds.has(s.id)).length} selected)</span>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={selectAllExamples} className="text-xs h-6 text-muted-foreground hover:text-cyan">Select All</Button>
                          <Button variant="ghost" size="sm" onClick={clearAll} className="text-xs h-6 text-muted-foreground hover:text-foreground">Clear</Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {exampleStrategies.map((entry) => (
                          <button
                            key={entry.id}
                            onClick={() => toggleStrategy(entry.id)}
                            className={`px-3 py-2 rounded-md text-xs font-medium transition-all duration-150 border ${
                              selectedIds.has(entry.id)
                                ? "border-cyan/60 bg-cyan/10 text-cyan shadow-[0_0_8px_oklch(0.78_0.18_200_/_0.2)]"
                                : "border-border/40 bg-transparent text-muted-foreground hover:border-cyan/40 hover:text-foreground"
                            }`}
                          >
                            {entry.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Student Strategies (from folder) - Amber */}
                  {studentStrategies.length > 0 && (
                    <div className="w-full rounded-lg border border-amber/30 p-4 space-y-3" style={{ background: "oklch(0.1 0.02 70 / 0.3)" }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-amber" />
                          <span className="font-display text-sm tracking-wider text-amber">Student Strategies</span>
                          <span className="text-xs text-muted-foreground">({studentStrategies.filter((s) => selectedIds.has(s.id)).length} selected)</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={selectAllStudents} className="text-xs h-6 text-muted-foreground hover:text-amber">Select All</Button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {studentStrategies.map((entry) => (
                          <button
                            key={entry.id}
                            onClick={() => toggleStrategy(entry.id)}
                            className={`px-3 py-2 rounded-md text-xs font-medium transition-all duration-150 border ${
                              selectedIds.has(entry.id)
                                ? "border-amber/60 bg-amber/10 text-amber shadow-[0_0_8px_oklch(0.75_0.18_70_/_0.2)]"
                                : "border-border/40 bg-transparent text-muted-foreground hover:border-amber/40 hover:text-foreground"
                            }`}
                          >
                            {entry.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Upload additional strategies */}
                  <div className="w-full rounded-lg border border-border/40 p-4 space-y-3" style={{ background: "oklch(0.12 0.015 270)" }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Upload className="w-4 h-4 text-purple-400" />
                        <span className="font-display text-sm tracking-wider text-foreground">Upload Additional</span>
                        <span className="text-xs text-muted-foreground">({uploadedStrategies.length} loaded)</span>
                      </div>
                      <Button
                        variant="outline" size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs h-7 border-purple-400/40 text-purple-400 hover:bg-purple-400/10"
                      >
                        <Upload className="w-3 h-3 mr-1" /> Upload .js
                      </Button>
                      <input ref={fileInputRef} type="file" accept=".js,.txt" multiple onChange={handleFileUpload} className="hidden" />
                    </div>
                    {uploadedStrategies.length === 0 ? (
                      <p className="text-xs text-muted-foreground/60 text-center py-2">
                        Drag-and-drop .js files here for one-off testing (not saved to folder)
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {uploadedStrategies.map((s) => (
                          <div key={s.name} className="px-3 py-2 rounded-md text-xs font-medium border border-purple-400/40 bg-purple-400/10 text-purple-300 flex items-center justify-between gap-1">
                            <span className="truncate">{s.name}</span>
                            <button onClick={() => removeUploaded(s.name)} className="text-purple-400/60 hover:text-red-400 shrink-0">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Start */}
              <div className="flex flex-col items-center gap-2">
                <Button
                  size="lg"
                  onClick={handleStartTournament}
                  disabled={totalEntries < 2}
                  className="font-display text-lg tracking-wider px-12 py-6 bg-amber hover:bg-amber/90 text-black disabled:opacity-30 transition-all duration-200 active:scale-95"
                >
                  <Trophy className="w-5 h-5 mr-2" />
                  START TOURNAMENT ({totalEntries} fighters)
                </Button>
                {totalEntries < 2 && (
                  <p className="text-xs text-red-400">Need at least 2 strategies to start</p>
                )}
              </div>
            </motion.div>
          )}

          {/* === BRACKET PHASE === */}
          {(phase === "bracket" || phase === "champion") && bracket && (
            <motion.div
              key="bracket"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center gap-6 w-full"
            >
              {/* Champion banner (only if champion exists) */}
              {bracket.champion && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3, type: "spring" }}
                  className="text-center"
                >
                  <Crown className="w-12 h-12 text-amber mx-auto mb-2" style={{ filter: "drop-shadow(0 0 16px oklch(0.75 0.18 70))" }} />
                  <p className="font-display text-xs tracking-[0.2em] text-amber/80 uppercase">Tournament Champion</p>
                  <p className="font-display text-4xl font-black" style={{ color: "oklch(0.75 0.18 70)", textShadow: "0 0 24px oklch(0.75 0.18 70 / 0.5)" }}>
                    {bracket.champion.name}
                  </p>
                </motion.div>
              )}

              {!bracket.champion && (
                <div className="text-center">
                  <h2 className="font-display text-2xl font-bold tracking-wide">
                    <Trophy className="inline w-6 h-6 text-amber mr-2 -mt-1" />
                    Live <span className="text-amber">Bracket</span>
                  </h2>
                  <p className="text-muted-foreground text-xs mt-1">Click "Fight!" on any ready match to watch it live</p>
                </div>
              )}

              {/* Bracket Tree */}
              <BracketTree
                rounds={bracket.rounds}
                onFight={handleFight}
              />
            </motion.div>
          )}

          {/* === LIVE FIGHTING PHASE === */}
          {phase === "fighting" && activeMatch && battleResult && (
            <motion.div
              key="fighting"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 w-full max-w-5xl"
            >
              {/* Match info banner */}
              <div className="text-center space-y-1">
                <p className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase">
                  {activeMatch.hpMultiplier >= 5 ? (
                    <span className="text-amber">⚔️ Grand Final ⚔️</span>
                  ) : (
                    <>Round {activeMatch.round}</>
                  )}
                  {activeMatch.isResurrection && <span className="text-purple-400 ml-2">★ Resurrection Match</span>}
                </p>
                <h3 className="font-display text-xl font-bold">
                  <span className={activeMatch.entryA?.isExample ? "text-cyan" : "text-amber"}>{activeMatch.entryA?.name}</span>
                  <span className="text-foreground/40 mx-3">vs</span>
                  <span className={activeMatch.entryB?.isExample ? "text-cyan" : "text-amber"}>{activeMatch.entryB?.name}</span>
                </h3>
                {activeMatch.hpMultiplier >= 5 ? (
                  <p className="text-xs text-amber">{GAME_RULES.MAX_HP * activeMatch.hpMultiplier} HP each — Epic Final!</p>
                ) : activeMatch.hpMultiplier > 1 ? (
                  <p className="text-xs text-cyan-400">{GAME_RULES.MAX_HP * activeMatch.hpMultiplier} HP each</p>
                ) : null}
              </div>

              {/* HP Bars */}
              <div className="flex items-center justify-between w-full max-w-[650px]">
                <HpBar
                  hp={currentTurn?.botA.hp ?? GAME_RULES.MAX_HP * activeMatch.hpMultiplier}
                  maxHp={GAME_RULES.MAX_HP * activeMatch.hpMultiplier}
                  side="left"
                  name={activeMatch.entryA?.name ?? ""}
                  color="cyan"
                />
                <div className="font-display text-sm text-muted-foreground tracking-widest">VS</div>
                <HpBar
                  hp={currentTurn?.botB.hp ?? GAME_RULES.MAX_HP * activeMatch.hpMultiplier}
                  maxHp={GAME_RULES.MAX_HP * activeMatch.hpMultiplier}
                  side="right"
                  name={activeMatch.entryB?.name ?? ""}
                  color="amber"
                />
              </div>

              {/* Arena + Log */}
              <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-center md:items-start w-full justify-center">
                <ArenaGrid
                  currentTurn={currentTurn}
                  gridSize={GAME_RULES.GRID_SIZE}
                  events={currentEvents}
                  isFinished={currentTurnIndex >= battleResult.turns.length - 1}
                  maxWidth={isMobile ? Math.min(window.innerWidth - 24, 360) : undefined}
                />
                {!isMobile && (
                  <div className="w-64 shrink-0">
                    <div className="font-display text-xs text-muted-foreground tracking-wider mb-2 uppercase">Battle Log</div>
                    <ActionLog turns={battleResult.turns} currentTurnIndex={currentTurnIndex} />
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4 mt-2">
                <Button variant="outline" size="sm" onClick={() => setCurrentTurnIndex((p) => Math.max(0, p - 1))} disabled={currentTurnIndex <= 0} className="border-border/50">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setIsPlaying(!isPlaying)} className="border-border/50 w-20">
                  {isPlaying ? <><Pause className="w-4 h-4 mr-1" /> Pause</> : <><Play className="w-4 h-4 mr-1" /> Play</>}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentTurnIndex((p) => Math.min(battleResult.turns.length - 1, p + 1))} disabled={currentTurnIndex >= battleResult.turns.length - 1} className="border-border/50">
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-2 ml-2 md:ml-4">
                  <span className="text-xs text-muted-foreground hidden md:inline">Speed:</span>
                  <Slider value={[speed]} onValueChange={([v]) => setSpeed(v)} min={50} max={800} step={50} className="w-16 md:w-24" />
                  <span className="text-xs text-muted-foreground font-mono w-12">{speed}ms</span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  Turn {currentTurnIndex}/{battleResult.turns.length - 1}
                </span>
              </div>

              {/* Winner announcement + advance button */}
              {matchFinished && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 text-center space-y-3"
                >
                  <p className="font-display text-lg font-bold text-amber">
                    <Crown className="w-5 h-5 inline mr-1 -mt-0.5" />
                    {battleResult.winner === "A" ? activeMatch.entryA?.name : activeMatch.entryB?.name} wins!
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {battleResult.totalTurns} turns — HP: {battleResult.finalHpA} vs {battleResult.finalHpB}
                  </p>
                  <Button
                    size="lg"
                    onClick={handleAdvanceWinner}
                    className="font-display tracking-wider px-8 py-4 bg-cyan hover:bg-cyan/90 text-black transition-all duration-200 active:scale-95"
                  >
                    <ChevronRight className="w-5 h-5 mr-1" />
                    Advance Winner to Next Round
                  </Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// BRACKET TREE COMPONENT
// ═══════════════════════════════════════════════════════════════

function BracketTree({ rounds, onFight }: { rounds: BracketRound[]; onFight: (m: BracketMatch) => void }) {
  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="flex items-center justify-start md:justify-center gap-2 md:gap-4 min-w-fit px-2 md:px-4">
        {rounds.map((round, roundIdx) => (
          <div key={round.roundNumber} className="flex flex-col items-center gap-1">
            {/* Round header */}
            <div className="text-center mb-3">
              <p className="font-display text-xs tracking-wider text-muted-foreground uppercase">
                {round.roundName}
              </p>
            </div>

            {/* Matches in this round */}
            <div className="flex flex-col justify-around gap-3" style={{ minHeight: `${rounds[0].matches.length * 90}px` }}>
              {round.matches.map((match, matchIdx) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: roundIdx * 0.15 + matchIdx * 0.05 }}
                >
                  <MatchCard match={match} onFight={onFight} isFinal={roundIdx === rounds.length - 1 && rounds.length > 1} />
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MATCH CARD COMPONENT
// ═══════════════════════════════════════════════════════════════

function MatchCard({ match, onFight, isFinal }: { match: BracketMatch; onFight: (m: BracketMatch) => void; isFinal: boolean }) {
  const borderColor = isFinal ? "border-amber/50" :
    match.isResurrection ? "border-purple-500/50" :
    match.status === "ready" ? "border-cyan/40" :
    match.status === "finished" ? "border-green-500/30" :
    "border-border/30";
  const bgColor = isFinal ? "oklch(0.12 0.03 70 / 0.3)" :
    match.isResurrection ? "oklch(0.12 0.03 300 / 0.2)" :
    match.status === "ready" ? "oklch(0.1 0.02 200 / 0.3)" :
    "oklch(0.1 0.01 270)";

  if (match.isBye) {
    return (
      <div className={`rounded-lg border ${borderColor} px-3 md:px-4 py-2 md:py-3 w-44 md:w-56`} style={{ background: bgColor }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground/60 uppercase font-display tracking-wider">Bye</p>
            <p className="text-sm font-medium text-foreground">{match.entryA?.name || match.entryB?.name}</p>
          </div>
          <span className="text-[10px] text-green-400 font-display">Advance</span>
        </div>
      </div>
    );
  }

  // Pending match (waiting for feeder matches)
  if (match.status === "pending") {
    return (
      <div className={`rounded-lg border border-border/20 px-3 md:px-4 py-3 md:py-4 w-44 md:w-56`} style={{ background: "oklch(0.08 0.01 270)" }}>
        {isFinal && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber/20 border border-amber/40">
            <Crown className="w-3 h-3 text-amber inline mr-1" />
            <span className="text-[10px] text-amber font-display tracking-wider">FINAL</span>
          </div>
        )}
        <div className="text-center">
          <p className="text-xs text-muted-foreground/40 font-display tracking-wider">Waiting...</p>
          <p className="text-[10px] text-muted-foreground/30 mt-1">Previous matches must finish</p>
        </div>
      </div>
    );
  }

  const winnerIsA = match.winner === match.entryA;

  // Source-based colors for fighters
  const colorA = match.entryA?.isExample ? "text-cyan" : "text-amber";
  const colorB = match.entryB?.isExample ? "text-cyan" : "text-amber";

  return (
    <div className={`rounded-lg border ${borderColor} px-3 md:px-4 py-2 md:py-3 w-44 md:w-56 relative`} style={{ background: bgColor }}>
      {isFinal && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber/20 border border-amber/40">
          <Crown className="w-3 h-3 text-amber inline mr-1" />
          <span className="text-[10px] text-amber font-display tracking-wider">FINAL</span>
        </div>
      )}
      {match.isResurrection && !isFinal && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40">
          <Zap className="w-3 h-3 text-purple-400 inline" />
          <span className="text-[10px] text-purple-400 font-display ml-1">Resurrection</span>
        </div>
      )}

      {/* Fighter A */}
      <div className={`flex items-center justify-between text-sm ${
        match.status === "finished"
          ? (winnerIsA ? `${colorA} font-medium` : "text-muted-foreground line-through opacity-60")
          : colorA
      }`}>
        <span className="truncate max-w-[100px] md:max-w-[130px]">{match.entryA?.name || "—"}</span>
        {match.status === "finished" && (
          <span className="font-mono text-xs">
            {winnerIsA ? match.result?.finalHpA : 0}
          </span>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-border/30 my-1.5" />

      {/* Fighter B */}
      <div className={`flex items-center justify-between text-sm ${
        match.status === "finished"
          ? (!winnerIsA ? `${colorB} font-medium` : "text-muted-foreground line-through opacity-60")
          : colorB
      }`}>
        <span className="truncate max-w-[100px] md:max-w-[130px]">{match.entryB?.name || "—"}</span>
        {match.status === "finished" && (
          <span className="font-mono text-xs">
            {!winnerIsA ? match.result?.finalHpB : 0}
          </span>
        )}
      </div>

      {/* Action button */}
      {match.status === "ready" && (
        <button
          onClick={() => onFight(match)}
          className="mt-2 w-full flex items-center justify-center gap-1 px-2 py-1.5 rounded text-xs font-display tracking-wider uppercase bg-cyan/10 hover:bg-cyan/20 text-cyan border border-cyan/40 hover:border-cyan/70 transition-all active:scale-95"
        >
          <Swords className="w-3.5 h-3.5" /> Fight!
        </button>
      )}

      {/* Finished indicator */}
      {match.status === "finished" && (
        <div className="mt-2 text-center">
          <p className="text-[10px] text-green-400/70 font-display tracking-wider">
            ✓ {match.winner?.name} wins
          </p>
          {match.result && (
            <p className="text-[10px] text-muted-foreground/40 font-mono">
              {match.result.totalTurns} turns
            </p>
          )}
        </div>
      )}
    </div>
  );
}
