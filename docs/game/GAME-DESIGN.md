# Game design
## Loop
Start a seeded run, enter a circular room, inspect adjacent encounters, attack or evade enemies, collect healing and equipment, manage risks and descend. Death ends the run; defeating the boss and escaping wins.
## Spatial tactics
Ordered stable encounter IDs and a player-facing gap define two immediately actionable cards. Distant cards remain visible for planning. Passing an adjacent card advances the gap; removal reconnects the ring. Only the engine decides legality. Forecasts display exact deterministic outcomes and probabilities for uncertain effects before commitment.
## Combat
Health/max health, attack, armor, speed, evasion. Armor reduces damage to a minimum of zero. Speed determines first strike, ties favor player. A dead enemy cannot retaliate. Passing a hostile creature may trigger a seeded evade check or strike. Define stable ordering for poison, shield, explosions and chained deaths. Explicit feedback for death risk.
## Demo content
Three regular rooms and a final boss arena. Six original creature archetypes including boss (melee, fast, armored, poison, explosive, boss); at least twelve original items across four slots (weapon, armor, charm, boots); supplies, hazards and exits. Equip/decline and compare replacements. Seeded generation ensures reachable progression but not guaranteed victory. Full inventory and hundreds of items are later scope.
## Experience
Perspective 3D ring, smoothly animated rotation, foreground readable cards, restrained lighting, original dark fantasy silhouettes and sound. Portrait and landscape, adjustable UI scaling, keyboard action panel and touch. Save only resolved state; restart and terminal summary show seed, turns and cause.
