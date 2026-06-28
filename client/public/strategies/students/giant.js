// Strategy Name: Giant
function strategy(state) {
  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // === STEP 2: Determine Current Mode ===
  // Finish takes priority over Survive
  var mode = "approach";
  if (state.enemyHp < 20) mode = "finish";
  else if (state.myHp < 30) mode = "survive";
  else if (state.myLastAction === "light_attack" || state.myLastAction === "heavy_attack" || state.myLastAction === "special") mode = "escape";
  else if (state.isInSpecialRange) mode = "strike";

  // === STEP 3: Execute Mode Behavior ===
  if (mode === "finish") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  if (mode === "survive") {
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  if (mode === "escape") {
    if (state.canDash) return "dash_away";
    if (state.isInLightRange) return "block";
    return "move_left";
  }

  if (mode === "strike") {
    if (state.enemyIsRecovering && state.isInHeavyRange) return "heavy_attack";
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "move_right";
  }

  // approach mode
  if (state.canDash) return "dash_toward";
  return "move_right";
}
