// Strategy Name: 80 Year Old Grandpa
function strategy(state) {
  // === Activity Rule Override ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // === Determine Mode ===
  var hpGap = state.enemyHp - state.myHp;

  var mode = "sniper";

  if (hpGap >= 40) {
    mode = "retreat";
  } else if (hpGap <= -40) {
    mode = "dominate";
  } else if (state.myHp <= 20 && state.enemyHp > 20) {
    mode = "desperate";
  } else if (state.enemyHp <= 20 && state.myHp > 20) {
    mode = "finisher";
  } else if (state.isInLightRange || (state.myHp <= 20 && state.enemyHp <= 20)) {
    mode = "brawl";
  } else if (state.distanceToEnemy <= 4) {
    mode = "zoner";
  }

  // === Execute Mode ===
  if (mode === "retreat") {
    if (state.enemyLastAction === "grab") return "block";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  if (mode === "dominate") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  if (mode === "desperate") {
    if (state.enemyLastAction === "grab") return "block";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  if (mode === "finisher") {
    if (state.enemyConsecutiveBlocks >= 2 && state.isInGrabRange) return "grab";
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canDash) return "dash_toward";
    return "light_attack";
  }

  if (mode === "brawl") {
    if (state.enemyConsecutiveBlocks >= 2 && state.isInGrabRange) return "grab";
    if (state.isInLightRange) return "light_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  if (mode === "zoner") {
    if (state.canSpecial && state.isInSpecialRange) return "special";
    // Feint: dash in then dash back to confuse the enemy
    if (state.canDash) {
      if (state.myLastAction === "dash_toward") return "dash_away";
      return "dash_toward";
    }
    return "move_right";
  }

  if (mode === "sniper") {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  return "block";
}
