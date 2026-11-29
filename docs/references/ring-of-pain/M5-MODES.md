# M5 initial run modes and local player progress

Rule 15 / content 11, V0.19 Modes. Separate save key; no migration of rule 6–14. Config immutable in replay root. Starting light independent of difficulty. Ember Lantern and Moth Lantern available initially; a campaign victory unlocks Pale Beacon; both endings unlock Eclipse Lamp. Equipment remains obtainable in runs regardless of starter unlock, so this is a starter selection unlock, not a locked drop table. No permanent character bonus.

| Mode | Enemy HP multiplier | Enemy damage multiplier | Price multiplier |
|---|---:|---:|---:|
| Story | .8 | .75 | .8 |
| Normal | 1 | 1 | 1 |
| Harsh | 1.35 | 1.3 | 1.2 |

Round to integers, positive amounts minimum 1, zero stays zero. Damage multiplier covers authored attack/piercing/poison/blast/thorns and autonomous ranged/boss attacks; neutral remains unchanged. Boss thresholds use effective max HP. Harsh adds a ranged creature to five optional risk/reward templates. Some fixed special effects (e.g. stance reflect and hazards) remain fixed. These values are provisional Mordrix design, not reference parity.

Daily v1: FNV-1a over mordrix-daily-v1:YYYY-MM-DD UTC, fixed Normal / Ember Lantern, seven core depths, no optional detours, one merchant and one free reward visit, choice of two finales. Boss HP and authored damage scaled to 65% (radiance also scaled). First completed and best score tracked locally per date; identical journals deduplicate. Score max(0, reached depth * 1000 + win bonus 5000 + credited kills * 50 + remaining souls * 3 - turns * 5). No real-time bonus or leaderboard. UI date captured when game opens; reload for new UTC date.

Local profile v1 keeps replay-verified terminal records with exact seed/config/command identity, collected items including replaced relics, seven achievements, starter unlocks, win/loss, deepest depth and first/best daily scores. Nonterminal runs do not count. Profile separate from run storage. Explicit invalid-profile reset, no server security or cross-device synchronization claim; profile size grows with journals and browser storage limits apply. All collection names visible, acquired state distinguished. Multiple tabs/local tampering not hardened.

## Correctness study
npm run modes:study runs 200 distributed seeds per campaign strategy and 200 consecutive UTC dates (2026-01-01 onward). STRESS=1 increases each to 2000; MODE_STUDY selects one policy. Reports uploaded by hosted correctness CI. No timing gates.

| Policy | Victories / 200 |
|---|---:|
| Story direct/Dawn | 198 |
| Story detours/Dusk | 200 |
| Normal direct/Dawn | 144 |
| Normal detours/Dusk | 200 |
| Harsh direct/Dawn | 5 |
| Harsh detours/Dusk | 181 |
| Daily direct/Dawn | 144 |

All 1,400 runs terminated, conserved souls and replayed exactly. Different finale and detour policies confound balance; not human victory estimates. Further difficulty tuning, additional modes/modifiers, item unlock pools beyond starter lights, hosted acceptance and asset-backed deployment pending. Local 71 engine groups and four Chromium desktop/mobile tests pass.

## V0.20 challenge and unlock expansion (rule 16/content 12)
Three independent optional modifiers: Frail Vessel subtracts four maximum HP via the authoritative stat calculation; Sealed Vaults disables reroll commands without a debit; Relentless locks every core gate while hostiles remain and halves credited soul yield (rounded, positive minimum one; zero rewards stay zero). These are challenge constraints, not necessarily monotonic difficulty increases. Canonical ordered modifier and unlock snapshots are part of the replay root. Prior rule 15 and historical reward pools remain intact.

Six additional original equipment sidegrades (66 total): Dawn campaign victory unlocks Sunken Standard and Regent Ashes; Dusk campaign victory unlocks Veil Stitch and Oracle Shard; daily victory unlocks Hourglass Bone and Daybreak Thread. New campaign snapshots unlocked groups at launch. Drops, merchant offers and rerolls use the same filtered catalogue. All six obtainable through tested merchant transactions. Daily fixes original 60-item pool and no modifiers, same seed derivation, separate rule-16 score category. Local profile accepts rule-15 and rule-16 records; idempotence and prior records preserved. Threefold Oath achievement added for a win with all modifiers.

### Matched-finale validation
npm run challenges:study uses 200 seeds per policy (STRESS=1 2,000), Dawn finale for both direct and detour policies, one affordable reroll per treasure. Optional CHALLENGE_STUDY selects one case. Dedicated unlocked Dusk and daily cases. All 2,400 local runs terminated, conserved souls, replayed exactly. No locked-item leakage. Five of six new relics acquired in live study; all six individually exercised by deterministic merchant fixtures.

| Modifier | Direct Dawn wins / 200 | Detours Dawn wins / 200 |
|---|---:|---:|
| None | 131 | 199 |
| Frail | 102 | 197 |
| Sealed | 144 | 199 |
| Relentless | 187 | 199 |
| All three | 172 | 196 |

Relentless increased mean direct turns 92.39 to 175.58 and mean detour turns 142.475 to 206.575. Additional combat still yields more resources for this bot, even at half yield. Sealed blocks all rerolls (baseline direct 727, detours 1091); the forced-reroll bot sometimes replaces better offers, so its success rate is not a meaningful estimate of the modifier's human difficulty. Daily 136/200 with this policy; unlocked Dusk 200/200. Do not claim harder win-rate ordering or final balance. M5 core and modifier/content work implemented; full hosted acceptance and deployment pending. Final difficulty tuning belongs with human playtesting and assets.
