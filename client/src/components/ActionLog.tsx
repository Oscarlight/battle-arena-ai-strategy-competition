import { useRef, useEffect } from "react";
import { TurnResult, GameEvent } from "@/lib/gameEngine";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ActionLogProps {
  turns: TurnResult[];
  currentTurnIndex: number;
}

function getEventColor(event: GameEvent): string {
  switch (event.type) {
    case "attack": return "text-orange-400 font-semibold";
    case "special": return "text-violet-400 font-bold";
    case "grab": return "text-emerald-400 font-bold";
    case "block": return "text-sky-300";
    case "chip": return "text-sky-400/70";
    case "whiff": return "text-red-400/70";
    case "stuff": return "text-red-400 font-semibold";
    case "tech": return "text-yellow-300 font-bold";
    case "damage": return "text-red-400";
    case "dash": return "text-teal-300";
    case "ko": return "text-yellow-300 font-black";
    case "escalation": return "text-yellow-400 font-bold";
    case "bleed": return "text-red-500 font-bold";
    case "recovery_hit": return "text-orange-300";
    case "move": return "text-muted-foreground/50";
    default: return "text-muted-foreground";
  }
}

function getEventIcon(event: GameEvent): string {
  switch (event.type) {
    case "attack": return "⚔️";
    case "special": return "✨";
    case "grab": return "🤜";
    case "block": return "🛡️";
    case "chip": return "💥";
    case "whiff": return "💨";
    case "stuff": return "❌";
    case "tech": return "⚡";
    case "damage": return "💔";
    case "dash": return "💨";
    case "ko": return "💀";
    case "escalation": return "⚡";
    case "bleed": return "☠️";
    case "recovery_hit": return "🎯";
    case "move": return "→";
    default: return "·";
  }
}

export default function ActionLog({ turns, currentTurnIndex }: ActionLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentTurnIndex]);

  const visibleTurns = turns.slice(1, currentTurnIndex + 1);

  return (
    <ScrollArea className="h-[340px] w-full rounded-md border border-border/50 bg-card/50 p-3">
      <div className="space-y-1 font-mono text-xs">
        {visibleTurns.length === 0 && (
          <div className="text-muted-foreground italic">Waiting for battle to start...</div>
        )}
        {visibleTurns.map((turn) => {
          const importantEvents = turn.events.filter(
            (e) => e.type !== "move"
          );
          return (
            <div key={turn.turn} className="space-y-0.5">
              <div className="text-muted-foreground/60 text-[10px] uppercase tracking-widest mt-1.5 border-t border-border/20 pt-1">
                Turn {turn.turn}
              </div>
              <div className="flex gap-2">
                <span className="text-cyan font-semibold w-6 shrink-0">A:</span>
                <span className="text-foreground/80">{turn.actionA}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-amber font-semibold w-6 shrink-0">B:</span>
                <span className="text-foreground/80">{turn.actionB}</span>
              </div>
              {importantEvents.map((event, i) => (
                <div
                  key={i}
                  className={`pl-6 text-[11px] ${getEventColor(event)}`}
                >
                  <span className="mr-1">{getEventIcon(event)}</span>
                  <span className="opacity-60 mr-1">[{event.bot}]</span>
                  {event.detail}
                </div>
              ))}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
