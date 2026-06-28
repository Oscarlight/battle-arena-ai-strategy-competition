// Strategy Name: Sniper Bot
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
}
