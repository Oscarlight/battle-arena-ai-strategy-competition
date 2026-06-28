// ═══════════════════════════════════════════════════════════════
// BATTLE ARENA — Game Engine V5 (Street Fighter Inspired)
// ═══════════════════════════════════════════════════════════════
// Design philosophy:
//   - Fight to KO only (no turn limit win)
//   - Movement is king (footsies/spacing)
//   - Commitment matters (whiff = punishable recovery)
//   - Rock-paper-scissors: Attack > Grab > Block > Attack
//   - No healing — chip damage ensures eventual KO
//   - Escalating damage prevents infinite stalling
// ═══════════════════════════════════════════════════════════════

export interface Position {
  x: number;
  y: number;
}

export type Action =
  | "move_up" | "move_down" | "move_left" | "move_right"
  | "dash_toward" | "dash_away"
  | "light_attack" | "heavy_attack"
  | "block"
  | "grab"
  | "special";

export interface BotState {
  position: Position;
  hp: number;
  maxHp: number;
  stamina: number;
  isRecovering: boolean;
  lastAction: string;
  name: string;
  consecutiveBlocks: number;
  // 5-turn activity tracking
  attacksInWindow: number;
  movesInWindow: number;
}

export interface GameState {
  myPosition: Position;
  enemyPosition: Position;
  myHp: number;
  enemyHp: number;
  myStamina: number;
  enemyStamina: number;
  myIsRecovering: boolean;
  enemyIsRecovering: boolean;
  myLastAction: string;
  enemyLastAction: string;
  myConsecutiveBlocks: number;
  enemyConsecutiveBlocks: number;
  distanceToEnemy: number;
  turn: number;
  gridSize: number;
  // Derived helpers
  isInLightRange: boolean;
  isInHeavyRange: boolean;
  isInGrabRange: boolean;
  isInSpecialRange: boolean;
  canDash: boolean;
  canSpecial: boolean;
  isFlanking: boolean; // true if Y difference >= 2 (flanking bonus active)
  // 5-turn activity rule: you MUST attack at least once and move at least once every 5 turns
  turnsUntilWindowReset: number; // turns left in current 5-turn window
  attacksThisWindow: number; // attacks made so far in this window
  movesThisWindow: number; // moves made so far in this window
  mustAttackSoon: boolean; // true if window is about to expire and you haven't attacked
  mustMoveSoon: boolean; // true if window is about to expire and you haven't moved
}

export type StrategyFn = (state: GameState) => Action;

export interface GameEvent {
  type: "move" | "attack" | "damage" | "block" | "grab" | "whiff" | "special" | "dash" | "ko" | "chip" | "recovery_hit" | "escalation" | "bleed" | "tech" | "stuff";
  bot: "A" | "B";
  detail: string;
  value?: number;
}

export interface TurnResult {
  turn: number;
  botA: BotState;
  botB: BotState;
  actionA: Action;
  actionB: Action;
  events: GameEvent[];
}

export interface BattleResult {
  winner: "A" | "B" | "draw";
  turns: TurnResult[];
  totalTurns: number;
  finalHpA: number;
  finalHpB: number;
}

// === GAME CONSTANTS ===
const GRID_SIZE = 12;
const MAX_HP = 100;
const MAX_TURNS = 150; // safety cap — KO should happen well before this

// Damage
const LIGHT_DAMAGE = 4;
const HEAVY_DAMAGE = 8;
const GRAB_DAMAGE = 5;
const SPECIAL_DAMAGE = 4;
const CHIP_DAMAGE = 1;
const HEAVY_CHIP = 2;
const RECOVERY_PENALTY = 2; // extra damage on recovering target
const FLANK_BONUS = 1; // bonus damage when attacking from a different Y level

// Ranges
const LIGHT_RANGE = 2.0;
const HEAVY_RANGE = 1.5;
const GRAB_RANGE = 1.5; // must be adjacent
const SPECIAL_RANGE = 4.0;

// Stamina
const MAX_STAMINA = 6;
const STAMINA_REGEN = 1;
const SPECIAL_COST = 3;
const DASH_COST = 1;

// Guard break
const MAX_CONSECUTIVE_BLOCKS = 3;

// Activity rule: must attack and move at least once every 5 turns
const ACTIVITY_WINDOW = 5;
const ACTIVITY_PENALTY = 5; // damage taken for violating the rule

// Escalation (prevents draws)
const ESCALATION_TURN = 80;
const BLEED_TURN = 100;

function getDistance(a: Position, b: Position): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function clampToGrid(pos: Position): Position {
  return {
    x: Math.max(0, Math.min(GRID_SIZE - 1, pos.x)),
    y: Math.max(0, Math.min(GRID_SIZE - 1, pos.y)),
  };
}

function moveToward(from: Position, to: Position, cells: number): Position {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return from;
  // If on same Y level, add slight diagonal approach to create 2D movement
  let adjustedDy = dy;
  if (Math.abs(dy) < 0.5 && Math.abs(dx) > 2) {
    // Approach at a slight angle to encourage vertical play
    adjustedDy = (from.y <= GRID_SIZE / 2) ? 1 : -1;
  }
  const adjustedDist = Math.sqrt(dx * dx + adjustedDy * adjustedDy);
  const stepX = dx / adjustedDist;
  const stepY = adjustedDy / adjustedDist;
  return clampToGrid({
    x: from.x + Math.round(stepX * cells),
    y: from.y + Math.round(stepY * cells),
  });
}

function moveAway(from: Position, to: Position, cells: number): Position {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return clampToGrid({ x: from.x + cells, y: from.y });
  // If fleeing on same Y, escape diagonally to create 2D movement
  let adjustedDy = dy;
  if (Math.abs(dy) < 0.5) {
    adjustedDy = (from.y <= GRID_SIZE / 2) ? -1 : 1; // flee toward nearest wall
  }
  const adjustedDist = Math.sqrt(dx * dx + adjustedDy * adjustedDy);
  const stepX = dx / adjustedDist;
  const stepY = adjustedDy / adjustedDist;
  return clampToGrid({
    x: from.x + Math.round(stepX * cells),
    y: from.y + Math.round(stepY * cells),
  });
}

function buildGameState(bot: BotState, enemy: BotState, turn: number): GameState {
  const dist = getDistance(bot.position, enemy.position);
  const turnsUntilReset = ACTIVITY_WINDOW - ((turn - 1) % ACTIVITY_WINDOW);
  return {
    myPosition: { ...bot.position },
    enemyPosition: { ...enemy.position },
    myHp: bot.hp,
    enemyHp: enemy.hp,
    myStamina: bot.stamina,
    enemyStamina: enemy.stamina,
    myIsRecovering: bot.isRecovering,
    enemyIsRecovering: enemy.isRecovering,
    myLastAction: bot.lastAction,
    enemyLastAction: enemy.lastAction,
    myConsecutiveBlocks: bot.consecutiveBlocks,
    enemyConsecutiveBlocks: enemy.consecutiveBlocks,
    distanceToEnemy: dist,
    turn,
    gridSize: GRID_SIZE,
    isInLightRange: dist <= LIGHT_RANGE,
    isInHeavyRange: dist <= HEAVY_RANGE,
    isInGrabRange: dist <= GRAB_RANGE,
    isInSpecialRange: dist <= SPECIAL_RANGE,
    canDash: bot.stamina >= DASH_COST,
    canSpecial: bot.stamina >= SPECIAL_COST,
    isFlanking: Math.abs(bot.position.y - enemy.position.y) >= 2,
    // 5-turn activity rule info
    turnsUntilWindowReset: turnsUntilReset,
    attacksThisWindow: bot.attacksInWindow,
    movesThisWindow: bot.movesInWindow,
    mustAttackSoon: turnsUntilReset <= 2 && bot.attacksInWindow === 0,
    mustMoveSoon: turnsUntilReset <= 2 && bot.movesInWindow === 0,
  };
}

const VALID_ACTIONS: Action[] = [
  "move_up", "move_down", "move_left", "move_right",
  "dash_toward", "dash_away",
  "light_attack", "heavy_attack",
  "block", "grab", "special",
];

function isMovement(action: Action): boolean {
  return ["move_up", "move_down", "move_left", "move_right", "dash_toward", "dash_away"].includes(action);
}

function isAttack(action: Action): boolean {
  return ["light_attack", "heavy_attack", "special"].includes(action);
}

function applyMovement(bot: BotState, action: Action, enemy: BotState): Position {
  switch (action) {
    case "move_up": return clampToGrid({ x: bot.position.x, y: bot.position.y - 1 });
    case "move_down": return clampToGrid({ x: bot.position.x, y: bot.position.y + 1 });
    case "move_left": return clampToGrid({ x: bot.position.x - 1, y: bot.position.y });
    case "move_right": return clampToGrid({ x: bot.position.x + 1, y: bot.position.y });
    case "dash_toward": return moveToward(bot.position, enemy.position, 2);
    case "dash_away": return moveAway(bot.position, enemy.position, 2);
    default: return bot.position;
  }
}

export function runBattle(
  strategyA: StrategyFn,
  strategyB: StrategyFn,
  nameA: string = "Bot A",
  nameB: string = "Bot B",
  hpMultiplier: number = 1
): BattleResult {
  const effectiveMaxHp = MAX_HP * hpMultiplier;
  const effectiveMaxTurns = MAX_TURNS * hpMultiplier;
  const effectiveEscalationTurn = ESCALATION_TURN * hpMultiplier;
  const effectiveBleedTurn = BLEED_TURN * hpMultiplier;
  // Randomize starting Y positions to encourage 2D play
  // Use a seeded offset based on name hashes for reproducibility
  const hashA = nameA.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const hashB = nameB.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const startYA = 2 + (hashA % 8); // Y range: 2-9
  const startYB = 2 + (hashB % 8); // Y range: 2-9

  const botA: BotState = {
    position: { x: 2, y: startYA },
    hp: effectiveMaxHp,
    maxHp: effectiveMaxHp,
    stamina: MAX_STAMINA,
    isRecovering: false,
    lastAction: "none",
    name: nameA,
    consecutiveBlocks: 0,
    attacksInWindow: 0,
    movesInWindow: 0,
  };

  const botB: BotState = {
    position: { x: 9, y: startYB },
    hp: effectiveMaxHp,
    maxHp: effectiveMaxHp,
    stamina: MAX_STAMINA,
    isRecovering: false,
    lastAction: "none",
    name: nameB,
    consecutiveBlocks: 0,
    attacksInWindow: 0,
    movesInWindow: 0,
  };

  const turns: TurnResult[] = [];

  // Record initial state
  turns.push({
    turn: 0,
    botA: { ...botA, position: { ...botA.position } },
    botB: { ...botB, position: { ...botB.position } },
    actionA: "move_right",
    actionB: "move_left",
    events: [{ type: "move", bot: "A", detail: "FIGHT!" }],
  });

  for (let turn = 1; turn <= effectiveMaxTurns; turn++) {
    const events: GameEvent[] = [];

    // === 5-TURN ACTIVITY WINDOW CHECK ===
    // At the start of each new 5-turn window, check if the previous window was valid
    if ((turn - 1) % ACTIVITY_WINDOW === 0 && turn > 1) {
      // Check Bot A
      if (botA.attacksInWindow === 0) {
        botA.hp -= ACTIVITY_PENALTY;
        events.push({ type: "bleed", bot: "A", detail: `⚠️ ${botA.name} PENALTY! No attack in 5 turns (-${ACTIVITY_PENALTY} HP)` });
      }
      if (botA.movesInWindow === 0) {
        botA.hp -= ACTIVITY_PENALTY;
        events.push({ type: "bleed", bot: "A", detail: `⚠️ ${botA.name} PENALTY! No movement in 5 turns (-${ACTIVITY_PENALTY} HP)` });
      }
      // Check Bot B
      if (botB.attacksInWindow === 0) {
        botB.hp -= ACTIVITY_PENALTY;
        events.push({ type: "bleed", bot: "B", detail: `⚠️ ${botB.name} PENALTY! No attack in 5 turns (-${ACTIVITY_PENALTY} HP)` });
      }
      if (botB.movesInWindow === 0) {
        botB.hp -= ACTIVITY_PENALTY;
        events.push({ type: "bleed", bot: "B", detail: `⚠️ ${botB.name} PENALTY! No movement in 5 turns (-${ACTIVITY_PENALTY} HP)` });
      }
      // Reset counters for new window
      botA.attacksInWindow = 0;
      botA.movesInWindow = 0;
      botB.attacksInWindow = 0;
      botB.movesInWindow = 0;
    }

    // Recovery auto-clears after 1 turn (the turn you're recovering, you're restricted;
    // next turn you're free). We track "wasRecovering" so the penalty still applies this turn.
    const aWasRecovering = botA.isRecovering;
    const bWasRecovering = botB.isRecovering;
    botA.isRecovering = false;
    botB.isRecovering = false;

    // Stamina regen
    botA.stamina = Math.min(MAX_STAMINA, botA.stamina + STAMINA_REGEN);
    botB.stamina = Math.min(MAX_STAMINA, botB.stamina + STAMINA_REGEN);

    // Get actions
    let actionA: Action = "block";
    let actionB: Action = "block";

    try {
      const stateA = buildGameState(botA, botB, turn);
      stateA.myIsRecovering = aWasRecovering;
      stateA.enemyIsRecovering = bWasRecovering;
      const result = strategyA(stateA);
      if (VALID_ACTIONS.includes(result)) actionA = result;
    } catch { /* fallback block */ }

    try {
      const stateB = buildGameState(botB, botA, turn);
      stateB.myIsRecovering = bWasRecovering;
      stateB.enemyIsRecovering = aWasRecovering;
      const result = strategyB(stateB);
      if (VALID_ACTIONS.includes(result)) actionB = result;
    } catch { /* fallback block */ }

    // Recovery restriction: recovering bots can only light attack, move, or block
    if (aWasRecovering && (actionA === "heavy_attack" || actionA === "grab" || actionA === "special")) {
      actionA = "light_attack";
    }
    if (bWasRecovering && (actionB === "heavy_attack" || actionB === "grab" || actionB === "special")) {
      actionB = "light_attack";
    }

    // Validate stamina costs
    if (actionA === "special" && botA.stamina < SPECIAL_COST) actionA = "light_attack";
    if (actionB === "special" && botB.stamina < SPECIAL_COST) actionB = "light_attack";
    if ((actionA === "dash_toward" || actionA === "dash_away") && botA.stamina < DASH_COST) actionA = "move_right";
    if ((actionB === "dash_toward" || actionB === "dash_away") && botB.stamina < DASH_COST) actionB = "move_left";

    // === PHASE 1: Movement ===
    if (isMovement(actionA)) {
      botA.position = applyMovement(botA, actionA, botB);
      if (actionA.startsWith("dash")) {
        botA.stamina -= DASH_COST;
        events.push({ type: "dash", bot: "A", detail: `${botA.name} dashes ${actionA === "dash_toward" ? "in" : "out"}!` });
      } else {
        events.push({ type: "move", bot: "A", detail: `${botA.name} moves` });
      }
      // Recovery already cleared at turn start
    }
    if (isMovement(actionB)) {
      botB.position = applyMovement(botB, actionB, botA);
      if (actionB.startsWith("dash")) {
        botB.stamina -= DASH_COST;
        events.push({ type: "dash", bot: "B", detail: `${botB.name} dashes ${actionB === "dash_toward" ? "in" : "out"}!` });
      } else {
        events.push({ type: "move", bot: "B", detail: `${botB.name} moves` });
      }
      // Recovery already cleared at turn start
    }

    // Distance after movement
    const dist = getDistance(botA.position, botB.position);

    // Escalation
    let escalation = 0;
    if (turn >= effectiveEscalationTurn) {
      escalation = 2;
      if (turn === effectiveEscalationTurn) {
        events.push({ type: "escalation", bot: "A", detail: "⚡ SUDDEN DEATH! Damage increased!" });
      }
    }

    // === PHASE 2: Block resolution ===
    if (actionA === "block") {
      if (botA.consecutiveBlocks >= MAX_CONSECUTIVE_BLOCKS) {
        events.push({ type: "whiff", bot: "A", detail: `${botA.name} GUARD BROKEN!` });
        botA.consecutiveBlocks = 0;
        // Guard broken = treated as if not blocking (vulnerable)
      } else {
        botA.consecutiveBlocks++;
        events.push({ type: "block", bot: "A", detail: `${botA.name} blocks` });
      }
      // Recovery already cleared at turn start
    } else {
      botA.consecutiveBlocks = 0;
    }

    if (actionB === "block") {
      if (botB.consecutiveBlocks >= MAX_CONSECUTIVE_BLOCKS) {
        events.push({ type: "whiff", bot: "B", detail: `${botB.name} GUARD BROKEN!` });
        botB.consecutiveBlocks = 0;
      } else {
        botB.consecutiveBlocks++;
        events.push({ type: "block", bot: "B", detail: `${botB.name} blocks` });
      }
      // Recovery already cleared at turn start
    } else {
      botB.consecutiveBlocks = 0;
    }

    // Helper: is bot currently blocking (valid block, not broken)
    const aBlocking = actionA === "block" && botA.consecutiveBlocks > 0;
    const bBlocking = actionB === "block" && botB.consecutiveBlocks > 0;

    // === PHASE 3: Grab resolution (simultaneous) ===
    // Grab beats Block, loses to Attack
    if (actionA === "grab") {
      if (dist <= GRAB_RANGE) {
        if (bBlocking) {
          const dmg = GRAB_DAMAGE + escalation;
          botB.hp -= dmg;
          events.push({ type: "grab", bot: "A", detail: `${botA.name} THROWS ${botB.name}! ${dmg} dmg`, value: dmg });
        } else if (isAttack(actionB)) {
          events.push({ type: "stuff", bot: "A", detail: `${botA.name} grab STUFFED by attack!` });
          botA.isRecovering = true;
        } else if (actionB === "grab") {
          events.push({ type: "tech", bot: "A", detail: "TECH! Both grab — no damage" });
        } else {
          // Grab vs movement — grab whiffs if target moved away
          if (isMovement(actionB)) {
            events.push({ type: "whiff", bot: "A", detail: `${botA.name} grab misses (target moved)` });
            botA.isRecovering = true;
          } else {
            const dmg = GRAB_DAMAGE + escalation;
            botB.hp -= dmg;
            events.push({ type: "grab", bot: "A", detail: `${botA.name} THROWS ${botB.name}! ${dmg} dmg`, value: dmg });
          }
        }
      } else {
        events.push({ type: "whiff", bot: "A", detail: `${botA.name} grab WHIFFS (too far)` });
        botA.isRecovering = true;
      }
    }

    if (actionB === "grab") {
      if (dist <= GRAB_RANGE) {
        if (aBlocking) {
          const dmg = GRAB_DAMAGE + escalation;
          botA.hp -= dmg;
          events.push({ type: "grab", bot: "B", detail: `${botB.name} THROWS ${botA.name}! ${dmg} dmg`, value: dmg });
        } else if (isAttack(actionA)) {
          events.push({ type: "stuff", bot: "B", detail: `${botB.name} grab STUFFED by attack!` });
          botB.isRecovering = true;
        } else if (actionA === "grab") {
          // Already handled above (tech)
        } else {
          if (isMovement(actionA)) {
            events.push({ type: "whiff", bot: "B", detail: `${botB.name} grab misses (target moved)` });
            botB.isRecovering = true;
          } else {
            const dmg = GRAB_DAMAGE + escalation;
            botA.hp -= dmg;
            events.push({ type: "grab", bot: "B", detail: `${botB.name} THROWS ${botA.name}! ${dmg} dmg`, value: dmg });
          }
        }
      } else {
        events.push({ type: "whiff", bot: "B", detail: `${botB.name} grab WHIFFS (too far)` });
        botB.isRecovering = true;
      }
    }

    // === PHASE 4: Attack resolution ===
    // Flanking bonus: if attacker is on a different Y level, +1 damage
    const yDiffAB = Math.abs(botA.position.y - botB.position.y);
    const flankBonusA = yDiffAB >= 2 ? FLANK_BONUS : 0;
    const flankBonusB = yDiffAB >= 2 ? FLANK_BONUS : 0;

    // Bot A attacks
    if (actionA === "light_attack") {
      if (dist <= LIGHT_RANGE) {
        let dmg = LIGHT_DAMAGE + escalation + flankBonusA;
        if (bWasRecovering) dmg += RECOVERY_PENALTY;
        if (bBlocking) {
          const chip = CHIP_DAMAGE + (escalation > 0 ? 1 : 0);
          botB.hp -= chip;
          events.push({ type: "chip", bot: "A", detail: `${botA.name} light BLOCKED (${chip} chip)`, value: chip });
        } else {
          botB.hp -= dmg;
          events.push({ type: "attack", bot: "A", detail: `${botA.name} light attack! ${dmg} dmg`, value: dmg });
        }
      } else {
        events.push({ type: "whiff", bot: "A", detail: `${botA.name} light whiffs` });
      }
    }

    if (actionA === "heavy_attack") {
      if (dist <= HEAVY_RANGE) {
        let dmg = HEAVY_DAMAGE + escalation + flankBonusA;
        if (bWasRecovering) dmg += RECOVERY_PENALTY;
        if (bBlocking) {
          const chip = HEAVY_CHIP + (escalation > 0 ? 1 : 0);
          botB.hp -= chip;
          events.push({ type: "chip", bot: "A", detail: `${botA.name} HEAVY blocked (${chip} chip)`, value: chip });
          botA.isRecovering = true; // heavy on block = recovery
        } else {
          botB.hp -= dmg;
          events.push({ type: "attack", bot: "A", detail: `${botA.name} HEAVY ATTACK! ${dmg} dmg!`, value: dmg });
          botA.isRecovering = true; // heavy on hit = recovery (commitment)
        }
      } else {
        events.push({ type: "whiff", bot: "A", detail: `${botA.name} heavy WHIFFS!` });
        botA.isRecovering = true; // whiffed heavy = punishable
      }
    }

    if (actionA === "special") {
      botA.stamina -= SPECIAL_COST;
      if (dist <= SPECIAL_RANGE) {
        let dmg = SPECIAL_DAMAGE + escalation + flankBonusA;
        if (bWasRecovering) dmg += RECOVERY_PENALTY;
        if (bBlocking) {
          const chip = 2 + (escalation > 0 ? 1 : 0);
          botB.hp -= chip;
          events.push({ type: "chip", bot: "A", detail: `${botA.name} SPECIAL blocked (${chip} chip)`, value: chip });
        } else {
          botB.hp -= dmg;
          events.push({ type: "special", bot: "A", detail: `${botA.name} SPECIAL! ${dmg} dmg!`, value: dmg });
        }
      } else {
        events.push({ type: "whiff", bot: "A", detail: `${botA.name} special whiffs` });
      }
    }

    // Mid-turn KO check: if Bot B is already KO'd by Bot A's attack, stop here
    if (botB.hp <= 0) {
      botB.hp = 0;
      botA.lastAction = actionA;
      botB.lastAction = actionB;
      turns.push({
        turn,
        botA: { ...botA, position: { ...botA.position } },
        botB: { ...botB, position: { ...botB.position } },
        actionA,
        actionB,
        events: [...events],
      });
      events.push({ type: "ko", bot: "A", detail: `K.O.! ${botA.name} WINS!` });
      return { winner: "A" as const, turns, totalTurns: turn, finalHpA: botA.hp, finalHpB: 0 };
    }

    // Bot B attacks
    if (actionB === "light_attack") {
      if (dist <= LIGHT_RANGE) {
        let dmg = LIGHT_DAMAGE + escalation + flankBonusB;
        if (aWasRecovering) dmg += RECOVERY_PENALTY;
        if (aBlocking) {
          const chip = CHIP_DAMAGE + (escalation > 0 ? 1 : 0);
          botA.hp -= chip;
          events.push({ type: "chip", bot: "B", detail: `${botB.name} light BLOCKED (${chip} chip)`, value: chip });
        } else {
          botA.hp -= dmg;
          events.push({ type: "attack", bot: "B", detail: `${botB.name} light attack! ${dmg} dmg`, value: dmg });
        }
      } else {
        events.push({ type: "whiff", bot: "B", detail: `${botB.name} light whiffs` });
      }
    }

    if (actionB === "heavy_attack") {
      if (dist <= HEAVY_RANGE) {
        let dmg = HEAVY_DAMAGE + escalation + flankBonusB;
        if (aWasRecovering) dmg += RECOVERY_PENALTY;
        if (aBlocking) {
          const chip = HEAVY_CHIP + (escalation > 0 ? 1 : 0);
          botA.hp -= chip;
          events.push({ type: "chip", bot: "B", detail: `${botB.name} HEAVY blocked (${chip} chip)`, value: chip });
          botB.isRecovering = true;
        } else {
          botA.hp -= dmg;
          events.push({ type: "attack", bot: "B", detail: `${botB.name} HEAVY ATTACK! ${dmg} dmg!`, value: dmg });
          botB.isRecovering = true; // heavy on hit = recovery (commitment)
        }
      } else {
        events.push({ type: "whiff", bot: "B", detail: `${botB.name} heavy WHIFFS!` });
        botB.isRecovering = true;
      }
    }

    if (actionB === "special") {
      botB.stamina -= SPECIAL_COST;
      if (dist <= SPECIAL_RANGE) {
        let dmg = SPECIAL_DAMAGE + escalation + flankBonusB;
        if (aWasRecovering) dmg += RECOVERY_PENALTY;
        if (aBlocking) {
          const chip = 2 + (escalation > 0 ? 1 : 0);
          botA.hp -= chip;
          events.push({ type: "chip", bot: "B", detail: `${botB.name} SPECIAL blocked (${chip} chip)`, value: chip });
        } else {
          botA.hp -= dmg;
          events.push({ type: "special", bot: "B", detail: `${botB.name} SPECIAL! ${dmg} dmg!`, value: dmg });
        }
      } else {
        events.push({ type: "whiff", bot: "B", detail: `${botB.name} special whiffs` });
      }
    }

    // === PHASE 5: Bleed ===
    if (turn >= effectiveBleedTurn) {
      botA.hp -= 2;
      botB.hp -= 2;
      if (turn === effectiveBleedTurn) {
        events.push({ type: "bleed", bot: "A", detail: "☠️ BLEED! Both fighters losing HP!" });
      }
    }

    // === Track activity for 5-turn window ===
    if (isMovement(actionA)) botA.movesInWindow++;
    if (isAttack(actionA) || actionA === "grab") botA.attacksInWindow++;
    if (isMovement(actionB)) botB.movesInWindow++;
    if (isAttack(actionB) || actionB === "grab") botB.attacksInWindow++;

    // Store last actions
    botA.lastAction = actionA;
    botB.lastAction = actionB;

    // Clamp HP
    botA.hp = Math.max(0, botA.hp);
    botB.hp = Math.max(0, botB.hp);

    // Record turn
    turns.push({
      turn,
      botA: { ...botA, position: { ...botA.position } },
      botB: { ...botB, position: { ...botB.position } },
      actionA,
      actionB,
      events: [...events],
    });

    // === Check KO (Bot A can only be KO'd by Bot B's attack) ===
    if (botA.hp <= 0) {
      botA.hp = 0;
      events.push({ type: "ko", bot: "B", detail: `K.O.! ${botB.name} WINS!` });
      return { winner: "B" as const, turns, totalTurns: turn, finalHpA: 0, finalHpB: botB.hp };
    }
  }

  // Safety: if max turns reached (shouldn't with bleed), highest HP wins
  const winner = botA.hp > botB.hp ? "A" : botB.hp > botA.hp ? "B" : "A"; // no draw possible
  return { winner, turns, totalTurns: effectiveMaxTurns, finalHpA: botA.hp, finalHpB: botB.hp };
}

// Parse a strategy string (from file) into a callable function
export function parseStrategy(code: string): { fn: StrategyFn; name: string } {
  try {
    const nameMatch = code.match(/Strategy Name:\s*(.+)/);
    const name = nameMatch ? nameMatch[1].trim() : "Unknown Fighter";

    const wrappedCode = `
      ${code}
      return strategy;
    `;
    const fn = new Function(wrappedCode)() as StrategyFn;
    return { fn, name };
  } catch (e) {
    throw new Error(`Failed to parse strategy: ${(e as Error).message}`);
  }
}

// Export constants for UI display
export const GAME_RULES = {
  GRID_SIZE,
  MAX_HP,
  MAX_TURNS,
  LIGHT_DAMAGE,
  HEAVY_DAMAGE,
  GRAB_DAMAGE,
  SPECIAL_DAMAGE,
  CHIP_DAMAGE,
  HEAVY_CHIP,
  RECOVERY_PENALTY,
  LIGHT_RANGE,
  HEAVY_RANGE,
  GRAB_RANGE,
  SPECIAL_RANGE,
  MAX_STAMINA,
  STAMINA_REGEN,
  SPECIAL_COST,
  DASH_COST,
  MAX_CONSECUTIVE_BLOCKS,
  ESCALATION_TURN,
  FLANK_BONUS,
  BLEED_TURN,
  ACTIVITY_WINDOW,
  ACTIVITY_PENALTY,
};
