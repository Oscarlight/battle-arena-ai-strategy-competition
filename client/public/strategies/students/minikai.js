// Strategy Name: Minikai
function strategy(state) {

  // === STEP 1: Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.isInHeavyRange && state.myStamina > 30) return "heavy_attack";
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "special";
  }
  if (state.mustMoveSoon) {
    if (state.myStamina > 30) return "dash_toward";
    return "dash_away";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "stalk";

  // Emergency Mode: enemy used heavy_attack last turn and we can't dodge
  if (state.enemyLastAction === "heavy_attack" && !state.canDash) {
    mode = "emergency";
  }
  // Dodge Mode: enemy is closing in fast (in light range and moving toward us)
  else if (state.isInLightRange && (state.enemyLastAction === "dash_toward" || state.enemyLastAction === "move_right" || state.enemyLastAction === "move_left")) {
    mode = "dodge";
  }
  // Grab Mode: enemy just blocked our last attack — grab beats block!
  else if (state.enemyLastAction === "block" && state.isInGrabRange) {
    mode = "grab";
  }
  // Strike Mode: enemy is recovering and in range
  else if (state.enemyIsRecovering && state.isInLightRange) {
    mode = "strike";
  }
  // Stalk Mode: enemy is far away
  else if (!state.isInLightRange) {
    mode = "stalk";
  }

  // === STEP 3: Execute Mode Behavior ===

  // EMERGENCY MODE: block the heavy attack
  if (mode === "emergency") {
    return "block";
  }

  // DODGE MODE: dodge out of the way, then immediately counter-attack
  if (mode === "dodge") {
    if (state.canDash) return "dash_away";
    return "move_up";
  }

  // GRAB MODE: enemy is blocking — grab beats block!
  if (mode === "grab") {
    if (state.isInGrabRange) return "grab";
    return "dash_toward";
  }

  // STRIKE MODE: punish recovering enemy
  if (mode === "strike") {
    if (state.isInHeavyRange) {
      if (state.myStamina > 30) return "heavy_attack";
      return "light_attack";
    }
    if (state.isInLightRange) return "light_attack";
    return "dash_toward";
  }

  // STALK MODE: close the distance
  if (mode === "stalk") {
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
