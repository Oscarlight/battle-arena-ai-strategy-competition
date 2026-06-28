// Strategy Name: Street Brawler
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
}
