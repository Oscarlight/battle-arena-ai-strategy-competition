// Strategy Name: Max
function strategy(state) {
  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    return "dash_away";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "defend";
  if (state.myHp < 50) {
    mode = "escape";
  } else if (state.isInHeavyRange) {
    mode = "attack";
  } else if (state.isInSpecialRange && state.canSpecial) {
    mode = "snipe";
  }

  // === STEP 3: Execute Mode Behavior ===
  if (mode === "escape") {
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  if (mode === "attack") {
    if (state.enemyConsecutiveBlocks >= 2) return "grab";
    return "heavy_attack";
  }

  if (mode === "snipe") {
    return "special";
  }

  if (mode === "defend") {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
