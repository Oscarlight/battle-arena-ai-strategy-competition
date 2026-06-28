// Strategy Name: Chaos Agent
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
}
