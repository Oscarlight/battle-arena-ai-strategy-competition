// Strategy Name: Turtle Tank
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
}
