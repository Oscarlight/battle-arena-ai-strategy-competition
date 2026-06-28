// Strategy Name: Albert
function strategy(state) {
  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    return "dash_toward";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "chase";
  if (state.isInLightRange) mode = "attack";

  // === STEP 3: Execute Mode Behavior ===
  if (mode === "chase") {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }
  if (mode === "attack") {
    if (state.myIsRecovering) return "light_attack";
    if (state.enemyConsecutiveBlocks >= 2 && state.isInGrabRange) return "grab";
    if (state.isInHeavyRange) return "heavy_attack";
    return "light_attack";
  }

  // Fallback
  return "block";
}
