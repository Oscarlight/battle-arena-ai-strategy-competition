// Strategy Name: Bob 2.0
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
  var mode = "snipe";

  if (state.myHp < 40) {
    mode = "survival";
  } else if (state.myStamina < 3) {
    mode = "lowstamina";
  } else if (state.enemyConsecutiveBlocks >= 2 && state.isInGrabRange) {
    mode = "grab";
  } else if (state.isInLightRange) {
    mode = "pressure";
  }

  // === STEP 3: Execute Mode Behavior ===

  // SURVIVAL: HP < 40 — stay away, use specials, fight back if attacked
  if (mode === "survival") {
    if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack") {
      if (state.isInLightRange) return "light_attack";
    }
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.canDash) return "dash_away";
    return "move_left";
  }

  // LOW STAMINA: stamina < 3 — walk away, fight back if enemy attacks
  if (mode === "lowstamina") {
    if (state.enemyLastAction === "light_attack" || state.enemyLastAction === "heavy_attack") {
      if (state.isInLightRange) return "light_attack";
    }
    return "move_left";
  }

  // GRAB: enemy blocking 2+ times and in grab range
  if (mode === "grab") {
    return "grab";
  }

  // PRESSURE: close range, healthy — spam light attacks
  if (mode === "pressure") {
    return "light_attack";
  }

  // SNIPE: enemy is far — use special
  if (mode === "snipe") {
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.isInLightRange) return "light_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
