// ═══════════════════════════════════════════════════════════════
// BATTLE ARENA — Tournament Engine (Live Elimination Bracket)
// ═══════════════════════════════════════════════════════════════
// World Cup-style single-elimination bracket:
//   - Matches are NOT pre-simulated
//   - Each match runs LIVE when the user clicks "Fight!"
//   - Winners advance only after the match completes
//   - If odd number in a round, resurrect the highest-scoring eliminated player
//   - Grand Final uses 5x HP
// ═══════════════════════════════════════════════════════════════

import { StrategyFn, BattleResult } from "./gameEngine";

export interface TournamentEntry {
  name: string;
  code: string;
  fn: StrategyFn;
  isExample: boolean;
}

export type MatchStatus = "pending" | "ready" | "playing" | "finished";

export interface BracketMatch {
  id: string;
  round: number;
  matchIndex: number;
  entryA: TournamentEntry | null;
  entryB: TournamentEntry | null;
  result: BattleResult | null;
  winner: TournamentEntry | null;
  status: MatchStatus;
  isBye: boolean;
  isResurrection: boolean;
  hpMultiplier: number;
  // Which matches feed into this one (for tracking readiness)
  feederMatchIds: [string | null, string | null];
}

export interface BracketRound {
  roundNumber: number;
  roundName: string;
  matches: BracketMatch[];
}

export interface LiveBracket {
  rounds: BracketRound[];
  allEntries: TournamentEntry[];
  champion: TournamentEntry | null;
  eliminatedScores: EliminatedScore[];
}

interface EliminatedScore {
  entry: TournamentEntry;
  damageDealt: number;
  turnsLasted: number;
}

// Shuffle array (Fisher-Yates)
function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Get round name based on total rounds and current round index
function getRoundName(totalRounds: number, roundIndex: number): string {
  const roundsFromEnd = totalRounds - roundIndex;
  if (roundsFromEnd === 1) return "Grand Final";
  if (roundsFromEnd === 2) return "Semi-Finals";
  if (roundsFromEnd === 3) return "Quarter-Finals";
  return `Round ${roundIndex + 1}`;
}

// Calculate how many rounds are needed for N entries
function calculateRounds(n: number): number {
  if (n <= 1) return 0;
  return Math.ceil(Math.log2(n));
}

/**
 * Create the initial bracket structure with pairings.
 * Only the first round matches are "ready" — later rounds are "pending"
 * until their feeder matches complete.
 */
export function createLiveBracket(entries: TournamentEntry[]): LiveBracket {
  if (entries.length < 2) {
    throw new Error("Tournament requires at least 2 strategies");
  }

  const shuffled = shuffle(entries);
  const totalRounds = calculateRounds(shuffled.length);
  const rounds: BracketRound[] = [];

  // Build round 1 pairings
  let participants = [...shuffled];
  let matchIdCounter = 0;
  const firstRoundMatches: BracketMatch[] = [];

  // If odd number in first round, give a bye to the last one
  let byeEntry: TournamentEntry | null = null;
  if (participants.length % 2 !== 0) {
    byeEntry = participants.pop()!;
    firstRoundMatches.push({
      id: `R1-M${matchIdCounter++}`,
      round: 1,
      matchIndex: firstRoundMatches.length,
      entryA: byeEntry,
      entryB: null,
      result: null,
      winner: byeEntry,
      status: "finished",
      isBye: true,
      isResurrection: false,
      hpMultiplier: 2.5,
      feederMatchIds: [null, null],
    });
  }

  // Pair remaining participants
  for (let i = 0; i < participants.length; i += 2) {
    firstRoundMatches.push({
      id: `R1-M${matchIdCounter++}`,
      round: 1,
      matchIndex: firstRoundMatches.length,
      entryA: participants[i],
      entryB: participants[i + 1],
      result: null,
      winner: null,
      status: "ready",
      isBye: false,
      isResurrection: false,
      hpMultiplier: 2.5,
      feederMatchIds: [null, null],
    });
  }

  rounds.push({
    roundNumber: 1,
    roundName: getRoundName(totalRounds, 0),
    matches: firstRoundMatches,
  });

  // Build subsequent rounds (empty slots, pending)
  let prevRoundMatches = firstRoundMatches;
  for (let r = 2; r <= totalRounds; r++) {
    const winnersCount = prevRoundMatches.length;
    const isFinal = r === totalRounds;
    const matchesNeeded = Math.ceil(winnersCount / 2);
    const roundMatches: BracketMatch[] = [];

    for (let m = 0; m < matchesNeeded; m++) {
      const feederA = prevRoundMatches[m * 2]?.id ?? null;
      const feederB = prevRoundMatches[m * 2 + 1]?.id ?? null;
      roundMatches.push({
        id: `R${r}-M${matchIdCounter++}`,
        round: r,
        matchIndex: m,
        entryA: null,
        entryB: null,
        result: null,
        winner: null,
        status: "pending",
        isBye: false,
        isResurrection: false,
        hpMultiplier: isFinal ? 5 : 2.5,
        feederMatchIds: [feederA, feederB],
      });
    }

    rounds.push({
      roundNumber: r,
      roundName: getRoundName(totalRounds, r - 1),
      matches: roundMatches,
    });

    prevRoundMatches = roundMatches;
  }

  return {
    rounds,
    allEntries: entries,
    champion: null,
    eliminatedScores: [],
  };
}

/**
 * After a match finishes, advance the winner to the next round's slot.
 * Also handles resurrection logic for odd-number rounds.
 * Returns updated bracket (immutable update).
 */
export function advanceWinner(
  bracket: LiveBracket,
  matchId: string,
  result: BattleResult
): LiveBracket {
  // Deep clone the bracket
  const newBracket: LiveBracket = JSON.parse(JSON.stringify(bracket));
  // Re-attach function references (lost in JSON clone)
  for (const round of newBracket.rounds) {
    for (const match of round.matches) {
      if (match.entryA) {
        const orig = bracket.allEntries.find(e => e.name === match.entryA!.name);
        if (orig) match.entryA.fn = orig.fn;
      }
      if (match.entryB) {
        const orig = bracket.allEntries.find(e => e.name === match.entryB!.name);
        if (orig) match.entryB.fn = orig.fn;
      }
      if (match.winner) {
        const orig = bracket.allEntries.find(e => e.name === match.winner!.name);
        if (orig) match.winner.fn = orig.fn;
      }
    }
  }
  newBracket.allEntries = bracket.allEntries; // keep original references

  // Find the match and update it
  let finishedMatch: BracketMatch | null = null;
  for (const round of newBracket.rounds) {
    for (const match of round.matches) {
      if (match.id === matchId) {
        match.result = result;
        match.status = "finished";
        const winnerEntry = result.winner === "A" ? match.entryA :
                           result.winner === "B" ? match.entryB :
                           // Draw: pick higher HP
                           result.finalHpA >= result.finalHpB ? match.entryA : match.entryB;
        match.winner = winnerEntry;
        finishedMatch = match;

        // Track eliminated player
        const loser = winnerEntry === match.entryA ? match.entryB : match.entryA;
        if (loser) {
          const loserDamageDealt = winnerEntry === match.entryA
            ? (100 * match.hpMultiplier - result.finalHpA)
            : (100 * match.hpMultiplier - result.finalHpB);
          newBracket.eliminatedScores.push({
            entry: loser,
            damageDealt: loserDamageDealt,
            turnsLasted: result.totalTurns,
          });
        }
        break;
      }
    }
    if (finishedMatch) break;
  }

  if (!finishedMatch) return newBracket;

  // Find the next round and slot this winner into
  const currentRoundIdx = finishedMatch.round - 1;
  const nextRoundIdx = currentRoundIdx + 1;

  if (nextRoundIdx >= newBracket.rounds.length) {
    // This was the final — we have a champion!
    newBracket.champion = finishedMatch.winner;
    return newBracket;
  }

  const nextRound = newBracket.rounds[nextRoundIdx];

  // Find which next-round match this feeds into
  for (const nextMatch of nextRound.matches) {
    if (nextMatch.feederMatchIds[0] === matchId) {
      nextMatch.entryA = finishedMatch.winner;
      if (nextMatch.entryA) {
        const orig = bracket.allEntries.find(e => e.name === nextMatch.entryA!.name);
        if (orig) nextMatch.entryA.fn = orig.fn;
      }
    }
    if (nextMatch.feederMatchIds[1] === matchId) {
      nextMatch.entryB = finishedMatch.winner;
      if (nextMatch.entryB) {
        const orig = bracket.allEntries.find(e => e.name === nextMatch.entryB!.name);
        if (orig) nextMatch.entryB.fn = orig.fn;
      }
    }

    // Check if this next match is now ready (both slots filled)
    if (nextMatch.entryA && nextMatch.entryB && nextMatch.status === "pending") {
      nextMatch.status = "ready";
    }
  }

  // Handle odd-number situation in next round:
  // If a next-round match only has ONE feeder (because the current round had odd matches),
  // and that feeder is done, the match might need a resurrection or bye
  for (const nextMatch of nextRound.matches) {
    if (nextMatch.status === "pending") {
      const feederA = nextMatch.feederMatchIds[0];
      const feederB = nextMatch.feederMatchIds[1];

      // If one feeder is null (no match feeds it), it's waiting for a resurrection
      if (feederA === null && nextMatch.entryB && !nextMatch.entryA) {
        // Need to resurrect someone for slot A
        if (newBracket.eliminatedScores.length > 0) {
          newBracket.eliminatedScores.sort((a, b) => b.damageDealt - a.damageDealt || b.turnsLasted - a.turnsLasted);
          const resurrected = newBracket.eliminatedScores.shift()!;
          const orig = bracket.allEntries.find(e => e.name === resurrected.entry.name);
          nextMatch.entryA = orig ? { ...resurrected.entry, fn: orig.fn } : resurrected.entry;
          nextMatch.isResurrection = true;
          nextMatch.status = "ready";
        }
      }
      if (feederB === null && nextMatch.entryA && !nextMatch.entryB) {
        if (newBracket.eliminatedScores.length > 0) {
          newBracket.eliminatedScores.sort((a, b) => b.damageDealt - a.damageDealt || b.turnsLasted - a.turnsLasted);
          const resurrected = newBracket.eliminatedScores.shift()!;
          const orig = bracket.allEntries.find(e => e.name === resurrected.entry.name);
          nextMatch.entryB = orig ? { ...resurrected.entry, fn: orig.fn } : resurrected.entry;
          nextMatch.isResurrection = true;
          nextMatch.status = "ready";
        }
      }

      // If only one feeder exists and it's done, and the other slot has no feeder → bye
      if (feederA && !feederB && nextMatch.entryA && !nextMatch.entryB) {
        // Check if all current round matches are done
        const currentRound = newBracket.rounds[currentRoundIdx];
        const allDone = currentRound.matches.every(m => m.status === "finished");
        if (allDone) {
          // This is a bye — auto-advance
          nextMatch.winner = nextMatch.entryA;
          nextMatch.status = "finished";
          nextMatch.isBye = true;
        }
      }
      if (!feederA && feederB && nextMatch.entryB && !nextMatch.entryA) {
        const currentRound = newBracket.rounds[currentRoundIdx];
        const allDone = currentRound.matches.every(m => m.status === "finished");
        if (allDone) {
          nextMatch.winner = nextMatch.entryB;
          nextMatch.status = "finished";
          nextMatch.isBye = true;
        }
      }
    }
  }

  // After advancing, check if any next-round match with only one feeder slot
  // should get a resurrection now that the round is complete
  const currentRound = newBracket.rounds[currentRoundIdx];
  const allCurrentDone = currentRound.matches.every(m => m.status === "finished");
  
  if (allCurrentDone) {
    // Count winners advancing to next round
    const winnersAdvancing = nextRound.matches.filter(m => m.entryA || m.entryB).length;
    
    // Check for any pending match that has one slot filled but not the other
    for (const nextMatch of nextRound.matches) {
      if (nextMatch.status === "pending" && nextMatch.entryA && !nextMatch.entryB) {
        // Need resurrection for slot B
        if (newBracket.eliminatedScores.length > 0) {
          newBracket.eliminatedScores.sort((a, b) => b.damageDealt - a.damageDealt || b.turnsLasted - a.turnsLasted);
          const resurrected = newBracket.eliminatedScores.shift()!;
          const orig = bracket.allEntries.find(e => e.name === resurrected.entry.name);
          nextMatch.entryB = orig ? { ...resurrected.entry, fn: orig.fn } : resurrected.entry;
          nextMatch.isResurrection = true;
          nextMatch.status = "ready";
        } else {
          // No one to resurrect — bye
          nextMatch.winner = nextMatch.entryA;
          nextMatch.status = "finished";
          nextMatch.isBye = true;
        }
      }
      if (nextMatch.status === "pending" && nextMatch.entryB && !nextMatch.entryA) {
        if (newBracket.eliminatedScores.length > 0) {
          newBracket.eliminatedScores.sort((a, b) => b.damageDealt - a.damageDealt || b.turnsLasted - a.turnsLasted);
          const resurrected = newBracket.eliminatedScores.shift()!;
          const orig = bracket.allEntries.find(e => e.name === resurrected.entry.name);
          nextMatch.entryA = orig ? { ...resurrected.entry, fn: orig.fn } : resurrected.entry;
          nextMatch.isResurrection = true;
          nextMatch.status = "ready";
        } else {
          nextMatch.winner = nextMatch.entryB;
          nextMatch.status = "finished";
          nextMatch.isBye = true;
        }
      }
    }
  }

  return newBracket;
}

// Export HP multiplier constant for UI
export const FINAL_HP_MULTIPLIER = 5;
