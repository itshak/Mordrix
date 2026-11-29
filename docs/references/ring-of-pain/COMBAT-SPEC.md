# Combat and simulation reference

## R01 — Ring and turn contract
[D/C: S01,S02,S03,S17] Two bordering encounters are the primary action targets; going around the ring changes which cards are reachable. A successful sneak avoids the passing attack; a failed sneak gives the enemy an attack opportunity. Enemies have repeatable behavior and the interface exposes immediate intentions.
[M] State: cyclic encounter IDs; player gap; depth/room instance; equipment, permanent modifiers, currency, health/statuses; per-creature state; seeded RNG and action journal. Define separate commands for inspect (no mutation), pass, attack, collect/open, select/discard, reroll, buy, spell targeting/cast, exit. A canceled selection, invalid target, repeated stale click, or unaffordable transaction cannot advance the turn or RNG. Opening a paid reward may commit a transaction before choice; model this as an explicit pending session with save/reload semantics. [U] Which actions in the original advance world time, especially rerolls, modal entry, equipment choices and casting, need measurement. Do not assume one command equals one turn.
[M] Adopt event phases with an explicit priority policy: validate → resolve primary action → movement/reaction queue → status ticks → death effects and spawns → terminal state → publish immutable result. This is a proposed order, NOT verified original ordering. Record events with actor, target, type, amount, cause, pre/post health and RNG decision visibility. Resolve cascading effects with finite queues and stable tie breaks; prevent double rewards.

## R02 — Stats and combat math [D: S04,S05]
Primary vector: maximum/current HP, attack A, defense D, speed V, clarity C. Permanent boosts and gear contributions are distinct; negative modifiers are possible.
- Player ordinary hit: max(1,A-D_enemy); a critical doubles damage only if A exceeds enemy defense.
- Enemy physical component: max(0,A_enemy-D_player). Negative defense can increase incoming damage.
- Faster participant strikes first. A lethal first strike prevents an ordinary retaliation; exact speed-tie rule remains U.
- Speed adds approximately 1 percentage point each to dodge and stealth per 2 points. Clarity contributes crit at about 1 pp per 1.5 points, curse resistance 1 pp per point, healing at about one HP per 2–3 points, soul reward increases in roughly 5% steps. Exact rounding and baseline values U. Negative clarity reduces crit and curse resistance but not base potion/soul yield.
- Crit, dodge and normal stealth capped at 80%; explicit guaranteed effects can override relevant caps. Dodge avoids attack-attached statuses; parry does not normally stop poison.
- Piercing is a separate enemy damage component. Parry chance based on excess defense e=D_player-A_enemy; e<0: 0 absent special effects. Documented mapping:
| e | chance |
|---|---:|
| 0–1 | 20% |
| 2–3 | 25% |
| 4–5 | 30% |
| 6–7 | 40% |
| 8–9 | 50% |
| 10–19 | 60% |
| 20+ | 80% |
Without piercing, sufficient defense makes the parry display 100%. Item overrides are separate. 
[M] Keep a pure stats function, typed damage packets and explicit chance calculation. Test every breakpoint, cap, negative stats and zero piercing. Record tie behavior as an intentional profile setting until verified. Do not infer reference shield behavior from Mordrix's custom shield pool.

## R03 — Damage and status taxonomy [D: S05,S06,S07,S08,S31]
| Family | Functional behavior | v0.9 status |
|---|---|---|
| Physical | defense-reduced attack | partial |
| Piercing | separate component, parryable | partial |
| Curse | nonlethal; HP floor 1 for live targets | incorrect: lethal |
| Soul | ignores defense | absent |
| Poison | tick equals current stack count, then decrement by one; potion clears player poison | incorrect: 1/tick, no enemy stacks |
| Petrify | reduces effective max HP of creature | absent |
| Explosion | adjacency-based damage, cascades; not normally dodgeable | incorrect: unconditional player blast |
| Splash | damages creatures bordering melee target, bypassing defense | absent |
| Reflect | retaliatory contact effects | partial: always-on thorns |
| Ensnare | inhibits movement, halves physical attack; player movement restricted | absent |
| Freeze | prevents actions, makes passage safe, suppresses most death effects; player hit breaks freeze | absent |
| Intimidate | suppresses melee response that turn | absent |
| Knockback | relocates target before death effects | absent |
| Transform | once per creature, preserve proportional HP | absent |

[M] Implement statuses with duration, stacks, source and modifiers; avoid hard-coding every relic. Distinguish triggered attacks, damage, kill credit, death and noncombat losses. Exposure: separate damage amounts, resistances, current stacks and projected tick in UI. Fixtures: 3 poison ticks yield 3,2,1; potion clears before next poison tick; curse at HP1 leaves HP1; simultaneous enemy deaths reward once; frozen exploder killed without blast (explicit loot exception); knockback-before-death selects new neighbors. Exact freeze timing, poison application order, damage shield interactions, transform rounding, ensnare duration and kill-credit rules remain U.

## R04 — Creature behavior [D/C: S11,S12,S13,S18]
Reference creature families include stationary melee, pursuers, timed bombers, poison variants, ranged attackers, immovable blockers, escape-with-loot enemies, split-on-death enemies, stance-dependent reflectors, multi-hit creatures, teleporters, neutral creatures, summoners and boss-specific behaviors. Ranged attacks originate away from the front according to the indexed gameplay description. Specific AI cadence and targeting are creature data, not universal.
Documented timed bomber: advances toward player, arms when it reaches the front, detonates on a two-turn countdown; affects neighboring creatures and player only if adjacent at detonation. Movement, freeze and repositioning change the outcome. [S12]
[M] Implement behavior state machine: intent, countdown, movement rule, target rule, action priority and status gates. Start with stationary, pursuit, timed blast, ranged, blocker, fleeing loot and stance. Then split, teleport, summon, multiple strikes and boss mechanics. Every creature has an inspect description and next-turn intent derived from engine, not animation timers. Test wraparound, ties in shortest path, blocked path, simultaneous moves, two adjacent explosives, chain effects, removal and death during intent phase. Unknown original tie-breaks and exact creature stat tables require gameplay verification.
[M] Explicitly avoid unconditional damage to player for every distant explosion (current deaths() does this). Damage adjacency must be computed at event resolution, not guessed from original card index.

## R05 — Forecast / action consistency
[M] Replace string-only forecast with structured Preview containing legal state, target, action, order, deterministic damage and optional ranges/chances, statuses, enemy intents, projected HP and lethal risk. It must not call real RNG, clone/replay hidden random outcome, or leak future rewards. Pure deterministic branch prediction is permitted. Examples: one-shot with first strike = no normal counterattack; poison/explosion may still harm; failed stealth may trigger dodge; cursed reward explicitly conditional. Compare preview to actual typed events in all deterministic scenarios. Original game is documented to expose immediate consequences and inspection, but its complete prediction algorithm is U. [S17,S19]

## R06 — Unknown verification checklist
Black-box fixtures to collect using legally acquired game: speed ties; odd/negative stat rounding; start stats per light/difficulty; curse base and caps; exact reward rounding; whether passing, chest opening/reroll/discard and spell use trigger enemy turns; poison first tick and add/replace; frozen enemy attacked versus death-effect suppression; simultaneous lethal hit and reflection; explosion position after target removed; ranged cadence; kill vs death effects; spawn and movement priority. Capture version, light, difficulty, depth, inventory, initial card order, command, observed result and screenshot/video timecode. Do not mark verified from analogy alone.
