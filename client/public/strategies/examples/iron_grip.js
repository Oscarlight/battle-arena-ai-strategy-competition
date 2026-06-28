// Strategy Name: Iron Grip
// Style: Patient walk-in, block pressure, then devastating grabs
// Strength: Grab (5 dmg) beats blocking, patient defense absorbs chip
// Weakness: Attacks stuff grabs, can be outspaced by zoners
// Activity Rule: Naturally moves toward enemy; uses mustAttackSoon for forced grabs

function strategy(state) {
  var dist = state.distanceToEnemy;
  
  // ACTIVITY RULE: Must attack before window expires!
  if (state.mustAttackSoon) {
    if (dist <= 1.5) return "grab";
    if (dist <= 2.0) return "light_attack";
    if (state.canSpecial) return "special";
    // Rush in to attack
    if (state.canDash) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // ACTIVITY RULE: Must move before window expires!
  if (state.mustMoveSoon) {
    if (dist <= 1.5) {
      // Sidestep to flank while in grab range
      return state.myPosition.y <= state.enemyPosition.y ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // In grab range — this is our domain!
  if (dist <= 1.5) {
    if (state.enemyIsRecovering) return "heavy_attack";
    if (state.enemyLastAction === "block" || state.enemyConsecutiveBlocks >= 1) {
      return "grab";
    }
    if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack") {
      return "block";
    }
    if (state.turn % 4 === 0) return "grab";
    if (state.turn % 4 === 1) return "light_attack";
    if (state.turn % 4 === 2) return "block";
    return "grab";
  }
  
  // Light range (1.5 - 2.0) — move in closer
  if (dist <= 2.0) {
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Approach — corner-cutting strategy
  var ex = state.enemyPosition.x;
  var ey = state.enemyPosition.y;
  var nearWallX = ex <= 1 || ex >= state.gridSize - 2;
  var nearWallY = ey <= 1 || ey >= state.gridSize - 2;
  
  if (dist <= 4) {
    if (state.canDash && state.enemyIsRecovering) return "dash_toward";
    if (state.enemyLastAction === "special") return "block";
    if (nearWallX) {
      var dy = state.enemyPosition.y - state.myPosition.y;
      if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
    }
    if (nearWallY) {
      var dx = state.enemyPosition.x - state.myPosition.x;
      if (Math.abs(dx) > 0) return dx > 0 ? "move_right" : "move_left";
    }
    if (state.canDash && dist > 2.5) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Far away — dash in
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  return dx > 0 ? "move_right" : "move_left";
}
