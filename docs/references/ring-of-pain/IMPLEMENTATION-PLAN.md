# Implementation gap matrix and staged acceptance
Baseline is Mordrix v0.9, ac48565. This is the authoritative next-work plan until superseded by a validated OpenSpec change. Reference facts live in the preceding documents. Decisions marked M are original implementation proposals.

| Capability | Current | Required change | Priority |
|---|---|---|---|
| Cyclic adjacency and direct mouse/touch | working | stable identity, separate inspection and committed turns | P0 |
| Basic melee, speed, parry, crit, dodge, stealth | partial | typed events, chance/rounding verification, tie policy | P0 |
| Curse | wrong | nonlethal HP floor, 1pp clarity scaling, conditional preview | P0 |
| Poison | wrong | stack damage, enemy stacks, potion cleanse | P0 |
| Explosion | wrong | adjacency, chain, delayed bombs, freeze interaction | P0 |
| Forecast | partial | eliminate RNG leaks from transition-based preview; typed intent and risk | P0 |
| Inventory | 13 slots, 29 items | jar + gem, atomic replacements, effect descriptors | P1 |
| Treasure | free three choices, flat 4 souls | paid/free two offers, tiered escalating rerolls, explicit sessions | P1 |
| Rarity/economy | 3 tiers, 5/8/12 price | fourth tier, independent soul yield, full campaign economy | P1 |
| Stat choices | shrine only | three-choice standard/compromise/specialist cards | P1 |
| Active items | two effects, turn cooldown | attack/event recharge, targeted effects, scroll consumption | P1 |
| Enemy behavior | 9, static | autonomous phase, pursuit, timed blast, ranged, wall, escape, reflect stance | P2 |
| Effects | hard-coded | declarative triggers, statuses, synergies, deterministic ordering | P2 |
| Routes | two replace core floors | independent detour/visit depth, room templates, returns | P3 |
| Campaign | 4 depths, 1 boss | core campaign profile, regions, shop visits, branching finale | P3 |
| UI | full viewport, compact HUD, action dialogs | 15 slots, card-local forecast, inspection, choice/target flows | across P0–P3 |
| Difficulty and meta | absent | unlocks, light choice, collection, history, daily runs | P4 |
| Final art/audio | prototype | original asset production after gameplay gates | P5 |

## Staged work packages
### M1 — Core combat correctness (next implementation)
- Define typed Damage/Status/Intent/DomainEvent/Preview contracts and state schema; preserve legacy demo or migrate via explicit versioned profile.
- Implement poison, nonlethal curse, spatial explosions, independent damage and kill attribution; write boundary/interaction fixtures before changes.
- Implement pure previews and stable event publication; no hidden RNG disclosure.
- Expose visible event amounts, target health/status, curse and pass forecasts; retain large HUD, full-screen stage, configurable bindings.
- Acceptance: all deterministic fixtures in R02–R05, restore every test replay exactly, old v0.9 save retained, zero stalled runs, full mouse/keyboard gameplay.
### M2 — Reward system and builds
- Expand inventory to 15; add rarity, soul yields, session state, two-choice loot, reroll escalation, stat cards, spell target/recharge.
- Start with 50 original items across 15 slots; effect schema and shared set/role metadata. Test empty slot, replacement, stat losses, affordability, double clicks, reroll and reload mid-choice.
- Validate economy across 16-depth candidate distribution before enabling reference prices in default playable profile. No fixed price migration alone.
### M3 — Dynamic encounters and effect interactions
- Add independent intent phase, pursuit, timed bombs, ranged, blockers, fleeing loot and neutral interactions; extend statuses and passive effect triggers.
- Verify movement collisions, wall blocking, simultaneous effects and deterministic order. Target 20 original archetypes initially, not 50 copied ones.
- Test on visible and rear cards, preview changes, input during animation and screen reader intent.
### M4 — Full campaign and alternate endings
- Separate depth vs visit; implement regional pools, branch/event templates, scheduled reward and shop visits, two original finale strategies and varied boss state machines.
- Target 16 core depths with optional detours; 10 original special room templates first, grow toward reference breadth. Keep short demo profile for quick regression.
- Test all routes with deterministic policies plus random legal actions; graph reachability, no generator deadlocks, item affordability, exits and boss locks, save/reload between visits.
### M5 — Difficulty and long-term replay
- Selectable light and difficulty, unlock catalogue, achievements/run history, daily seed/modifiers and scoring; no backend dependency for core game.
- Separate metadata profile and run save; verify replay across version and day boundaries. 
### M6 — Production visual/audio assets
- Only after playable foundation is stable. Establish original art direction, content-to-asset manifests, animation/VFX, audio, compression/atlas pipeline. Revisit UI readability and performance on target hardware. Do not ship research screenshots.

## Verification gates per work package
- Strict OpenSpec validation. Hosted GitHub Actions: lint, typecheck, unit/coverage, deterministic simulations, dependency audit (paired performance benchmarks deferred until the original asset-backed demo); Chromium/Firefox/WebKit, macOS/Windows/Linux, touch profiles. No merging/archiving with failing or unverified mandatory gates. Local server supplementary.
- Deterministic baseline fixtures: all damage types, stats boundaries, preview consistency, action legality and RNG isolation. At least 200 seeds per policy for normal runs; 2,000 stress schedule, route-specific workloads, randomized legal action fuzzing with bounded turns and invariant reports. Record loss/win and reason, depth, gear diversity, duration and reachability. Bot win rates are not human difficulty measures.
- Deferred performance phase (owner decision 2026-11-29, not a gate for M1–M5): track turn resolution, preview latency, generation, replay, simulation, browser startup, interaction, frame cadence, gzip bundle. New workloads establish baselines without hiding regressions. Measure on identical runner and comparable rules/workload; content expansions require versioned comparability and explicit review. Initial targets remain existing CI thresholds, no fabricated reference performance numbers.
- UI screenshot and interaction protocol in UI-SPEC; include projected hitbox clearance, hit testing, fullscreen, screen sizes, high zoom, reduced motion and keyboard parity. Screen-reader testing on actual platforms before claims.
- Deploy a tested playable branch to existing Vercel after each milestone; verify READY and public version; main remains gated. Update status, sources, decision log and acceptance evidence. Never report parity from a single passing screenshot or local test.

## Evidence backlog
- Capture original behavior in a legally obtained copy with exact version and controlled actions: stats rounding, speed ties, action timing, cooldown triggers, curse baselines, shop schedule and rarity escalation, poison stack order, explosion timing, boss conditions, unlock/difficulty rules.
- Catalog all creature and item mechanic families through targeted page study as each milestone needs them; do not bulk reproduce the proprietary content catalog. Add per-behavior source and test.
- Resolve discrepant older guide vs later wiki behavior with version-specific observations.
- UI: quantify card dimensions and placement at a fixed desktop viewport, hover and target states, original timing if observable. Use reference only for functionality and spatial composition; art stays original.
- Record unknowns explicitly; if reference cannot be checked, adopt a documented Mordrix rule rather than asserting parity.
