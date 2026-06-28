// Strategy Name: Shadow Strike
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
}
