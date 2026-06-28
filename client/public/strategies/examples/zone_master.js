// Strategy Name: Zone Master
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
}
