// Strategy Name: Bob
function strategy(state) {
  // === Activity Rule Override (MUST come first) ===
  if (state.mustAttackSoon) {
    if (state.canSpecial && state.isInSpecialRange) return "special";
    if (state.isInLightRange) return "light_attack";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    if (state.myPosition.y <= 5) return "move_down";
    return "move_up";
  }

  // === Determine Mode ===
  var mode = "sidestep";
  if (state.myStamina >= 3 && state.isInSpecialRange) mode = "sniper";
  else if (state.myStamina >= 2) mode = "reposition";
  else mode = "sidestep";

  // === Execute Mode Behavior ===
  if (mode === "sniper") {
    return "special";
  }
  if (mode === "reposition") {
    return "dash_away";
  }
  if (mode === "sidestep") {
    if (state.myPosition.y <= 5) return "move_down";
    return "move_up";
  }

  // Fallback
  return "block";
}
