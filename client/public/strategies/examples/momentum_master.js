// Strategy Name: Momentum Master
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
}
