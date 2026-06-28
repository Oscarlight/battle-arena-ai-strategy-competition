// Strategy Name: Rushdown Rex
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
}
