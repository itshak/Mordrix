# Rules 21 — gradual enemy introduction

Reference: [PC Invasion beginner guide](https://www.pcinvasion.com/RING-OF-PAIN-BEGINNERS-GUIDE-ON-HOW-TO-SURVIVE-THE-DEPTHS/) describes the first room as basic melee enemies plus exploders, with guaranteed equipment/potions; [Roaming Firebead](https://ring-of-pain.fandom.com/wiki/Roaming_Firebead) documents pursuit, two-turn fuse and adjacent blast; [Ring of Pain speedrun guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2850127298) identifies ranged Bilebags and moving firebeads as position-dependent threats. Exact per-floor original spawn tables are not verified; the following is an authored Mordrix progression, not a claim of exact original floor mapping.

| Core floor (1-based) | Guaranteed focal threat |
|---|---|
| 1 | Three Grave Husks, one Fuse Moth; two caches, weapon, two potions, blessing, exit and optional safe path |
| 2 | Cinder Vessel (stationary explosion on death) |
| 3 | Dusk Archer (one intervening card) |
| 4 | Mire Weaver (poison pursuit) |
| 5 | Stone Latch (blocking) |
| 6 | Raging Husk (periodic melee) |
| 7 | Mirror Mantle (guard stance) |
| 8 | Veil Stepper (every third turn vulnerability) |
| 9 | Resonant Caller (room pulse) |
| 10 | Hollow Archer (two intervening cards) and poison exploders |
| 11–15 | Dense advanced mixes; finales unchanged |

Opening moth is positioned near the weapon and potion, so it is not lost in the back of a large ring. Optional paths cannot introduce several advanced archetypes prematurely; daily challenges retain their earlier spawn tables. Ranged attacks occur after a committed action if the archer remains in range; adjacent or distant targets outside range do not shoot. Dodge may avoid a shot. Soul Anchors are stationary Oracle stun objectives, not archers. Visual glyphs indicate the explosive family before the fuse arms and archers even while out of range. Rules 20 saves remain replayable at `?rules=20`; default rules 21 uses a distinct save key. Enemy stats and damage are unchanged for this isolated calibration experiment.

## Rules 22 — midgame bridge
The opening is unchanged. On core floors 7–12, there are at most two projectile enemies, two explosive/poison-burst enemies, and one room-wide pulse enemy per generated room. Floors 11 and 12 use transitional rosters, guaranteeing Colossal Fuse Moth and Furnace Vessel respectively. Full advanced mixes return on floor 13; specialist optional paths and finales remain dangerous. The card's urgent intent badge is larger and includes actual next ranged damage when applicable; inspection explains shot range and fuse behavior. The default build uses Rules 22; Rules 20 and 21 can still be loaded by their explicit URLs and distinct save keys. Daily challenge generation is unchanged.

### Rules 22 presentation refinement
Resolved explosion outcomes now produce one source-centered shockwave per visible detonator (up to four), staggered in journal order by 120 ms. Collateral enemy deaths dissolve in order, capped at four; projectile meshes point from shooter to target. Impact labels project from pre-action card coordinates through the ring camera and stagger with the chain. Sound uses at most two blast voices. Reduced motion skips the 3D effects and retains the readable outcome labels. No simulation rules, RNG, saves, damage values, or economy changed. Replay fixture: seed 2, 42 policy actions, next Move Left causes three Fuse Moths to detonate and one Grave Hound to take damage. Unit and desktop/mobile browser tests verify exact outcomes, effect bounds and distinct screen positions. Captures are in Playwright test results; crowded rear cards may still need collision-aware number placement.

### Collision-aware feedback and creature identity
Rules 22 packs projected impact labels in arena pixel space, assigning priority to player damage, enemy damage, rewards, then statuses. Recent batches replace old ones rather than overlapping across rapid actions; room changes clear old labels. Eight-label dense clusters are checked at four viewport sizes. Extremely crowded scenes can still require best-effort packing. Distinct venom attack and phase-shield transition motions are finite, visible-only cues. Poison application and dodged ranged projectiles have resolved-outcome effects; the actual HP loss drives a short peripheral hit vignette (heavy at max(4, 25% maximum HP)), without camera shake or control obstruction. Low-health rail uses a persistent contrasting color; reduced motion omits the vignette. Real fixtures verify chain damage, phase transitions, poison, dodge and a seven-damage/one-heal turn; desktop/mobile chain and heavy-hit tests pass with both motion settings. No gameplay rules or save changes.

## Rules 23 — multi-hit combat
Reference motivation: [Ring of Pain beginner guide](https://www.pcinvasion.com/RING-OF-PAIN-BEGINNERS-GUIDE-ON-HOW-TO-SURVIVE-THE-DEPTHS/) describes costly early melee, while [stats](https://ring-of-pain.fandom.com/wiki/Stats) explains speed-based attack order. Mordrix uses independent authored stats, not copied tables. Grave Husk 5→9 HP, attack 3→2; Grave Hound 7→12 HP, attack 4→3; Ravenous Husk 9→15 HP, attack 6→4; Dusk Archer 7→11 HP; Mire Weaver 8→13 HP, attack 5→4. Several midgame breeds gain HP with selective damage reductions to compensate for repeated retaliation. Fragile exploders retain their old health and blast values. No dynamic scaling to the player's build; powerful weapons, criticals, prior wounds and synergies can still one-shot. Opening roster, rewards, item stats, and daily generation are unchanged. Inspection now reports baseline melee strikes at current defense (not a guarantee; excludes variable shield/stance and elite/boss cases). Rules 22 is preserved at its explicit URL with a separate save; Rules 23 is default.

## Rules 24 — starting build choice
The starting weapon card offers one direct-damage weapon (Grave Knife or Ash Cleaver) and one agility/status weapon (Thorn Rapier or Rust Hook), chosen from the seed-derived previous starter weapon. Free, two choices, no rerolls; opening costs no turn and equipping commits its usual turn. Existing enemy counts and stats, item stats, relic effects and daily generation remain unchanged. Other caches retain their normal economics. Relic offers show explicit compatible interactions with other currently equipped slots, excluding the slot being replaced; these are descriptive hints, never extra mechanical bonuses. The latest reward layout hides zero HP changes. Rules 23 saves remain available via their versioned URL.
