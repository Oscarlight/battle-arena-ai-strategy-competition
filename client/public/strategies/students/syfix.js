// Strategy Name: Syfix
function strategy(state) {
  // === STEP 1: Activity Rule Override ===
  if (state.mustAttackSoon) {
    if (state.isInLightRange) return "light_attack";
    if (state.canSpecial && state.isInSpecialRange) return "special";
    return "dash_toward";
  }
  if (state.mustMoveSoon) {
    return "dash_away";
  }

  // === STEP 2: Determine Current Mode ===
  var mode = "hunt"; // Default mode
  
  // Survive: Syfix HP < 30 (or < 75 in tournament) AND enemy is 15+ HP ahead
  var isTournament = state.myHp > 100 || state.enemyHp > 100;
  var surviveHpThreshold = isTournament ? 75 : 30;
  var comboHpThreshold = isTournament ? 100 : 40;
  
  if (state.myHp < surviveHpThreshold && state.enemyHp >= state.myHp + 15) {
    mode = "survive";
  } 
  // Combo: Enemy HP < 40 (or < 100 in tournament) AND Syfix is 25+ HP ahead
  else if (state.enemyHp < comboHpThreshold && state.myHp >= state.enemyHp + 25) {
    mode = "combo";
  }
  // Brawl: Distance <= 2
  else if (state.distanceToEnemy <= 2) {
    mode = "brawl";
  }

  // === STEP 3: Execute Mode Behavior ===
  
  // FORESIGHT LAYER (Runs inside every mode)
  // If enemy used heavy, they are recovering -> attack!
  if (state.enemyLastAction === "heavy_attack" && state.isInLightRange) {
    return "light_attack";
  }
  // If enemy blocked last turn -> grab! (Grab beats block)
  if (state.enemyLastAction === "block" && state.isInGrabRange) {
    return "grab";
  }
  // If enemy used special -> block to reduce damage!
  if (state.enemyLastAction === "special") {
    return "block";
  }

  // MODE BEHAVIORS
  if (mode === "hunt") {
    if (state.isInLightRange) return "light_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }
  
  if (mode === "brawl") {
    // Alternate heavy and grab based on turn number
    if (state.turn % 2 === 0 && state.isInGrabRange) {
      return "grab";
    }
    if (state.isInHeavyRange) {
      return "heavy_attack";
    }
    return "light_attack"; // Fallback if slightly out of heavy/grab range
  }
  
  if (mode === "survive") {
    if (state.canDash) return "dash_away";
    return "move_left"; // Move away
  }
  
  if (mode === "combo") {
    if (state.isInHeavyRange) return "heavy_attack";
    if (state.isInLightRange) return "light_attack";
    if (state.canDash) return "dash_toward";
    return "move_right";
  }

  // Fallback
  return "block";
}
