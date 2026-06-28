// Strategy Name: Exploding Runner
function strategy(state) {
  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "blitz";
  if (state.myHp <= 70 && state.myHp > 40) mode = "defensive";
  if (state.myHp <= 40) mode = "safety";

  // === STEP 3: Execute Mode Behavior ===

  // BLITZ MODE: High HP — go in hard, mix heavy and grab
  if (mode === "blitz") {
    if (state.isInHeavyRange) {
      if (Math.random() < 0.2) return "grab";
      return "heavy_attack";
    }
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // DEFENSIVE MODE: Medium HP — stay at distance 3+, fire special
  if (mode === "defensive") {
    if (state.distanceToEnemy < 3) {
      if (state.canDash) return "dash_away";
      return "move_left";
    }
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // SAFETY MODE: Low HP — dash in for light attack, or chase with special
  if (mode === "safety") {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
