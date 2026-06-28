# Battle Arena Strategy Folders

## Structure

```
strategies/
├── examples/       ← Built-in example strategies (shown in cyan in the UI)
│   ├── manifest.json
│   ├── rushdown_rex.js
│   ├── zone_master.js
│   └── ... (11 total)
├── students/       ← Student-uploaded strategies (shown in amber/gold in the UI)
│   ├── manifest.json
│   └── your_strategy.js
└── archived/       ← Retired strategies (NOT shown in the game UI)
    ├── manifest.json
    └── old_strategy.js
```

## How to Add a Student Strategy

1. Save your strategy as a `.js` file (e.g., `dragon_fist.js`)
2. Place it in the `students/` folder
3. Add an entry to `students/manifest.json`:
   ```json
   [
     {"id": "dragon_fist", "name": "Dragon Fist", "file": "dragon_fist.js", "author": "Alex"}
   ]
   ```
4. Refresh the game — your strategy appears automatically!

## How to Archive a Strategy

Move the `.js` file from `students/` (or `examples/`) to `archived/` and update both manifests.
Archived strategies are stored for reference but won't appear in the game UI.

## Strategy File Format

Every strategy file must contain a `function strategy(state)` that returns one of these actions:
- `"light_attack"` — 4 dmg, range 2.0
- `"heavy_attack"` — 8 dmg, range 1.5 (causes self-recovery!)
- `"grab"` — 5 dmg, range 1.5 (beats block, loses to attack)
- `"special"` — 4 dmg, range 4.0 (costs 3 stamina)
- `"block"` — reduces damage, loses to grab
- `"move_up"` / `"move_down"` / `"move_left"` / `"move_right"` — walk 1 cell
- `"dash_toward"` / `"dash_away"` — move 2 cells (costs 1 stamina)

**Activity Rule:** Must attack AND move at least once every 5 turns or lose 5 HP!
