// Strategy Name: ShadowStep
function strategy(state) {

  // === ACTIVITY RULE OVERRIDE (must come first!) ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.canDash) return "dash_toward";
    if (state.enemyPosition.x > state.myPosition.x) return "move_right";
    return "move_left";
  }

  // === DETERMINE MODE (based on distance) ===
  var mode = "hunter";
  if (state.distanceToEnemy <= 1.5) mode = "finisher";
  else if (state.distanceToEnemy <= 2) mode = "poker";
  else if (state.distanceToEnemy <= 4) mode = "sniper";

  // === HUNTER MODE: d > 4 — close the gap ===
  if (mode === "hunter") {
    if (state.myStamina >= 4) return "dash_toward";
    if (state.enemyPosition.x > state.myPosition.x) return "move_right";
    return "move_left";
  }

  // === SNIPER MODE: 2 < d <= 4 — fire special or advance ===
  if (mode === "sniper") {
    if (state.canSpecial) return "special";
    if (state.enemyPosition.x > state.myPosition.x) return "move_right";
    return "move_left";
  }

  // === POKER MODE: 1.5 < d <= 2 — poke and punish ===
  if (mode === "poker") {
    if (state.enemyIsRecovering && state.isInHeavyRange) return "heavy_attack";
    return "light_attack";
  }

  // === FINISHER MODE: d <= 1.5 — read and destroy ===
  if (mode === "finisher") {
    if (state.myIsRecovering) return "light_attack";
    if (state.enemyIsRecovering) return "heavy_attack";
    if (state.enemyConsecutiveBlocks >= 1) return "grab";
    return "light_attack";
  }

  // Fallback
  return "block";
}
