// Strategy Name: Ranger
function strategy(state) {
  // Activity Rule Override (MUST come first)
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // Determine Current Mode
  var mode = "NEUTRAL";
  
  if (state.enemyLastAction === "special") {
    mode = "SHIELD";
  } else if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack" || state.enemyLastAction === "grab") {
    mode = "COUNTER";
  } else if (state.enemyLastAction === "block") {
    mode = "WAIT";
  }
  
  // Also, if the enemy attacked TWO turns ago, we might want to do the punish part of COUNTER.
  // But state only gives enemyLastAction. If they attacked last turn, they are recovering this turn (if heavy or whiff).
  // Emma's rule: Enemy attacks -> dash away. Next turn -> heavy attack.
  // Since we don't have memory beyond last action, we can use myLastAction.
  // If myLastAction was dash_away and enemy is recovering, it's a good time to punish.
  if (state.myLastAction === "dash_away" && state.enemyIsRecovering) {
    mode = "PUNISH";
  }

  // Execute Mode Behavior
  if (mode === "SHIELD") {
    if (state.myConsecutiveBlocks >= 2) {
      if (state.canDash) return "dash_away";
      return "move_down";
    }
    return "block";
  }

  if (mode === "COUNTER") {
    if (state.canDash) return "dash_away";
    return "move_down"; // sidestep if no stamina
  }
  
  if (mode === "PUNISH") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canDash) return "dash_toward";
    return "move_up";
  }

  if (mode === "WAIT") {
    if (state.isInGrabRange) return "grab";
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    if (dx > 0) return "move_right";
    if (dx < 0) return "move_left";
    return "move_up";
  }

  if (mode === "NEUTRAL") {
    if (state.isInLightRange) {
      if (state.myLastAction === "light_attack") {
         // alternate step
         return "move_down";
      }
      return "light_attack";
    }
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    
    var dx2 = state.enemyPosition.x - state.myPosition.x;
    if (dx2 > 0) return "move_right";
    if (dx2 < 0) return "move_left";
    return "move_up";
  }

  // Fallback
  return "block";
}
