// Battle Arena V5 — Sample Strategies (Street Fighter Inspired)
// Key rules:
// - HP: 100, Light: 4 dmg (range 2.0), Heavy: 8 dmg (range 1.5, ALWAYS causes recovery)
// - Grab: 5 dmg (range 1.5, beats block, loses to attack)
// - Special: 4 dmg (range 4.0, costs 3 stamina)
// - Block: chip only (1-2 dmg), loses to grab
// - Heavy ALWAYS puts attacker in recovery (even on hit!) — commitment move
// - Recovery: take +2 extra damage from any hit
// - No healing! Fight to K.O.!
// - Movement is key: dash (2 cells, 1 stamina), walk (1 cell, free)
// - ACTIVITY RULE: Must attack AND move at least once every 5 turns or lose 5 HP!
//   Use state.mustAttackSoon / state.mustMoveSoon to check urgency

export const sampleStrategies: Record<string, string> = {
  rushdown: `// Strategy Name: Rushdown Rex
// Style: Relentless pressure — dash in, light attack spam, grab when they block
// Strength: Constant offense, grab mixups break defense
// Weakness: Predictable linear approach, vulnerable to spacing
// Activity Rule: Uses mustMoveSoon to sidestep when needed

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0) {
      // Sidestep to reposition while satisfying movement
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    // If far, move toward enemy (satisfies both goals)
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 2.0) return "light_attack";
    if (dist <= 4.0 && state.canSpecial) return "special";
    // Rush in to get in range
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // PUNISH: Enemy recovering? Free heavy for 10 damage!
  if (state.enemyIsRecovering && dist <= 1.5) {
    return "heavy_attack";
  }
  
  // In light range (2.0) — pressure!
  if (dist <= 2.0) {
    if (state.enemyConsecutiveBlocks >= 2) return "grab";
    if (state.enemyLastAction === "block") return "grab";
    if (state.enemyIsRecovering) return "light_attack";
    if (state.turn % 7 === 0) return "dash_away"; // reset spacing
    if (state.turn % 5 === 0 && dist <= 1.5) return "grab";
    return "light_attack";
  }
  
  // Mid range (2-4) — close distance aggressively
  if (dist <= 4) {
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (!state.isFlanking && Math.abs(dy) < 2) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Far — approach diagonally
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  zoner: `// Strategy Name: Zone Master
// Style: Keep-away with specials, maintain distance, chip from afar
// Strength: Safe damage from range, forces opponent to approach
// Weakness: Loses stamina war, vulnerable if cornered
// Activity Rule: Naturally moves a lot; uses mustAttackSoon for forced pokes

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    // Need to get in range — dash toward
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0) {
      if (state.canDash) return "dash_away";
      return state.myPosition.y <= 5 ? "move_up" : "move_down";
    }
    return state.turn % 2 === 0 ? "move_up" : "move_down";
  }
  
  // Too close! Escape!
  if (dist <= 1.5) {
    if (state.enemyIsRecovering) return "light_attack";
    if (state.canDash) return "dash_away";
    if (state.myPosition.y < state.enemyPosition.y) return "move_up";
    if (state.myPosition.y > state.enemyPosition.y) return "move_down";
    return state.myPosition.y <= 5 ? "move_up" : "move_down";
  }
  
  // Light poke range (1.5 - 2.0)
  if (dist <= 2.0) {
    if (state.myLastAction !== "light_attack") return "light_attack";
    return state.turn % 2 === 0 ? "move_up" : "move_down";
  }
  
  // Sweet spot: special range (2.0 - 4.0)
  if (dist <= 4.0) {
    if (state.canSpecial) return "special";
    if (state.enemyLastAction === "dash_toward" || state.enemyLastAction === "move_right" || state.enemyLastAction === "move_left") {
      return state.turn % 2 === 0 ? "move_up" : "move_down";
    }
    return "block";
  }
  
  // Too far — approach at an angle
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  if (Math.abs(dy) < 2) {
    return state.myPosition.y <= 5 ? "move_down" : "move_up";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  grappler: `// Strategy Name: Iron Grip
// Style: Patient walk-in, block pressure, then devastating grabs
// Strength: Grab (5 dmg) beats blocking, patient defense absorbs chip
// Weakness: Attacks stuff grabs, can be outspaced by zoners
// Activity Rule: Naturally moves toward enemy; uses mustAttackSoon for forced grabs

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "grab";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    // Rush in to attack
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 1.5) {
      // Sidestep to flank while in grab range
      return state.myPosition.y <= state.enemyPosition.y ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // In grab range — this is our domain!
  if (dist <= 1.5) {
    if (state.enemyIsRecovering) return "heavy_attack";
    if (state.enemyLastAction === "block" || state.enemyConsecutiveBlocks >= 1) {
      return "grab";
    }
    if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack") {
      return "block";
    }
    if (state.turn % 4 === 0) return "grab";
    if (state.turn % 4 === 1) return "light_attack";
    if (state.turn % 4 === 2) return "block";
    return "grab";
  }
  
  // Light range (1.5 - 2.0) — move in closer
  if (dist <= 2.0) {
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Approach — corner-cutting strategy
  var ex = state.enemyPosition.x;
  var ey = state.enemyPosition.y;
  var nearWallX = ex <= 1 || ex >= state.gridSize - 2;
  var nearWallY = ey <= 1 || ey >= state.gridSize - 2;
  
  if (dist <= 4) {
    if (state.canDash && state.enemyIsRecovering) return "dash_toward";
    if (state.enemyLastAction === "special") return "block";
    if (nearWallX) {
      var dy = state.enemyPosition.y - state.myPosition.y;
      if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
    }
    if (nearWallY) {
      var dx = state.enemyPosition.x - state.myPosition.x;
      if (Math.abs(dx) > 0) return dx > 0 ? "move_right" : "move_left";
    }
    if (state.canDash && dist > 2.5) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Far away — dash in
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  return dx > 0 ? "move_right" : "move_left";
}`,

  footsies: `// Strategy Name: Footsie King
// Style: Spacing master — dance at max light range, whiff punish with heavy
// Strength: Controls space, punishes overcommitment for 10 dmg
// Weakness: Patient grapplers, loses to rushdown pressure
// Activity Rule: Naturally attacks with pokes; uses mustMoveSoon for forced repositioning

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    // Use movement as a spacing tool — back off or sidestep
    if (dist <= 2.0) {
      return state.myPosition.y <= 5 ? "move_up" : "move_down";
    }
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // PUNISH: Enemy recovering? Dash in + heavy for 10 damage!
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 3.5 && state.canDash) return "dash_toward";
  }
  
  // Too close (< 1.5) — back off
  if (dist < 1.5) {
    if (state.enemyLastAction === "grab") return "light_attack";
    if (state.myLastAction !== "light_attack") return "light_attack";
    if (state.canDash) return "dash_away";
    var dx = state.myPosition.x - state.enemyPosition.x;
    return dx >= 0 ? "move_right" : "move_left";
  }
  
  // Sweet spot (1.5 - 2.5): dance and poke
  if (dist >= 1.5 && dist <= 2.5) {
    if (state.turn % 3 === 0) return "light_attack";
    if (state.turn % 3 === 1) {
      if (!state.isFlanking) {
        return state.myPosition.y <= state.enemyPosition.y ? "move_up" : "move_down";
      }
      var dx = state.myPosition.x - state.enemyPosition.x;
      return dx >= 0 ? "move_right" : "move_left";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "move_right" : "move_left") : (dy > 0 ? "move_down" : "move_up");
  }
  
  // Outside poke range (2.5 - 4)
  if (dist > 2.5 && dist <= 4) {
    if (!state.isFlanking) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Very far — approach
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  mixup: `// Strategy Name: Chaos Agent
// Style: Unpredictable — constantly switches between attack, grab, movement
// Strength: Hard to read, exploits pattern-based opponents
// Weakness: No consistent game plan, can lose to focused strategies
// Activity Rule: Naturally mixes attacks and movement; rarely triggers penalties

function strategy(state) {
  var dist = state.distanceToEnemy;
  var t = state.turn;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "grab";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (state.canDash) return dist <= 2.0 ? "dash_away" : "dash_toward";
    return t % 2 === 0 ? "move_up" : "move_down";
  }
  
  // Always punish recovery
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Close range (< 2.0) — the mixup zone!
  if (dist <= 2.0) {
    var choice = (t * 7 + 3) % 13;
    if (choice <= 2) return "grab";
    if (choice <= 4) return "light_attack";
    if (choice <= 5 && dist <= 1.5) return "heavy_attack";
    if (choice <= 7) return "block";
    if (choice <= 9) {
      if (t % 2 === 0) return "move_up";
      return "move_down";
    }
    if (choice <= 10 && state.canDash) return "dash_away";
    return "light_attack";
  }
  
  // Mid range (2-4)
  if (dist <= 4) {
    if (t % 6 === 0 && state.canSpecial) return "special";
    if (t % 6 === 1 && state.canDash) return "dash_toward";
    if (t % 6 === 2) {
      return t % 4 < 2 ? "move_up" : "move_down";
    }
    if (t % 6 === 3) return "block";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Far — close distance
  if (t % 3 === 0 && state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  turtle: `// Strategy Name: Turtle Tank
// Style: Ultra-defensive — block everything, only counter-attack on recovery
// Strength: Absorbs pressure safely, devastating counter-punishes
// Weakness: Loses to grabs, chip damage accumulates
// Activity Rule: Uses mustMoveSoon/mustAttackSoon to break out of pure defense

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0) {
      // Sidestep to reposition defensively
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    // Walk toward enemy to stay in counter range
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "light_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    // Need to get in range
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Counter-punish: enemy recovering = free heavy!
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Close range — block or counter
  if (dist <= 2.0) {
    if (state.enemyLastAction === "grab") return "light_attack";
    if (state.myConsecutiveBlocks >= 2) return "light_attack";
    return "block";
  }
  
  // Mid range — hold position, block specials
  if (dist <= 4.0) {
    if (state.canSpecial && state.enemyLastAction === "block") return "special";
    if (state.enemyLastAction === "special" || state.enemyLastAction === "dash_toward") return "block";
    var dx = state.enemyPosition.x - state.myPosition.x;
    if (Math.abs(dx) > 2) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return "block";
  }
  
  // Far — walk in slowly
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  assassin: `// Strategy Name: Shadow Strike
// Style: Hit-and-run — dash in, heavy attack, dash out immediately
// Strength: Huge burst damage (8+2 recovery penalty), hard to pin down
// Weakness: Heavy always causes self-recovery, risky if mistimed
// Activity Rule: Naturally alternates attack/movement; hit-and-run satisfies both

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0 && state.canDash) return "dash_away";
    if (dist <= 2.0) {
      return state.myPosition.y <= 5 ? "move_up" : "move_down";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // If WE are recovering, play safe
  if (state.myIsRecovering) {
    if (dist <= 1.5) return "block";
    return "block";
  }
  
  // Punish enemy recovery with heavy (10 dmg!)
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 3.5 && state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // In heavy range — STRIKE then retreat next turn
  if (dist <= 1.5) {
    if (state.myLastAction === "heavy_attack" || state.myLastAction === "light_attack") {
      if (state.canDash) return "dash_away";
      var dx = state.myPosition.x - state.enemyPosition.x;
      return dx >= 0 ? "move_right" : "move_left";
    }
    if (state.enemyLastAction === "block") return "grab";
    return "heavy_attack";
  }
  
  // Light range — poke then back off
  if (dist <= 2.0) {
    if (state.myLastAction === "light_attack") {
      if (state.canDash) return "dash_away";
      return state.myPosition.y <= 5 ? "move_up" : "move_down";
    }
    return "light_attack";
  }
  
  // Approach range (2-4) — get flanking angle then dash in
  if (dist <= 4.0) {
    if (!state.isFlanking) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Far — approach with flanking angle
  if (state.canDash) return "dash_toward";
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (Math.abs(dy) < 3) {
    return state.myPosition.y <= 5 ? "move_down" : "move_up";
  }
  var dx = state.enemyPosition.x - state.myPosition.x;
  return dx > 0 ? "move_right" : "move_left";
}`,

  brawler: `// Strategy Name: Street Brawler
// Style: Aggressive all-rounder — uses every tool depending on situation
// Strength: Adaptable, no single weakness to exploit
// Weakness: Jack of all trades, master of none
// Activity Rule: Naturally aggressive; uses mustMoveSoon for forced repositioning

function strategy(state) {
  var dist = state.distanceToEnemy;
  var t = state.turn;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "light_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0) {
      // Circle the enemy
      return state.myPosition.y <= state.enemyPosition.y ? "move_down" : "move_up";
    }
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Punish recovery
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Close range — read and react
  if (dist <= 1.5) {
    if (state.enemyLastAction === "grab") return "light_attack";
    if (state.enemyConsecutiveBlocks >= 2) return "grab";
    if (state.enemyLastAction === "block") return "grab";
    if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack") {
      if (state.myLastAction === "block") return "light_attack";
      return "block";
    }
    if (t % 3 === 0) return "grab";
    return "light_attack";
  }
  
  // Light range
  if (dist <= 2.0) {
    if (state.enemyLastAction === "block") {
      var dx = state.enemyPosition.x - state.myPosition.x;
      return dx > 0 ? "move_right" : "move_left";
    }
    return "light_attack";
  }
  
  // Mid range — use specials and approach
  if (dist <= 4.0) {
    if (state.canSpecial && t % 4 === 0) return "special";
    if (state.canDash && t % 3 === 0) return "dash_toward";
    if (!state.isFlanking && t % 2 === 0) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Far — aggressive approach
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  trapper: `// Strategy Name: Corner Trapper
// Style: Push enemy to walls, then unleash combos in confined space
// Strength: Devastating when enemy is cornered, controls space
// Weakness: Slow setup, vulnerable during positioning phase
// Activity Rule: Naturally moves to herd enemy; uses mustAttackSoon for forced pokes

function strategy(state) {
  var dist = state.distanceToEnemy;
  var ex = state.enemyPosition.x;
  var ey = state.enemyPosition.y;
  var gs = state.gridSize;
  
  // Is enemy near a wall?
  var nearLeft = ex <= 1;
  var nearRight = ex >= gs - 2;
  var nearTop = ey <= 1;
  var nearBottom = ey >= gs - 2;
  var cornered = (nearLeft || nearRight) && (nearTop || nearBottom);
  var nearWall = nearLeft || nearRight || nearTop || nearBottom;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "light_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.0) {
      // Cut off escape route
      if (nearLeft || nearRight) {
        var dy = ey - state.myPosition.y;
        if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
      }
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Punish recovery
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Enemy is cornered — go all in!
  if (cornered && dist <= 2.0) {
    if (dist <= 1.5) {
      if (state.enemyLastAction === "block") return "grab";
      if (state.enemyConsecutiveBlocks >= 1) return "grab";
      return "light_attack";
    }
    return "light_attack";
  }
  
  // Enemy near wall — pressure them into corner
  if (nearWall && dist <= 2.0) {
    if (dist <= 1.5) {
      if (state.enemyLastAction === "block") return "grab";
      return "light_attack";
    }
    if (nearLeft || nearRight) {
      var dy = ey - state.myPosition.y;
      if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
    }
    return "light_attack";
  }
  
  // Mid range — herd enemy toward nearest wall
  if (dist <= 4.0) {
    var distToLeft = ex;
    var distToRight = gs - 1 - ex;
    var distToTop = ey;
    var distToBottom = gs - 1 - ey;
    var minWallDist = Math.min(distToLeft, distToRight, distToTop, distToBottom);
    
    if (minWallDist === distToLeft) {
      if (state.myPosition.x < ex) {
        var dx = ex - state.myPosition.x;
        return dx > 0 ? "move_right" : "move_left";
      }
    } else if (minWallDist === distToRight) {
      if (state.myPosition.x > ex) {
        var dx = ex - state.myPosition.x;
        return dx > 0 ? "move_right" : "move_left";
      }
    }
    
    if (state.canDash && dist > 2.5) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Far — approach
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  momentum: `// Strategy Name: Momentum Master
// Style: Builds momentum through consecutive hits, gets stronger as combo grows
// Strength: Snowball effect — once ahead, very hard to stop
// Weakness: Slow start, needs to land first hit to get going
// Activity Rule: Adapts aggression level; uses mustMoveSoon/mustAttackSoon as triggers

function strategy(state) {
  var dist = state.distanceToEnemy;
  var t = state.turn;
  
  // Track our "momentum" via HP difference
  var hpLead = state.myHp - state.enemyHp;
  var aggressive = hpLead > 10;
  var desperate = hpLead < -20;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return aggressive ? "heavy_attack" : "light_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (aggressive && state.canDash) return "dash_toward";
    if (dist <= 2.0) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Punish recovery (always)
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Close range
  if (dist <= 1.5) {
    if (aggressive) {
      if (state.enemyLastAction === "block") return "grab";
      if (t % 2 === 0) return "light_attack";
      return "grab";
    }
    if (desperate) {
      if (state.enemyLastAction === "block") return "grab";
      return "heavy_attack";
    }
    if (state.enemyLastAction === "block") return "grab";
    if (state.enemyLastAction === "grab") return "light_attack";
    return "light_attack";
  }
  
  // Light range
  if (dist <= 2.0) {
    if (aggressive) return "light_attack";
    if (desperate && state.canDash) return "dash_toward";
    return "light_attack";
  }
  
  // Mid range
  if (dist <= 4.0) {
    if (aggressive) {
      if (state.canDash) return "dash_toward";
      var dx = state.enemyPosition.x - state.myPosition.x;
      return dx > 0 ? "move_right" : "move_left";
    }
    if (state.canSpecial) return "special";
    if (state.canDash && t % 2 === 0) return "dash_toward";
    if (!state.isFlanking) {
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Far — close distance
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,

  sniper: `// Strategy Name: Sniper Bot
// Style: Maximum range — stay at special range, never get close
// Strength: Consistent safe damage, hard to reach
// Weakness: Low damage per hit, loses if stamina runs out
// Activity Rule: Naturally moves to maintain distance; uses mustAttackSoon for forced pokes

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    // Need to get in range — approach
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 2.5 && state.canDash) return "dash_away";
    return state.turn % 2 === 0 ? "move_up" : "move_down";
  }
  
  // Emergency: too close!
  if (dist <= 2.0) {
    if (dist <= 1.5 && state.enemyIsRecovering) return "heavy_attack";
    if (state.myLastAction !== "light_attack" && dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_away";
    var dx = state.myPosition.x - state.enemyPosition.x;
    var dy = state.myPosition.y - state.enemyPosition.y;
    if (Math.abs(dx) <= Math.abs(dy)) {
      return dx >= 0 ? "move_right" : "move_left";
    }
    return dy >= 0 ? "move_down" : "move_up";
  }
  
  // Ideal range (2.5 - 4.0) — fire specials
  if (dist >= 2.5 && dist <= 4.0) {
    if (state.canSpecial) return "special";
    if (state.enemyLastAction === "dash_toward" || state.enemyLastAction === "move_right" || state.enemyLastAction === "move_left") {
      if (state.canDash) return "dash_away";
      return state.turn % 2 === 0 ? "move_up" : "move_down";
    }
    return state.turn % 2 === 0 ? "move_up" : "move_down";
  }
  
  // Too close (2.0 - 2.5) — back off to ideal range
  if (dist < 2.5) {
    if (state.canDash) return "dash_away";
    var dx = state.myPosition.x - state.enemyPosition.x;
    return dx >= 0 ? "move_right" : "move_left";
  }
  
  // Too far (> 4.0) — approach to special range
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}`,
};
