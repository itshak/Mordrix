# Dungeon ecology, density and balance — rule 18
2026-11-29. Reference behavior research, original implementation targets and acceptance evidence.

## Evidence
- R45 Official store: https://store.steampowered.com/app/998740/ — 16 core dungeons, two endings and over 25 alternate rooms.
- R46 Community bestiary, updated 2024: https://steamcommunity.com/sharedfiles/filedetails/?id=2840605620 — per-difficulty creature characteristics, early nest (1–6), swamp (7–10), ruins (11–15+); overlapping creature distributions. Directly consulted. Characteristic examples: early fragile pursuers and explosive threats; later fast poison, armor walls, ranged attacks at a limited distance, and high-HP threats.
- R47 Room catalogue: https://steamcommunity.com/sharedfiles/filedetails/?id=2282372245 — distinct room risk and reward, explosive rooms, ambushes, ranged pressure, sleep countdown, retreat and sanctuary, sacrificial interactions, transformations and timed room-wide damage. Directly consulted.
- R48 Speedrunning strategy: https://steamcommunity.com/sharedfiles/filedetails/?id=2850127298 — tradeoff between taking loot and avoiding enemies, free early rewards, later exits and build thresholds; not a typical human balance benchmark.
- R49 Official balance patch: https://steamdb.info/patchnotes/6236676/ — loot quality improves near shops; earlier patches https://steamdb.info/patchnotes/5714199/ favor equipment for empty slots.
- R50 Beginner guide: https://www.pcinvasion.com/RING-OF-PAIN-BEGINNERS-GUIDE-ON-HOW-TO-SURVIVE-THE-DEPTHS/ — guaranteed opening loot/potions, explosive positioning, two-option purchases.
- R51 Wiki creature and path catalogues: https://ring-of-pain.fandom.com/wiki/Category:Creatures and https://ring-of-pain.fandom.com/wiki/Category:Paths — indexed excerpts; full direct fetch unavailable.
- R52 Official developer AMA and community strategy: https://www.reddit.com/r/NintendoSwitch/comments/jsi9x8 and https://steamcommunity.com/app/998740/discussions/0/3002172678255247257/ — observable turn order and positioning are central; players should not be required to clear every ordinary floor.

## Why rule 17 felt trivial
Fixed seven-card starting layout, two hostiles at first and only three/four later. Repeated low-HP registry foes across most floors. Equipment snowball outpaces enemy growth. One ordinary chest and predictable stray equipment. Tests measured completion rather than meaningful choices. Health comparison displayed full HP on every equipment offer regardless of delta.

## Rule 18 independently authored design
| Floor (1-based) | Hostiles | Equipment opportunities | Key roles |
|---|---:|---:|---|
| 1–2 | 4–5 | 4 | Fragile threats, speed, pursuit, fire |
| 3–6 | 5–7 | 4 | Stronger melee, poison, fleeing scavenger |
| 7–10 | 6–8 | 4–5 | Poison clouds, limited-range shots, blockers, thorn armor, splitting |
| 11–15 | 7–10 | 5 | Large explosions, 18–42 HP opponents, armor, speed and piercing |
All normal floors have an exit, alternative path, restorative opportunities and stat decisions. First floor guarantees an adjacent weapon and free treasure. Early free loot supports builds. Empty rooms intentionally reserved for safe events, merchants and the ending choice. Up to 24 initial cards. No live scaling to current player build; fixed authored tier and difficulty values. Safe escape remains important. Distinct spawn pools and 33 breed variants reuse existing original portrait families; unique final portrait art for variants is outstanding. Existing 66 relic identities retained, with substantially more offers and diverse rarities per floor. Not an expanded item catalogue.

## Special rooms
Existing eight room types plus seventeen new ones (25 total). Original names and implementation; source inspirations are functional only. Danger and depth restrictions are encoded in dungeon-design.ts. Cinder Crossing/Ember Tangle: fire threats and spatial chain attacks. Venom Barrage: ranged + poison. Hunter's Den: multiple pursuers. Ravenous Nest: periodic attacks. Sleeping Vault: time-limited loot route; guards wake. Glacial Tomb: freeze retaliation. Resonant Ruin: timed global pulse. Forked Passage: safe choices. Bloodwell: max HP trade. Ash Offering: stat exchange. Wishing Cistern: soul exchange (provisional, not the original item trade). Twin Reliquary: guarded treasure (reunion reward not yet implemented). Spear Corridor and Thorn Gauntlet: stat/position checks. Shifting Maze: once-per-creature transformations. Forsaken Refuge: safe loot. Ambush/crucible: five foes and clear requirement. Buried Offering: grave risk, poison opportunities.

## Combat and presentation
Original breed stats govern actual damage, armor, speed, health, death effects, souls and inspection. Roaming explosive threats arm then detonate; stationary vessels explode on death; large late explosions and poison bursts are separate. Scavenger approaches exit on a cadence and drops recovery/stat cards. Limited-range ranged attacks are dodgeable. Persistent freeze suppresses death effects; special cold guardian gains stats instead. Existing free act and save/replay semantics retained. No HP comparisons on unaffected item offers; only enemies show HP on encounter list, health modifiers labelled max health. Actual lethal warnings preserved.

## Acceptance and remaining uncertainty
No claim of exact original hidden room budgets, RNG weights, creature stats, late boss thresholds or all side-event interactions. In particular the original companion quest, separation reunion, exact wishing-well and shrine loot distributions, all reference item effects and unique creature portraits need work. Research identifies reference differences rather than silently presenting authored tuning as reverse-engineered data. Human playtesting required for subjective pacing. Automated density, no-stall, deterministic replay, prediction, and browser checks gate the candidate.
