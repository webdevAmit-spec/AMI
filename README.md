# Street Pulse 2D (Touch-First, Ultra-Light Prototype)

A tiny, single-page mobile web game inspired by the *open-world crime sandbox* feel without copying copyrighted characters, story, map, or assets from any existing game.

## Why this approach
- Runs with very low resources (plain Canvas 2D + no external assets).
- Works with touch controls (virtual joystick + action buttons).
- Keeps gameplay engaging via mission loops, enemy pressure, vehicle toggling, heat system, and cash collection.

## Run
Just open `index.html` in a mobile browser (or desktop with device emulation).

## Controls
- **Left joystick:** move
- **Fire:** shoot in movement direction
- **Use:** enter/exit nearby car
- **Boost:** speed burst

## Gameplay loop
- Pick up street drops for cash.
- Fight off hostile drones.
- Manage heat level.
- Complete rotating missions:
  - collect target cash
  - evade heat timer
  - eliminate enemies

## Next upgrades (still lightweight)
1. Add districts with distinct NPC density.
2. Add weapon swaps and ammo limits.
3. Add save/load with localStorage.
4. Add small story text popups and optional side quests.
5. Add difficulty scaling presets for low-end phones.
