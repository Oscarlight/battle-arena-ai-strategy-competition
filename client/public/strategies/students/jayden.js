// Strategy Name: Jayden
function strategy(state) {
  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.isInLightRange) return "light_attack";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "cautious";

  if (state.enemyConsecutiveBlocks >= 2) {
    mode = "punish";
  } else if (state.myHp > state.enemyHp) {
    mode = "rush";
  } else if (state.distanceToEnemy <= 2 && !state.enemyIsRecovering) {
    mode = "bait";
  }

  // === STEP 3: Execute Mode Behavior ===

  // PUNISH: enemy is blocking — grab them, then heavy or special
  if (mode === "punish") {
    if (state.isInGrabRange) return "grab";
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // RUSH: Jayden has HP advantage — chase and spam heavy
  if (mode === "rush") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // BAIT: enemy closing in — hit heavy then back off
  if (mode === "bait") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // CAUTIOUS: Jayden's HP <= enemy HP — poke with special, stay safe
  if (mode === "cautious") {
    if (state.distanceToEnemy <= 1.5) {
      if (state.canDash) return "dash_away";
      return "move_left";
    }
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.isInLightRange) return "light_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
