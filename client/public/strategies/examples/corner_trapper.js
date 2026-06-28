// Strategy Name: Corner Trapper
// Style: Push enemy to walls, then unleash combos in confined space
// Strength: Devastating when enemy is cornered, controls space
// Weakness: Slow setup, vulnerable during positioning phase
// Activity Rule: Naturally moves to herd enemy; uses mustAttackSoon for forced pokes

function strategy(state) {
  var dist = state.distanceToEnemy;
  var ex = state.enemyPosition.x;
  var ey = state.enemyPosition.y;
  var gs = state.gridSize;
  
  // Is enemy near a wall?
  var nearLeft = ex <= 1;
  var nearRight = ex >= gs - 2;
  var nearTop = ey <= 1;
  var nearBottom = ey >= gs - 2;
  var cornered = (nearLeft || nearRight) && (nearTop || nearBottom);
  var nearWall = nearLeft || nearRight || nearTop || nearBottom;
  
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
      // Cut off escape route
      if (nearLeft || nearRight) {
        var dy = ey - state.myPosition.y;
        if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
      }
      return state.myPosition.y <= 5 ? "move_down" : "move_up";
    }
    var dx = state.enemyPosition.x - state.myPosition.x;
    return dx > 0 ? "move_right" : "move_left";
  }
  
  // Punish recovery
  if (state.enemyIsRecovering) {
    if (dist <= 1.5) return "heavy_attack";
    if (dist <= 2.0) return "light_attack";
    if (state.canDash) return "dash_toward";
  }
  
  // Enemy is cornered — go all in!
  if (cornered && dist <= 2.0) {
    if (dist <= 1.5) {
      if (state.enemyLastAction === "block") return "grab";
      if (state.enemyConsecutiveBlocks >= 1) return "grab";
      return "light_attack";
    }
    return "light_attack";
  }
  
  // Enemy near wall — pressure them into corner
  if (nearWall && dist <= 2.0) {
    if (dist <= 1.5) {
      if (state.enemyLastAction === "block") return "grab";
      return "light_attack";
    }
    if (nearLeft || nearRight) {
      var dy = ey - state.myPosition.y;
      if (Math.abs(dy) > 0) return dy > 0 ? "move_down" : "move_up";
    }
    return "light_attack";
  }
  
  // Mid range — herd enemy toward nearest wall
  if (dist <= 4.0) {
    var distToLeft = ex;
    var distToRight = gs - 1 - ex;
    var distToTop = ey;
    var distToBottom = gs - 1 - ey;
    var minWallDist = Math.min(distToLeft, distToRight, distToTop, distToBottom);
    
    if (minWallDist === distToLeft) {
      if (state.myPosition.x < ex) {
        var dx = ex - state.myPosition.x;
        return dx > 0 ? "move_right" : "move_left";
      }
    } else if (minWallDist === distToRight) {
      if (state.myPosition.x > ex) {
        var dx = ex - state.myPosition.x;
        return dx > 0 ? "move_right" : "move_left";
      }
    }
    
    if (state.canDash && dist > 2.5) return "dash_toward";
    var dx = state.enemyPosition.x - state.myPosition.x;
    var dy = state.enemyPosition.y - state.myPosition.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? "move_right" : "move_left";
    }
    return dy > 0 ? "move_down" : "move_up";
  }
  
  // Far — approach
  if (state.canDash) return "dash_toward";
  var dx = state.enemyPosition.x - state.myPosition.x;
  var dy = state.enemyPosition.y - state.myPosition.y;
  if (state.turn % 2 === 0) {
    return dx > 0 ? "move_right" : "move_left";
  }
  return dy > 0 ? "move_down" : "move_up";
}
