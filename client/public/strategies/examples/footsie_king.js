// Strategy Name: Footsie King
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
}
