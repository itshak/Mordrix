# Campaign, content and economy

## P01 — Campaign structure [D/C: S01,S02,S14,S15,S16]
Reference structure: 15 ordinary floors followed by a decision depth, with two distinct finale routes. Extra shops, reward visits and side rooms supplement core depth. The mechanics wiki indexed excerpt describes two reward rooms and four shops, preceding core floors 4,7,10,13; guide accounts differ on shop randomness, so cadence is provisional. A community guide describes the Light finale as five consecutive boss floors; Dark is a different boss route. Exact unlock prerequisites, per-depth pools and generation weights U.
[M] Model coreDepth separately from roomVisitId/visit type and route history. Side detours must not silently replace core progression (as in v0.9). Keep a short demo profile and implement a full campaign profile targeting 16 core depths. Introduce data-driven regional pools with depth and difficulty weights, mandatory accessible exit, safe opening opportunities, deterministic seeds, constrained card counts and distinct boss phases. Add normal/safe/danger/unique route descriptors and return-to-core transitions. Ensure progression cannot deadlock even with blocked movement or missing loot. Use original room names/layouts.

## P02 — Encounter families [D/C: S02,S09,S10,S14,S16]
| Encounter | Behavior to model |
|---|---|
| Creature | combat, stealth, intent, inspect |
| Paid treasure | pay opening fee, inspect two offers |
| Free corpse/reward | same selection without opening fee |
| Stray equipment | accept or discard, no reroll |
| Potions | small/large, normal/cursed |
| Stat card | choose one of three visible attributes |
| Shuffle | rearrange ring using seeded randomness |
| Scroll | single-use effect, individual or choice offer |
| Shop | separate visit with free healing and two purchasable offers |
| Gate | regular, optional branch or finale |
| Special interactable | shrine, sacrifice, well, companion, ambush reward, other event |

Stat gains: standard +1/+2; compromise +3/+4 chosen and -1 to other offered stats; specialist +4 chosen and -1 to all other primary stats. Some standard boosts cursed. Potion bases documented as 3/10 HP; clarity scaling as in combat reference. [S08,S09] 
[M] Encode stat choices as immutable previews with selected and sacrificed attributes, not direct blind pickups. Branch rooms include rest/heal, item sacrifice for permanent stats, neutral encounters, timed danger, elite rewards, ambush and transformation rooms. Reference examples and families are discovery anchors, not authored level layouts to copy. Require distinct original event text and data. Choice of side path should communicate risk class and opportunity before entry.

## P03 — Souls and rarity [D/C: S02,S04,S10,S20]
Souls buy treasures, rerolls and shop items. Reference sources indicate rewards may be earned for enemy deaths not directly caused by the player. Individual enemy soul yields are explicit data (not necessarily maximum HP); clarity modifies rewards. Separate kill credit from soul grants and passive effects.
Documented economy baseline:
| Rarity | Paid opening | First reroll | Increment | Shop item |
|---|---:|---:|---:|---:|
| Common | 20 | 0 | 2 | 15 |
| Rare | 40 | 3 | 3 | 30 |
| Epic | 75 | 6 | 6 | 60 |
| Legendary | 160 | 20 | 20 | 100 |
Reroll costs rise and may scale with offer rarity. Precise rarity-upgrade schedule and mixed offers U. Higher depth and special paths broaden rarity. Free reward uses rarity-dependent rerolls but no opening charge. [S10,S20]
[M] Do not transplant these values alone into the current tiny economy. First change creature soul yields, reward frequencies and progression length, then evaluate this documented profile together. Add fourth tier, per-session rarity and reroll count. Example common initial reroll 0 then 2 then 4 if rarity stays unchanged; mark escalation across rarity as unknown until verified. Use atomic debits; no negative balance; reject repeated or stale offers; inspection and modal cancellation free. Decide whether abandoning a paid session forfeits contents (U); persist pending session if accepted. Shop permits explicit per-offer purchases; exact repeat-purchase behavior U.

## P04 — 15-slot inventory [D: S01,S20]
Light, head, body, arms, legs, feet, off-hand, weapon, mask, jar, necklace, charm, gem, spellbook, scroll. Current Mordrix has 13; missing jar and gem. Keep original slot IDs where compatible (armor/body, hands/arms, boots/feet); add jar/gem. Each ordinary slot holds one item; replacement must recalculate primary and derived stats and effect registrations atomically. Reference starting light choices influence play style and are independent of difficulty selection following an update. [S21]
[M] Preserve item identity, rarity, slot, stats, optional set, effect declarations, unlock conditions and acquisition history. Show replaced item and net change, including health/max HP and negative stats. Verify reference HP behavior when equipping/removing health bonuses before asserting exact parity. Empty slots identifiable; inventory inspection no time advance. All active effects must be keyboard and pointer accessible.

## P05 — Build synergies [D: S20,S22]
Reference groups equipment into four thematic pools plus shared items. Families emphasize melee/defense/splash; health/healing/petrify/blast; souls/clarity/freeze/spells; speed/stealth/poison. Offered pool can change on reroll; shared items eligible across pools. Later update emphasizes multiclass synergy. Exact weights U.
[M] Introduce original set names and balanced items around the same general roles. Data-driven triggers: on equip/remove, before attack, on hit, after attack, on dodge/parry/sneak, on damage, on kill, on death, on heal, on spell cast, on dungeon entry/exit, every N eligible actions. Effects: add stat, deal typed damage, apply/remove status, modify resource, heal, move/transform/spawn, override chance, alter loot pool. Conditions: target class, adjacency, HP threshold, item count, set count, damage cause. Define stacking, recursion guard, ordering and attribution before adding dozens of combinations. No copied original item names/descriptions/stat database.
[M] Milestones: expand to 50 original items covering all 15 slots and 4 playstyles; then 100+, then scale based on balance and production art budget. Do not treat official 300+ as immediate acceptance gate.

## P06 — Active items [D/C: S07,S20,S23]
Spellbooks are reusable with defined cooldown behavior; most charge by attacking, not simply elapsed turns. Scrolls are consumable. Effects include targeted damage/status, healing, mitigation, repositioning, ring shuffle, temporary buffs, item conversion and exit creation. Some effects modify cooldown triggers. Exact turn consumption and target sets vary by item.
[M] Each active definition declares target mode (self, adjacent, visible creature, all, card or slot), cost, cooldown counter, recharge events and consumption. Activate → highlight valid targets → inspect preview → confirm or cancel. Cancel does not consume. Commit only valid target; scroll disappears exactly once; cooldown persists across saves; no charge from nonqualifying action. Add original reusable poison/freeze/heal/movement books and one-use ward/teleport/cleanse scrolls after event engine. Current Tome of Embers uses elapsed turns; retain as explicitly custom or migrate with version change.

## P07 — Meta and modes [D/C: S01,S24,S25]
Reference unlockable lights/items/difficulty, collection/achievements, daily challenge and rankings; seven core floors in daily mode according to community wiki. Daily scoring incorporates completion, kills, turns and time; first attempt vs best score boards. Official listing mentions 40+ modifiers. 
[M] Add run summary, catalog, discoverable unlock conditions and persistent local profile separate from run. Difficulty modifies content distributions, enemy stats and rewards through profiles; no mandatory permanent power upgrades unless intentionally designed. Daily seeds and modifiers versioned and UTC date-based; local replay and scoring initially, server leaderboard later only if needed. Avoid external services for core offline play. 
[U] Exact difficulty scaling, unlock order, achievement count, daily seed algorithm, scoring and ending restrictions remain unverified. Reference scope is not an obligation to duplicate names or unlock conditions.
